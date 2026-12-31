import type { Suelo } from '@popatown/core';
import {
  CORREDOR,
  cuadroDelHotel,
  enElHotel,
  FONDO_DEL_ZAGUAN,
  MEDIO_ZAGUAN,
  MURO,
  PATIO,
  PISO,
} from '../fachadas/convento-planta.ts';
import { JARDINES } from '../objetos/hotel-dann.ts';

// El zaguán y el claustro del Hotel Dann Monasterio, vistos en las fotos que se citan en `objetos/hotel-dann.ts`. La
// laja, el borde de piedra y el pasto son como en ellas; el tamaño de cada jardín es estimado.

const { sur, norte, occidente, oriente } = PATIO;
const LADRILLO = {
  cual: 'ladrillito',
  eje: [enElHotel(sur, 0), enElHotel(norte, 0)],
} as const;

export const suelosDelHotel: readonly Suelo[] = [
  {
    id: 'hotel-dann-zaguan',
    superficie: 'piedra',
    contorno: cuadroDelHotel([MURO - 0.9, FONDO_DEL_ZAGUAN], [-MEDIO_ZAGUAN, MEDIO_ZAGUAN]),
    cota: PISO,
    color: 0x94796a,
    dibujo: LADRILLO,
  },
  {
    id: 'hotel-dann-corredores',
    superficie: 'piedra',
    contorno: cuadroDelHotel(
      [sur - CORREDOR, norte + CORREDOR],
      [occidente - CORREDOR, oriente + CORREDOR],
    ),
    huecos: [cuadroDelHotel([sur, norte], [occidente, oriente])],
    cota: PISO,
    color: 0x94796a,
    dibujo: LADRILLO,
  },
  {
    id: 'hotel-dann-patio',
    superficie: 'piedra',
    contorno: cuadroDelHotel([sur, norte], [occidente, oriente]),
    huecos: JARDINES.map((jardin) => cuadroDelHotel(jardin.norte, jardin.oriente)),
    cota: PISO,
    color: 0x9a958a,
    dibujo: { cual: 'mamposteria', eje: LADRILLO.eje },
  },
  ...JARDINES.flatMap(({ norte: [n0, n1], oriente: [o0, o1] }, i): Suelo[] => {
    const cama = cuadroDelHotel([n0 + 0.22, n1 - 0.22], [o0 + 0.22, o1 - 0.22]);
    return [
      {
        id: `hotel-dann-borde-${i + 1}`,
        superficie: 'piedra',
        contorno: cuadroDelHotel([n0, n1], [o0, o1]),
        huecos: [cama],
        cota: PISO + 0.16,
        color: 0xb1aca0,
      },
      { id: `hotel-dann-jardin-${i + 1}`, superficie: 'pasto', contorno: cama, cota: PISO + 0.1 },
    ];
  }),
];
