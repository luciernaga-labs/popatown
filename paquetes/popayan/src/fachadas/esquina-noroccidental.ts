import type { Coordenada, Detalle } from '@popatown/core';
import { bajantes, faroles } from './adornos.ts';
import { balconEsquinero } from './balcon-esquinero.ts';
import {
  balcones,
  casona,
  desdeLaIzquierda,
  franja,
  parejos,
  portada,
  puertas,
  ventanas,
} from './casona.ts';
import { HIERRO, TEJA } from './colores.ts';
import type { Receta } from './receta.ts';

// La esquina de la carrera 7 con la calle 4, frente a la Gobernación. OpenStreetMap junta en un contorno
// la casa vino tinto de cuatro pisos y la que sigue hacia el norte, más baja. Se miraron en una foto
// propia del 29-12-2026.

/** Más claro que en la foto: a la sombra el juego lo oscurece hasta el tono de ella. */
const VINO = 0x937069;
const PIEDRA_CAFE = 0x8a7d72;
const MURO = 0xf6f5f2;

/** Metros de la carrera 7 que ocupan los cuatro pisos. En la foto dan entre 4 y 8: estimado. */
const LARGO_ALTO = 8;
const LARGO_BAJO = 24;
/** Lo que sigue después de los cuatro pisos. Las dos primeras esquinas están a 8 m de la calle 4. */
const CASA_BAJA: readonly Coordenada[] = [
  [-76.6065039, 2.44278],
  [-76.6065777, 2.4425767],
  [-76.6067298, 2.4426316],
  [-76.6067206, 2.4426569],
  [-76.606687, 2.4427494],
  [-76.6066535, 2.4427373],
  [-76.6066224, 2.442823],
];

const LARGO_SUR = 18;
/** Losas de los balcones de los pisos 2 y 3. */
const PISOS = [4.3, 7.7] as const;
/** La cantidad y los puestos hacia el occidente son estimados: la foto solo muestra la esquina. */
const EJES_SUR = desdeLaIzquierda(LARGO_SUR, [2.2, 5.8, 9.4, 13, 16.4]);
const EJES_CARRERA_7 = parejos(LARGO_ALTO, 2);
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

const enLaBaja = (puestos: readonly number[]) => desdeLaIzquierda(LARGO_BAJO, puestos);
const EJES_BAJOS = enLaBaja([6.4, 10.4, 14.4, 18.4, 22.2]);

const alta = casona(
  14,
  { muro: MURO, techo: 0x8a5a45, carpinteria: VINO },
  {
    sur: [
      ...altos(EJES_SUR),
      puertas(EJES_SUR.slice(0, 4), 1.6),
      ...portal(PORTAL),
      ...PISOS.map((piso) =>
        balconEsquinero({
          en: LARGO_SUR / 2,
          piso,
          frente: 3.8,
          lado: LARGO_ALTO - 0.4,
          vuelo: 0.9,
          losa: MURO,
          grueso: 0.4,
          baranda: { color: HIERRO, grosor: 0.04, cada: 0.6 },
          // En la foto las equis miden unos 0,15 m y los barrotes van más juntos: así cabe en su tope.
          equis: 0.4,
        }),
      ),
    ],
    oriente: [...altos(EJES_CARRERA_7), faroles([-2.4], 2.6, 0.7)],
  },
);

/**
 * De la casa baja se ven la portada, con un farol a cada lado, y una fila de balcones sobre ménsulas. Su
 * altura, el largo y la cantidad de balcones son estimados.
 */
const baja = casona(
  8.5,
  { muro: MURO, techo: TEJA },
  {
    oriente: [
      franja(),
      ...portada(enLaBaja([1.9])[0] ?? 0, { piedra: PIEDRA_CAFE }),
      faroles(enLaBaja([0.35, 3.9]), 2.6),
      ...balcones(EJES_BAJOS, { barrotes: 6 }),
      ventanas(EJES_BAJOS, 0.5, 2.1),
      bajantes(enLaBaja([8.4, 16.4]), 8.5),
    ],
  },
);

export const esquinaNoroccidental: Receta = {
  ...alta,
  fachada: { ...alta.fachada, cuerpos: [{ ...baja.fachada, contorno: CASA_BAJA, altura: 8.5 }] },
};
