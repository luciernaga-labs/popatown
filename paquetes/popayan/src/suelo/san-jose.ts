import type { Coordenada, Suelo } from '@popatown/core';
import { sobreLaCalle } from '../fachadas/piezas.ts';

// El atrio de San José: paños de canto blanco sobre canto gris, alrededor de un círculo frente a la puerta. Se
// vio en fotos de Aliman5040 (27-01-2014) y Bernard Gagnon (20-01-2020). Las medidas y el orden de los paños
// son estimados.

/** Metros desde la calle 5 hacia el norte, y metros hacia el oriente desde el eje de la carrera 8. */
const punto = sobreLaCalle([-76.6077864, 2.4419011], [-76.6074569, 2.4427639]);
const GRIS = 0x75726c;
const BLANCO = 0xc6c0b2;
const PUERTA = -14.39;
/** Del borde liso del andén al muro. */
const [SUR, NORTE] = [5.4, 9.7];
const MEDIO = (SUR + NORTE) / 2;
const RADIO = 1;
/** Ancho de las cintas grises entre los paños. */
const CINTA = 0.45;

const zona = (
  id: string,
  color: number,
  puntos: readonly (readonly [number, number])[],
): Suelo => ({
  id: `san-jose-${id}`,
  superficie: 'piedra',
  contorno: puntos.map(([norte, oriente]): Coordenada => punto(norte, PUERTA + oriente)),
  color,
  dibujo: { cual: 'empedrado' },
});

/** Cuatro triángulos separados por una equis gris, entre dos distancias de la puerta. */
const panos = (
  desde: number,
  hasta: number,
): readonly (readonly (readonly [number, number])[])[] => {
  const centro = (desde + hasta) / 2;
  const [sur, norte] = [SUR + CINTA / 2, NORTE - CINTA / 2];
  const corrido = CINTA * 1.2;
  return [
    [
      [sur, desde + corrido],
      [sur, hasta - corrido],
      [MEDIO - CINTA / 2, centro],
    ],
    [
      [norte, hasta - corrido],
      [norte, desde + corrido],
      [MEDIO + CINTA / 2, centro],
    ],
    [
      [norte - CINTA / 2, desde],
      [sur + CINTA / 2, desde],
      [MEDIO, centro - corrido],
    ],
    [
      [sur + CINTA / 2, hasta],
      [norte - CINTA / 2, hasta],
      [MEDIO, centro + corrido],
    ],
  ];
};

export const atrioDeSanJose: readonly Suelo[] = [
  // Se mete hasta el fondo del nicho de la portada.
  zona('atrio', GRIS, [
    [SUR, -10],
    [SUR, 9.2],
    [NORTE, 10],
    [NORTE, 4.27],
    [10.65, 3.2],
    [10.65, -3.2],
    [NORTE, -4.27],
    [NORTE, -10],
  ]),
  ...[
    [-9.6, -5.7],
    [-5.3, -1.4],
    [1.4, 5.3],
    [5.7, 9.1],
  ]
    .flatMap(([desde = 0, hasta = 0]) => panos(desde, hasta))
    .map((puntos, i) => zona(`pano-${i + 1}`, BLANCO, puntos)),
  zona(
    'circulo',
    BLANCO,
    Array.from({ length: 16 }, (_, i) => {
      const giro = (i / 16) * Math.PI * 2;
      return [MEDIO + RADIO * Math.sin(giro), RADIO * Math.cos(giro)] as const;
    }),
  ),
];
