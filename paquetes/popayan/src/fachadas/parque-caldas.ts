import { conFocos } from '../alumbrado.ts';
import { alcaldia } from './alcaldia.ts';
import { bancoDeOccidente, bancolombia } from './bancos.ts';
import { conCasaLarga } from './calle-4-carrera-6.ts';
import { gobernacionConCarrera6, secretariaConCarrera6 } from './carrera-6.ts';
import { catedral } from './catedral.ts';
import { conDesgaste } from './desgaste.ts';
import { esquinaNoroccidental } from './esquina-noroccidental.ts';
import { letreroDeDavivienda } from './letreros.ts';
import { bancoDeBogota, gobernacion, secretaria } from './norte.ts';
import {
  balconDeMadera,
  casaDeDosBalcones,
  casaDeLasFlores,
  esquinaConLaCalle4,
  esquinaConLaCalle5,
} from './occidente.ts';
import { palacio } from './palacio.ts';
import type { Receta } from './receta.ts';
import { torre } from './torre.ts';
import { torreon } from './torreon.ts';

/** Los que además dan a otra calle, con lo que se les agrega de ese lado. */
const CON_OTRA_CALLE: Readonly<Record<string, (receta: Receta) => Receta>> = {
  'conjunto-7969079': conCasaLarga,
  'conjunto-9900472': gobernacionConCarrera6,
  'conjunto-9900473': secretariaConCarrera6,
};

/**
 * Edificios alrededor del Parque Caldas, vistos en fotos de Mapillary de alejo1595 (2016) y kaxtillo (2015).
 * Las alturas y las cantidades marcadas como estimadas están por confirmar en el sitio.
 */
const porElParque: Readonly<Record<string, Receta>> = {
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
  // Casa de la esquina de la carrera 6, donde se midió el alero. El costado occidental da a otra casa.
  'conjunto-9820280': {
    altura: 7.8,
    fachada: {
      techo: 'teja',
      frentes: [
        {
          mira: 'norte',
          pisos: [
            { vano: 'puerta', cantidad: 4 },
            { vano: 'balcon', cantidad: 4 },
          ],
          // Entre la segunda puerta y la tercera.
          detalles: [letreroDeDavivienda(0)],
        },
      ],
    },
  },
  'conjunto-9820279': torreon,

  // --- Costado oriental ---
  'edificio-558076636': bancoDeOccidente,
  'edificio-558076637': bancolombia,
  'conjunto-7969079': alcaldia,

  // --- Costado occidental, de norte a sur ---
  'conjunto-9900490': esquinaConLaCalle4,
  'conjunto-9900489': casaDeLasFlores,
  'conjunto-9900488': casaDeDosBalcones,
  'conjunto-9900487': esquinaConLaCalle5,
  'edificio-712155047': balconDeMadera,

  // --- Costado norte, de occidente a oriente ---
  'edificio-712154931': esquinaNoroccidental,
  'conjunto-9900472': gobernacion,
  'edificio-767338827': bancoDeBogota,
  'conjunto-9900473': secretaria,
};

// La otra calle va de última: sus faroles quedan apagados, porque parte de ella está fuera del mapa de luz.
export const parqueCaldas: Readonly<Record<string, Receta>> = Object.fromEntries(
  Object.entries(conFocos(conDesgaste(porElParque))).map(([id, receta]) => [
    id,
    CON_OTRA_CALLE[id]?.(receta) ?? receta,
  ]),
);
