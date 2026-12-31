import type { Coordenada } from '@popatown/core';
import { enElMapa } from './lotes-del-molino.ts';

// Medidas del Edificio Edgar Negret que usan la fachada, la terraza y lo que hay alrededor. El contorno y el sitio de la
// escultura son de OpenStreetMap; las alturas y los puestos se calcularon sobre la foto de DavidSMSilva (30-05-2022), con
// ±0,5 m en alto y ±1 m a lo largo. Lo que da a la carrera 7 se miró en fotos de Mapillary de kaxtillo (29-07-2016).

type Metros = readonly [x: number, z: number];

/** Metros desde la esquina suroccidental de la torre: a lo largo del frente sur y hacia el norte. */
export const enLaTorre = (alOriente: number, haciaElNorte: number): Metros => [
  71.5 + 0.921 * alOriente - 0.39 * haciaElNorte,
  -350.4 - 0.39 * alOriente - 0.921 * haciaElNorte,
];
export const enElNegret = (alOriente: number, haciaElNorte: number): Coordenada => {
  const [en] = enElMapa([enLaTorre(alOriente, haciaElNorte)]);
  if (!en) throw new Error('Falta un punto del Negret.');
  return en;
};
/** Hacia dónde miran los costados de la torre, en grados. */
export const RUMBO = { sur: 157, occidente: 247, norte: 337, oriente: 67 } as const;

/** Metros sobre el parque del piso de la terraza. Desde aquí se cuentan las alturas del edificio. */
export const PISO_DE_LA_TERRAZA = -2.65;

/** La torre sigue 5,5 m más allá de donde el mapa pega el ala oriental: en la foto asoma por encima de ella. */
export const LARGO = 44;
export const FONDO = 19.47;
/** Donde termina la base de dos pisos y empieza la torre, que por la esquina vuela sobre el andén. */
export const BASE = 9.4;
export const TORRE = 24;
/** Metros que la base le quita a la esquina suroccidental, por el sur y por el occidente. */
const OCHAVE = [3, 2.2] as const;

const AL_ORIENTE_Y_NORTE: readonly Metros[] = [
  [106.9, -365.4],
  [123.2, -358.6],
  [130.1, -375.4],
  [126.6, -376.8],
  [130.9, -387.1],
  [101.5, -399.3],
  [88.2, -394.7],
  [86.3, -394],
  [88.2, -388.4],
];
const AL_SUR = enLaTorre(OCHAVE[0], 0);
const AL_OCCIDENTE = enLaTorre(0, OCHAVE[1]);
/** Donde la base de dos pisos se encuentra con los cuerpos bajos del norte. */
export const FIN_DE_LO_BAJO = 30.2;
/** Un punto del muro norte de la torre, entre el cuerpo bajo y el anexo de la portería. */
const ENTRE_BAJOS = enLaTorre(11.7, FONDO);

export const CONTORNO: readonly Metros[] = [
  AL_SUR,
  ...AL_ORIENTE_Y_NORTE,
  [74.7, -383.7],
  [68.4, -387.8],
  [62, -385.1],
  [68.3, -370.2],
  enLaTorre(0, FONDO),
  AL_OCCIDENTE,
];
export const CONTORNO_DE_LA_BASE: readonly Metros[] = [
  AL_SUR,
  ...AL_ORIENTE_Y_NORTE,
  enLaTorre(FIN_DE_LO_BAJO, FONDO),
  enLaTorre(0, FONDO),
  AL_OCCIDENTE,
];
export const CONTORNO_BAJO: readonly Metros[] = [
  enLaTorre(FIN_DE_LO_BAJO, FONDO),
  [88.2, -388.4],
  [74.7, -383.7],
  [68.4, -387.8],
  ENTRE_BAJOS,
];

/** El borde de la terraza, de la fachada sur al ala oriental, con la esquina redondeada que se ve en las fotos. */
export const BORDE_DE_LA_TERRAZA: readonly Metros[] = [
  enLaTorre(12, 0),
  [84.8, -350.2],
  [93.8, -349.6],
  [93.9, -343.6],
  [98.6, -340.2],
  [104.6, -339.6],
  [110.4, -341.4],
  [115.2, -345],
  [118.7, -349.6],
  [121.2, -354.4],
  [122.8, -358.77],
];

/** «Homenaje a Juan Tama»: el nodo de OpenStreetMap, en metros sobre los ejes de la torre. */
export const ESCULTURA = { alOriente: 38.8, alSur: 16.3 } as const;
