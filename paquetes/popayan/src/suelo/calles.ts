import type { Via } from '@popatown/core';

/**
 * Cuadras que rodean el Parque Caldas, centradas entre las casas. Los ejes se midieron entre los
 * contornos de OpenStreetMap; los anchos son estimados.
 */
export const calles: Readonly<Record<string, Partial<Via>>> = {
  // Calle 4, de la carrera 8 a la 7
  'via-673991252': {
    ancho: 5.9,
    trazado: [
      [-76.606582, 2.4424564],
      [-76.6074631, 2.4427619],
    ],
  },
  // Calle 4, de la carrera 6 a la 5
  'via-1598003913': {
    ancho: 5.4,
    trazado: [
      [-76.6048387, 2.4418964],
      [-76.6056929, 2.4421929],
    ],
  },
  // Calle 5, de la carrera 8 a la 7
  'via-673991259': {
    ancho: 5.6,
    trazado: [
      [-76.6077826, 2.4419025],
      [-76.6069105, 2.4415971],
    ],
  },
  // Calle 5, de la carrera 6 a la 5
  'via-1597080368': {
    ancho: 5.4,
    trazado: [
      [-76.6060151, 2.4413164],
      [-76.6051429, 2.4410379],
    ],
  },
  // Carrera 7, de la calle 3 a la 4. En obra desde febrero de 2026; antes era de asfalto.
  'via-1473865885': { ancho: 7.2 },
  // Carrera 7, de la calle 5 a la 7
  'via-673991258': {
    ancho: 8.8,
    trazado: [
      [-76.6068997, 2.4415866],
      [-76.6072324, 2.4407242],
      [-76.607515, 2.4399721],
    ],
  },
  // Carrera 6, de la calle 4 a la 3
  'via-172705877': {
    ancho: 8.2,
    trazado: [
      [-76.605692, 2.4422032],
      [-76.6054043, 2.4430566],
    ],
  },
  // Carrera 6, de la calle 6 a la 5
  'via-673991257': {
    ancho: 7.2,
    trazado: [
      [-76.6066255, 2.4396613],
      [-76.6063299, 2.4404424],
      [-76.6060152, 2.4413227],
    ],
  },
  // Calle 6, de la carrera 6 a la 7 y de la 7 a la 8
  'via-1598010024': { ancho: 6.3 },
  'via-1598015814': { ancho: 7 },
};
