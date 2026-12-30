import { type Coordenada, crearProyeccion, type Edificio } from '@popatown/core';
import { ORIGEN } from '../origen.ts';

// Casas que OpenStreetMap junta en un solo contorno o no trae, entre la calle 3 y el río Molino. En una calle que
// baja, cada casa tiene su propio piso: por eso van por separado. En metros desde el parque: x al oriente, z al sur.

type Metros = readonly [x: number, z: number];
const { aCoordenada } = crearProyeccion(ORIGEN);
export const enElMapa = (puntos: readonly Metros[]): Coordenada[] =>
  puntos.map(([x, z]) => aCoordenada({ x, z }));

/** La esquina de ladrillo, con el frente de la carrera 8 en una sola línea. */
export const ESQUINA_DE_LA_CALLE_4 = enElMapa([
  [-120.85, -128.39],
  [-129.85, -104.45],
  [-158.2, -115.5],
  [-148.9, -139.3],
]);
/** La acera occidental de la carrera 7. Los linderos son estimados. */
export const PRIMERA_DE_LA_CARRERA_7 = enElMapa([
  [2.3, -166.6],
  [-14.5, -171.6],
  [-8.26, -192.7],
  [8.54, -187.7],
]);
/** La acera oriental, hasta donde empieza el Edificio Bicentenario. */
export const ESQUINA_DE_LA_CALLE_3 = enElMapa([
  [10, -164.8],
  [61.5, -148.9],
  [77, -199.1],
  [68.2, -201.8],
  [67.3, -198.9],
  [55.7, -202.5],
  [53.9, -196.4],
  [49.1, -197.9],
  [50.8, -203.35],
  [18.9, -193.5],
]);

const LOTES: Readonly<Record<string, readonly Metros[]>> = {
  'carrera-7-occidente-2': [
    [8.54, -187.7],
    [-12.76, -194],
    [-8.8, -207.5],
    [-6.5, -215.3],
    [14.78, -208.8],
  ],
  'carrera-7-occidente-3': [
    [14.78, -208.8],
    [-6.5, -215.3],
    [-1.9, -230.9],
    [1.4, -229.9],
    [4.13, -239.06],
    [22.16, -233.73],
  ],
  'carrera-7-occidente-4': [
    [22.16, -233.73],
    [4.13, -239.06],
    [8.3, -253.1],
    [26.3, -247.8],
  ],
  'carrera-7-oriente-2': [
    [18.9, -193.5],
    [50.8, -203.35],
    [51, -203.9],
    [35.8, -208.6],
    [37.2, -213.2],
    [26, -216.6],
  ],
  // En OpenStreetMap está su contorno, pero no como edificio (way 107867325).
  bicentenario: [
    [26, -216.6],
    [37.2, -213.2],
    [35.8, -208.6],
    [51, -203.9],
    [55.7, -202.5],
    [60, -215],
    [46, -219.6],
    [47.4, -224.6],
    [63, -219.8],
    [67, -233],
    [46, -239],
    [47, -242],
    [35, -246],
  ],
  // Se ven en las fotos junto a la calle 2, donde el mapa solo trae un muro.
  'carrera-8-angosta': [
    [-79.4, -247.6],
    [-77.7, -252.1],
    [-91.1, -257.2],
    [-92.9, -252.7],
  ],
  // El muro de un parqueadero, que en el mapa es un lote vacío.
  'calle-3-lote': [
    [-163.83, -224.64],
    [-182.82, -231.53],
    [-182.7, -231.85],
    [-163.71, -224.97],
  ],
  'carrera-8-del-tejadillo': [
    [-77.7, -252.1],
    [-76.3, -255.8],
    [-89.7, -260.6],
    [-91.1, -257.2],
  ],
};

export const lotesDelMolino: readonly Edificio[] = Object.entries(LOTES).map(([id, puntos]) => ({
  id,
  contorno: enElMapa(puntos),
}));
