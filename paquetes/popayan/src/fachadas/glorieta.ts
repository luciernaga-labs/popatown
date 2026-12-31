import type { Detalle, Pieza } from '@popatown/core';
import { enElMapa } from './lotes-del-molino.ts';
import { plano, tabla } from './piezas.ts';
import type { Receta } from './receta.ts';

// Lo bajo junto a la glorieta de la calle 1. OpenStreetMap trae la planta y el uso de los dos: la gasolinera de la
// carrera 8 (techo, 2024) y el CAI de la policía (2018). No hay fotos: la forma, las alturas y los colores son
// estimados, sobre lo más común en cada uno. Sin marca, precios ni escudos.

const BLANCO = 0xe9e7e0;
const PLACA = 0xa5a29a;
const VIDRIO = 0x3f474d;
const COLUMNA = 0xc9c8c4;
const SURTIDOR = 0x7d8488;
const CEMENTO = 0xb4b1a8;

/** Alto de la isla de los surtidores, que es lo único cerrado de la gasolinera. */
const ISLA = 0.2;
const MARQUESINA = { desde: 4.7, altura: 5.4 } as const;

const columna = (x: number): Pieza => ({
  forma: 'caja',
  centro: [x, (MARQUESINA.desde - ISLA) / 2, -0.7],
  medidas: [0.35, MARQUESINA.desde - ISLA, 0.35],
  color: COLUMNA,
});
const surtidor = (x: number): readonly Pieza[] => [
  { forma: 'caja', centro: [x, 0.8, -0.7], medidas: [0.9, 1.6, 0.5], color: SURTIDOR },
  { forma: 'caja', centro: [x, 1.2, -0.7], medidas: [0.6, 0.35, 0.56], color: VIDRIO },
];
const surtidores: Detalle = {
  tipo: 'adorno',
  en: [0],
  base: ISLA,
  separacion: 0,
  piezas: [columna(-3.1), columna(3.1), ...surtidor(-1.4), ...surtidor(1.4)],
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
          [-19.4, -441.5],
          [-13, -441.9],
          [-12.4, -432.4],
          [-18.9, -432.1],
        ]),
        ...MARQUESINA,
        techo: 'plano',
        colores: { muro: BLANCO, techo: PLACA },
        frentes: [],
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
