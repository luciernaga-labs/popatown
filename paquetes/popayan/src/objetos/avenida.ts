import { crearProyeccion, type Modelo, type Objeto, type Pieza, type Via } from '@popatown/core';
import { ORIGEN } from '../origen.ts';
import { enElSeparador } from '../suelo/avenida.ts';
import { arbol } from './arboleda.ts';
import { vara } from './formas.ts';

// Lo que hay en el separador de la calle 1 y en la isla de la glorieta. En fotos de Mapillary de 2016 y 2017
// (kaxtillo) se ven árboles muy grandes, matas y postes de luz de dos brazos. Cuántos son, dónde queda cada uno y sus
// medidas es estimado. En el centro de la isla OpenStreetMap pone un monumento, «El Paso» (2018), del que no se halló
// ninguna foto: no se dibuja y se deja su sitio libre.

const { aCoordenada } = crearProyeccion(ORIGEN);

const TUBO = 0x8f9293;
const LAMPARA = 0xd9dcda;
const ALTO = 9;
const BRAZO = 1.9;

const brazos = (lados: number): Pieza[] =>
  [-1, 1].flatMap((lado): Pieza[] => [
    vara(
      [
        [0, ALTO - 0.6, 0],
        [0, ALTO, lado * 0.6],
        [0, ALTO + 0.15, lado * BRAZO],
      ],
      0.045,
      TUBO,
      lados,
    ),
    {
      forma: 'caja',
      centro: [0, ALTO + 0.12, lado * (BRAZO + 0.25)],
      medidas: [0.24, 0.12, 0.62],
      color: LAMPARA,
    },
  ]);
const poste = (lados: number): Pieza => ({
  forma: 'tubo',
  puntos: [
    [[0, 0, 0], 0.11],
    [[0, ALTO - 0.5, 0], 0.065],
  ],
  lados,
  color: TUBO,
});

export const modelosDeLaAvenida: Readonly<Record<string, Modelo>> = {
  // Copa ancha que arranca alta: por debajo pasan los buses.
  'arbol-del-separador': arbol({
    alto: 11,
    bolas: [
      [0.02, 0.84, 0, 0.2],
      [0.25, 0.7, 0.06, 0.2],
      [-0.23, 0.68, 0.08, 0.21],
      [-0.01, 0.66, -0.22, 0.2],
    ],
  }),
  'mata-del-separador': arbol(
    {
      alto: 1.3,
      bolas: [
        [0, 0.5, 0, 0.45],
        [0.6, 0.35, 0.1, 0.36],
      ],
    },
    false,
  ),
  'farola-doble': {
    piezas: [poste(7), ...brazos(5)],
    lejos: [{ desde: 45, piezas: [poste(3), ...brazos(3)] }],
    solidos: [{ en: [0, 0], radio: 0.15 }],
    // Blanca y con este alcance, como la farola del parque: es estimado.
    focos: [-1, 1].map((lado) => ({
      grupo: 'calle',
      en: [0, lado * (BRAZO + 0.25)] as const,
      radio: 24,
      fuerza: 0.6,
      lampara: { altura: ALTO + 0.06, radio: 0.16 },
    })),
  },
};

/** Por x, a lo largo del separador. */
const ARBOLES: readonly number[] = [-10, -36, -62, -132, -157, -183, -208, -234, -258];
const MATAS: readonly number[] = [1, -23, -50, -73, -127, -145, -196, -246, -271];
const FAROLAS = [-17, -56, -139, -171, -221, -265];

/** Hacia dónde mira la avenida, para que cada brazo quede sobre una calzada. */
const GIRO_DE_LA_AVENIDA = 352;

/** En metros desde el parque. */
const EN_LA_ISLA: readonly (readonly [modelo: string, x: number, z: number])[] = [
  ['arbol-del-separador', 42.5, -446],
  ['arbol-del-separador', 57, -433.5],
  ['arbol-del-separador', 44, -431.5],
  ['mata-del-separador', 55, -446.5],
  ['mata-del-separador', 40, -438],
  ['mata-del-separador', 50, -430],
];

const giroDe = (i: number) => (i * 137) % 360;

export const objetosDeLaAvenida = (vias: readonly Via[]): Objeto[] => [
  ...ARBOLES.map((x, i) => ({
    id: `arbol-de-la-avenida-${i + 1}`,
    modelo: 'arbol-del-separador',
    en: enElSeparador(vias, x),
    giro: giroDe(i),
  })),
  ...MATAS.map((x, i) => ({
    id: `mata-de-la-avenida-${i + 1}`,
    modelo: 'mata-del-separador',
    en: enElSeparador(vias, x),
    giro: giroDe(i),
  })),
  ...FAROLAS.map((x, i) => ({
    id: `farola-de-la-avenida-${i + 1}`,
    modelo: 'farola-doble',
    en: enElSeparador(vias, x),
    giro: GIRO_DE_LA_AVENIDA,
  })),
  ...EN_LA_ISLA.map(([modelo, x, z], i) => ({
    id: `isla-de-la-glorieta-${i + 1}`,
    modelo,
    en: aCoordenada({ x, z }),
    giro: giroDe(i),
  })),
];
