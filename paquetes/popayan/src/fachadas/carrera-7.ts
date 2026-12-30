import type { Coordenada, Cuerpo, Detalle, Pieza } from '@popatown/core';
import { bajantes, faroles } from './adornos.ts';
import { asomar, pinaculos, relieve, sobreLaCalle } from './calle-4.ts';
import { balcones, casona, franja, rejas, ventanas } from './casona.ts';
import type { Receta } from './receta.ts';

// Carrera 7, de la calle 4 a la 3. La acera occidental se miró en fotos de alejo1595 (8-08-2016); el Panteón, en
// una de Bernard Gagnon (20-01-2020), y su gris, en una de Alejandro (29-12-2026). Los puestos se contaron; las
// medidas van en proporción a las personas y al largo del mapa, con ±15 %.

const PIEDRA = 0xb79f7c;
const OCRE = 0xcdb796;
const HUECO = 0x3a3733;
const HIERRO = 0x1e1c1c;

// --- Acera occidental: metros desde la casa de la calle 4 hacia el norte, y metros desde el muro hacia la calle ---

const SUR: Coordenada = [-76.6065111, 2.4427822];
const NORTE: Coordenada = [-76.606332, 2.4432846];
const acera = sobreLaCalle(SUR, NORTE);
const LARGO = 59.05;
/** Donde termina la casa de balcones y empieza la Plaza Colonial. */
const LINDERO = 20.3;

const enLaCasa = (...puestos: readonly number[]) => puestos.map((s) => s - LINDERO / 2);
/** El piñón parte la Plaza Colonial en dos tramos. */
const PINON = [38.7, 45.1] as const;
const alSurDelPinon = (...puestos: readonly number[]) =>
  puestos.map((s) => s - (LINDERO + PINON[0]) / 2);
const alNorteDelPinon = (...puestos: readonly number[]) =>
  puestos.map((s) => s - (PINON[1] + LARGO) / 2);

const [PORTADA_BLANCA = 0] = enLaCasa(17.4);
const EJES_DE_LA_CASA = enLaCasa(2, 5.6, 9.2, 12.8, 17.4);
const casaDeBalcones: readonly Detalle[] = [
  franja(4.05, 0.28, 0.14),
  ...balcones(EJES_DE_LA_CASA, { piso: 4.4, ancho: 1.9, color: 0x2b3a55 }),
  ventanas(enLaCasa(2, 9.2, 12.8), 1.1, 2, 1.1),
  rejas(enLaCasa(2, 9.2, 12.8), 1.1, 2, 1.1),
  ventanas(enLaCasa(5.6), 0, 2.7, 1.5),
  // Portada blanca, con pilastras y dintel recto.
  ventanas([PORTADA_BLANCA], 0, 2.7, 1.3),
  relieve([PORTADA_BLANCA - 1, PORTADA_BLANCA + 1], 0.55, 0, 2.95, 0.16, 0xf3f1ea),
  relieve([PORTADA_BLANCA], 2.7, 2.95, 0.5, 0.18, 0xf3f1ea),
  relieve([PORTADA_BLANCA], 3, 3.45, 0.16, 0.3, 0xf3f1ea),
  faroles([PORTADA_BLANCA - 1.65, PORTADA_BLANCA + 1.65], 2.5),
  bajantes(enLaCasa(0.6, 11), 8.4, 0.3),
];

/** Galería corrida del segundo piso: ocho huecos entre pies derechos, sobre una repisa con canecillos. */
const galeria = (en: number, ancho: number): readonly Detalle[] => {
  const paso = ancho / 8;
  return [
    {
      tipo: 'vano',
      en: [en],
      ancho,
      base: 4.75,
      alto: 2.35,
      fondo: 0.35,
      marco: { ancho: 0.16, color: OCRE },
      color: HUECO,
    },
    relieve(
      Array.from({ length: 7 }, (_, i) => en - ancho / 2 + paso * (i + 1)),
      0.24,
      4.75,
      2.35,
      0.06,
      OCRE,
    ),
    relieve([en], ancho + 0.7, 4.38, 0.22, 0.28, OCRE),
  ];
};

/** Ventana alta con reja, marco ocre y cornisa. */
const ventanaAlta = (en: readonly number[]): readonly Detalle[] => [
  {
    tipo: 'vano',
    en,
    ancho: 1.25,
    base: 1.05,
    alto: 2.2,
    fondo: 0.25,
    marco: { ancho: 0.24, color: OCRE },
    color: 0x55605f,
  },
  rejas(en, 1.05, 2.2, 1.25),
  relieve(en, 2.05, 3.5, 0.2, 0.28, OCRE),
];

/** Portada de piedra con frontón de triángulo. */
const portadaConFronton = (en: number): readonly Detalle[] => [
  {
    tipo: 'vano',
    en: [en],
    ancho: 1.4,
    base: 0,
    alto: 2.75,
    fondo: 0.35,
    marco: { ancho: 0.2, color: PIEDRA },
    color: 0x2a1d17,
  },
  relieve([en - 1.15, en + 1.15], 0.55, 0, 2.95, 0.2, PIEDRA),
  relieve([en], 3.1, 2.95, 0.4, 0.26, PIEDRA),
  {
    tipo: 'silueta',
    en: [en],
    base: 3.35,
    puntos: [
      [-1.65, 0],
      [0, 0.85],
      [1.65, 0],
    ],
    vuelo: 0.3,
    fondo: 0,
    color: PIEDRA,
  },
  faroles([en - 1.95, en + 1.95], 2.5, 0.75),
];

const [PORTADA_DEL_FRONTON = 0, GALERIA = 0] = alSurDelPinon(22.8, 31.9);
const [ARQUERIA = 0] = alNorteDelPinon(51.9);
const ZOCALO: Detalle = { tipo: 'relieve', base: 0, alto: 0.9, vuelo: 0.07, color: OCRE };

const galeriaDelSur: readonly Detalle[] = [
  ZOCALO,
  ...portadaConFronton(PORTADA_DEL_FRONTON),
  // La ventana sola que hay encima.
  {
    tipo: 'vano',
    en: [PORTADA_DEL_FRONTON],
    ancho: 0.95,
    base: 5,
    alto: 1.7,
    fondo: 0.25,
    marco: { ancho: 0.16, color: OCRE },
    color: HUECO,
  },
  ...galeria(GALERIA, 12.4),
  ...ventanaAlta([-4.2, 0, 4.2].map((puesto) => GALERIA + puesto)),
];

const galeriaDelNorte: readonly Detalle[] = [
  ZOCALO,
  ...galeria(ARQUERIA, 12.4),
  // Cinco arcos bajo una moldura que los encuadra.
  {
    tipo: 'vano',
    en: [-4.6, -2.3, 0, 2.3, 4.6].map((puesto) => ARQUERIA + puesto),
    ancho: 1.3,
    base: 0.95,
    alto: 2.15,
    forma: 'arco',
    fondo: 0.25,
    marco: { ancho: 0.14, color: OCRE },
    color: HUECO,
  },
  relieve([ARQUERIA], 12.2, 3.6, 0.25, 0.22, OCRE),
  relieve([ARQUERIA - 5.95, ARQUERIA + 5.95], 0.3, 0.9, 2.7, 0.1, OCRE),
];

/** El piñón: portada de piedra con un arco, y encima una ventana entre dos remates. */
const pinon: readonly Detalle[] = [
  {
    tipo: 'silueta',
    en: [0],
    base: 7.98,
    puntos: [
      [-3.2, 0],
      [-3.2, 0.25],
      [0, 2.3],
      [3.2, 0.25],
      [3.2, 0],
    ],
    vuelo: 0.03,
    fondo: 1.2,
  },
  {
    tipo: 'vano',
    en: [0],
    ancho: 1.6,
    base: 0,
    alto: 3,
    forma: 'arco',
    fondo: 0.35,
    marco: { ancho: 0.26, color: PIEDRA },
    color: 0x2a1d17,
  },
  relieve([-1.45, 1.45], 0.7, 0, 3.5, 0.22, PIEDRA),
  relieve([0], 3.7, 3.5, 0.22, 0.3, PIEDRA),
  relieve([0], 3.4, 3.72, 0.95, 0.16, PIEDRA),
  relieve([0], 3.9, 4.67, 0.22, 0.36, PIEDRA),
  pinaculos([-1.6, 1.6], 4.89, PIEDRA),
  {
    tipo: 'vano',
    en: [0],
    ancho: 0.95,
    base: 5.1,
    alto: 1.75,
    fondo: 0.25,
    marco: { ancho: 0.24, color: PIEDRA },
    color: HUECO,
  },
  {
    tipo: 'silueta',
    en: [0],
    base: 7.1,
    puntos: [
      [-0.95, 0],
      [0, 0.5],
      [0.95, 0],
    ],
    vuelo: 0.2,
    fondo: 0,
    color: PIEDRA,
  },
  faroles([-2.5, 2.5], 2.5, 0.75),
];

const BLANCO = 0xf6f4ee;
const TEJA = 0x7a5545;
/** Son tres piezas largas: con los 6 mm de siempre la casa crecería más de medio metro cuadrado. */
const ASOMO = 0.003;
/** `sesgo`: lo que se corre la esquina de atrás donde el lindero no es perpendicular a la calle. */
const pieza = (desde: number, hasta: number, hondo: number, sesgo = 0) =>
  asomar(
    [acera(desde, 0), acera(hasta, 0), acera(hasta, -hondo), acera(desde + sesgo, -hondo)],
    ASOMO,
  );
const cuerpoDe = (receta: Receta, contorno: readonly Coordenada[]): Cuerpo => ({
  ...receta.fachada,
  contorno,
  altura: receta.altura ?? 0,
});

const plaza = casona(7.9, { muro: BLANCO, techo: TEJA }, { oriente: galeriaDelSur });

/** La casa de balcones y la Plaza Colonial. El costado de la calle 3 no se ha visto: va liso. */
const aceraOccidental: Receta = {
  ...plaza,
  contorno: [
    [-76.6067372, 2.4434314],
    NORTE,
    SUR,
    [-76.6066224, 2.442823],
    [-76.606571, 2.4429641],
    [-76.606736, 2.4430239],
    [-76.6066777, 2.4431841],
    [-76.6068097, 2.443232],
  ],
  fachada: {
    ...plaza.fachada,
    cuerpos: [
      cuerpoDe(
        casona(8.4, { muro: BLANCO, techo: TEJA }, { oriente: casaDeBalcones }),
        pieza(0, LINDERO, 8.8, 0.09),
      ),
      {
        contorno: pieza(PINON[0], PINON[1], 5),
        altura: 8,
        techo: 'plano',
        colores: { muro: BLANCO, hierro: HIERRO },
        frentes: [{ mira: 'oriente', pisos: [], detalles: pinon }],
      },
      cuerpoDe(
        casona(7.9, { muro: BLANCO, techo: TEJA }, { oriente: galeriaDelNorte }),
        pieza(PINON[1], LARGO, 9),
      ),
    ],
  },
};

// --- Panteón de los Próceres, entre la Gobernación y el teatro ---

const GRIS = 0xa9aeb2;
const GRIS_CLARO = 0xd9dbda;
/** Desde el teatro hacia el sur; lo que va hacia la calle es positivo. */
const panteonEn = sobreLaCalle([-76.606372, 2.4428766], [-76.6063945, 2.4428069]);
const ANCHO = 8.05;
/** Lo que el muro queda detrás de las columnas. Estimado. */
const PORTICO = 1.3;
const FRISO = 9;
const FRONTON = 10.2;

const PLANTA: readonly Coordenada[] = [
  panteonEn(0.02, -PORTICO),
  [-76.6061032, 2.4427911],
  [-76.6061139, 2.4427573],
  [-76.6061251, 2.442722],
  panteonEn(ANCHO, -PORTICO),
];
const COLUMNAS = [-3.2, -2.1, 2.1, 3.2];

/** Columnas pareadas sobre pedestales altos. El capitel corintio va sin hojas y el fuste sin estrías. */
const columnas: Detalle = {
  tipo: 'adorno',
  en: COLUMNAS,
  base: 2,
  separacion: 0.75,
  piezas: [
    {
      forma: 'torno',
      pie: [0, 0, 0],
      perfil: [
        [0.46, 0],
        [0.46, 0.25],
        [0.36, 0.4],
        [0.3, 6.1],
        [0.5, 6.85],
        [0.5, 7],
      ],
      lados: 8,
      color: GRIS_CLARO,
    } satisfies Pieza,
  ],
};
const pedestal = (
  en: readonly number[],
  ancho: number,
  [de, a]: readonly [number, number],
  sale: number,
): Detalle => ({
  tipo: 'adorno',
  en,
  base: de,
  separacion: 0.65,
  piezas: [
    {
      forma: 'caja',
      centro: [0, (a - de) / 2, 0],
      medidas: [ancho, a - de, 1.3 + sale * 2],
      color: GRIS,
    },
  ],
});

const frentePanteon: readonly Detalle[] = [
  {
    tipo: 'vano',
    en: [0],
    ancho: 1.9,
    base: 0.02,
    alto: 4.6,
    forma: 'arco',
    fondo: 0.4,
    marco: { ancho: 0.32, color: GRIS_CLARO },
    color: 0x2b2a29,
  },
  relieve([0], 3.2, 5.3, 0.28, 0.35, GRIS_CLARO),
  // La placa lisa donde va la leyenda.
  relieve([0], 2.9, 6.1, 1.5, 0.1, GRIS_CLARO),
  // Rejas bajas entre los pedestales.
  pedestal([-2.65, 2.65], 2.2, [0, 0.3], 0),
  pedestal([-2.65, 2.65], 2.05, [0.3, 1.75], -0.06),
  pedestal([-2.65, 2.65], 2.2, [1.75, 2], 0),
  columnas,
];

const panteon: Receta = {
  altura: FRISO,
  contorno: PLANTA,
  fachada: {
    techo: 'plano',
    desgaste: 0.6,
    colores: { muro: GRIS, piedra: GRIS_CLARO },
    frentes: [{ mira: 'occidente', pisos: [], detalles: frentePanteon }],
    cuerpos: [
      // El entablamento y el frontón vuelan hasta la línea de las columnas.
      {
        contorno: [
          panteonEn(0.02, 0),
          panteonEn(0.02, -4),
          panteonEn(ANCHO, -4),
          panteonEn(ANCHO, 0),
        ],
        desde: FRISO,
        altura: FRONTON,
        techo: 'plano',
        colores: { muro: GRIS },
        frentes: [
          {
            mira: 'occidente',
            pisos: [],
            detalles: [
              { tipo: 'relieve', base: FRISO + 0.35, alto: 0.12, vuelo: 0.1, color: GRIS_CLARO },
              { tipo: 'relieve', base: FRONTON - 0.3, alto: 0.3, vuelo: 0.4, color: GRIS_CLARO },
              {
                tipo: 'silueta',
                en: [0],
                base: FRONTON,
                puntos: [
                  [-4, 0],
                  [0, 1.9],
                  [4, 0],
                ],
                vuelo: 0,
                fondo: 1.5,
              },
              ...([-1, 1] as const).map(
                (lado): Detalle => ({
                  tipo: 'silueta',
                  en: [0],
                  base: FRONTON,
                  puntos: [
                    [lado * 4.02, 0],
                    [lado * 4.02, 0.3],
                    [0, 2.2],
                    [0, 1.9],
                  ],
                  vuelo: 0.4,
                  color: GRIS_CLARO,
                }),
              ),
            ],
          },
        ],
      },
      // El ático, detrás del frontón, con su balaustrada.
      {
        contorno: [
          panteonEn(0.4, -3),
          panteonEn(0.4, -9),
          panteonEn(ANCHO - 0.4, -9),
          panteonEn(ANCHO - 0.4, -3),
        ],
        desde: FRISO,
        altura: 12.2,
        techo: 'plano',
        colores: { muro: GRIS, piedra: GRIS_CLARO },
        frentes: [
          {
            mira: 'occidente',
            pisos: [],
            detalles: [
              { tipo: 'relieve', base: 11.95, alto: 0.25, vuelo: 0.25, color: GRIS_CLARO },
              {
                tipo: 'baranda',
                en: [0],
                ancho: ANCHO - 1,
                base: 12.2,
                alto: 0.9,
                material: 'balaustres',
                vuelo: 0,
                cantidad: 14,
              },
            ],
          },
        ],
      },
    ],
  },
};

export const carrera7: Readonly<Record<string, Receta>> = {
  'conjunto-9900478': aceraOccidental,
  'edificio-712154914': panteon,
};
