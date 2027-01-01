import type { Suelo, Via } from '@popatown/core';
import { palabra } from './letras.ts';
import { atravesada, calleDe, flecha, franja, gastada, RAYA_DE_PARE, recuadro } from './pintura.ts';

// De qué es cada calle y qué lleva pintado, fuera de la avenida de la calle 1. El material sale de OpenStreetMap
// (31-dic-2026) y de fotos; las señales, solo de fotos: propias del proyecto (29-dic-2026) y de Mapillary (2016). Los
// sitios y las medidas son estimados. Lo que se vio y no se pinta: unas letras en la carrera 4 que no se alcanzan a leer.

/** Lo demás es asfalto. En OpenStreetMap también son de concreto la calle 7 y la calle 8 del norte, que no están aquí. */
export const viasDeConcreto: Readonly<Record<string, Partial<Via>>> = {
  'via-1598011866': { pavimento: 'concreto' },
  'via-566815060': { pavimento: 'concreto' },
};

const CALLE_4_DEL_PARQUE_A_LA_8 = 'via-673991252';
const CALLE_5_DE_LA_9_A_LA_8 = 'via-32405482/8';
const CALLE_5_DE_LA_5_A_LA_4 = 'via-172705872';
const CARRERA_5_DE_LA_6_A_LA_5 = 'via-65583233/2';
const CARRERA_8_DE_LA_5_AL_RIO = 'via-39649708';
const CARRERA_11_DE_LA_6_A_LA_5 = 'via-556761233';

export function senalesDeLasCalles(vias: readonly Via[]): Suelo[] {
  const calle = (id: string) => calleDe(vias, id);
  const calle4 = calle(CALLE_4_DEL_PARQUE_A_LA_8);
  const calle5 = calle(CALLE_5_DE_LA_5_A_LA_4);
  const antesDeLa8 = calle(CALLE_5_DE_LA_9_A_LA_8);
  const carrera5 = calle(CARRERA_5_DE_LA_6_A_LA_5);
  const carrera8 = calle(CARRERA_8_DE_LA_5_AL_RIO);
  const carrera11 = calle(CARRERA_11_DE_LA_6_A_LA_5);
  const enElCruce = calle4.en([calle4.largo, 0]);
  const alCruce = calle4.en([calle4.largo - 1, 0]);
  const lineaDeCebra = atravesada(carrera8, carrera8.avanceDe(enElCruce) - 6.6);
  const alPare = atravesada(carrera5, carrera5.largo - 5.6);
  // La parte derecha que llega a la calle 5: ahí se ven las rayas.
  const rayas = [carrera11.largo - 120, carrera11.largo - 42].map((avance) =>
    carrera11.en([avance, 0]),
  );
  return [
    // Foto propia 19.
    ...flecha('flecha-calle-4', calle4, { punta: 30, lado: 0.2, largo: 6.5 }),
    // Foto propia 03: la esquina de La Cosecha.
    ...recuadro(
      'recuadro-calle-4-carrera-8',
      enElCruce,
      { x: enElCruce.x - alCruce.x, z: enElCruce.z - alCruce.z },
      [2.1, 2.8],
    ),
    ...franja('cebra-pintada-carrera-8', lineaDeCebra, 2.6, {
      dibujo: gastada('cebra', lineaDeCebra),
    }),
    // Mapillary 325403738975184: antes de la carrera 4, que baja hacia la derecha.
    ...flecha('flecha-calle-5-de-frente', calle5, {
      punta: calle5.largo - 10,
      lado: -1.6,
      largo: 4.5,
    }),
    ...flecha('flecha-calle-5-que-dobla', calle5, {
      punta: calle5.largo - 10,
      lado: 1.2,
      largo: 4.5,
      dobla: true,
    }),
    // Mapillary 776760306313736.
    ...palabra('pare-calle-5', antesDeLa8, {
      letras: ['P', 'A', 'R', 'E'],
      ...{ avance: antesDeLa8.largo - 11, alto: 2.2, ancho: 0.55, entre: 0.22 },
    }),
    // Mapillary 246151467303741.
    ...franja('pare-carrera-5', alPare, RAYA_DE_PARE, {
      dibujo: gastada('pintura-blanca', alPare),
    }),
    // Mapillary 844090376183501.
    ...franja('rayas-carrera-11', rayas, 0.5, { dibujo: gastada('raya-de-carril', rayas) }),
  ];
}
