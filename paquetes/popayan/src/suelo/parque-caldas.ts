import type { Coordenada, Suelo } from '@popatown/core';

/**
 * El anillo peatonal del Parque Caldas. OpenStreetMap solo trae sus cuatro calles como líneas; estas
 * zonas llenan la franja entre las fachadas y el jardín, que allí mide de 18 a 20 m.
 * El material se vio en fotos de 2016, 2020 y 2025. Los anchos y las alturas son estimados.
 */

/** Donde empieza la explanada y termina la calle. Las esquinas curvas se vieron solo en la suroccidental. */
const BORDE_EXPLANADA: readonly Coordenada[] = [
  [-76.6065442, 2.4423951],
  [-76.6058065, 2.4421621],
  [-76.6057964, 2.442157],
  [-76.6057883, 2.442149],
  [-76.6057831, 2.4421389],
  [-76.6057814, 2.4421277],
  [-76.6057833, 2.4421163],
  [-76.6060371, 2.4413665],
  [-76.6060424, 2.4413565],
  [-76.6060505, 2.4413486],
  [-76.6060607, 2.4413437],
  [-76.606072, 2.4413421],
  [-76.6060825, 2.4413439],
  [-76.6068439, 2.4415954],
  [-76.606854, 2.4416006],
  [-76.6068619, 2.4416087],
  [-76.606867, 2.4416188],
  [-76.6068686, 2.44163],
  [-76.6068662, 2.4416422],
  [-76.6065886, 2.4423736],
  [-76.606583, 2.4423834],
  [-76.6065746, 2.442391],
  [-76.6065642, 2.4423956],
  [-76.6065529, 2.4423967],
];

export const anillo: readonly Suelo[] = [
  {
    id: 'anillo-explanada',
    superficie: 'piedra',
    contorno: BORDE_EXPLANADA,
  },
  // Calle de losa: 7 m en el norte y 6 m en los otros costados.
  {
    id: 'anillo-calle',
    superficie: 'piedra',
    nivel: -0.15,
    contorno: [
      [-76.6066057, 2.4424805],
      [-76.6056999, 2.4421943],
      [-76.6060146, 2.4412648],
      [-76.60695, 2.4415737],
    ],
    huecos: [BORDE_EXPLANADA],
  },
  // Andenes de 3 m. Entran bajo las casas para llenar los retiros, como el de la Catedral.
  {
    id: 'anden-norte',
    superficie: 'piedra',
    contorno: [
      [-76.6065295, 2.4424567],
      [-76.6057308, 2.4422042],
      [-76.6057145, 2.4422556],
      [-76.6065132, 2.4425081],
    ],
  },
  {
    id: 'anden-oriente',
    superficie: 'piedra',
    contorno: [
      [-76.60571, 2.4421633],
      [-76.6059877, 2.4413427],
      [-76.6059366, 2.4413254],
      [-76.6056589, 2.442146],
    ],
  },
  {
    id: 'anden-sur',
    superficie: 'piedra',
    contorno: [
      [-76.6060774, 2.4412854],
      [-76.6068706, 2.4415473],
      [-76.6068875, 2.4414961],
      [-76.6060944, 2.4412342],
    ],
  },
  {
    id: 'anden-occidente',
    superficie: 'piedra',
    contorno: [
      [-76.6069312, 2.4416236],
      [-76.6066265, 2.4424264],
      [-76.6066769, 2.4424455],
      [-76.6069816, 2.4416427],
    ],
  },
  // Gradas de la Gobernación: con el bordillo son tres escalones. Hacia el oriente se acaban una por
  // una, como en la foto de 2016; dónde termina cada una es estimado.
  {
    id: 'grada-gobernacion-1',
    superficie: 'piedra',
    nivel: 0.15,
    contorno: [
      [-76.6065286, 2.4424597],
      [-76.6061428, 2.4423378],
      [-76.6061275, 2.4423861],
      [-76.6065132, 2.4425081],
    ],
  },
  {
    id: 'grada-gobernacion-2',
    superficie: 'piedra',
    nivel: 0.3,
    contorno: [
      [-76.6065276, 2.4424627],
      [-76.6062876, 2.4423868],
      [-76.6062732, 2.4424322],
      [-76.6065132, 2.4425081],
    ],
  },
];

/**
 * Donde se juntan los ocho senderos: el contorno une sus puntas en OpenStreetMap. Es provisional,
 * porque el borde real de la isla del monumento no está en el mapa.
 */
export const plazoleta: Suelo = {
  id: 'plazoleta-central',
  superficie: 'piedra',
  contorno: [
    [-76.6063368, 2.4418861],
    [-76.6063146, 2.4418708],
    [-76.6062864, 2.441873],
    [-76.6062683, 2.4418909],
    [-76.6062673, 2.4419255],
    [-76.6062898, 2.4419462],
    [-76.6063287, 2.4419406],
    [-76.6063415, 2.4419223],
  ],
};
