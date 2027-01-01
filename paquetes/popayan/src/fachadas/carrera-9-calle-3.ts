import type { Cuerpo, Detalle } from '@popatown/core';
import { faroles, matas } from './adornos.ts';
import { alNorte, alSur, barandas, casona, ventanas } from './casona.ts';
import { FLORES, HIERRO, TEJA } from './colores.ts';
import { enElMapa } from './lotes-del-molino.ts';
import { asomar, canal, conMarco, deBarriga, MADERA, plano, relieve, tabla } from './piezas.ts';
import type { Receta } from './receta.ts';

// Carrera 9, de la calle 3 a la 4. El orden de los vanos se vio en una serie de Mapillary de augusto_ibarra
// (6-08-2016), en marcha hacia el sur. Los puestos son estimados sobre la perspectiva y los linderos del mapa
// (±1,5 m), y las alturas y los vuelos también (±0,5 m). Los letreros de esas fotos no van.
// Todo se cuenta en metros desde la punta norte de cada frente. La calle baja hacia el norte: lo que nace en 0
// llega hasta el andén, así que una puerta de la punta baja lleva aquí menos alto del que se ve.

const BLANCO = 0xf4f2ec;
const HIERRO_NEGRO = 0x24211f;

// --- Acera oriental. Quien la mira tiene el norte a la izquierda ---

const LARGO_DE_LOS_BALCONES = 22.79;
/** Donde el edificio sube un piso. */
const DONDE_SUBE = 9.3;
const PISOS = { segundo: 2.75, tercero: 5.35, cuarto: 7.95 } as const;
const LOSA = 0x5a4a40;

/** Puerta y balcón de barrotes negros sobre una losa café. */
const deLosa = (en: readonly number[], piso: number): readonly Detalle[] => [
  ventanas(en, piso, 2.1, 1.2),
  { ...barandas(en, 2.1, piso, 0.95, 0.6), cantidad: 9 },
  // Envuelve la losa de la baranda, que es del color del muro.
  relieve(en, 2.16, piso - 0.2, 0.21, 0.64, LOSA),
];

const enLaParteAlta = alNorte(DONDE_SUBE, LARGO_DE_LOS_BALCONES);
const BALCONES_ALTOS = enLaParteAlta([11.6, 16, 20.5]);
const parteAlta: Cuerpo = {
  ...casona(
    10.6,
    { muro: BLANCO, techo: TEJA, hierro: HIERRO },
    {
      occidente: [
        ventanas(enLaParteAlta([11.4, 14.2, 17]), PISOS.segundo + 0.7, 1.3, 1.2),
        faroles(enLaParteAlta([18.6]), 3.9, 0.7),
        // La puerta da a la parte alta de la calle, metro y medio por encima de la otra punta.
        ventanas(enLaParteAlta([20.9]), 1.5, 2.3, 1.3, MADERA),
        ...deLosa(BALCONES_ALTOS, PISOS.tercero),
        matas(BALCONES_ALTOS, PISOS.tercero + 0.95, { ancho: 1.5, caida: 0.35, flores: FLORES }),
        ...deLosa(BALCONES_ALTOS, PISOS.cuarto),
        canal(LARGO_DE_LOS_BALCONES - DONDE_SUBE, 10.6),
      ],
    },
  ).fachada,
  altura: 10.6,
  contorno: asomar(
    enElMapa([
      [-195.42, -199.26],
      [-200.27, -186.68],
      [-188.62, -182.19],
      [-183.68, -194.96],
    ]),
  ),
};

const enLaParteBaja = alNorte(0, DONDE_SUBE);
const BALCONES_BAJOS = enLaParteBaja([2.4, 6.7]);
const edificioDeBalcones: Receta = {
  altura: 8,
  fachada: {
    ...casona(
      8,
      { muro: BLANCO, techo: TEJA, hierro: HIERRO },
      {
        occidente: [
          ventanas(enLaParteBaja([1.7]), 0, 2.2, 1.9, HIERRO_NEGRO),
          ...deLosa(BALCONES_BAJOS, PISOS.segundo),
          ...deLosa(BALCONES_BAJOS, PISOS.tercero),
          matas(BALCONES_BAJOS, PISOS.tercero + 0.95, { ancho: 1.5, caida: 0.35, flores: FLORES }),
          canal(DONDE_SUBE, 8),
        ],
      },
    ).fachada,
    cuerpos: [parteAlta],
  },
};

const LARGO_DEL_MURO = 20.7;
const enElMuro = alNorte(0, LARGO_DEL_MURO);
/** De un piso, con un borde de teja. El sitio del portón y de las ventanitas es estimado. */
const muroDelPorton: Receta = {
  altura: 3,
  fachada: {
    techo: 'plano',
    colores: { muro: BLANCO, techo: TEJA },
    ciegos: ['norte', 'sur', 'oriente'],
    frentes: [
      {
        mira: 'occidente',
        pisos: [],
        detalles: [
          ventanas(enElMuro([8]), 0, 2.3, 2.8, HIERRO_NEGRO),
          ventanas(enElMuro([13.4, 16.2]), 1.3, 0.8, 0.8),
          relieve([0], LARGO_DEL_MURO - 0.1, 2.78, 0.22, 0.3, TEJA),
        ],
      },
    ],
  },
};

const LARGO_DE_LA_REGISTRADURIA = 29.37;
const enLaRegistraduria = alNorte(0, LARGO_DE_LA_REGISTRADURIA);
const REJAS = enLaRegistraduria([6, 9.7, 13.2, 16.6, 18.2]);
const LAS_DOS = enLaRegistraduria([17.4]);
const [ARCOS = 0, REMATE = 0, ENMARCADA = 0, ESQUINA = 0] = enLaRegistraduria([
  21.3, 8, 24.9, 27.75,
]);
/** Los marcos de piedra se ven grises en un video de Alejandro (31-12-2026). */
const CORNISA = 0x6b665f;
/** El copete en curvas del antepecho. `m` lo agranda. */
const copete = (medio: number, alto: number) =>
  (
    [
      [-1, 0],
      [-0.85, 0.35],
      [-0.5, 0.45],
      [-0.3, 0.95],
      [0.3, 0.95],
      [0.5, 0.45],
      [0.85, 0.35],
      [1, 0],
    ] as const
  ).map(([x, y]) => [x * medio, y * alto] as const);
/**
 * El frente de la Registraduría, que está en `calle-4-carrera-8.ts`. Su piso es el de la calle 4: en la otra punta
 * el andén queda 1,8 m más abajo.
 */
export const costadoDeLaRegistraduria: readonly Detalle[] = [
  // La portada labrada, con un óvalo de reja encima.
  conMarco(enLaRegistraduria([2.1]), {
    ancho: 1.7,
    base: 0,
    alto: 1.5,
    marco: 0.35,
    piedra: CORNISA,
    hoja: MADERA,
  }),
  relieve(enLaRegistraduria([2.1]), 2.8, 1.85, 0.2, 0.25, CORNISA),
  plano(
    enLaRegistraduria([2.1]),
    2.9,
    0.04,
    Array.from({ length: 8 }, (_, i) => {
      const angulo = (i / 8) * Math.PI * 2;
      return [Math.cos(angulo) * 0.65, Math.sin(angulo) * 0.45] as const;
    }),
    HIERRO_NEGRO,
  ),
  ...deBarriga(REJAS, { ancho: 1.1, base: 0.5, alto: 2.4, madera: CORNISA }),
  ventanas(REJAS, 4.7, 1.9, 1.05),
  // Las dos últimas van juntas, con una sola repisa.
  relieve(REJAS.slice(0, 3), 1.4, 4.5, 0.18, 0.25, CORNISA),
  relieve(REJAS.slice(0, 3), 1.4, 6.65, 0.14, 0.2, CORNISA),
  relieve(LAS_DOS, 3, 4.5, 0.18, 0.25, CORNISA),
  relieve(LAS_DOS, 3, 6.65, 0.14, 0.2, CORNISA),
  {
    tipo: 'vano',
    en: [ARCOS - 0.95, ARCOS + 0.95],
    ancho: 1.1,
    base: 0.5,
    alto: 2.4,
    forma: 'arco',
    fondo: 0.3,
  },
  {
    tipo: 'vano',
    en: [ARCOS - 1.05, ARCOS, ARCOS + 1.05],
    ancho: 0.8,
    base: 4.7,
    alto: 2,
    forma: 'arco',
    fondo: 0.3,
  },
  relieve([ARCOS], 3.3, 4.5, 0.18, 0.25, CORNISA),
  // Sobre los tres arcos, unas varas cruzadas delante del antepecho.
  plano([ARCOS], 7.15, 0.12, tabla(3.5, 0.1), CORNISA),
  plano([ARCOS], 7.6, 0.12, tabla(3.5, 0.1), CORNISA),
  plano([ARCOS - 0.52, ARCOS + 0.52], 6.85, 0.1, tabla(0.1, 1.1), CORNISA),
  // El antepecho sube en curvas hacia el norte, y otra vez en la esquina.
  ...(
    [
      [REMATE, 2.6, 1.05],
      [ESQUINA, 1.5, 1.2],
    ] as const
  ).map(
    ([en, medio, alto]): Detalle => ({
      tipo: 'silueta',
      en: [en],
      base: 8.05,
      puntos: copete(medio, alto),
      vuelo: 0,
      fondo: 0.25,
    }),
  ),
  plano([ESQUINA], 8.15, 0.02, tabla(0.55, 0.55), CORNISA),
  // La ventana de marco pesado, con su repisa en punta.
  conMarco([ENMARCADA], { ancho: 1.05, base: 4.8, alto: 1.75, marco: 0.2, piedra: CORNISA }),
  relieve([ENMARCADA], 1.8, 6.75, 0.16, 0.25, CORNISA),
  relieve([ENMARCADA], 1.7, 4.45, 0.16, 0.2, CORNISA),
  plano(
    [ENMARCADA],
    4.1,
    0.1,
    [
      [-0.5, 0.35],
      [0.5, 0.35],
      [0, 0],
    ],
    CORNISA,
  ),
  ventanas([ENMARCADA, ESQUINA], 0.8, 2.3, 1.1),
  { ...barandas([ENMARCADA, ESQUINA], 1.1, 0.8, 2.3, 0), cantidad: 4 },
  // En la esquina, una puerta en arco con su balcón.
  {
    tipo: 'vano',
    en: [ESQUINA],
    ancho: 1,
    base: 4.55,
    alto: 2.3,
    forma: 'arco',
    fondo: 0.25,
    marco: { ancho: 0.18, color: CORNISA },
  },
  { ...barandas([ESQUINA], 1.7, 4.5, 0.95, 0.45), cantidad: 7 },
];

// --- Acera occidental. Quien la mira tiene el norte a la derecha ---

const LARGO_DE_LA_ESQUINA = 15.1;
const enLaEsquina = alSur(0, LARGO_DE_LA_ESQUINA);
const ALTO_DEL_MURO = 3;
/** El mapa trae una casa y en las fotos solo hay un muro de ladrillo pintado. */
const muroDeLaEsquina: Receta = {
  altura: ALTO_DEL_MURO,
  fachada: {
    techo: 'plano',
    colores: { muro: 0xeceae4, techo: 0x8f8a7c },
    ciegos: ['norte', 'sur', 'occidente'],
    frentes: [
      {
        mira: 'oriente',
        pisos: [],
        detalles: [
          ventanas(enLaEsquina([12.6]), 0, 2.4, 1.6, HIERRO_NEGRO),
          { ...barandas(enLaEsquina([12.6]), 1.6, 0.06, 2.3, 0), cantidad: 8 },
          // El tejadillo de la punta norte.
          relieve(enLaEsquina([2]), 3.6, 2.7, 0.18, 0.5, 0x3a322c),
        ],
      },
    ],
  },
};

export const carrera9Calle3: Readonly<Record<string, Receta>> = {
  'edificio-712154962': edificioDeBalcones,
  'carrera-9-muro': muroDelPorton,
  'edificio-745996590': muroDeLaEsquina,
};
