import type { Detalle, Pieza } from '@popatown/core';
import { enElMapa } from './lotes-del-molino.ts';
import { plano, tabla } from './piezas.ts';
import type { Receta } from './receta.ts';

// Lo bajo junto a la glorieta de la calle 1. OpenStreetMap trae la planta y el uso de los dos: la gasolinera de la
// carrera 8 (techo, 2024) y el CAI de la policía (2018). La gasolinera se ve en un video propio desde la avenida
// (1-ene-2027): la marquesina se alargó de 6,5 a 10 m por la calle 1, con el centro y el fondo del mapa. Las medidas
// se sacaron de la perspectiva (±1,5 m). El CAI sigue sin foto: su forma y sus colores son estimados. Sin marca,
// precios ni escudos. El techo de al lado y las palmas están en `objetos/glorieta.ts`.

const BLANCO = 0xe9e7e0;
const PLACA = 0xa5a29a;
const VIDRIO = 0x3f474d;
const COLUMNA = 0xc9c8c4;
const SURTIDOR = 0x7d8488;
const CEMENTO = 0xb4b1a8;

/** Alto de la isla de los surtidores, que es lo único cerrado de la gasolinera. */
const ISLA = 0.2;
const MARQUESINA = { desde: 4.7, altura: 5.9 } as const;
const [AZUL, ROJO] = [0x25365f, 0xb02f3c];
/** El borde es azul arriba y rojo abajo, y el rojo gana ancho hacia un lado. */
const borde = (largo: number): readonly Detalle[] => {
  const alto = MARQUESINA.altura - MARQUESINA.desde;
  return [
    plano([0], MARQUESINA.desde, 0.03, tabla(largo, alto), AZUL),
    plano(
      [0],
      MARQUESINA.desde,
      0.05,
      [
        [-largo / 2, 0],
        [-largo / 2, alto * 0.25],
        [largo * 0.1, alto * 0.4],
        [largo * 0.25, alto * 0.75],
        [largo / 2, alto * 0.75],
        [largo / 2, 0],
      ],
      ROJO,
    ),
  ];
};

const columna = (x: number): Pieza => ({
  forma: 'caja',
  centro: [x, (MARQUESINA.desde - ISLA) / 2, -0.7],
  medidas: [0.35, MARQUESINA.desde - ISLA, 0.35],
  color: COLUMNA,
});
/** La franja roja que abraza cada columna a la altura de los surtidores. */
const abrazo = (x: number): Pieza => ({
  forma: 'caja',
  centro: [x, 2.1, -0.7],
  medidas: [0.5, 0.7, 0.5],
  color: ROJO,
});
const surtidor = (x: number): readonly Pieza[] => [
  { forma: 'caja', centro: [x, 0.8, -0.7], medidas: [0.9, 1.6, 0.5], color: SURTIDOR },
  { forma: 'caja', centro: [x, 1.2, -0.7], medidas: [0.6, 0.35, 0.56], color: VIDRIO },
  { forma: 'caja', centro: [x, 1.72, -0.7], medidas: [0.94, 0.24, 0.54], color: ROJO },
];
const surtidores: Detalle = {
  tipo: 'adorno',
  en: [0],
  base: ISLA,
  separacion: 0,
  piezas: [
    columna(-3.1),
    columna(3.1),
    abrazo(-3.1),
    abrazo(3.1),
    ...surtidor(-1.4),
    ...surtidor(1.4),
  ],
};

const gasolinera: Receta = {
  contorno: enElMapa([
    [-16.6, -441.1],
    [-15.2, -441.1],
    [-14.9, -433.3],
    [-16.3, -433.2],
  ]),
  altura: ISLA,
  fachada: {
    techo: 'plano',
    colores: { muro: CEMENTO, techo: CEMENTO },
    ciegos: ['norte', 'sur', 'oriente', 'occidente'],
    desgaste: 0,
    cuerpos: [
      {
        contorno: enElMapa([
          [-21.2, -441.4],
          [-11.2, -442],
          [-10.6, -432.5],
          [-20.6, -431.9],
        ]),
        ...MARQUESINA,
        techo: 'plano',
        colores: { muro: BLANCO, techo: PLACA },
        frentes: [
          { mira: 'norte', pisos: [], detalles: borde(10.1) },
          { mira: 'sur', pisos: [], detalles: borde(10.1) },
          { mira: 'oriente', pisos: [], detalles: borde(9.6) },
          { mira: 'occidente', pisos: [], detalles: borde(9.6) },
        ],
      },
    ],
    frentes: [{ mira: 'oriente', pisos: [], detalles: [surtidores] }],
  },
};

const ventanas = (en: readonly number[]): Detalle => plano(en, 1, 0.05, tabla(1.6, 1.2), VIDRIO);
const cai: Receta = {
  altura: 3.4,
  fachada: {
    techo: 'plano',
    colores: { muro: BLANCO, techo: PLACA },
    ciegos: ['norte', 'sur', 'oriente', 'occidente'],
    frentes: [
      {
        mira: 'norte',
        pisos: [],
        detalles: [plano([0], 0, 0.05, tabla(1.1, 2.2), VIDRIO), ventanas([-2.3, 2.3])],
      },
      { mira: 'oriente', pisos: [], detalles: [ventanas([-2.2, 2.2])] },
      { mira: 'occidente', pisos: [], detalles: [ventanas([-2.2, 2.2])] },
    ],
  },
};

export const glorieta: Readonly<Record<string, Receta>> = {
  'edificio-1088251082': gasolinera,
  'edificio-95173185': cai,
};
