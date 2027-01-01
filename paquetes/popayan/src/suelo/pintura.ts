import {
  crearProyeccion,
  type DibujoPuesto,
  engrosar,
  type Punto,
  type Suelo,
  type Via,
} from '@popatown/core';
import { ORIGEN } from '../origen.ts';
import type { dibujos } from './dibujos.ts';

// Lo que comparten todas las señales pintadas en la calzada. En metros desde el parque: x al oriente, z al sur.

const { aMetros, aCoordenada } = crearProyeccion(ORIGEN);

/** Metros. La calzada va hundida: la pintura, a su mismo nivel. */
export const EN_LA_CALZADA = { superficie: 'calzada', nivel: -0.15 } as const;
/** Metros que se dejan sin pintar junto a cada bordillo. */
export const AL_BORDILLO = 0.3;
/** Metros de grueso de una raya de pare. */
export const RAYA_DE_PARE = 0.35;

/** El eje de una calle, aunque al enderezarla haya quedado en pedazos: ver `enderezarCalles`. */
export const lineaEntera = (vias: readonly Via[], id: string): Punto[] =>
  vias
    .filter((via) => via.id === id || via.id.startsWith(`${id}/`))
    .flatMap(({ trazado }, i) => trazado.slice(i === 0 ? 0 : 1).map(aMetros));

export const franja = (
  id: string,
  linea: readonly Punto[],
  ancho: number,
  resto: Partial<Suelo>,
): Suelo[] =>
  engrosar([linea], ancho, 'rectas').map((anillo) => ({
    id,
    ...EN_LA_CALZADA,
    contorno: anillo.map(aCoordenada),
    ...resto,
  }));

/** Metros a lo largo de la calle y metros a la derecha de su eje. */
export type EnLaCalle = readonly [avance: number, lado: number];

export interface Recorrido {
  readonly largo: number;
  /** Metros a los que dobla. Una cuadra enderezada puede doblar un poco al entrar y al salir del cruce. */
  readonly quiebres: readonly number[];
  en(donde: EnLaCalle): Punto;
  /** Metros del comienzo a la punta de la línea más cercana. */
  avanceDe(punto: Punto): number;
}

export interface Calle extends Recorrido {
  readonly ancho: number;
}

/** Una calle vista por quien la recorre en el sentido del tránsito: así ninguna flecha queda en contravía. */
export function calleDe(vias: readonly Via[], id: string): Calle {
  const via = vias.find((una) => una.id === id);
  if (!via?.transito) throw new Error(`No pasan carros por ${id}`);
  const directa = via.trazado.map(aMetros);
  return {
    ...recorrer(via.transito.sentido === 'vuelta' ? directa.toReversed() : directa),
    ancho: via.ancho,
  };
}

export function recorrer(puntos: readonly Punto[]): Recorrido {
  let recorrido = 0;
  const lados = puntos.slice(1).flatMap((b, i) => {
    const a = puntos[i] ?? b;
    const largo = Math.hypot(b.x - a.x, b.z - a.z);
    const desde = recorrido;
    recorrido += largo;
    return [{ a, desde, u: { x: (b.x - a.x) / largo, z: (b.z - a.z) / largo } }];
  });
  return {
    largo: recorrido,
    quiebres: lados.slice(1).map(({ desde }) => desde),
    avanceDe({ x, z }) {
      const lejos = ({ a }: (typeof lados)[number]) => Math.hypot(a.x - x, a.z - z);
      return lados.toSorted((a, b) => lejos(a) - lejos(b))[0]?.desde ?? 0;
    },
    en([avance, lado]) {
      const tramo = lados.findLast(({ desde }) => desde <= avance) ?? lados[0];
      if (!tramo) throw new Error('Esa línea no tiene largo');
      const { a, desde, u } = tramo;
      const t = avance - desde;
      return { x: a.x + u.x * t - u.z * lado, z: a.z + u.z * t + u.x * lado };
    },
  };
}

/** Una línea a esos metros del eje, a la derecha si son positivos, que dobla donde doble la calle. */
export const alLado = (
  { en, largo, quiebres }: Recorrido,
  metros: number,
  [desde, hasta]: readonly [number, number] = [0, largo],
): Punto[] =>
  [desde, ...quiebres.filter((avance) => avance > desde && avance < hasta), hasta].map((avance) =>
    en([avance, metros]),
  );

export const gastada = (cual: keyof typeof dibujos, linea: readonly Punto[]): DibujoPuesto => ({
  cual,
  eje: linea.map(aCoordenada),
});

/** Varias figuras de la misma señal comparten el dibujo: así se unen al repartir el piso. */
export const figuras = (
  id: string,
  calle: Calle,
  cuales: readonly (readonly EnLaCalle[])[],
  eje: readonly [desde: number, hasta: number],
): Suelo[] => {
  const dibujo = gastada('pintura-blanca', [calle.en([eje[0], 0]), calle.en([eje[1], 0])]);
  return cuales.map((puntas, i) => ({
    id: `${id}-${i + 1}`,
    ...EN_LA_CALZADA,
    contorno: puntas.map((punta) => aCoordenada(calle.en(punta))),
    dibujo,
  }));
};

interface Flecha {
  /** Metros del comienzo de la calle a la punta. */
  readonly punta: number;
  readonly lado: number;
  readonly largo: number;
  /** Suma un brazo hacia la derecha. */
  readonly dobla?: true;
}

export function flecha(id: string, calle: Calle, { punta, lado, largo, dobla }: Flecha): Suelo[] {
  const [medioAsta, medioCabeza, cabeza] = [0.13, 0.55, 1.7];
  const cuello = punta - cabeza;
  const derecha: readonly EnLaCalle[] = [
    [punta, lado],
    [cuello, lado + medioCabeza],
    [cuello, lado + medioAsta],
    [punta - largo, lado + medioAsta],
    [punta - largo, lado - medioAsta],
    [cuello, lado - medioAsta],
    [cuello, lado - medioCabeza],
  ];
  const brazo = punta - largo * 0.62;
  const codo: readonly EnLaCalle[] = [
    [brazo - 0.15, lado],
    [brazo + 0.15, lado],
    [brazo + 0.15, lado + 0.55],
    [brazo + 0.75, lado + 0.55],
    [brazo, lado + 1.15],
    [brazo - 0.75, lado + 0.55],
    [brazo - 0.15, lado + 0.55],
  ];
  return figuras(id, calle, dobla ? [derecha, codo] : [derecha], [punta - largo, punta]);
}

/** De un bordillo al otro, en ese punto de la calle. */
export const atravesada = (calle: Calle, avance: number): readonly Punto[] => {
  const medio = calle.ancho / 2 - AL_BORDILLO;
  return [calle.en([avance, -medio]), calle.en([avance, medio])];
};

/** El recuadro amarillo donde no se puede parar, con sus dos diagonales. */
export function recuadro(
  id: string,
  centro: Punto,
  hacia: Punto,
  medio: readonly [number, number],
) {
  const punta = (a: number, b: number): Punto => ({
    x: centro.x + hacia.x * a * medio[0] - hacia.z * b * medio[1],
    z: centro.z + hacia.z * a * medio[0] + hacia.x * b * medio[1],
  });
  const [p, q, r, s] = [punta(-1, -1), punta(1, -1), punta(1, 1), punta(-1, 1)];
  const dibujo = gastada('pintura-amarilla', [p, q]);
  return [
    [p, q],
    [q, r],
    [r, s],
    [s, p],
    [p, r],
    [q, s],
  ].flatMap((linea, i) => franja(`${id}-${i + 1}`, linea, 0.15, { dibujo }));
}

interface Zigzag {
  /** Metros del comienzo de la calle a su primera punta: de ahí se devuelve. */
  readonly desde: number;
  readonly paso: number;
  readonly dientes: number;
  /** Metros a la derecha del eje, del lado del bordillo y del otro. */
  readonly afuera: number;
  readonly adentro: number;
}

/** El borde en zigzag de un paradero. */
export function zigzag(
  id: string,
  en: Recorrido['en'],
  { desde, paso, dientes, afuera, adentro }: Zigzag,
): Suelo[] {
  const puntas = Array.from({ length: dientes }, (_, i): readonly EnLaCalle[] => [
    [desde - i * paso, adentro],
    [desde - i * paso, afuera],
  ])
    .flat()
    .map(en);
  const dibujo = gastada('pintura-blanca', [en([desde, 0]), en([desde - paso * dientes, 0])]);
  return puntas
    .slice(1)
    .flatMap((b, i) => franja(`${id}-${i + 1}`, [puntas[i] ?? b, b], 0.14, { dibujo }));
}
