import type { Terreno } from '../ciudad/contrato.ts';
import type { Lado } from '../malla/planos.ts';
import { type Anillo, recortar, restar } from '../malla/poligonos.ts';
import type { Proyeccion, Punto } from '../mapa/proyeccion.ts';

/** El terreno en metros, y cómo cortar el piso para que se doble con él. */
export interface TerrenoPuesto {
  /** Metros sobre el origen. Por fuera de la cuadrícula es cero. */
  terrenoEn(punto: Punto): number;
  /** Lo más hondo que llega. */
  readonly fondo: number;
  /** Parte una zona en pedazos que caen cada uno en un plano. */
  cortar(anillos: readonly Anillo[]): (readonly Anillo[])[];
  /** Parte un lado en los sitios donde el terreno se dobla. */
  cortarLado(lado: Lado): readonly Lado[];
}

/** Metros. Un doblez menor no se ve. */
const DOBLEZ = 1e-6;

/** De una fila de celdas a otra, sin contar la última. */
interface Bloque {
  readonly i0: number;
  readonly i1: number;
  readonly j0: number;
  readonly j1: number;
}

export function crearTerreno(terreno?: Terreno, proyeccion?: Proyeccion): TerrenoPuesto {
  if (!terreno || !proyeccion) {
    return {
      fondo: 0,
      terrenoEn: () => 0,
      cortar: (anillos) => [anillos],
      cortarLado: (lado) => [lado],
    };
  }
  const { esquina, paso, alturas } = terreno;
  const { x: oeste, z: norte } = proyeccion.aMetros(esquina);
  const [celdasX, celdasZ] = [(alturas[0]?.length ?? 0) - 1, alturas.length - 1];
  const en = (i: number, j: number) => alturas[j]?.[i] ?? 0;
  const punto = (i: number, j: number): Punto => ({ x: oeste + i * paso, z: norte + j * paso });

  const terrenoEn = ({ x, z }: Punto) => {
    const [u, v] = [(x - oeste) / paso, (z - norte) / paso];
    if (!(u >= 0 && v >= 0 && u <= celdasX && v <= celdasZ)) return 0;
    const i = Math.min(Math.floor(u), celdasX - 1);
    const j = Math.min(Math.floor(v), celdasZ - 1);
    const [aLoLargo, aLoAncho] = [u - i, v - j];
    const [inicio, final] = [en(i, j), en(i + 1, j + 1)];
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
  /** Por mitades: cortar cada celda contra la zona entera tarda minutos. */
  const partir = (zona: readonly Anillo[], bloque: Bloque): (readonly Anillo[])[] => {
    if (zona.length === 0) return [];
    if (esPlano(bloque)) return [zona];
    const { i0, i1, j0, j1 } = bloque;
    if (i1 - i0 === 1 && j1 - j0 === 1) {
      const [inicio, final] = [punto(i0, j0), punto(i1, j1)];
      return [
        recortar(zona, [inicio, punto(i1, j0), final]),
        recortar(zona, [inicio, final, punto(i0, j1)]),
      ].filter((mitad) => mitad.length > 0);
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
    return mitades.flatMap((mitad) => partir(recortar(zona, contornoDe(mitad)), mitad));
  };
  const todo: Bloque = { i0: 0, i1: celdasX, j0: 0, j1: celdasZ };

  return {
    terrenoEn,
    fondo: Math.min(0, ...alturas.flat()),
    cortar(anillos) {
      if (esPlano(todo)) return [anillos];
      const afuera = restar(anillos, [contornoDe(todo)]);
      const adentro = partir(recortar(anillos, contornoDe(todo)), todo);
      return afuera.length > 0 ? [afuera, ...adentro] : adentro;
    },
    cortarLado([a, b]) {
      const entre = (t: number): Punto => ({ x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t });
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
        const [previa, propia, otra] = [antes, t, sigue].map((uno) => terrenoEn(entre(uno)));
        const derecho =
          (previa ?? 0) + (((otra ?? 0) - (previa ?? 0)) * (t - antes)) / (sigue - antes || 1);
        if (Math.abs((propia ?? 0) - derecho) < DOBLEZ) continue;
        puntas.push(entre(t));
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
