import type { Modelo, Objeto, Pieza } from '@popatown/core';
import { enElMapa } from '../fachadas/lotes-del-molino.ts';
import {
  aMetrosDelLote,
  ENTRADAS,
  type EnElLote,
  HACIA_LA_CARRERA_5,
  LOTE,
} from '../suelo/parqueadero-anarkos.ts';
import { enLinea } from './en-linea.ts';
import { caja } from './formas.ts';

// La cerca, la caseta y las luces del parqueadero del Anarkos. OpenStreetMap solo dice que tiene reja en las dos entradas y que
// se paga en efectivo: cómo se ven es estimado.

const TRAMO = 4.8;
const ALTO = 2.2;
const CONCRETO = 0xb9b5ab;
const ALAMBRE = 0x8b9092;

/** Un murito con postes y alambre. */
const cerca = (alambres: number): Pieza[] => [
  caja([0, 0.3, 0], [TRAMO, 0.6, 0.15], CONCRETO),
  ...[-TRAMO / 4, TRAMO / 4].map((x) => caja([x, ALTO / 2, 0], [0.09, ALTO, 0.09], CONCRETO)),
  ...Array.from({ length: alambres }, (_, i) =>
    caja([0, ALTO - 0.05 - (i * 1.4) / alambres, 0], [TRAMO, 0.025, 0.025], ALAMBRE),
  ),
];

/** El frente, con la ventana, mira a la entrada. */
const caseta: Pieza[] = [
  caja([0, 1.25, 0], [2, 2.5, 2], 0xf1eee6),
  caja([0, 1.6, 0.98], [1.4, 0.9, 0.08], 0x3f4a50),
  caja([0, 1.1, 1.08], [1.5, 0.05, 0.3], 0x8a8d8f),
  caja([0, 2.56, 0.1], [2.5, 0.12, 2.6], 0x6f7477),
];

export const modelosDelParqueadero: Readonly<Record<string, Modelo>> = {
  'cerca-de-alambre': {
    piezas: cerca(5),
    lejos: [{ desde: 45, piezas: cerca(2) }],
    solidos: Array.from({ length: 8 }, (_, i) => ({
      en: [((i + 0.5) / 8 - 0.5) * TRAMO, 0] as const,
      radio: 0.32,
    })),
  },
  'caseta-de-parqueadero': { piezas: caseta, solidos: [{ en: [0, 0], radio: 1.15 }] },
};

const { noroccidente, nororiente, suroriente, suroccidente } = LOTE;
/** El punto del borde, entre dos esquinas, que queda a esos metros de la carrera 6. */
const enElBorde = (a: EnElLote, b: EnElLote, alOriente: number): EnElLote => [
  alOriente,
  a[1] + ((b[1] - a[1]) * (alOriente - a[0])) / (b[0] - a[0]),
];
const porLa6 = (lado: number) =>
  enElBorde(noroccidente, nororiente, ENTRADAS.calle6 + lado * ENTRADAS.media);
const porLa7 = (lado: number) =>
  enElBorde(suroccidente, suroriente, ENTRADAS.calle7 + lado * ENTRADAS.media);

const cercar = (id: string, puntas: readonly EnElLote[]) =>
  enLinea(
    { id: `cerca-del-anarkos-${id}`, modelo: 'cerca-de-alambre', tramo: TRAMO },
    puntas.map(aMetrosDelLote),
  );

const poner = (id: string, modelo: string, en: EnElLote, giro: number): Objeto[] =>
  enElMapa([aMetrosDelLote(en)]).map((sitio) => ({ id, modelo, en: sitio, giro }));

/** En los corredores de los extremos, donde no estorban a los carros. */
const LUCES: readonly EnElLote[] = [
  [30, 12.8],
  [68, 12.8],
  [30, 75.5],
  [68, 75.5],
];

export const objetosDelParqueadero: readonly Objeto[] = [
  ...cercar('occidente', [porLa6(-1), noroccidente, suroccidente, porLa7(-1)]),
  ...cercar('oriente', [porLa6(1), nororiente, suroriente, porLa7(1)]),
  ...poner('caseta-del-anarkos', 'caseta-de-parqueadero', [54, 6.5], HACIA_LA_CARRERA_5),
  ...LUCES.flatMap((en, i) =>
    poner(`luz-del-anarkos-${i + 1}`, 'farola-de-arco', en, HACIA_LA_CARRERA_5),
  ),
];
