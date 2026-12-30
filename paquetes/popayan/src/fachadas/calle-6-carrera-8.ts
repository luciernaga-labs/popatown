import { alSur, casona, ventanas } from './casona.ts';
import { TEJA } from './colores.ts';
import { canal } from './piezas.ts';
import type { Receta } from './receta.ts';

// Calle 6, de la carrera 9 a la 8. No hay fotos abiertas de la cuadra por dentro: solo se ven sus esquinas desde
// las carreras, en fotos de kaxtillo (2016 y 2017) y edwincamilo (2021). Lo demás sigue estimado.

const BLANCO = 0xf4f2ec;
const enLaSuroriental = alSur(3, 13.8);

/** Un piso y dos vitrinas anchas separadas por un pilar. Los puestos son estimados: la foto las ve de lado. */
const esquinaDeLaCarrera9: Receta = casona(
  4.2,
  { muro: BLANCO, techo: TEJA },
  {
    norte: [ventanas(enLaSuroriental([5.8, 10.6]), 0.1, 2.5, 3.6, 0x24211f), canal(10.7, 4.2)],
  },
);

/** De un piso: eso sí se ve. Las puertas y ventanas las pone el estilo de la ciudad. */
const esquinaDeLaCarrera8: Receta = casona(4.2, { muro: BLANCO, techo: TEJA }, {});

export const calle6Carrera8: Readonly<Record<string, Receta>> = {
  'edificio-750591151': esquinaDeLaCarrera9,
  'edificio-712155002': esquinaDeLaCarrera8,
};
