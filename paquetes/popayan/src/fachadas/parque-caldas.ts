import { alcaldia } from './alcaldia.ts';
import { catedral } from './catedral.ts';
import { palacio } from './palacio.ts';
import type { Receta } from './receta.ts';
import { torre } from './torre.ts';

/**
 * Edificios alrededor del Parque Caldas, vistos en fotos de Mapillary de alejo1595 (2016) y kaxtillo (2015).
 * Las alturas y las cantidades marcadas como estimadas están por confirmar en el sitio.
 */
export const parqueCaldas: Readonly<Record<string, Receta>> = {
  // --- Costado sur ---
  'edificio-197016016': torre,
  'conjunto-9820285': palacio,
  'edificio-197016003': catedral,
  'conjunto-9820281': {
    altura: 9,
    fachada: {
      techo: 'teja',
      frentes: [
        {
          mira: 'norte',
          pisos: [
            { vano: 'puerta', cantidad: 3 },
            { vano: 'ventana', cantidad: 3 },
          ],
        },
      ],
    },
  },
  // Casa de la esquina de la carrera 6. El costado occidental da a otra casa.
  'conjunto-9820280': casa('norte', 4, 4),
  'conjunto-9820279': casa('norte', 6, 6),

  // --- Costado oriental ---
  // Portal con columnas bajo el balcón.
  'edificio-558076636': {
    altura: 8,
    fachada: {
      techo: 'teja',
      frentes: [
        {
          mira: 'occidente',
          pisos: [
            { vano: 'puerta', cantidad: 8 },
            { vano: 'balcon', cantidad: 8 },
          ],
          columnas: { cantidad: 9, pisos: 1 },
        },
      ],
    },
  },
  // Columnas de dos pisos y cubierta plana.
  'edificio-558076637': {
    altura: 9.5,
    fachada: {
      techo: 'plano',
      frentes: [
        {
          mira: 'occidente',
          pisos: [
            { vano: 'puerta', cantidad: 5 },
            { vano: 'balcon', cantidad: 5 },
          ],
          columnas: { cantidad: 10, pisos: 2 },
        },
      ],
    },
  },
  'conjunto-7969079': alcaldia,

  // --- Costado occidental ---
  // Balcones contados en fotos de 2011 a 2016 (ficha 07). Las puertas y el reparto parejo son estimados.
  'conjunto-9900487': casa('oriente', 9, 5),
  'conjunto-9900488': casa('oriente', 4, 2),
  'conjunto-9900489': casa('oriente', 5, 5),
  'conjunto-9900490': casa('oriente', 6, 4),
  'edificio-712155047': casa('oriente', 3, 4),

  // --- Costado norte ---
  'conjunto-9900473': casa('sur', 8, 8),
  // Gobernación. OpenStreetMap dice 5 pisos, pero en la foto este frente tiene 2 y once ejes.
  'conjunto-9900472': {
    ...casa('sur', 11, 11),
    altura: 9.2,
    // Sin el Banco de Bogotá, que OpenStreetMap dibuja adentro. Así el frente mide 45,1 m.
    contorno: [
      [-76.6061345, 2.4423593],
      [-76.6065209, 2.4424823],
      [-76.6064156, 2.442814],
      [-76.6063943, 2.4428072],
      [-76.6061251, 2.442722],
      [-76.6060658, 2.4427032],
      [-76.6058936, 2.4426487],
      [-76.6058722, 2.4427164],
      [-76.6055962, 2.4426289],
      [-76.6056493, 2.4424615],
      [-76.6059198, 2.4425471],
      [-76.6059245, 2.4425323],
      [-76.6060599, 2.4425778],
    ],
  },
  // Cantidad estimada: los árboles lo tapan en las fotos revisadas.
  'edificio-767338827': casa('sur', 4, 4),
};

/** Casa típica de dos pisos: puertas abajo y balcones arriba. El alero se midió en la esquina de la carrera 6. */
function casa(
  mira: Receta['fachada']['frentes'][number]['mira'],
  puertas: number,
  balcones: number,
): Receta {
  return {
    altura: 7.8,
    fachada: {
      techo: 'teja',
      frentes: [
        {
          mira,
          pisos: [
            { vano: 'puerta', cantidad: puertas },
            { vano: 'balcon', cantidad: balcones },
          ],
        },
      ],
    },
  };
}
