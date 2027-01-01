import type { Ciudad, Estilo } from '../ciudad/contrato.ts';
import { cajaDe } from '../malla/cajas.ts';
import type { Malla } from '../malla/malla.ts';
import { type Lado, ladosDe, ponerMuro, ponerPlano } from '../malla/planos.ts';
import { type Anillo, sinHilos, triangular, unir } from '../malla/poligonos.ts';
import type { Punto } from '../mapa/proyeccion.ts';
import type { CotaPuesta } from './cota.ts';
import { type Tramo, tramosDe } from './eje.ts';
import { type Franja, repartirEnFranjas, SIN_RUMBO } from './pavimento.ts';
import type { PuentePuesto } from './puentes.ts';
import { HORIZONTE, type ParteDeSuelo } from './repartir.ts';
import { crearTerreno, type Donde, EN_TODAS_PARTES, type TerrenoPuesto } from './terreno.ts';

/** En milímetros, la precisión con que se reparte el suelo. */
const clave = (lado: Lado): string =>
  lado.map(({ x, z }) => `${Math.round(x * 1000)},${Math.round(z * 1000)}`).join(' ');

/** Metros por debajo de lo más hondo. */
const BAJO_EL_SUELO = 0.25;

const PLANO = crearTerreno();

/** Verde pardo, como baja un río de montaña. */
const AGUA = 0x67705c;

/** Para los vértices sin dibujo. */
const LISO = -1;

/** La calzada va aparte del resto del piso: solo ella paga su desgaste. */
export interface CalzadaPuesta {
  readonly malla: Malla;
  /** El dibujo de cada vértice, como en el resto del piso. */
  readonly tendido: number[];
  /** Los cuatro números de `EnLaVia` por vértice. */
  readonly vias: number[];
}

/** Pone en la malla el piso que falte en esos sitios y anota su dibujo. Sin `calzada`, las calles van con lo demás. */
export type PonerSuelo = (
  malla: Malla,
  tendido: number[],
  donde?: Donde,
  calzada?: CalzadaPuesta,
) => void;

/**
 * El piso entero, de una vez. Devuelve tres números por vértice, para pintar el dibujo: metros a lo largo,
 * metros a lo ancho y cuál de `Ciudad.dibujos` es, o -1 si va liso.
 */
export function ponerSuelo(malla: Malla, ...piezas: Parameters<typeof empezarSuelo>): number[] {
  const tendido: number[] = [];
  empezarSuelo(...piezas)(malla, tendido);
  return tendido;
}

interface LadoDelAnillo {
  readonly lado: Lado;
  /** Metros desde donde empieza el anillo. */
  readonly recorrido: number;
}

/** Cada lado con los metros que van desde donde empieza el anillo: así su dibujo no arranca de cero en cada uno. */
function conRecorrido(anillo: Anillo): LadoDelAnillo[] {
  let recorrido = 0;
  return ladosDe(anillo).map((lado) => {
    const [a, b] = lado;
    const antes = recorrido;
    recorrido += Math.hypot(b.x - a.x, b.z - a.z);
    return { lado, recorrido: antes };
  });
}

/** Entrega cada lado una sola vez, cuando se pide donde está. */
function repartirLados(lados: readonly LadoDelAnillo[]) {
  let faltan = lados;
  return (donde: Donde): readonly LadoDelAnillo[] => {
    if (donde === EN_TODAS_PARTES || faltan.length === 0) {
      const todos = faltan;
      faltan = [];
      return todos;
    }
    const [ahora, luego]: [LadoDelAnillo[], LadoDelAnillo[]] = [[], []];
    for (const uno of faltan) (donde(cajaDe(uno.lado)) ? ahora : luego).push(uno);
    faltan = luego;
    return ahora;
  };
}

/** Lo mismo con zonas de altura fija, que no se cortan: cada una sale entera. */
function repartirAnillos(anillos: ParteDeSuelo['anillos']) {
  let falta = true;
  return (donde: Donde) => {
    if (!falta || !donde(cajaDe(anillos.flat()))) return [];
    falta = false;
    return [anillos];
  };
}

/**
 * Deja listo el piso para ponerlo por partes: primero lo que se ve y después lo demás. Partirlo no deja
 * líneas ni bordillos en el corte, porque cada costado se decide mirando el piso completo.
 *
 * Cada parte se arma plana, cortada por donde se dobla el terreno, y luego sube a su altura.
 */
export function empezarSuelo(
  partes: readonly ParteDeSuelo[],
  { colores, pavimento }: Estilo,
  dibujos: NonNullable<Ciudad['dibujos']> = {},
  { terrenoEn, fondo, empezarCorte, cortarLado }: TerrenoPuesto = PLANO,
  puentes: readonly PuentePuesto[] = [],
  franjas: readonly Franja[] = [],
  /** Lo que queda debajo de una casa no se pone. */
  bajoTecho: (puntas: readonly Punto[]) => boolean = () => false,
): PonerSuelo {
  const claves = Object.keys(dibujos);
  const { superficies = {}, bordillo = colores.piedra, caraDeBordillo = bordillo } = colores;
  const color: Readonly<Record<ParteDeSuelo['superficie'], number>> = {
    calzada: colores.via,
    anden: colores.suelo,
    piedra: colores.piedra,
    pasto: colores.suelo,
    tierra: colores.suelo,
    agua: AGUA,
    ...superficies,
    bordillo,
    base: colores.suelo,
  };
  const vecinas = new Map(
    partes.flatMap((parte) =>
      parte.anillos.flatMap(ladosDe).map((lado) => [clave(lado), parte] as const),
    ),
  );
  const alturaDe = ({ cota, nivel }: Pick<ParteDeSuelo, 'cota' | 'nivel'>, punto: Punto) =>
    cota?.(punto) ?? terrenoEn(punto) + nivel;
  /** Un vecino igual o más alto tapa el costado. */
  const seVe = (parte: ParteDeSuelo, [a, b]: Lado) => {
    const vecina = vecinas.get(clave([b, a])) ?? { nivel: 0 };
    return [a, b].some((punta) => alturaDe(vecina, punta) < alturaDe(parte, punta));
  };
  const piezas = partes.map((parte) => {
    const { anillos, nivel, cota, superficie } = parte;
    const lados = !cota && nivel <= 0 ? [] : anillos.flatMap(conRecorrido);
    const deAgua = cota && superficie === 'agua';
    return {
      parte,
      // Lo que tiene altura fija ya es un plano.
      cortar: cota ? repartirAnillos(anillos) : empezarCorte(anillos),
      sacarLados: repartirLados(deAgua ? lados : lados.filter(({ lado }) => seVe(parte, lado))),
    };
  });
  // Los bordes de lo hundido. Se recorren desde abajo, para no levantar un muro en el borde del mundo.
  const niveles = [...new Set([...partes.map(({ nivel }) => Math.min(nivel, 0)), 0])].sort(
    (a, b) => a - b,
  );
  const hundidos = niveles.slice(1).map((arriba, i) => {
    const abajo = niveles[i] ?? arriba;
    const hondo = sinHilos(
      unir(partes.filter(({ nivel }) => nivel <= abajo).flatMap((p) => p.anillos)),
    );
    const lados = hondo.flatMap((anillo) => conRecorrido(anillo.toReversed()));
    return { abajo, arriba, sacarLados: repartirLados(lados) };
  });
  let empezo = false;

  const ponerCalzada = (
    { malla, tendido, vias }: CalzadaPuesta,
    { nivel, color: propio, dibujo }: ParteDeSuelo,
    zonas: readonly (readonly Anillo[])[],
  ) => {
    const cual = dibujo ? claves.indexOf(dibujo.cual) : LISO;
    const tramos = cual === LISO ? [] : tramosDe(dibujo?.eje ?? []);
    for (const { anillos, franja } of zonas.flatMap((zona) => repartirEnFranjas(zona, franjas))) {
      const pinta = propio ?? (franja?.concreto ? pavimento?.concreto : undefined) ?? color.calzada;
      const triangulos = triangular(anillos, []);
      for (const tramo of tramos.length > 0 ? tramos : [undefined]) {
        for (const triangulo of triangulos) {
          ponerPedazo(malla, tramo?.recortar(triangulo) ?? triangulo, nivel, pinta);
        }
        const { posiciones } = malla;
        for (let i = tendido.length; i < posiciones.length; i += 3) {
          const punto = { x: posiciones[i] ?? 0, z: posiciones[i + 2] ?? 0 };
          tendido.push(...(tramo?.medir(punto) ?? [0, 0]), cual);
          vias.push(...(franja?.medir(punto) ?? SIN_RUMBO));
          posiciones[i + 1] = nivel + terrenoEn(punto);
        }
      }
    }
  };

  return (malla, tendido, donde = EN_TODAS_PARTES, calzada) => {
    const { posiciones } = malla;
    const verticeEn = (i: number) =>
      [posiciones[i] ?? 0, posiciones[i + 1] ?? 0, posiciones[i + 2] ?? 0] as const;
    let subidos = posiciones.length;
    /** Las normales siguen derechas: en una calle de 5 % la luz casi no cambia, y así no se notan los cortes. */
    const subir = (alturaEn: CotaPuesta = terrenoEn) => {
      for (; subidos < posiciones.length; subidos += 3) {
        const [x, y, z] = verticeEn(subidos);
        posiciones[subidos + 1] = y + alturaEn({ x, z });
      }
    };
    /** Anota el dibujo de los vértices que se acaban de poner. */
    const anotar = (
      cual = LISO,
      medir?: (x: number, y: number, z: number) => readonly number[],
    ) => {
      for (let i = tendido.length; i < malla.posiciones.length; i += 3) {
        const [x, y, z] = verticeEn(i);
        const [largo = 0, ancho = 0] = medir?.(x, y, z) ?? [];
        tendido.push(largo, ancho, cual);
      }
    };
    for (const { parte, cortar, sacarLados } of piezas) {
      const { superficie, nivel, cota, color: propio, dibujo } = parte;
      const pedazos = cortar(donde);
      if (calzada && superficie === 'calzada' && nivel < 0 && !cota) {
        ponerCalzada(calzada, parte, pedazos);
        continue;
      }
      const cual = dibujo ? claves.indexOf(dibujo.cual) : LISO;
      // La moldura va en los costados; los demás dibujos, encima.
      const deCostado = dibujos[dibujo?.cual ?? '']?.tipo === 'moldura';
      if (cual === LISO || deCostado) {
        for (const pedazo of pedazos) {
          for (const triangulo of triangular(pedazo, [])) {
            if (bajoTecho(triangulo)) continue;
            ponerPedazo(malla, triangulo, nivel, propio ?? color[superficie]);
          }
        }
        anotar();
      } else {
        const triangulos = pedazos.flatMap((pedazo) => triangular(pedazo, []));
        for (const tramo of tramosDe(dibujo?.eje ?? [])) {
          for (const pedazo of triangulos.map(tramo.recortar)) {
            ponerPedazo(malla, pedazo, nivel, propio ?? color[superficie]);
          }
          anotar(cual, (x, _, z) => tramo.medir({ x, z }));
        }
      }
      subir(cota);
      const lados = sacarLados(donde);
      if (lados.length === 0) continue;
      if (cota && superficie === 'agua') {
        for (const lado of lados.flatMap(({ lado }) => cortarLado(lado))) {
          ponerOrilla(malla, lado, terrenoEn, cota, color.tierra);
        }
        subidos = posiciones.length;
        anotar();
        continue;
      }
      for (const { lado, recorrido } of lados) {
        const [a] = lado;
        for (const pedazo of cortarLado(lado)) {
          if (cota) {
            const color = propio ?? bordillo;
            ponerCostado(malla, pedazo, terrenoEn, cota, color);
            continue;
          }
          ponerMuro(malla, pedazo, [0, nivel], propio ?? bordillo);
        }
        if (cota) subidos = posiciones.length;
        const alLado = (x: number, z: number) => recorrido + Math.hypot(x - a.x, z - a.z);
        if (deCostado && !cota) anotar(cual, (x, y, z) => [alLado(x, z), nivel - y]);
        else if (cota && dibujo?.costados) anotar(cual, (x, y, z) => [y, alLado(x, z)]);
        else anotar();
      }
      subir();
    }

    for (const { abajo, arriba, sacarLados } of hundidos) {
      for (const lado of sacarLados(donde).flatMap(({ lado }) => cortarLado(lado))) {
        ponerMuro(malla, lado, [abajo, arriba], caraDeBordillo);
      }
    }

    subir();
    anotar();
    // Los puentes y el fondo son pocos: van completos la primera vez.
    if (empezo) return;
    empezo = true;

    for (const { eje, losas, color: propio, dibujo = '' } of puentes) {
      const cual = claves.indexOf(dibujo);
      for (const [i, tramo] of tramosDe(eje).entries()) {
        const losa = losas[i];
        if (!losa) continue;
        ponerPedazo(malla, losa.contorno, 0, propio);
        anotar(cual, (x, _, z) => tramo.medir({ x, z }));
        subir(losa.altura);
      }
    }

    // Donde se tocan dos partes puede quedar una rendija de menos de un píxel; esto evita que se vea el cielo.
    // Va plano, por debajo de todo: doblarlo con el terreno costaría miles de triángulos que nadie ve.
    if (partes.some(({ superficie }) => superficie === 'base')) {
      const aguas = partes.flatMap(({ superficie, cota }) =>
        superficie === 'agua' && cota ? [cota({ x: 0, z: 0 })] : [],
      );
      const hondo = Math.min(fondo + Math.min(...niveles), ...aguas) - BAJO_EL_SUELO;
      ponerPlano(malla, [HORIZONTE], hondo, color.base);
    }
    anotar();
  };
}

/** El costado de una zona de altura fija, del terreno hacia arriba. */
function ponerCostado(
  malla: Malla,
  [a, b]: Lado,
  terrenoEn: CotaPuesta,
  cota: CotaPuesta,
  color: number,
) {
  const [abajoA, abajoB] = [terrenoEn(a), terrenoEn(b)];
  // Donde el terreno la alcanza, la grada se entierra: no hay costado.
  const [arribaA, arribaB] = [Math.max(cota(a), abajoA), Math.max(cota(b), abajoB)];
  if (arribaA === abajoA && arribaB === abajoB) return;
  malla.cuadro(
    [a.x, abajoA, a.z],
    [a.x, arribaA, a.z],
    [b.x, arribaB, b.z],
    [b.x, abajoB, b.z],
    [b.z - a.z, 0, a.x - b.x],
    color,
  );
}

/** La orilla que baja del terreno al agua, vista desde el agua. */
function ponerOrilla(
  malla: Malla,
  [a, b]: Lado,
  terrenoEn: CotaPuesta,
  cota: CotaPuesta,
  color: number,
) {
  const [arribaA, arribaB] = [terrenoEn(a), terrenoEn(b)];
  malla.cuadro(
    [a.x, cota(a), a.z],
    [a.x, arribaA, a.z],
    [b.x, arribaB, b.z],
    [b.x, cota(b), b.z],
    [a.z - b.z, 0, b.x - a.x],
    color,
  );
}

/** Un triángulo recortado es convexo: se cubre con triángulos desde su primera punta. */
function ponerPedazo(
  malla: Malla,
  puntas: ReturnType<Tramo['recortar']>,
  y: number,
  color: number,
) {
  const [a, ...resto] = puntas;
  for (const [i, c] of resto.entries()) {
    const b = resto[i - 1];
    if (a && b) malla.triangulo([a.x, y, a.z], [b.x, y, b.z], [c.x, y, c.z], [0, 1, 0], color);
  }
}
