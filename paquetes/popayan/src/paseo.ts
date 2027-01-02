import type { Paseo } from '@popatown/core';

/** Un punto de llegada, mirando a la Catedral. */
type Entrada = Pick<Paseo, 'desde' | 'giro'>;

/** Por donde se entra si nadie escoge otro. Con él se mide. */
const DE_SIEMPRE: Entrada = {
  // En el sendero que va del monumento a la Catedral, a 40 m de su puerta. Desde ahí cabe toda la
  // fachada, también en un celular, y no la tapa ningún árbol. La cúpula queda detrás del frontón.
  desde: [-76.6063927, 2.4416849],
  giro: 197.4,
};

/** Cada visita llega a uno: así quienes entran a la vez no aparecen uno encima del otro. Todos en el Parque Caldas. */
export const entradas: readonly Entrada[] = [
  DE_SIEMPRE,
  // Al sur, frente a la Catedral.
  { desde: [-76.6065438, 2.4415736], giro: 169 },
  { desde: [-76.6064584, 2.4416095], giro: 189 },
  { desde: [-76.6064161, 2.4415376], giro: 202 },
  { desde: [-76.6061571, 2.4415197], giro: 243 },
  // Alrededor del monumento.
  { desde: [-76.606355, 2.4418161], giro: 197 },
  { desde: [-76.6062561, 2.4419688], giro: 201 },
  // Al oriente.
  { desde: [-76.6061166, 2.4415691], giro: 238 },
  { desde: [-76.6059773, 2.4416724], giro: 238 },
  { desde: [-76.6061311, 2.4419931], giro: 209 },
  // Al norte, entre los árboles. Al occidente no hay: desde ahí tapan la Catedral.
  { desde: [-76.6062201, 2.4420497], giro: 202 },
  { desde: [-76.6061841, 2.4422293], giro: 200 },
];

export const paseo: Paseo = {
  ...DE_SIEMPRE,
  // Un poco adentro de donde se acaban los datos.
  limite: [
    // La calle 1, de la carrera 11 a la Lotería del Cauca.
    [-76.61026, 2.44636],
    [-76.61004, 2.44647],
    [-76.60901, 2.4465],
    [-76.60814, 2.44636],
    [-76.60652, 2.44613],
    [-76.60599, 2.44607],
    [-76.60527, 2.44591],
    // Hasta donde termina el Puente del Humilladero, al otro lado del río.
    [-76.60523, 2.44533],
    [-76.60466, 2.44533],
    [-76.60466, 2.44501],
    [-76.60294, 2.44501],
    [-76.60294, 2.44234],
    [-76.60277, 2.44234],
    // La carrera 2 hasta la calle 1, y la calle 1A por el frente del Museo de Historia Natural.
    [-76.60196, 2.44209],
    [-76.6017, 2.44282],
    [-76.60139, 2.44371],
    [-76.60136, 2.44381],
    [-76.60122, 2.44376],
    [-76.60127, 2.44343],
    [-76.60081, 2.44324],
    [-76.60081, 2.44298],
    [-76.60122, 2.44311],
    [-76.60145, 2.44317],
    [-76.60154, 2.44288],
    [-76.60177, 2.44203],
    // Las calles 4 y 5 hasta la Licorera del Cauca.
    [-76.60098, 2.44178],
    [-76.59914, 2.44113],
    [-76.59856, 2.44081],
    [-76.59856, 2.43984],
    [-76.59939, 2.43984],
    [-76.60042, 2.43952],
    [-76.60101, 2.43935],
    [-76.60181, 2.43952],
    [-76.60239, 2.43984],
    [-76.60271, 2.43971],
    // La carrera 2 hasta la calle 7, y la calle 7 hasta la carrera 4.
    [-76.6027, 2.43952],
    [-76.60261, 2.43867],
    [-76.60302, 2.43822],
    [-76.60406, 2.43851],
    [-76.60496, 2.43886],
    [-76.60968, 2.43886],
    [-76.60968, 2.44056],
    // La calle 6 hasta la carrera 11, y las cuadras de la 11 a la 12.
    [-76.61161, 2.44119],
    [-76.6117, 2.44218],
    [-76.61134, 2.44335],
    [-76.61107, 2.444],
    [-76.61069, 2.44497],
    [-76.61044, 2.44564],
  ],
};
