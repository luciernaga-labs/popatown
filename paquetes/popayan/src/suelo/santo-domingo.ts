import type { Suelo } from '@popatown/core';
import { sobreLaCalle } from '../fachadas/piezas.ts';

/** Desde la esquina de la torre: metros hacia el oriente por la calle 4, y metros hacia el sur. */
export const enSantoDomingo = sobreLaCalle([-76.6047053, 2.4418126], [-76.6042621, 2.4416684]);

/** Del eje de la portada a la esquina de la torre. */
export const EJE_DE_LA_PORTADA = 9.12;

// La plazoleta de adoquín, entre la fachada y el andén de la carrera 5. Se miró en fotos de Bernard Gagnon
// (19-01-2020). Hasta dónde llega es estimado.
const ADOQUIN = 0x7a766f;
const HASTA = -12.9;

export const plazoletaDeSantoDomingo: readonly Suelo[] = [
  {
    id: 'plazoleta-santo-domingo',
    // Como andén, las calles pasan por encima y no se cortan.
    superficie: 'anden',
    contorno: [
      enSantoDomingo(0, 2.5),
      enSantoDomingo(HASTA, 2.5),
      enSantoDomingo(HASTA, 18.8),
      enSantoDomingo(-0.2, 18.8),
    ],
    color: ADOQUIN,
    dibujo: {
      cual: 'losa',
      eje: [enSantoDomingo(-6, 2.5), enSantoDomingo(-6, 18.8)],
    },
  },
];
