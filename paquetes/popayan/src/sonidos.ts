import { type Compases, crearProyeccion, type Motor, type Sonidos } from '@popatown/core';
import { ORIGEN } from './origen.ts';
import { RIO } from './suelo/humilladero.ts';
import { TRAMOS } from './suelo/ladera-del-reloj.ts';
import { RIO as AL_OCCIDENTE } from './suelo/occidente.ts';
import type { vehiculos } from './vehiculos.ts';

const { aCoordenada } = crearProyeccion(ORIGEN);
const en = (x: number, z: number) => aCoordenada({ x, z });

/** Un ritmo propio para el ensayo, con bombo, palmas, semillas y una marimba. No copia ninguna canción. */
const ensayoGrande: Compases = {
  bombo: [
    'x.....x...x.....',
    'x.....x...x..x..',
    'x.....x...x.....',
    'x..x..x...x..x..',
    'x.....x...x.....',
    'x.....x...x..x..',
    'x.....x...x.....',
    'x.......x.x.xx..',
  ],
  palmas: [
    '....x.......x...',
    '....x.......x...',
    '....x.......x..x',
    '....x.......x...',
    '....x.......x...',
    '....x.......x...',
    '....x.......x..x',
    '....x..x....x.x.',
  ],
  semillas: Array.from({ length: 8 }, (_, i) => (i % 2 ? 'x.xxx.x.x.xxx.xx' : 'x.xxx.x.x.xxx.x.')),
  bajo: [
    ...[0, 64].flatMap((desde) =>
      (
        [
          [0, 38],
          [6, 38],
          [10, 45],
          [16, 34],
          [22, 34],
          [26, 41],
          [32, 36],
          [38, 36],
          [42, 43],
          [48, 33],
          [54, 33],
          [58, 37],
          [61, 40],
        ] as const
      ).map(([casilla, nota]) => [desde + casilla, nota] as const),
    ),
  ],
  marimba: [
    ...(
      [
        [0, 74],
        [3, 77],
        [6, 81],
        [11, 77],
        [14, 74],
        [19, 74],
        [22, 77],
        [24, 82],
        [30, 81],
        [35, 79],
        [38, 76],
        [40, 72],
        [46, 76],
        [51, 73],
        [54, 76],
        [56, 81],
      ] as const
    ).map(([casilla, nota]) => [casilla, nota] as const),
    [64, 86],
    [67, 81],
    [70, 77],
    [76, 81],
    [83, 82],
    [86, 77],
    [92, 74],
    [99, 84],
    [102, 79],
    [104, 76],
    [110, 79],
    [115, 81],
    [118, 76],
    [120, 73],
    [122, 76],
    [124, 81],
  ],
};

const ensayoPequeno: Compases = {
  bombo: ['x..x..x.x..x....', 'x..x..x.x....x..', 'x..x..x.x..x....', 'x..x..x...x.x...'],
  palmas: ['....x.......x...', '....x.......x.x.', '....x.......x...', '....x..x....x...'],
  semillas: ['..x...x...x...x.', '..x...x...x..xx.', '..x...x...x...x.', '..x.x.x.x.x.xxx.'],
  bajo: [
    [0, 40],
    [6, 43],
    [11, 47],
    [16, 36],
    [22, 40],
    [29, 43],
    [32, 38],
    [38, 42],
    [43, 45],
    [48, 35],
    [54, 39],
    [58, 42],
  ],
  marimba: [
    [2, 79],
    [4, 83],
    [10, 76],
    [18, 79],
    [20, 84],
    [26, 76],
    [34, 78],
    [36, 81],
    [42, 74],
    [50, 78],
    [52, 83],
    [58, 75],
    [60, 78],
  ],
};

/**
 * No hay grabaciones ni medidas del centro: qué suena y dónde sale de la ciudad misma; cuánto, a qué hora y con qué
 * tono es estimado.
 */
export const sonidos: Sonidos = {
  fondos: [
    {
      id: 'parque',
      suena: 'murmullo',
      trazado: [en(0, 0)],
      cerca: 34,
      alcance: 110,
      segun: 'gente',
    },
    {
      id: 'plaza-de-la-biblioteca',
      suena: 'murmullo',
      trazado: [en(103, -135), en(120, -184)],
      cerca: 14,
      alcance: 70,
      segun: 'gente',
    },
    {
      id: 'humilladero',
      suena: 'murmullo',
      trazado: [en(131, -232), en(131, -270)],
      cerca: 9,
      alcance: 60,
      segun: 'andenes',
    },
    {
      // El comercio de la carrera 9, entre las calles 3 y 6.
      id: 'carrera-9',
      suena: 'murmullo',
      trazado: [en(-188, -229), en(-259, -35), en(-296, 63)],
      cerca: 8,
      alcance: 45,
      segun: 'andenes',
    },
    ...[RIO, ...[...TRAMOS, ...AL_OCCIDENTE].map(({ eje }) => eje)].map(
      (eje, i) =>
        ({
          id: `rio-molino-${i + 1}`,
          suena: 'agua',
          trazado: eje.map(([x, z]) => en(x, z)),
          cerca: 7,
          alcance: 65,
        }) as const,
    ),
  ],
  grillos: [
    { hora: 5, fuerza: 0.7 },
    { hora: 6, fuerza: 0 },
    { hora: 17.75, fuerza: 0 },
    { hora: 19, fuerza: 1 },
  ],
  /**
   * Estimado: ninguna fuente dice si la Catedral toca hoy ni a qué horas. Se le pusieron las tres del ángelus, y el
   * tono sale del tamaño de la campana. La Torre del Reloj no suena: su reloj da bien la
   * hora en tres fotos, pero nadie ha confirmado que toque.
   */
  campanas: [
    {
      id: 'catedral',
      en: en(-31, 93),
      tono: 415,
      alcance: 380,
      // Alcanza a las que comen maíz en el parque, a unos 85 m. Estimado.
      espanta: 110,
      toques: [{ horas: [6, 12, 18], golpes: 3, cada: 2.6 }],
    },
  ],
  motores: {
    moto: 'moto',
    motoDeDos: 'moto',
    motoDeAfan: 'moto',
    deportiva: 'moto',
    domicilio: 'moto',
    automatica: 'automatica',
    automaticaDeAfan: 'automatica',
    compacto: 'carro',
    sedan: 'carro',
    camioneta: 'carro',
    campero: 'carro',
    taxi: 'carro',
    buseta: 'diesel',
    busetaRoja: 'diesel',
    busetaVerde: 'diesel',
    furgon: 'diesel',
    motoSola: 'moto',
    deportivaSola: 'moto',
    automaticaSola: 'automatica',
  } satisfies Record<keyof typeof vehiculos, Motor>,
  // Hechos de memoria con la forma general de cada canto, sin copiar una grabación.
  cantos: {
    'barranquero-del-parque': {
      cada: [9, 24],
      notas: [
        { dura: 0.2, tonos: [430, 470, 440] },
        { espera: 0.09, dura: 0.3, tonos: [440, 455, 395] },
      ],
    },
    'barranquero-del-rio': {
      cada: [9, 24],
      notas: [
        { dura: 0.2, tonos: [420, 460, 430] },
        { espera: 0.09, dura: 0.32, tonos: [430, 445, 385] },
      ],
    },
    titiribi: {
      cada: [6, 17],
      notas: [
        { dura: 0.05, tonos: [3300, 3900, 3600] },
        { espera: 0.13, dura: 0.05, tonos: [3300, 3950, 3650] },
        { espera: 0.1, dura: 0.05, tonos: [3400, 4100, 3700] },
        { espera: 0.05, dura: 0.34, tonos: [3700, 4700, 3500], trino: 27 },
      ],
    },
    bichofues: {
      cada: [5, 15],
      notas: [
        { dura: 0.13, tonos: [1900, 3000, 2500], ronca: 0.3 },
        { espera: 0.07, dura: 0.09, tonos: [2100, 2300, 1900], ronca: 0.3 },
        { espera: 0.05, dura: 0.34, tonos: [2100, 3350, 2000], ronca: 0.35 },
      ],
    },
    golondrinas: {
      cada: [0.7, 2.6],
      notas: [
        { dura: 0.06, tonos: [3300, 4600, 3700], ronca: 0.15 },
        { espera: 0.05, dura: 0.05, tonos: [3600, 4900, 4000], ronca: 0.15 },
        { espera: 0.04, dura: 0.22, tonos: [3900, 4300, 3500], trino: 38, ronca: 0.2 },
      ],
    },
  },
  ritmos: { 'baile-grande': ensayoGrande, 'baile-pequeno': ensayoPequeno },
};
