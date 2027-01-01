import { crearProyeccion, type Modelo, type Objeto, type Via } from '@popatown/core';
import { ORIGEN } from '../origen.ts';
import { enLaAceraOriental } from '../suelo/carrera-11.ts';
import { arbol } from './arboleda.ts';
import { modelosDeLaMoneda } from './casa-de-la-moneda.ts';

// Lo que hay en la carrera 11, de la Casa de la Moneda hacia el río. Su entrada y los postes van en otro archivo. Lo
// demás se vio en fotos de Mapillary de kaxtillo (2016 y 2017): árboles bajos de copa aparasolada junto al muro del
// parqueadero y eucaliptos muy altos cerca del puente. Cuántos son y dónde queda cada uno es estimado.

const { aCoordenada } = crearProyeccion(ORIGEN);

export const modelosDeLaCarrera11: Readonly<Record<string, Modelo>> = {
  ...modelosDeLaMoneda,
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
  // El segundo y el del fondo se ven en las fotos de 2026; los demás, en las de 2016.
  ['farola-de-arco', -224, 0.4],
  ['farola-de-arco', -252.5, 0.4],
  ['farola-de-arco', -286, 0.4],
  ['farola-de-arco', -320, 0.75],
  ['farola-de-arco', -362, 0.75],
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

/** Hacia la calle, desde la acera oriental: el arco de los postes queda sobre la calzada. */
const GIRO_DE_LA_ACERA = 291;
/** El centro de la puerta, sobre el muro, y hacia donde mira. */
const ENTRADA = { x: -382.55, z: -246.57, giro: 289 } as const;

export const objetosDeLaCarrera11 = (vias: readonly Via[]): Objeto[] => {
  const en = enLaAceraOriental(vias);
  return [
    ...EN_LA_ACERA.map(([modelo, z, alMuro]) => {
      const [x, zReal] = en(z, alMuro);
      return { modelo, x, z: zReal, giro: GIRO_DE_LA_ACERA };
    }),
    { modelo: 'entrada-de-la-moneda', ...ENTRADA },
    ...SUELTOS.map(([modelo, x, z], i) => ({ modelo, x, z, giro: (i * 137) % 360 })),
  ].map(({ modelo, x, z, giro }, i) => ({
    id: `carrera-11-${modelo}-${i + 1}`,
    modelo,
    en: aCoordenada({ x, z }),
    giro,
  }));
};
