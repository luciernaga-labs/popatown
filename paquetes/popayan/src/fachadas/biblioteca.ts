import {
  type Coordenada,
  crearProyeccion,
  type Detalle,
  type Fachada,
  type Pieza,
} from '@popatown/core';
import { ORIGEN } from '../origen.ts';
import { PLANTA } from '../suelo/biblioteca.ts';
import { desdeElMuro } from '../suelo/sitio.ts';
import { franja } from './casona.ts';
import type { Receta } from './receta.ts';

// Biblioteca del Banco de la República, hoy Centro Cultural de Popayán (carrera 6 # 2-78). El ritmo de las
// columnas del oriente, la puerta y las ventanas se calcularon sobre fotos de Wikimedia Commons; las alturas y el
// fondo de la galería (5 m) son estimados. El costado norte sale de fotos propias del proyecto, del 30 de
// diciembre de 2026, con las alturas apretadas: de verdad la plaza de ese lado está más abajo.

const CONCRETO = 0xe9e5da;
const SOMBRA = 0x4a443d;
const LAMAS = 0x7d7568;
const colores = { muro: 0xf4f1ea, piedra: CONCRETO, carpinteria: SOMBRA };

/** Metros desde el piso de la plataforma. */
const CIELO_RASO = 6.4;
/** Del muro de la sala al centro de las columnas. */
const HASTA_LAS_COLUMNAS = 3.9;

const redondear = (metros: number) => Math.round(metros * 100) / 100;

/** Las del oriente van en tres grupos de cuatro, y entre grupo y grupo quedan las gradas. */
const AL_ORIENTE = [5.46, 7.64, 12, 20.05, 24.41, 26.59, 30.95, 39, 43.36, 45.54].map((alNorte) =>
  redondear(alNorte - 25.4),
);
const AL_SUR = Array.from({ length: 8 }, (_, i) => redondear(18.98 - (i + 1) * 4.145));
/** Por el norte solo las hay junto a la esquina: después el muro sale casi hasta el borde del techo. */
const AL_NORTE = [-15.51, -11.12];
const VENTANITAS = [-18.85, 0.1, 19.05];
const PUERTA = { en: -9.4, ancho: 3.6, alto: 2.6, reja: 3.2 };

/** Se abre arriba hacia los cuatro lados, como un arco. */
const abiertaArriba = (en: readonly number[], separacion = HASTA_LAS_COLUMNAS): Detalle => ({
  tipo: 'adorno',
  en,
  base: 0,
  separacion,
  piezas: [
    {
      forma: 'torno',
      pie: [0, 0, 0],
      // Los radios llegan a la esquina del cuadrado.
      perfil: [
        [0.38, 0],
        [0.38, 4.3],
        [0.52, 5.2],
        [0.85, 5.9],
        [1.52, CIELO_RASO],
      ],
      lados: 4,
      color: CONCRETO,
    },
  ],
});

const columnas = (en: readonly number[]): Detalle[] => [
  abiertaArriba(en),
  // Un adorno no estorba al caminar: este tronco, escondido adentro, sí.
  {
    tipo: 'columna',
    forma: 'cuadrada',
    en,
    ancho: 0.4,
    base: 0,
    alto: 1,
    separacion: HASTA_LAS_COLUMNAS,
  },
  // En el muro de la sala hay una pilastra frente a cada columna.
  { tipo: 'relieve', en, ancho: 0.5, base: 0, alto: CIELO_RASO, vuelo: 0.2, color: CONCRETO },
];

const lamas = (centro: number, ancho: number, cuantas: number) =>
  Array.from({ length: cuantas }, (_, i) =>
    redondear(centro + ((i + 0.5) / cuantas - 0.5) * ancho),
  );

const BALCONES = AL_SUR.slice(1).map((en) => redondear(en + 4.145 / 2));

const frentes: Fachada['frentes'] = [
  {
    mira: 'oriente',
    pisos: [],
    detalles: [
      ...columnas(AL_ORIENTE),
      { tipo: 'vano', en: [PUERTA.en], ancho: PUERTA.ancho, base: 0, alto: PUERTA.alto },
      {
        tipo: 'vano',
        en: [PUERTA.en],
        ancho: PUERTA.ancho,
        base: PUERTA.alto + 0.15,
        alto: PUERTA.reja,
        color: SOMBRA,
      },
      {
        tipo: 'relieve',
        en: lamas(PUERTA.en, PUERTA.ancho, 12),
        ancho: 0.12,
        base: PUERTA.alto + 0.15,
        alto: PUERTA.reja,
        vuelo: 0.15,
        color: LAMAS,
      },
      {
        tipo: 'relieve',
        en: [PUERTA.en],
        ancho: PUERTA.ancho + 0.5,
        base: 0,
        alto: PUERTA.alto + PUERTA.reja + 0.4,
        vuelo: 0.25,
        borde: 0.25,
        color: CONCRETO,
      },
      { tipo: 'vano', en: VENTANITAS, ancho: 0.9, base: 3.7, alto: 1.4, marco: { ancho: 0.12 } },
    ],
  },
  {
    // En la foto de la esquina se ven tres balcones seguidos. Que sigan hasta el fondo es un supuesto.
    mira: 'sur',
    pisos: [],
    detalles: [
      ...columnas(AL_SUR),
      { tipo: 'vano', en: BALCONES, ancho: 1.3, base: 0.9, alto: 1.7 },
      { tipo: 'vano', en: BALCONES, ancho: 1.3, base: 3.9, alto: 1.5 },
      { tipo: 'relieve', en: BALCONES, ancho: 2.2, base: 3.2, alto: 0.95, vuelo: 0.8 },
    ],
  },
  { mira: 'norte', pisos: [], detalles: columnas(AL_NORTE) },
];

const BARANDA = 0xe3dcc4;
/** Los dos balcones, uno sobre otro, encima de la puerta. */
const EN_LA_ENTRADA = -3.4;
const ANCHO_DEL_BALCON = 4.4;
const balconDeListones = (piso: number, alto: number): Detalle[] => [
  { tipo: 'vano', en: [EN_LA_ENTRADA], ancho: ANCHO_DEL_BALCON, base: piso, alto, color: SOMBRA },
  {
    tipo: 'relieve',
    en: lamas(EN_LA_ENTRADA, ANCHO_DEL_BALCON, 18),
    ancho: 0.1,
    base: piso,
    alto,
    vuelo: 0.14,
    color: 0xd6d0c0,
  },
  {
    tipo: 'relieve',
    en: [EN_LA_ENTRADA],
    ancho: ANCHO_DEL_BALCON + 0.4,
    base: piso - 0.2,
    alto: 0.2,
    vuelo: 0.95,
    color: CONCRETO,
  },
  {
    tipo: 'adorno',
    en: [EN_LA_ENTRADA],
    base: piso,
    separacion: 0.88,
    piezas: [
      ...[0.12, 0.68].map(
        (y): Pieza => ({
          forma: 'caja',
          centro: [0, y, 0],
          medidas: [ANCHO_DEL_BALCON + 0.3, 0.07, 0.07],
          color: BARANDA,
        }),
      ),
      ...lamas(0, ANCHO_DEL_BALCON + 0.3, 20).map(
        (x): Pieza => ({
          forma: 'caja',
          centro: [x, 0.4, 0],
          medidas: [0.05, 0.5, 0.05],
          color: BARANDA,
        }),
      ),
    ],
  },
];

/** Liso y blanco, con ventanas angostas, los dos balcones y la puerta de reja. */
const muroDelNorte: Fachada['frentes'] = [
  {
    mira: 'norte',
    pisos: [],
    detalles: [
      { tipo: 'vano', en: [EN_LA_ENTRADA], ancho: 3.4, base: 0, alto: 2.15, color: SOMBRA },
      {
        tipo: 'relieve',
        en: lamas(EN_LA_ENTRADA, 3.4, 12),
        ancho: 0.05,
        base: 0,
        alto: 2.15,
        vuelo: 0.06,
        color: 0x2a2825,
      },
      ...balconDeListones(2.6, 1.6),
      ...balconDeListones(4.65, 1.6),
      { tipo: 'vano', en: [-12, -8.6], ancho: 0.4, base: 1, alto: 1.9, color: SOMBRA },
      { tipo: 'vano', en: [-10.3], ancho: 0.4, base: 3.9, alto: 1.4, color: SOMBRA },
    ],
  },
];

/** La esquina nororiental de la sala y la noroccidental. */
const NORORIENTE: Coordenada = [-76.6053582, 2.4435196];
const NOROCCIDENTE: Coordenada = [-76.6056308, 2.4436152];
const { aCoordenada } = crearProyeccion(ORIGEN);
const alNorte = desdeElMuro(NORORIENTE, NOROCCIDENTE, 1);
const [DESDE_LA_ESQUINA, LARGO_DEL_NORTE, SALE_AL_NORTE] = [5.6, 32.2, 3.2];

/** Media anchura en grados: unos 20 cm. */
const MEDIA = 0.0000018;

/** Las dos columnas de las esquinas no quedan frente a la sala: las pone el techo, y esto es lo que estorba. */
const deEsquina = ([lon, lat]: Coordenada) => ({
  contorno: [
    [lon - MEDIA, lat - MEDIA],
    [lon + MEDIA, lat - MEDIA],
    [lon + MEDIA, lat + MEDIA],
    [lon - MEDIA, lat + MEDIA],
  ] satisfies Coordenada[],
  desde: 0.01,
  altura: CIELO_RASO - 0.05,
  techo: 'plano' as const,
  colores,
  frentes: [],
});

export const biblioteca: Readonly<Record<string, Receta>> = {
  'edificio-558017227': {
    // La sala. OpenStreetMap trae lo que cubre el techo.
    contorno: [[-76.6057434, 2.4432505], [-76.6054803, 2.4431708], NORORIENTE, NOROCCIDENTE],
    altura: CIELO_RASO,
    fachada: {
      techo: 'plano',
      desgaste: 0.4,
      colores,
      frentes,
      cuerpos: [
        {
          contorno: PLANTA,
          desde: CIELO_RASO,
          altura: 7.1,
          antepecho: 0.6,
          techo: 'plano',
          colores,
          frentes: [
            {
              mira: 'oriente',
              pisos: [],
              detalles: [franja(CIELO_RASO, 0.18, 0.04), abiertaArriba([-24.36, 24.36], -1.1)],
            },
            { mira: 'sur', pisos: [], detalles: [franja(CIELO_RASO, 0.18, 0.04)] },
            { mira: 'norte', pisos: [], detalles: [franja(CIELO_RASO, 0.18, 0.04)] },
          ],
        },
        {
          contorno: [
            alNorte(-0.05, DESDE_LA_ESQUINA),
            alNorte(SALE_AL_NORTE, DESDE_LA_ESQUINA),
            alNorte(SALE_AL_NORTE, LARGO_DEL_NORTE),
            alNorte(-0.05, LARGO_DEL_NORTE),
          ].map(aCoordenada),
          desde: 0.01,
          altura: CIELO_RASO,
          techo: 'plano',
          colores,
          frentes: muroDelNorte,
        },
        deEsquina([-76.6054583, 2.4431275]),
        deEsquina([-76.6053135, 2.4435411]),
      ],
    },
  },
};
