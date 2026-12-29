import type { Detalle } from '@popatown/core';

// Los locales de hoy, confirmados el 29-12-2026. Va el nombre con una letra corriente y su color, sin logos.
// De Bancolombia no se ha visto el letrero de hoy: el año de su foto va en él.

type Letrero = Extract<Detalle, { tipo: 'letrero' }>;
const letrero = (
  texto: string,
  color: number,
  en: number,
  { base, alto, ancho }: Pick<Letrero, 'base' | 'alto' | 'ancho'>,
): Letrero => ({ tipo: 'letrero', texto, color, en: [en], base, alto, ancho });

/** Dorado, visto en el sitio el 29-12-2026: en 2016 era rojo. */
const DORADO_VALDEZ = 0x7a6838;
/** En dos renglones. Medidas de la foto de alejo1595 (06-08-2016), con ±0,3 m. */
export const juanValdez = (en: number): readonly Detalle[] => [
  letrero('Juan Valdez', DORADO_VALDEZ, en, { base: 3.2, alto: 0.2, ancho: 1.6 }),
  letrero('Café', DORADO_VALDEZ, en, { base: 2.88, alto: 0.2, ancho: 1.6 }),
];

/** Junto a la portada: puesto de fotos de kaxtillo (2015) y color de una foto de prensa (01-12-2026). */
export const letreroDelBancoDeBogota = (en: number): Detalle =>
  letrero('Banco de Bogotá', 0x4a3d3d, en, { base: 3.55, alto: 0.24, ancho: 2.7 });

/** Letras oscuras en el centro del antepecho, en la foto de Car710 (2009). Tamaño estimado. */
export const letreroDeBancolombia = (en: number): Detalle =>
  letrero('Bancolombia', 0x2c2a29, en, { base: 8.25, alto: 0.48, ancho: 4.5 });

/** Sobre el muro, en la foto de DavidSMSilva (2025), donde se ve una parte. Medidas a ojo, con ±0,3 m. */
export const letreroDeDavivienda = (en: number): Detalle =>
  letrero('Davivienda', 0x2e2a2a, en, { base: 2.1, alto: 0.2, ancho: 2 });

const PLACA = { base: 3.65, alto: 0.6, vuelo: 0.06 };
const CAFE = 0x3a302a;
/** Placa sobre un arco, en la foto de Hernan Vanegas (29-07-2022). Medidas a ojo, con ±0,3 m. */
export const placaDeSudameris = (en: number): readonly Detalle[] => [
  // Sobra a la derecha: ahí va el logo, que no se copia.
  { tipo: 'relieve', en: [en + 0.3], ancho: 3.4, ...PLACA, color: 0xfcfcfa },
  ...['SUDAMERIS', 'BANCO GNB'].map((texto, i) => ({
    ...letrero(texto, CAFE, en, { base: PLACA.base + 0.09 + i * 0.25, alto: 0.17, ancho: 1.6 }),
    separacion: PLACA.vuelo,
  })),
];
