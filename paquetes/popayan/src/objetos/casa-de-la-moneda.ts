import type { Medida, Modelo, Pieza } from '@popatown/core';
import { caja, torno, vara } from './formas.ts';

// La entrada de la Casa de la Moneda y los postes de la carrera 11, vistos en dos fotos propias de diciembre de 2026. Las
// medidas se sacaron por comparación, con ±15 %. Las palmas van en el mismo modelo que sus materas y no como árboles
// sueltos: así no suman llamadas de dibujo.

const CEMENTO = 0x8b867c;
const TIERRA = 0x4f4438;
const VERDES = [0x4a5d33, 0x3b4d2a, 0x5b6c38] as const;
const SECA = 0x8d7748;
const FUCSIA = 0xc2215f;

/** El pie de la matera se entierra: el andén va inclinado. */
const ENTERRADA = 0.4;
const matera = ([x, , z]: Medida, [largo, alto, fondo]: Medida): Pieza[] => [
  caja([x, (alto - ENTERRADA) / 2, z], [largo, alto + ENTERRADA, fondo], CEMENTO),
  caja([x, alto + 0.05, z], [largo + 0.12, 0.1, fondo + 0.12], CEMENTO),
  caja([x, alto + 0.11, z], [largo - 0.2, 0.03, fondo - 0.2], TIERRA),
];

interface Palma {
  readonly en: Medida;
  /** Metros hasta donde nacen las hojas. */
  readonly tronco: number;
  /** Metros que se corre arriba. */
  readonly ladea: number;
  readonly giro: number;
}

const HOJA = 2.3;
/**
 * Un punto del nervio de una hoja: sube, se dobla y cuelga. Las secas caen pegadas al tronco, y las que van hacia el
 * edificio cuelgan menos, para no atravesar la marquesina.
 */
const enElNervio = (angulo: number, seca: boolean, t: number): Medida => {
  const lejos = seca ? 0.75 * Math.sin(Math.min(t * 1.6, 1.4)) : HOJA * (t - 0.22 * t * t);
  const sube = seca ? -2 * t * t : 1.5 * t - (Math.sin(angulo) < -0.1 ? 1.5 : 2.6) * t * t;
  return [Math.cos(angulo) * lejos, sube, Math.sin(angulo) * lejos];
};
const sumar = (a: Medida, b: Medida): Medida => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

/** Hojuelas a los dos lados del nervio, que cuelgan más hacia la punta. */
function hoja(cima: Medida, angulo: number, seca: boolean, color: number, pares: number): Pieza[] {
  const lado: Medida = [-Math.sin(angulo), 0, Math.cos(angulo)];
  return Array.from({ length: pares }, (_, i) => {
    const [t, sigue] = [0.12 + (0.85 * i) / pares, 0.12 + (0.85 * (i + 1.25)) / pares];
    const [a, b] = [t, sigue].map((parte) => sumar(cima, enElNervio(angulo, seca, parte)));
    const punta = sumar(cima, enElNervio(angulo, seca, Math.min(sigue + 0.1, 1.05)));
    const ancho = (seca ? 0.22 : 0.56) * (1 - 0.45 * t);
    return [1, -1].flatMap((hacia): Pieza[] => {
      if (!a || !b) return [];
      const lejos: Medida = [lado[0] * ancho * hacia, -0.3 * ancho - 0.12, lado[2] * ancho * hacia];
      const cabo = sumar(punta, lejos);
      return [
        {
          forma: 'lamina',
          filas: [
            [a, b],
            [cabo, sumar(cabo, [0, -0.05, 0])],
          ],
          color,
        },
      ];
    });
  }).flat();
}

const HOJAS = 9;
const SECAS = 2;
const ANILLOS = 9;

function palma({ en: [x, y, z], tronco, ladea, giro }: Palma, cerca: boolean): Pieza[] {
  const cima: Medida = [x + ladea, y + tronco, z];
  const enElTronco = (parte: number): Medida => [x + ladea * parte * parte, y + tronco * parte, z];
  const lados = cerca ? 7 : 4;
  const hojas = Array.from({ length: cerca ? HOJAS : HOJAS - 3 }, (_, i) =>
    hoja(
      cima,
      giro + (i / (cerca ? HOJAS : HOJAS - 3)) * Math.PI * 2,
      false,
      VERDES[i % VERDES.length] ?? VERDES[0],
      cerca ? 7 : 3,
    ),
  );
  const secas = Array.from({ length: SECAS }, (_, i) =>
    hoja(sumar(cima, [0, -0.15, 0]), 0.5 + giro * 0.2 + i * 1.7, true, SECA, cerca ? 5 : 2),
  );
  return [
    {
      forma: 'tubo',
      puntos: [
        [[x, y, z], 0.17],
        [enElTronco(0.12), 0.125],
        [enElTronco(0.5), 0.11],
        [enElTronco(0.84), 0.09],
      ],
      lados,
      color: 0x776c61,
    },
    // La vaina verde de donde salen las hojas.
    {
      forma: 'tubo',
      puntos: [
        [enElTronco(0.84), 0.1],
        [enElTronco(0.9), 0.11],
        [cima, 0.05],
      ],
      lados,
      color: 0x7b9454,
    },
    ...(cerca
      ? Array.from({ length: ANILLOS }, (_, i): Pieza => {
          const [ax, ay, az] = enElTronco(0.14 + (0.68 * i) / ANILLOS);
          return torno(
            [ax, ay, az],
            [
              [0.128, 0],
              [0.128, 0.03],
            ],
            lados,
            0x574d45,
          );
        })
      : []),
    ...hojas.flat(),
    ...secas.flat(),
  ];
}

/** Una mata redonda con flores. */
const mata = ([x, y, z]: Medida, radio: number, cerca: boolean): Pieza[] => [
  torno(
    [x, y, z],
    [
      [radio * 0.8, 0],
      [radio, radio * 0.45],
      [radio * 0.6, radio * 0.95],
      [0, radio * 1.1],
    ],
    cerca ? 7 : 4,
    VERDES[1],
  ),
  ...(cerca ? [0, 1, 2, 3, 4] : []).map((i): Pieza => {
    const angulo = i * 2.4 + x;
    const [lejos, alto] = [radio * (0.55 + 0.1 * (i % 3)), radio * (1.05 - 0.13 * (i % 3))];
    const [fx, fz] = [x + Math.cos(angulo) * lejos, z + Math.sin(angulo) * lejos];
    return torno(
      [fx, y + alto, fz],
      [
        [0.05, 0],
        [0, 0.05],
      ],
      4,
      FUCSIA,
    );
  }),
];

/** Metros del muro al centro de las materas grandes: la gente entra por detrás de ellas. */
const AFUERA = 1.62;
const ALTO = 0.95;
const PALMAS: readonly Palma[] = [
  { en: [-2.6, ALTO, AFUERA + 0.2], tronco: 3.8, ladea: -0.25, giro: 0.2 },
  { en: [-1.35, ALTO, AFUERA + 0.15], tronco: 4.2, ladea: 0.1, giro: 1.1 },
  { en: [2.3, ALTO, AFUERA + 0.2], tronco: 4.1, ladea: 0.15, giro: 0.7 },
  { en: [3.6, ALTO, AFUERA + 0.15], tronco: 3.2, ladea: 0.35, giro: 2 },
];

const entrada = (cerca: boolean): Pieza[] => [
  ...matera([-1.95, 0, AFUERA], [2.6, ALTO, 1]),
  ...matera([2.95, 0, AFUERA], [2.4, ALTO, 1]),
  // Las altas y sin sembrar, contra el muro a los dos lados de la puerta.
  ...matera([-4.35, 0, 0.36], [1, 1.05, 0.6]),
  ...matera([4.35, 0, 0.36], [1, 1.05, 0.6]),
  ...PALMAS.flatMap((una) => palma(una, cerca)),
  ...[-2.95, -2, -0.95, 2.95].flatMap((x, i) =>
    mata([x, ALTO + 0.1, AFUERA - 0.08], 0.42 - 0.05 * (i % 2), cerca),
  ),
];

const TUBO = 0x868a8b;
const LAMPARA = 0x5f6466;
/** Una lámpara plana en la punta de un brazo. `z` es hacia la calle. */
const lampara = (y: number, z: number): Pieza => caja([0, y, z], [0.22, 0.09, 0.6], LAMPARA);
const DE_LA_CALLE = { alto: 9.35, sale: 2.3 };
const DEL_ANDEN = { alto: 7.2, sale: -1.75 };

const postes = (cerca: boolean): Pieza[] => {
  const lados = cerca ? 7 : 3;
  return [
    {
      forma: 'tubo',
      puntos: [
        [[0, -0.3, 0], 0.13],
        [[0, 8.3, 0], 0.07],
      ],
      lados,
      color: TUBO,
    },
    // El arco cruza el poste abajo, se abre hacia el andén y vuelve por encima hasta la calle.
    vara(
      [
        [0, 5.9, 0.42],
        [0, 6.5, 0.08],
        [0, 7.3, -0.16],
        [0, 8.2, -0.02],
        [0, 8.85, 0.5],
        [0, 9.2, 1.2],
        [0, DE_LA_CALLE.alto, DE_LA_CALLE.sale],
      ],
      0.05,
      TUBO,
      cerca ? 5 : 3,
    ),
    vara(
      [
        [0, 6.1, 0],
        [0, 7.05, -1.2],
        [0, DEL_ANDEN.alto, DEL_ANDEN.sale],
      ],
      0.04,
      TUBO,
      cerca ? 5 : 3,
    ),
    lampara(DE_LA_CALLE.alto, DE_LA_CALLE.sale + 0.2),
    lampara(DEL_ANDEN.alto, DEL_ANDEN.sale - 0.2),
  ];
};

export const modelosDeLaMoneda: Readonly<Record<string, Modelo>> = {
  'entrada-de-la-moneda': {
    piezas: entrada(true),
    lejos: [{ desde: 32, piezas: entrada(false) }],
    solidos: [
      ...[-2.75, -1.95, -1.15, 2.25, 2.95, 3.65].map((x) => ({
        en: [x, AFUERA] as const,
        radio: 0.55,
      })),
      ...[-4.35, 4.35].map((x) => ({ en: [x, 0.36] as const, radio: 0.5 })),
    ],
  },
  'farola-de-arco': {
    piezas: postes(true),
    lejos: [{ desde: 45, piezas: postes(false) }],
    solidos: [{ en: [0, 0], radio: 0.16 }],
    // El mismo blanco de las demás farolas de la calle. El alcance es estimado.
    focos: [DE_LA_CALLE, DEL_ANDEN].map(({ alto, sale }, i) => ({
      grupo: 'calle',
      en: [0, sale] as const,
      radio: i === 0 ? 22 : 15,
      fuerza: 0.6,
      lampara: { altura: alto - 0.05, radio: 0.15 },
    })),
  },
};
