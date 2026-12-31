import {
  crearAzar,
  crearProyeccion,
  type Medida,
  type Modelo,
  type Objeto,
  type Pieza,
  type Via,
} from '@popatown/core';
import { ORIGEN } from '../origen.ts';
import { enLaAceraOriental } from '../suelo/carrera-11.ts';
import { arbol } from './arboleda.ts';
import { caja } from './formas.ts';

// Lo que hay en el andén ancho de la Casa de la Moneda y hacia el río, visto en fotos de Mapillary de kaxtillo (2016 y
// 2017): jardineras grises con palmas, postes de dos brazos, árboles bajos de copa aparasolada junto al muro del
// parqueadero y eucaliptos muy altos cerca del puente. Cuántos son y dónde queda cada uno es estimado.

const { aCoordenada } = crearProyeccion(ORIGEN);

const CEMENTO = 0x9a9893;
const TIERRA = 0x5b4a3a;
const VERDES = [0x4d6b2e, 0x3c5626] as const;
const JARDINERA = { largo: 2.6, alto: 0.5, fondo: 0.8 } as const;

/** Un penacho de hojas que se doblan hacia afuera. */
const penacho = (x: number, cuantas: number): Pieza[] => {
  const azar = crearAzar(1, 'penacho', String(x));
  return Array.from({ length: cuantas }, (_, i): Pieza => {
    const angulo = ((i + azar() * 0.5) / cuantas) * Math.PI * 2;
    const [u, w] = [Math.cos(angulo), Math.sin(angulo)];
    const [largo, alto] = [0.6 + azar() * 0.25, 1 + azar() * 0.5];
    const fila = (lejos: number, y: number, ancho: number): Medida[] =>
      [-ancho, ancho].map((lado) => [
        x + u * lejos - w * lado,
        JARDINERA.alto + y,
        w * lejos + u * lado,
      ]);
    return {
      forma: 'lamina',
      filas: [fila(0.04, 0, 0.04), fila(largo * 0.5, alto, 0.13), fila(largo, alto * 0.7, 0.01)],
      color: VERDES[i % 2] ?? VERDES[0],
    };
  });
};
const jardinera = (hojas: number): Pieza[] => {
  const { largo, alto, fondo } = JARDINERA;
  return [
    caja([0, alto / 2 - 0.15, 0], [largo, alto + 0.3, fondo], CEMENTO),
    caja([0, alto + 0.01, 0], [largo - 0.2, 0.02, fondo - 0.2], TIERRA),
    ...[-0.85, 0, 0.85].flatMap((x) => penacho(x, hojas)),
  ];
};

export const modelosDeLaCarrera11: Readonly<Record<string, Modelo>> = {
  'jardinera-de-palmas': {
    piezas: jardinera(9),
    lejos: [{ desde: 25, piezas: jardinera(4) }],
    solidos: [-0.9, 0, 0.9].map((x) => ({ en: [x, 0], radio: 0.42 })),
  },
  // Varios troncos y copa plana.
  'arbol-aparasolado': arbol({
    alto: 5.6,
    bolas: [
      [0, 0.84, 0, 0.2],
      [0.26, 0.78, 0.06, 0.2],
      [-0.25, 0.8, -0.04, 0.2],
      [0.03, 0.78, 0.24, 0.19],
      [-0.04, 0.8, -0.24, 0.18],
    ],
  }),
  // Tronco largo y pelado, con el follaje arriba.
  eucalipto: arbol({
    alto: 23,
    bolas: [
      [0, 0.9, 0, 0.12],
      [0.09, 0.78, 0.04, 0.13],
      [-0.09, 0.7, -0.05, 0.12],
      [0.04, 0.58, -0.07, 0.1],
    ],
  }),
};

/** Por `z`, metros del bordillo oriental. */
const EN_LA_ACERA: readonly (readonly [modelo: string, z: number, alMuro: number])[] = [
  ['farola-doble', -212, 0.75],
  ['farola-doble', -262, 0.75],
  ['farola-doble', -320, 0.75],
  ['farola-doble', -362, 0.75],
  ['jardinera-de-palmas', -241.5, 3.6],
  ['jardinera-de-palmas', -257.5, 2.9],
];
/** Metros desde el parque. */
const SUELTOS: readonly (readonly [modelo: string, x: number, z: number])[] = [
  ['arbol-aparasolado', -336.4, -357],
  ['arbol-aparasolado', -334.5, -362.4],
  ['arbol-aparasolado', -332.6, -367.8],
  ['arbol-del-separador', -324, -361],
  ['arbol-del-separador', -314, -357],
  ['arbol-ancho', -324, -384],
  ['eucalipto', -345, -407],
  ['eucalipto', -341, -416],
  ['eucalipto', -337.5, -427],
  ['eucalipto', -335, -436],
  ['eucalipto', -309.5, -431],
  ['eucalipto', -305, -441],
  ['eucalipto', -327, -458],
];

/** Hacia donde mira el muro de la Casa de la Moneda: los brazos de los postes quedan sobre la calle. */
const GIRO_DE_LA_ACERA = 69;

export const objetosDeLaCarrera11 = (vias: readonly Via[]): Objeto[] => {
  const en = enLaAceraOriental(vias);
  return [
    ...EN_LA_ACERA.map(([modelo, z, alMuro]) => {
      const [x, zReal] = en(z, alMuro);
      return { modelo, x, z: zReal, giro: GIRO_DE_LA_ACERA };
    }),
    ...SUELTOS.map(([modelo, x, z], i) => ({ modelo, x, z, giro: (i * 137) % 360 })),
  ].map(({ modelo, x, z, giro }, i) => ({
    id: `carrera-11-${modelo}-${i + 1}`,
    modelo,
    en: aCoordenada({ x, z }),
    giro,
  }));
};
