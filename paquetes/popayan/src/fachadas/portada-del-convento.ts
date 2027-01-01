import type { Detalle, Edificio, Pieza } from '@popatown/core';
import { AZUL_NOCHE, BLANCO, PORTADA } from './convento-planta.ts';
import { adorno, cuadro, type Linea, moldura, placa } from './molduras.ts';
import { relieve } from './piezas.ts';
import type { Receta } from './receta.ts';
import { rectangulo } from './san-francisco-planta.ts';

// Lo que hay por la calle 4 antes de la reja del hotel, visto en un video de Alejandro (31-12-2026): un muro pintado
// y una portada blanca de un piso. El orden de las cosas es visto; las medidas son estimadas (±0,5 m).

const LARGO = PORTADA.occidente - PORTADA.oriente;
const ALTO = 4.4;
const PIE_DE_LA_CORNISA = 3.65;
const ADENTRO = 0x5c625f;
const PILASTRAS = [-3.5, -0.5, 1.9, 4.45];
/** La reja labrada del jardín y la puerta de barrotes de la rampa: centro y ancho. */
const [REJA, PUERTA] = [
  [-2, 2.5],
  [3.18, 2.05],
] as const;

const barra = (x: number, y: number, ancho: number, alto: number): Pieza => ({
  forma: 'lamina',
  filas: [y, y + alto].map((altura) => [
    [x - ancho / 2, altura, 0],
    [x + ancho / 2, altura, 0],
  ]),
  color: AZUL_NOCHE,
});
const barrotes = (ancho: number, cuantos: number, travesanos: readonly number[]): Pieza[] => [
  ...Array.from({ length: cuantos }, (_, i) =>
    barra((i / (cuantos - 1) - 0.5) * (ancho - 0.06), 0.06, 0.035, PIE_DE_LA_CORNISA - 0.1),
  ),
  ...travesanos.map((y) => barra(0, y, ancho, 0.06)),
];
const hierro = (en: number, piezas: readonly Pieza[]): Detalle => ({
  tipo: 'adorno',
  en: [en],
  base: 0,
  separacion: -0.12,
  piezas,
});
const rombo: Linea = [
  [-0.13, 0],
  [0, 0.2],
  [0.13, 0],
  [0, -0.2],
];

const frente: readonly Detalle[] = [
  ...[REJA, PUERTA].map(
    ([en, ancho]): Detalle => ({
      tipo: 'vano',
      en: [en],
      ancho,
      base: 0.05,
      alto: PIE_DE_LA_CORNISA - 0.05,
      fondo: 0.5,
      color: ADENTRO,
    }),
  ),
  hierro(REJA[0], barrotes(REJA[1], 11, [0.1, 1.25, 1.4, 2.6, 2.75])),
  hierro(PUERTA[0], barrotes(PUERTA[1], 10, [0.1, 1.9, 3.4])),
  // Los rollos de la reja labrada.
  placa(
    [-0.94, -0.47, 0, 0.47, 0.94].map((x) => REJA[0] + x),
    2,
    rombo,
    -0.11,
    AZUL_NOCHE,
  ),
  relieve(PILASTRAS, 0.42, 0, PIE_DE_LA_CORNISA, 0.12, BLANCO),
  relieve(PILASTRAS, 0.54, PIE_DE_LA_CORNISA - 0.24, 0.24, 0.18, BLANCO),
  adorno([0], 0, [
    moldura(
      [
        [-LARGO / 2, 0, 0],
        [LARGO / 2, 0, 0],
      ],
      [
        [0, PIE_DE_LA_CORNISA],
        [0.16, PIE_DE_LA_CORNISA],
        [0.2, 3.95],
        [0.42, 4.15],
        [0.42, ALTO],
        [0, ALTO],
      ],
      BLANCO,
    ),
  ]),
];

// --- El muro pintado ---

const ID_DE_LA_PORTADA = 'calle-4-portada-del-hotel';
const ID_DEL_MURO = 'calle-4-muro-pintado';
/** El video empieza con el muro ya andando: hasta dónde llega por el occidente es estimado. */
export const LARGO_DEL_MURO = 24;
const ALTO_DEL_MURO = 4;
const [FUCSIA, ROSA, HUESO, NARANJA, NOCHE, SALMON] = [
  0x9c3a68, 0xd592b0, 0xe9e0cd, 0xcf9a45, 0x2d3546, 0xc27c5c,
] as const;

/** Una mancha de borde suave: `giro` la cambia de forma, para que no haya dos iguales. */
const mancha = (ancho: number, alto: number, giro: number): Linea =>
  Array.from({ length: 18 }, (_, i) => {
    const angulo = (-i / 18) * Math.PI * 2;
    const lejos = 0.8 + 0.2 * Math.sin(angulo * 3 + giro);
    return [(Math.cos(angulo) * lejos * ancho) / 2, (Math.sin(angulo) * lejos * alto) / 2] as const;
  });
/**
 * Solo colores: el mural de verdad es de su autor y no se copia. Cada mancha lleva centro, altura, ancho, alto, capa y
 * color. Las de una misma capa no se tocan.
 */
const MANCHAS = [
  [-10.4, 1.7, 2.8, 2.6, 1, NARANJA],
  [-7.2, 2.3, 3.2, 3, 1, HUESO],
  [-3.6, 1.8, 3.4, 3, 1, ROSA],
  [0, 2.2, 3.2, 3.2, 1, HUESO],
  [3.4, 1.9, 3, 3.1, 1, ROSA],
  [6.7, 2.2, 3, 3, 1, SALMON],
  [10.3, 2, 3, 3.6, 1, NARANJA],
  [-8.7, 2.9, 2.2, 1.4, 2, NOCHE],
  [-5.4, 1.3, 1.9, 1.7, 2, FUCSIA],
  [-1.8, 2.8, 2, 1.5, 2, NOCHE],
  [1.6, 1.1, 2.1, 1.4, 2, NARANJA],
  [5.1, 2.8, 1.9, 1.6, 2, HUESO],
  [8.5, 1.3, 1.8, 1.8, 2, FUCSIA],
  [-6.9, 2.4, 1.1, 0.8, 2, ROSA],
  [0.4, 2.8, 1.1, 0.9, 2, FUCSIA],
  [3.2, 1.6, 0.9, 1.4, 2, NOCHE],
  [6.9, 2.5, 0.9, 0.7, 2, NOCHE],
] as const;

/** Lo que hay detrás de la reja no se alcanza a ver: el fondo es estimado. */
const portada: Edificio = {
  id: ID_DE_LA_PORTADA,
  contorno: rectangulo([PORTADA.sur, PORTADA.norte], [PORTADA.oriente, PORTADA.occidente]),
};
const muroPintado: Edificio = {
  id: ID_DEL_MURO,
  contorno: rectangulo(
    [PORTADA.sur + 0.05, PORTADA.sur + 0.4],
    [PORTADA.occidente + 0.05, PORTADA.occidente + 0.05 + LARGO_DEL_MURO],
  ),
};

export const antesDeLaReja: readonly Edificio[] = [portada, muroPintado];

/**
 * Lo que el mapa saca sobre el andén. No se dibuja: solo cuenta al enderezar la calzada de esa cuadra, que sin esto se
 * corre y deja un diente en el bordillo.
 */
export const puntaDelMapa: Edificio = {
  id: 'calle-4-punta-del-mapa',
  contorno: rectangulo([-3.65, PORTADA.norte], [PORTADA.oriente, PORTADA.occidente]),
};

export const recetasDeAntesDeLaReja: Readonly<Record<string, Receta>> = {
  [ID_DE_LA_PORTADA]: {
    altura: ALTO,
    fachada: {
      techo: 'plano',
      colores: { muro: BLANCO, techo: 0x9a968c },
      ciegos: ['norte', 'oriente', 'occidente'],
      frentes: [{ mira: 'sur', pisos: [], detalles: frente }],
    },
  },
  [ID_DEL_MURO]: {
    altura: ALTO_DEL_MURO,
    fachada: {
      techo: 'plano',
      colores: { muro: 0xb9b0a2, techo: 0x7f5a48 },
      ciegos: ['norte', 'oriente', 'occidente'],
      frentes: [
        {
          mira: 'sur',
          pisos: [],
          detalles: [
            placa([0], 0.22, cuadro(LARGO_DEL_MURO - 0.1, ALTO_DEL_MURO - 0.62), 0.01, FUCSIA),
            ...MANCHAS.map(([en, base, ancho, alto, capa, color], i) =>
              placa([en], base, mancha(ancho, alto, i * 1.7), 0.01 + capa * 0.02, color),
            ),
            // Arriba queda el ladrillo a la vista, y en la punta un machón.
            relieve([0], LARGO_DEL_MURO - 0.05, ALTO_DEL_MURO - 0.36, 0.34, 0.03, 0x8a5a45),
            relieve([LARGO_DEL_MURO / 2 - 0.3], 0.5, 2.9, 1.1, 0.09, 0x8a5a45),
          ],
        },
      ],
    },
  },
};
