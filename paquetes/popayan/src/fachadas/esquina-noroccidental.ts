import type { Detalle } from '@popatown/core';
import { faroles } from './adornos.ts';
import { balconEsquinero } from './balcon-esquinero.ts';
import {
  barandas,
  casona,
  desdeLaIzquierda,
  franja,
  parejos,
  portada,
  puertas,
  ventanas,
} from './casona.ts';
import { HIERRO } from './colores.ts';
import type { Receta } from './receta.ts';

// La esquina de la carrera 7 con la calle 4, frente a la Gobernación: cuatro pisos blancos con carpintería vino
// tinto. Se miró en dos fotos propias del 29-12-2026, una por cada calle.

/** Más claro que en la foto: a la sombra el juego lo oscurece hasta el tono de ella. */
const VINO = 0x937069;
const PIEDRA_CAFE = 0x8a7d72;
const MURO = 0xf6f5f2;

const LARGO_SUR = 18;
const LARGO_ORIENTE = 32;
/** Losas de los balcones de los pisos 2 y 3. */
const PISOS = [4.3, 7.7] as const;
/** Las tres filas de la calle 4 se contaron en la foto. */
const EJES_SUR = desdeLaIzquierda(LARGO_SUR, [3, 9.4, 15.8]);
/** Los cuatro pisos siguen por la carrera 7 hasta la casa vecina. La cantidad y los puestos son estimados. */
const EJES_ORIENTE = parejos(LARGO_ORIENTE, 7);
/** El balcón de la esquina pasa por delante de las dos primeras. */
const FRENTE_AL_BALCON = 2;
/** Contra la esquina, debajo del balcón. */
const PORTAL = LARGO_SUR / 2 - 2.05;

/** Moldura corta y suelta, un poco arriba de cada puerta de balcón. */
const cornisas = (en: readonly number[], piso: number): Detalle => ({
  tipo: 'relieve',
  en,
  ancho: 1.4,
  base: piso + 2.6,
  alto: 0.16,
  vuelo: 0.12,
});

const ARCO = { ancho: 2.2, alto: 2.85, marco: 0.3 } as const;
const COLUMNA = ARCO.ancho / 2 + 0.5;

/** Un bloque de piedra del portal: en cada columna o de lado a lado. */
const piedra = (
  en: readonly number[],
  ancho: number,
  [base, tope]: readonly [number, number],
  vuelo: number,
): Detalle => ({
  tipo: 'relieve',
  en,
  ancho,
  base,
  alto: tope - base,
  vuelo,
  color: PIEDRA_CAFE,
});

/**
 * Arco ancho entre dos columnas, con friso y cornisa. El primer balcón se apoya encima. Medidas estimadas.
 * En la foto las columnas son redondas: van cuadradas para gastar menos triángulos.
 */
const portal = (en: number): readonly Detalle[] => {
  const columnas = [en - COLUMNA, en + COLUMNA];
  return [
    {
      tipo: 'vano',
      en: [en],
      ancho: ARCO.ancho,
      base: 0,
      alto: ARCO.alto,
      forma: 'arco',
      fondo: 0.4,
      marco: { ancho: ARCO.marco, color: PIEDRA_CAFE },
    },
    // La piedra que queda entre el arco y las columnas.
    ...([-1, 1] as const).map(
      (lado): Detalle => ({
        tipo: 'silueta',
        en: [en],
        base: ARCO.alto - ARCO.ancho / 2,
        puntos: [
          [lado * 1.25, 0],
          [lado * COLUMNA, 0],
          [lado * COLUMNA, 1.45],
          [0, 1.45],
          [lado, 0.75],
        ],
        vuelo: 0.05,
        fondo: 0,
        color: PIEDRA_CAFE,
      }),
    ),
    piedra(columnas, 0.55, [0, 0.75], 0.3),
    piedra(columnas, 0.4, [0.75, 2.95], 0.24),
    piedra(columnas, 0.58, [2.95, 3.15], 0.36),
    piedra([en], COLUMNA * 2 + 0.45, [3.15, 3.65], 0.27),
    piedra([en], COLUMNA * 2 + 0.85, [3.65, 3.88], 0.5),
  ];
};

const altos = (ejes: readonly number[]): readonly Detalle[] => [
  franja(11.1, 0.18, 0.08),
  ...PISOS.flatMap((piso) => [ventanas(ejes, piso, 2.4, 1.1), cornisas(ejes, piso)]),
  ventanas(ejes, 12, 1.1, 1),
];

/** Balcones chicos del segundo piso, donde no llega el de la esquina. */
const sueltos = (ejes: readonly number[]): Detalle => ({
  ...barandas(ejes, 1.7, PISOS[0], 1, 0.4),
  cantidad: 6,
});
const [PORTADA = 0] = desdeLaIzquierda(LARGO_ORIENTE, [13.7]);

export const esquinaNoroccidental: Receta = casona(
  14,
  { muro: MURO, techo: 0x8a5a45, carpinteria: VINO },
  {
    sur: [
      ...altos(EJES_SUR),
      puertas(EJES_SUR.slice(0, 2), 1.6),
      sueltos(EJES_SUR.slice(0, 2)),
      ...portal(PORTAL),
      ...PISOS.map((piso) =>
        balconEsquinero({
          en: LARGO_SUR / 2,
          piso,
          frente: 3.8,
          lado: 7.6,
          vuelo: 0.9,
          losa: MURO,
          grueso: 0.4,
          baranda: { color: HIERRO, grosor: 0.04, cada: 0.6 },
          // En la foto las equis miden unos 0,15 m y los barrotes van más juntos: así cabe en su tope.
          equis: 0.4,
        }),
      ),
    ],
    oriente: [
      ...altos(EJES_ORIENTE),
      sueltos(EJES_ORIENTE.slice(FRENTE_AL_BALCON)),
      ...portada(PORTADA, { piedra: PIEDRA_CAFE }),
      ventanas(EJES_ORIENTE.slice(FRENTE_AL_BALCON + 1), 0.5, 2.1),
      faroles(
        [...desdeLaIzquierda(LARGO_ORIENTE, [1.6]), PORTADA - 1.95, PORTADA + 1.95],
        2.6,
        0.7,
      ),
    ],
  },
);
