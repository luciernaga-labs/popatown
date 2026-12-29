import type { Receta } from './receta.ts';

/**
 * Edificios alrededor del Parque Caldas, vistos en fotos de Mapillary de alejo1595 (2016) y kaxtillo (2015).
 * Las alturas y las cantidades marcadas como estimadas están por confirmar en el sitio.
 */
export const parqueCaldas: Readonly<Record<string, Receta>> = {
  // --- Costado sur ---
  // Torre del Reloj. Altura estimada comparando con su ancho en la foto.
  'edificio-197016016': {
    altura: 15,
    fachada: {
      techo: 'teja',
      frentes: [
        {
          mira: 'norte',
          pisos: [
            { vano: 'puerta', cantidad: 1 },
            { vano: 'ventana', cantidad: 1 },
            { vano: 'ventana', cantidad: 2 },
            { vano: 'arco', cantidad: 2 },
          ],
          reloj: true,
        },
        {
          mira: 'occidente',
          pisos: [
            { vano: 'ventana', cantidad: 1 },
            { vano: 'ventana', cantidad: 1 },
            { vano: 'ventana', cantidad: 1 },
            { vano: 'arco', cantidad: 2 },
          ],
        },
      ],
    },
  },
  // Palacio Arzobispal. Cantidad de vanos estimada: los árboles tapan una parte.
  'conjunto-9820285': {
    altura: 9.3,
    fachada: {
      techo: 'teja',
      frentes: [
        {
          mira: 'norte',
          pisos: [
            { vano: 'puerta', cantidad: 6 },
            { vano: 'arco', cantidad: 6 },
          ],
        },
      ],
    },
  },
  // Catedral. La cúpula se ubicó y midió con dos fotos; el resto de medidas es estimado.
  'edificio-197016003': {
    altura: 13,
    fachada: {
      techo: 'teja',
      frentes: [
        {
          mira: 'norte',
          pisos: [
            { vano: 'puerta', cantidad: 3 },
            { vano: 'arco', cantidad: 3 },
          ],
          columnas: { cantidad: 6, pisos: 2 },
        },
      ],
      cupula: { centro: [-76.6066238, 2.4410166], radio: 7.5, arranque: 24 },
    },
  },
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
  // Alcaldía. Le falta el remate recto que tapa el techo.
  'conjunto-7969079': {
    fachada: {
      techo: 'teja',
      frentes: [
        {
          mira: 'occidente',
          pisos: [
            { vano: 'ventana', cantidad: 8 },
            { vano: 'ventana', cantidad: 8 },
          ],
        },
      ],
    },
  },

  // --- Costado occidental ---
  // Cantidades estimadas: las fotos toman este lado en ángulo.
  'conjunto-9900487': casa('oriente', 9, 7),
  'conjunto-9900488': casa('oriente', 4, 3),
  'conjunto-9900489': casa('oriente', 5, 4),
  'conjunto-9900490': casa('oriente', 6, 5),
  'edificio-712155047': casa('oriente', 3, 4),

  // --- Costado norte ---
  'conjunto-9900473': casa('sur', 8, 8),
  // Gobernación. OpenStreetMap dice 5 pisos, pero en la foto este frente tiene 2.
  'conjunto-9900472': casa('sur', 10, 10),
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
