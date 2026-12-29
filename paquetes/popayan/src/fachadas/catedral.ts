import type { Coordenada, Detalle } from '@popatown/core';
import { estatuas, faroles } from './adornos.ts';
import type { Receta } from './receta.ts';

// Medidas de la ficha 05: foto de Bernard Gagnon (20-01-2020), escalada con el ancho de OpenStreetMap.
// Error esperado: 7 % en la fachada y 3 m en la cúpula. Lo que dice «estimado» no se pudo medir.

/** Molduras, marcos y recuadros. En 2005 y 2008 casi no se veían grises; en 2020, sí. */
const GRIS = 0x95959e;
/** Ladrillo a la vista y teja oscura. */
const NAVES = { muro: 0xb99a78, techo: 0x6b4a38 };

/**
 * El muro del frente es un solo plano. OpenStreetMap adelanta 3,6 m el centro, pero en las fotos lo
 * único que avanza son las columnas.
 */
const ORIENTE: Coordenada = [-76.6063845, 2.4413057];
const OCCIDENTE: Coordenada = [-76.6066128, 2.4413804];
/** Donde terminan los dos cuerpos blancos y empiezan las naves: 4 m atrás. Estimado. */
const CORTE_ORIENTE: Coordenada = [-76.6063962, 2.4412717];
const CORTE_OCCIDENTE: Coordenada = [-76.6066245, 2.4413464];
/** El ábside, de occidente a oriente. En OpenStreetMap mide 11,7 m de ancho y trae dos puntos más. */
const ABSIDE: readonly Coordenada[] = [
  [-76.6066939, 2.440928],
  [-76.6066899, 2.440895],
  [-76.6066669, 2.4408708],
  [-76.6066467, 2.4408648],
  [-76.6066258, 2.4408671],
  [-76.6066075, 2.4408774],
  [-76.6065945, 2.440894],
];
/** De occidente a oriente por detrás: costados, crucero y ábside. */
const ATRAS: readonly Coordenada[] = [
  [-76.6067601, 2.4409507],
  ...ABSIDE,
  [-76.6065328, 2.4408729],
  [-76.6064399, 2.4411441],
];
/**
 * La nave alta, del mismo ancho que el ábside: estimado. En la foto de frente no asoma a los lados
 * del segundo cuerpo, así que no puede ser más ancha que él.
 */
const NAVE_CENTRAL: readonly Coordenada[] = [
  [-76.6065599, 2.4413253],
  ...ABSIDE,
  [-76.6064599, 2.4412925],
];
/** Alero de las naves laterales. Estimado: más altas, de frente se les vería la teja. */
const ALTO_LATERALES = 10.5;
/** 13,9 m de ancho, centrado sobre la puerta. Medio metro detrás del muro y 3,4 m de fondo: estimado. */
const SEGUNDO_CUERPO: readonly Coordenada[] = [
  [-76.6065594, 2.4413582],
  [-76.6064407, 2.4413194],
  [-76.6064502, 2.4412903],
  [-76.6065689, 2.4413292],
];

/** Hasta la bola. Medido en la foto de Alejandro (29-12-2026) a partir del radio de la cúpula: ±1 m. */
const ALTO_LINTERNA = 39.7;

/** Las seis columnas exentas, de a tres por lado. Las dos del centro avanzan más. */
const CENTRALES = [-3.1, 3.1];
const LATERALES = [-9.7, -6.3, 6.3, 9.7];
/** Medias columnas a los lados de cada columna central. */
const MEDIAS = [-4, -2, 2, 4];
const PUERTAS = [-7.8, 7.8];
/** Lo que se hunden las puertas y el vitral. Estimado: la foto es de frente. */
const FONDO_PUERTA = 0.5;
const PORTON = 0x47251e;

/** La bola y la aguja de la linterna, sobre el centro de la cúpula. */
const PUNTA_DE_LA_CUPULA: Detalle = {
  tipo: 'torneado',
  en: [1.917],
  base: ALTO_LINTERNA - 0.1,
  separacion: -38.867,
  perfil: [
    [0, 0],
    [0.3, 0.3],
    [0.06, 0.6],
    [0.03, 2.6],
  ],
  color: 0x4b4c4e,
};

const primerCuerpo: readonly Detalle[] = [
  PUNTA_DE_LA_CUPULA,
  // De pie sobre la cornisa de las columnas centrales.
  estatuas(CENTRALES, 11.45, 1.6),
  // Cuelgan a unos 6,9 m. El tamaño es estimado.
  faroles([-8, 0, 8], 6.6, 0.7),
  // Columnas, cada una con el recuadro de su pedestal.
  ...columna(CENTRALES, 0.92, 1.3),
  ...columna(LATERALES, 0.92, 0.55),
  ...columna(MEDIAS, 0.8, 0),
  // Dados sobre las columnas y cornisa que se quiebra encima de ellas.
  { tipo: 'relieve', en: CENTRALES, ancho: 1.15, base: 9.2, alto: 1.1, vuelo: 1.87 },
  { tipo: 'relieve', en: LATERALES, ancho: 1.15, base: 9.2, alto: 1.1, vuelo: 1.12 },
  { tipo: 'relieve', en: MEDIAS, ancho: 1, base: 9.2, alto: 1.1, vuelo: 0.5 },
  { tipo: 'relieve', base: 10.3, alto: 1.15, vuelo: 0.8, denticulos: true },
  { tipo: 'relieve', en: CENTRALES, ancho: 3.4, base: 10.3, alto: 1.15, vuelo: 1.2 },
  { tipo: 'relieve', en: CENTRALES, ancho: 1.6, base: 10.3, alto: 1.15, vuelo: 2.3 },
  { tipo: 'relieve', en: LATERALES, ancho: 1.6, base: 10.3, alto: 1.15, vuelo: 1.55 },
  // Pilastras de las esquinas.
  { tipo: 'relieve', en: [-12.3, 12.3], ancho: 1.2, base: 0, alto: 10.3, vuelo: 0.15 },
  {
    tipo: 'vano',
    en: [0],
    ancho: 2.35,
    base: 0,
    alto: 4.5,
    forma: 'arco',
    marco: { ancho: 0.35 },
    fondo: FONDO_PUERTA,
    color: PORTON,
  },
  {
    tipo: 'vano',
    en: PUERTAS,
    ancho: 1.5,
    base: 0,
    alto: 3,
    forma: 'rebajado',
    fondo: FONDO_PUERTA,
    color: PORTON,
  },
  {
    tipo: 'relieve',
    en: PUERTAS,
    ancho: 2,
    base: 0,
    alto: 3.9,
    vuelo: 0.1,
    borde: 0.2,
    color: GRIS,
  },
];

const segundoCuerpo: readonly Detalle[] = [
  // El vitral.
  {
    tipo: 'vano',
    en: [0],
    ancho: 1.6,
    base: 11.9,
    alto: 2.6,
    forma: 'arco',
    marco: { ancho: 0.3 },
    fondo: 0.3,
    color: 0x2a2b30,
  },
  // Pilastras dobles.
  {
    tipo: 'relieve',
    en: [-6.6, -6, -3.3, -2.7, 2.7, 3.3, 6, 6.6],
    ancho: 0.45,
    base: 11.9,
    alto: 4.3,
    vuelo: 0.15,
  },
  // Paneles. Sus esquinas recortadas están pendientes.
  {
    tipo: 'relieve',
    en: [-4.6, 4.6],
    ancho: 1.5,
    base: 12.6,
    alto: 2.8,
    vuelo: 0.05,
    borde: 0.12,
    color: GRIS,
  },
  { tipo: 'relieve', base: 16.2, alto: 0.6, vuelo: 0.4 },
  { tipo: 'relieve', en: [-6.3, -3, 3, 6.3], ancho: 1.3, base: 16.2, alto: 0.6, vuelo: 0.6 },
  // Frontón: orillas a 18 m, centro a 19,3 m. Los quiebres de en medio son estimados.
  {
    tipo: 'silueta',
    en: [0],
    base: 16.8,
    puntos: [
      [-6.95, 0],
      [-6.95, 1.2],
      [-5.2, 1.35],
      [-3.6, 1.8],
      [-2.4, 2.25],
      [0, 2.5],
      [2.4, 2.25],
      [3.6, 1.8],
      [5.2, 1.35],
      [6.95, 1.2],
      [6.95, 0],
    ],
    vuelo: 0.2,
  },
  // Los cuatro recuadros del frontón. Tamaño y lugar estimados.
  {
    tipo: 'relieve',
    en: [-1.2, 1.2],
    ancho: 1.7,
    base: 17.35,
    alto: 1.2,
    vuelo: 0.25,
    borde: 0.12,
    color: GRIS,
  },
  {
    tipo: 'relieve',
    en: [-4.4, 4.4],
    ancho: 1.4,
    base: 17.3,
    alto: 0.6,
    vuelo: 0.25,
    borde: 0.12,
    color: GRIS,
  },
  ...voluta(-7.3, 1),
  ...voluta(7.3, -1),
];

export const catedral: Receta = {
  contorno: [ORIENTE, OCCIDENTE, CORTE_OCCIDENTE, ...ATRAS, CORTE_ORIENTE],
  altura: 11.45,
  fachada: {
    techo: 'plano',
    antepecho: 0.45,
    colores: { muro: 0xf2f1f0, carpinteria: 0x24221f, piedra: GRIS },
    frentes: [{ mira: 'norte', pisos: [], detalles: primerCuerpo }],
    cuerpos: [
      // Naves laterales y crucero, de ladrillo sin revoque.
      {
        contorno: [CORTE_OCCIDENTE, ...ATRAS, CORTE_ORIENTE],
        altura: ALTO_LATERALES,
        techo: 'teja',
        colores: NAVES,
        frentes: [],
      },
      // Nave central y ábside. Alturas estimadas: alero a 14 m, cumbrera a 16 m.
      {
        contorno: NAVE_CENTRAL,
        desde: ALTO_LATERALES,
        altura: 14,
        techo: 'teja',
        colores: NAVES,
        frentes: [],
      },
      {
        contorno: SEGUNDO_CUERPO,
        desde: 11.45,
        altura: 16.8,
        techo: 'plano',
        colores: { muro: 0xf2f1f0, piedra: GRIS },
        frentes: [{ mira: 'norte', pisos: [], detalles: segundoCuerpo }],
      },
    ],
    cupula: {
      centro: [-76.6066238, 2.4410166],
      radio: 6.5,
      arranque: 24,
      tope: 31.8,
      tambor: { radio: 7.5, desde: 20, ventanas: 8 },
      // Contadas y medidas en la foto de Alejandro (29-12-2026), a partir del radio.
      costillas: { cantidad: 16, par: 0.76, color: 0x7f8085 },
      linterna: { radio: 1.4, lados: 8, hasta: ALTO_LINTERNA },
    },
  },
};

/** Columna toscana hasta el arranque de la cornisa, y el recuadro gris de su pedestal. */
function columna(en: readonly number[], ancho: number, separacion: number): Detalle[] {
  const pedestal = ancho * 1.5;
  return [
    { tipo: 'columna', en, ancho, base: 0, alto: 9.2, pedestal: 1.4, separacion },
    {
      tipo: 'relieve',
      en,
      ancho: pedestal * 0.72,
      base: 0.25,
      alto: 0.9,
      vuelo: separacion + pedestal / 2 + 0.03,
      borde: 0.08,
      color: GRIS,
    },
  ];
}

/** Cierra el costado del segundo cuerpo. `lado` dice hacia dónde queda lo alto: 1 a la derecha. */
function voluta(en: number, lado: 1 | -1): Detalle[] {
  const puntos = [
    [-0.35, 0],
    [-0.35, 0.3],
    [-0.1, 0.55],
    [0.1, 1],
    [0.35, 1.4],
    [0.35, 0],
  ] as const;
  return [
    {
      tipo: 'silueta',
      en: [en],
      base: 11.9,
      puntos: puntos.map(([x, y]) => [x * lado, y] as const),
      vuelo: 0.05,
    },
  ];
}
