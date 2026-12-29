import type { Detalle, Fachada } from '@popatown/core';
import type { Receta } from './receta.ts';

// Piezas de una casona de dos pisos. Las medidas que traen salen del costado occidental del parque, tomadas
// sobre una foto de alejo1595 (08-08-2016): error probable de 10 %. Los vuelos y los fondos son estimados.

export const PIEDRA = 0x8e8a8b;
const PORTON = 0x4a2a1c;
const MOLDURA = 0xf8f7f3;
/** Lo que se hunden puertas y ventanas en el muro. */
const FONDO = 0.3;

/** Altura del piso de los balcones en casi todas las casas. */
const PISO_DE_BALCON = 4.4;

/** Pasa de metros desde el extremo izquierdo, visto desde la calle, a metros desde el centro. */
export const desdeLaIzquierda = (largo: number, puestos: readonly number[]) =>
  puestos.map((puesto) => puesto - largo / 2);

export const parejos = (largo: number, cantidad: number) =>
  desdeLaIzquierda(
    largo,
    Array.from({ length: cantidad }, (_, i) => ((i + 0.5) * largo) / cantidad),
  );

/** El punto medio entre cada eje señalado y el que le sigue. */
export const entre = (ejes: readonly number[], indices: readonly number[]) =>
  indices.map((i) => ((ejes[i] ?? 0) + (ejes[i + 1] ?? 0)) / 2);

interface Balcon {
  readonly piso?: number;
  /** Ancho de la baranda. */
  readonly ancho?: number;
  /** El de la hoja de la puerta. */
  readonly color?: number;
  readonly mensula?: boolean;
  readonly barrotes?: number;
  /** Ancho del marco blanco con orejas. */
  readonly marco?: number;
  /** Con la puerta a ras del muro: ahorra triángulos donde se ve de lejos. */
  readonly plana?: boolean;
}

/** Puerta hundida y balcón de hierro sobre ménsula de yeso escalonada. */
export function balcones(
  en: readonly number[],
  {
    piso = PISO_DE_BALCON,
    ancho = 1.7,
    color,
    mensula = true,
    barrotes,
    marco,
    plana = false,
  }: Balcon = {},
): readonly Detalle[] {
  return [
    {
      tipo: 'vano',
      en,
      ancho: 1.05,
      base: piso,
      alto: 2.4,
      ...(!plana && { fondo: FONDO }),
      ...(marco !== undefined && { marco: { ancho: marco } }),
      ...(color !== undefined && { color }),
    },
    ...(marco === undefined ? [] : [orejas(en, piso + 2.4, 1.05, marco)]),
    {
      ...barandas(en, ancho, piso, 1, 0.5),
      mensula,
      ...(barrotes !== undefined && { cantidad: barrotes }),
    },
  ];
}

/** Baranda de hierro. Con `vuelo` es un balcón con su losa; sin él queda a ras, como en una galería. */
export const barandas = (
  en: readonly number[],
  ancho: number,
  base: number,
  alto: number,
  vuelo: number,
): Extract<Detalle, { tipo: 'baranda' }> => ({
  tipo: 'baranda',
  en,
  ancho,
  base,
  alto,
  material: 'hierro',
  vuelo,
});

/** Lo que el marco sobresale a los lados, arriba del vano. */
export const orejas = (
  en: readonly number[],
  base: number,
  ancho: number,
  marco: number,
): Detalle => ({
  tipo: 'relieve',
  en,
  ancho: ancho + marco * 2 + 0.25,
  base: base - 0.04,
  alto: marco + 0.06,
  vuelo: 0.11,
  color: MOLDURA,
});

export const puertas = (en: readonly number[], ancho = 1.2, color?: number) =>
  ventanas(en, 0, 2.7, ancho, color);

export function ventanas(
  en: readonly number[],
  base: number,
  alto: number,
  ancho = 1,
  color?: number,
): Detalle {
  return {
    tipo: 'vano',
    en,
    ancho,
    base,
    alto,
    fondo: FONDO,
    ...(color !== undefined && { color }),
  };
}

/** Barrotes a ras del muro, del alto de la ventana. */
export function rejas(en: readonly number[], base: number, alto: number, ancho = 1): Detalle {
  return { ...barandas(en, ancho, base, alto, 0), cantidad: 5 };
}

/** Escalón de piedra delante de una puerta. */
export function peldanos(en: readonly number[], ancho = 1.5): Detalle {
  return { tipo: 'relieve', en, ancho, base: 0, alto: 0.15, vuelo: 0.3, color: 0x8b857c };
}

/** Portada de piedra: dos pilastras, dintel y cornisa. `piso` es la altura de la grada que tiene delante. */
export function portada(en: number, piso = 0): readonly Detalle[] {
  const alto = 3.05;
  return [
    {
      tipo: 'vano',
      en: [en],
      ancho: 1.8,
      base: piso,
      alto,
      fondo: 0.35,
      marco: { ancho: 0.12, color: PIEDRA },
      color: PORTON,
    },
    {
      tipo: 'relieve',
      en: [en - 1.21, en + 1.21],
      ancho: 0.58,
      base: 0,
      alto: piso + alto,
      vuelo: 0.18,
      color: PIEDRA,
    },
    {
      tipo: 'relieve',
      en: [en],
      ancho: 3,
      base: piso + alto,
      alto: 0.4,
      vuelo: 0.2,
      color: PIEDRA,
    },
    {
      tipo: 'relieve',
      en: [en],
      ancho: 3.3,
      base: piso + alto + 0.4,
      alto: 0.15,
      vuelo: 0.38,
      color: PIEDRA,
    },
  ];
}

/** La moldura entre los dos pisos, a la altura de las ménsulas. */
export const franja = (base = 4.03, alto = 0.25, vuelo = 0.1): Detalle => ({
  tipo: 'relieve',
  base,
  alto,
  vuelo,
  color: MOLDURA,
});

/** Casa de muro liso y techo de teja. */
export function casona(
  altura: number,
  colores: NonNullable<Fachada['colores']>,
  frentes: Readonly<Partial<Record<Fachada['frentes'][number]['mira'], readonly Detalle[]>>>,
): Receta {
  const miras = ['norte', 'sur', 'oriente', 'occidente'] as const;
  return {
    altura,
    fachada: {
      techo: 'teja',
      colores: { carpinteria: 0x2a211d, piedra: MOLDURA, hierro: 0x1e1c1c, ...colores },
      frentes: miras.flatMap((mira) => {
        const detalles = frentes[mira];
        return detalles ? [{ mira, pisos: [], detalles }] : [];
      }),
    },
  };
}
