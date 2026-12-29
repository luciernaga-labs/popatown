import { alcaldia } from './alcaldia.ts';
import { bancoDeOccidente, bancolombia } from './bancos.ts';
import { catedral } from './catedral.ts';
import { bancoDeBogota, esquinaNoroccidental, gobernacion, secretaria } from './norte.ts';
import {
  balconDeMadera,
  casaDeDosBalcones,
  casaDeLaCalle4,
  casaDeLaCalle5,
  casaDeLasFlores,
} from './occidente.ts';
import { palacio } from './palacio.ts';
import type { Receta } from './receta.ts';
import { torre } from './torre.ts';
import { torreon } from './torreon.ts';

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
  'conjunto-9820279': torreon,

  // --- Costado oriental ---
  'edificio-558076636': bancoDeOccidente,
  'edificio-558076637': bancolombia,
  'conjunto-7969079': alcaldia,

  // --- Costado occidental, de norte a sur ---
  'conjunto-9900490': casaDeLaCalle4,
  'conjunto-9900489': casaDeLasFlores,
  'conjunto-9900488': casaDeDosBalcones,
  'conjunto-9900487': casaDeLaCalle5,
  'edificio-712155047': balconDeMadera,

  // --- Costado norte, de occidente a oriente ---
  'edificio-712154936': esquinaNoroccidental,
  'conjunto-9900472': gobernacion,
  'edificio-767338827': bancoDeBogota,
  'conjunto-9900473': secretaria,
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
