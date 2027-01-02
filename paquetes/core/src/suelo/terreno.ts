import type { Terreno } from '../ciudad/contrato.ts';
import { type Caja, cabe, cajaDe, seTocan } from '../malla/cajas.ts';
import type { Lado } from '../malla/planos.ts';
import { type Anillo, giro, recortar, redondear, restar } from '../malla/poligonos.ts';
import { entrePuntos } from '../mapa/medir.ts';
import type { Proyeccion, Punto } from '../mapa/proyeccion.ts';

/** El terreno en metros, y cómo cortar el piso para que se doble con él. */
export interface TerrenoPuesto {
  /** Metros sobre el origen. Por fuera de la cuadrícula es cero. */
  terrenoEn(punto: Punto): number;
  /** Lo más hondo que llega. */
  readonly fondo: number;
  /** Parte una zona en pedazos que caen cada uno en un plano. */
  cortar(anillos: readonly Anillo[]): (readonly Anillo[])[];
  /** Lo mismo, pero por partes: cada vez entrega solo los pedazos que falten y estén donde se pide. */
  empezarCorte(anillos: readonly Anillo[]): Corte;
  /** Parte un lado en los sitios donde el terreno se dobla. */
  cortarLado(lado: Lado): readonly Lado[];
}

/** Dónde se quiere el piso. Si dice que sí a una caja, también a cualquiera más grande que la encierre. */
export type Donde = (caja: Caja) => boolean;
export type Corte = (donde?: Donde) => (readonly Anillo[])[];
export const EN_TODAS_PARTES: Donde = () => true;

/** Metros. Un doblez menor no se ve. */
const DOBLEZ = 1e-6;

/** De una fila de celdas a otra, sin contar la última. */
interface Bloque {
  readonly i0: number;
  readonly i1: number;
  readonly j0: number;
  readonly j1: number;
}

/** Casi todos los anillos quedan enteros a un lado o al otro de un bloque: solo hay que cortar los que lo cruzan. */
function separar(zona: readonly Anillo[], bloque: Anillo) {
  const caja = cajaDe(bloque);
  const [dentro, fuera, cruzan]: [Anillo[], Anillo[], Anillo[]] = [[], [], []];
  for (const anillo of zona) {
    const suya = cajaDe(anillo);
    if (cabe(suya, caja)) dentro.push(anillo);
    else if (seTocan(suya, caja)) cruzan.push(anillo);
    else fuera.push(anillo);
  }
  return { dentro, fuera, cruzan };
}

/** Lo mismo que `recortar` contra un rectángulo. */
function recortarBloque(zona: readonly Anillo[], bloque: Anillo): readonly Anillo[] {
  const { dentro, cruzan } = separar(zona, bloque);
  return cruzan.length > 0 ? [...recortar(cruzan, bloque), ...dentro] : dentro;
}

/** Lo que queda por fuera de un rectángulo. */
function restarBloque(zona: readonly Anillo[], bloque: Anillo): readonly Anillo[] {
  const { fuera, cruzan } = separar(zona, bloque);
  return cruzan.length > 0 ? [...restar(cruzan, [bloque]), ...fuera] : fuera;
}

const loLlena = ([anillo = [], ...otros]: readonly Anillo[], bloque: Anillo) =>
  otros.length === 0 &&
  anillo.length === bloque.length &&
  Math.abs(giro(anillo) - giro(bloque)) < 1e-6;

interface PorCortar {
  readonly zona: readonly Anillo[];
  readonly bloque: Bloque;
}

/** Lo que es de un solo plano no se corta: sale completo la primera vez. */
function entero(anillos: readonly Anillo[]): Corte {
  let falta = true;
  return () => {
    if (!falta) return [];
    falta = false;
    return [anillos];
  };
}

export function crearTerreno(terreno?: Terreno, proyeccion?: Proyeccion): TerrenoPuesto {
  if (!terreno || !proyeccion) {
    return {
      fondo: 0,
      terrenoEn: () => 0,
      cortar: (anillos) => [anillos],
      empezarCorte: entero,
      cortarLado: (lado) => [lado],
    };
  }
  const { esquina, paso, alturas } = terreno;
  const { x: oeste, z: norte } = proyeccion.aMetros(esquina);
  const [celdasX, celdasZ] = [(alturas[0]?.length ?? 0) - 1, alturas.length - 1];
  const en = (i: number, j: number) => alturas[j]?.[i] ?? 0;
  const punto = (i: number, j: number) => redondear({ x: oeste + i * paso, z: norte + j * paso });

  const terrenoEn = ({ x, z }: Punto) => {
    // Sin listas de paso: en cada cuadro lo preguntan todos los que se mueven.
    const u = (x - oeste) / paso;
    const v = (z - norte) / paso;
    if (!(u >= 0 && v >= 0 && u <= celdasX && v <= celdasZ)) return 0;
    const i = Math.min(Math.floor(u), celdasX - 1);
    const j = Math.min(Math.floor(v), celdasZ - 1);
    const aLoLargo = u - i;
    const aLoAncho = v - j;
    const inicio = en(i, j);
    const final = en(i + 1, j + 1);
    // Cada celda son dos triángulos, partidos de noroccidente a suroriente, como los dibuja el piso.
    // Con una superficie curva, los pies se hundirían o quedarían en el aire.
    if (aLoLargo >= aLoAncho) {
      const nororiente = en(i + 1, j);
      return inicio + (nororiente - inicio) * aLoLargo + (final - nororiente) * aLoAncho;
    }
    const suroccidente = en(i, j + 1);
    return inicio + (suroccidente - inicio) * aLoAncho + (final - suroccidente) * aLoLargo;
  };

  const esPlano = ({ i0, i1, j0, j1 }: Bloque) => {
    const inicio = en(i0, j0);
    const [alOriente, alSur] = [en(i0 + 1, j0) - inicio, en(i0, j0 + 1) - inicio];
    for (let j = j0; j <= j1; j++)
      for (let i = i0; i <= i1; i++) {
        const esperada = inicio + alOriente * (i - i0) + alSur * (j - j0);
        if (Math.abs(en(i, j) - esperada) > DOBLEZ) return false;
      }
    return true;
  };
  const contornoDe = ({ i0, i1, j0, j1 }: Bloque): Anillo => [
    punto(i0, j0),
    punto(i1, j0),
    punto(i1, j1),
    punto(i0, j1),
  ];
  /** Por mitades: cortar cada celda contra la zona entera tarda minutos. Lo que no se pide queda en `faltan`, sin cortar. */
  const partir = (
    zona: readonly Anillo[],
    bloque: Bloque,
    donde: Donde,
    faltan: PorCortar[],
  ): (readonly Anillo[])[] => {
    if (zona.length === 0) return [];
    if (!donde(cajaDe(contornoDe(bloque)))) {
      faltan.push({ zona, bloque });
      return [];
    }
    if (esPlano(bloque)) return [zona];
    const { i0, i1, j0, j1 } = bloque;
    // En campo abierto la zona llena el bloque: sus mitades ya se saben.
    const llena = loLlena(zona, contornoDe(bloque));
    if (i1 - i0 === 1 && j1 - j0 === 1) {
      const [inicio, final] = [punto(i0, j0), punto(i1, j1)];
      const triangulos = [
        [inicio, punto(i1, j0), final],
        [inicio, final, punto(i0, j1)],
      ];
      if (llena) return triangulos.map((triangulo) => [triangulo]);
      return triangulos
        .map((triangulo) => recortar(zona, triangulo))
        .filter((mitad) => mitad.length > 0);
    }
    const [i, j] = [Math.floor((i0 + i1) / 2), Math.floor((j0 + j1) / 2)];
    const mitades: readonly Bloque[] =
      i1 - i0 >= j1 - j0
        ? [
            { ...bloque, i1: i },
            { ...bloque, i0: i },
          ]
        : [
            { ...bloque, j1: j },
            { ...bloque, j0: j },
          ];
    return mitades.flatMap((mitad) => {
      const contorno = contornoDe(mitad);
      return partir(llena ? [contorno] : recortarBloque(zona, contorno), mitad, donde, faltan);
    });
  };
  const todo: Bloque = { i0: 0, i1: celdasX, j0: 0, j1: celdasZ };

  const empezarCorte = (anillos: readonly Anillo[]): Corte => {
    if (esPlano(todo)) return entero(anillos);
    const afuera = restarBloque(anillos, contornoDe(todo));
    // Lo que queda por fuera de la cuadrícula es plano y llega hasta el horizonte: se entrega de una vez.
    const deAfuera = entero(afuera);
    let faltan: PorCortar[] = [{ zona: recortarBloque(anillos, contornoDe(todo)), bloque: todo }];
    return (donde = EN_TODAS_PARTES) => {
      const ahora = faltan;
      faltan = [];
      const adentro = ahora.flatMap(({ zona, bloque }) => partir(zona, bloque, donde, faltan));
      return [...(afuera.length > 0 ? deAfuera() : []), ...adentro];
    };
  };

  return {
    terrenoEn,
    fondo: Math.min(0, ...alturas.flat()),
    cortar: (anillos) => empezarCorte(anillos)(),
    empezarCorte,
    cortarLado([a, b]) {
      const enCuadros = ({ x, z }: Punto) => {
        const [u, v] = [(x - oeste) / paso, (z - norte) / paso];
        // Las dos líneas de la cuadrícula y la diagonal de las celdas.
        return [u, v, u - v] as const;
      };
      const [desde, hasta] = [enCuadros(a), enCuadros(b)];
      const cruces = desde.flatMap((inicio, eje) => {
        const final = hasta[eje] ?? inicio;
        const primero = Math.ceil(Math.min(inicio, final));
        const cuantos = Math.floor(Math.max(inicio, final)) - primero + 1;
        if (inicio === final) return [];
        return Array.from({ length: Math.max(cuantos, 0) }, (_, k) => {
          return (primero + k - inicio) / (final - inicio);
        });
      });
      const puntas = [a];
      let antes = 0;
      const orden = [...cruces.filter((t) => t > 0 && t < 1).sort((t, s) => t - s), 1];
      for (const [k, t] of orden.entries()) {
        const sigue = orden[k + 1];
        if (sigue === undefined) break;
        const [previa, propia, otra] = [antes, t, sigue].map((uno) =>
          terrenoEn(entrePuntos(a, b, uno)),
        );
        const derecho =
          (previa ?? 0) + (((otra ?? 0) - (previa ?? 0)) * (t - antes)) / (sigue - antes || 1);
        if (Math.abs((propia ?? 0) - derecho) < DOBLEZ) continue;
        puntas.push(entrePuntos(a, b, t));
        antes = t;
      }
      puntas.push(b);
      return puntas.slice(1).flatMap((punta, k): Lado[] => {
        const anterior = puntas[k];
        return anterior ? [[anterior, punta]] : [];
      });
    },
  };
}
