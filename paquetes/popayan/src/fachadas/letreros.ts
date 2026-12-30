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
const DORADO = 0x978a68;
/** Lo que sobresale una placa. */
const SALIENTE = 0.06;
/** Una placa y, delante, un letrero por renglón. */
const placa = (
  en: number,
  medidas: { base: number; alto: number; ancho: number; color: number },
  letras: readonly Letrero[],
): readonly Detalle[] => [
  { tipo: 'relieve', en: [en], vuelo: SALIENTE, ...medidas },
  ...letras.map((una) => ({ ...una, separacion: SALIENTE })),
];

// Los de la carrera 7 se midieron en las fotos de Alejandro (29-12-2026) contra las puertas, con ±0,2 m.

export const juanValdez = (en: number): readonly Detalle[] =>
  placa(en, { base: 2.5, alto: 0.7, ancho: 1.7, color: 0xfcfcfa }, [
    letrero('Juan Valdez', DORADO, en, { base: 2.88, alto: 0.21, ancho: 1.45 }),
    letrero('Café', DORADO, en, { base: 2.58, alto: 0.21, ancho: 0.8 }),
  ]);

/** Sobre el muro, junto a la puerta, sin el símbolo que lleva encima. */
export const camaraDeComercio = (en: number): readonly Detalle[] => [
  letrero('CÁMARA DE COMERCIO DEL', DORADO, en, { base: 2.16, alto: 0.06, ancho: 0.95 }),
  letrero('CAUCA', DORADO, en, { base: 1.94, alto: 0.16, ancho: 0.95 }),
];

/** Cinco renglones junto a la puerta. En la foto el farol tapa una parte. */
export const bancoUnion = (en: number): readonly Detalle[] => [
  letrero('BANCO', DORADO, en, { base: 2.52, alto: 0.13, ancho: 0.8 }),
  letrero('UNIÓN', DORADO, en, { base: 2.24, alto: 0.18, ancho: 0.85 }),
  letrero('Agente de', DORADO, en, { base: 2.02, alto: 0.07, ancho: 0.45 }),
  letrero('Western', DORADO, en, { base: 1.84, alto: 0.11, ancho: 0.6 }),
  letrero('Union', DORADO, en, { base: 1.67, alto: 0.11, ancho: 0.6 }),
];

/** Placa ancha sobre la puerta. Las letras van corridas a la derecha: a la izquierda va el logo. */
export const acertemos = (en: number): readonly Detalle[] =>
  placa(en, { base: 2.78, alto: 0.85, ancho: 3, color: 0xe3e3e0 }, [
    letrero('ACERTEMOS', DORADO, en + 0.25, { base: 3.05, alto: 0.3, ancho: 2.2 }),
  ]);

/** Junto a la portada: puesto de fotos de kaxtillo (2015) y color de una foto de prensa (01-12-2026). */
export const letreroDelBancoDeBogota = (en: number): Detalle =>
  letrero('Banco de Bogotá', 0x4a3d3d, en, { base: 3.55, alto: 0.24, ancho: 2.7 });

/** Letras oscuras en el centro del antepecho, en la foto de Car710 (2009). Tamaño estimado. */
export const letreroDeBancolombia = (en: number): Detalle =>
  letrero('Bancolombia', 0x2c2a29, en, { base: 8.25, alto: 0.48, ancho: 4.5 });

/** Sobre el muro, en la foto de DavidSMSilva (2025), donde se ve una parte. Medidas a ojo, con ±0,3 m. */
export const letreroDeDavivienda = (en: number): Detalle =>
  letrero('Davivienda', 0x2e2a2a, en, { base: 2.1, alto: 0.2, ancho: 2 });

const CAFE = 0x3a302a;
/** Placa sobre un arco, en la foto de Hernan Vanegas (29-07-2022). Medidas a ojo, con ±0,3 m. */
export const placaDeSudameris = (en: number): readonly Detalle[] =>
  // Sobra a la derecha: ahí va el logo, que no se copia.
  placa(
    en + 0.3,
    { base: 3.65, alto: 0.6, ancho: 3.4, color: 0xfcfcfa },
    ['SUDAMERIS', 'BANCO GNB'].map((texto, i) =>
      letrero(texto, CAFE, en, { base: 3.74 + i * 0.25, alto: 0.17, ancho: 1.6 }),
    ),
  );

// Los de la calle 4 se leyeron en dos fotos propias del 29-12-2026: los de La Cosecha y Cosechas en la 03, y
// Dulce Fragancia, DHL y la Cámara de Comercio en la 19. Puesto y tamaño a ojo, con ±0,4 m.

export const dulceFragancia = (en: number): readonly Detalle[] => [
  letrero('Dulce', 0x4a4a34, en, { base: 3.02, alto: 0.3, ancho: 0.95 }),
  letrero('FRAGANCIA', 0x4a4a34, en, { base: 2.8, alto: 0.12, ancho: 0.8 }),
];

export const dhl = (en: number): Detalle =>
  letrero('DHL', 0x8d7b55, en, { base: 2.85, alto: 0.34, ancho: 0.95 });

export const laCosechaParrillada = (en: number): readonly Detalle[] => [
  letrero('La Cosecha', 0x35352f, en, { base: 3.42, alto: 0.24, ancho: 1.3 }),
  letrero('Parrillada', 0x35352f, en, { base: 3.16, alto: 0.24, ancho: 1.3 }),
  letrero('RESTAURANTE', 0x35352f, en, { base: 3, alto: 0.1, ancho: 1 }),
];

/** En la carrera 8, junto a La Cosecha. Se lee en la misma foto; el puesto es estimado. */
export const cosechas = (en: number): readonly Detalle[] =>
  placa(en, { base: 2.8, alto: 0.6, ancho: 1.7, color: 0x4a382f }, [
    letrero('Cosechas', 0x9a8878, en, { base: 2.97, alto: 0.24, ancho: 1.2 }),
  ]);
