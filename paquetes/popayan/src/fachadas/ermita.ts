import type { Coordenada, Detalle } from '@popatown/core';
import { ventanas } from './casona.ts';
import { HIERRO, TEJA } from './colores.ts';
import { arcoDe, barra, plano, relieve, rosca, type Trazo, tabla } from './piezas.ts';
import type { Receta } from './receta.ts';

// Iglesia de La Ermita de Jesús Nazareno, arriba de la calle 5. Medida sobre cuatro fotos de Bernard Gagnon
// (19-01-2020) y una de Jimmy Suárez Campo (2015). La escala sale del frente de OpenStreetMap: 14 m con la
// capilla. Las alturas van con ±10 %, desde el piso de la puerta. El costado norte se miró en una de
// DavidSMSilva (2025) y en dos de kaxtillo (17-10-2015).

export const BLANCO = 0xf4f3ef;

const IGLESIA: readonly Coordenada[] = [
  [-76.6027984, 2.4403085],
  [-76.602482, 2.4402295],
  [-76.6024995, 2.4401441],
  [-76.602512, 2.4400865],
  [-76.6026976, 2.4401317],
  [-76.6027175, 2.4400445],
  [-76.6027746, 2.4400577],
  [-76.6027638, 2.4401069],
  [-76.6027876, 2.4401124],
  [-76.6027774, 2.4401536],
  [-76.6027967, 2.4401581],
  [-76.6027925, 2.4401777],
  [-76.6028268, 2.4401856],
  [-76.6028173, 2.4402266],
];

/** El muro del frente, aparte de la nave: tapa el alero, que en la foto no cruza la fachada. */
const FRENTE: readonly Coordenada[] = [
  [-76.6027984, 2.4403085],
  [-76.6027901, 2.4403065],
  [-76.602809, 2.4402247],
  [-76.6028173, 2.4402266],
];
const CAPILLA: readonly Coordenada[] = [
  [-76.6028173, 2.4402266],
  [-76.602809, 2.4402247],
  [-76.6028185, 2.4401836],
  [-76.6028268, 2.4401856],
];
const ESPADANA: readonly Coordenada[] = [
  [-76.6028031, 2.4402881],
  [-76.6027948, 2.4402862],
  [-76.6028043, 2.4402451],
  [-76.6028126, 2.440247],
];
const NAVE_LATERAL: readonly Coordenada[] = [
  [-76.602809, 2.4402247],
  [-76.6024995, 2.4401441],
  [-76.602512, 2.4400865],
  [-76.6026976, 2.4401317],
  [-76.6027774, 2.4401536],
  [-76.6027967, 2.4401581],
  [-76.6027925, 2.4401777],
  [-76.6028185, 2.4401836],
];
const SACRISTIA: readonly Coordenada[] = [
  [-76.6027774, 2.4401536],
  [-76.6026976, 2.4401317],
  [-76.6027175, 2.4400445],
  [-76.6027746, 2.4400577],
  [-76.6027638, 2.4401069],
  [-76.6027876, 2.4401124],
];

/** Lo grueso del muro del frente. Estimado. */
const GRUESO = 0.95;
/** El cielo raso del alero, que es una caja encalada de 0,4 m con la teja encima. */
const CIELO_RASO = 8;
const CAJA_DEL_ALERO = 0.52;
/** Hasta donde sale el alero. La teja pasa un poco. */
const VUELO_DEL_ALERO = 0.86;
/** La teja del motor baja 38 cm del muro al borde: así cae sobre la caja y sigue la línea del frente. */
const ALTO_NAVE = 8.92;
const PIE_ESPADANA = 10.35;
const TOPE_ESPADANA = 13.95;
/** Madera café oscura. Va más gris que en las fotos: en la sombra del frente la luz la enrojece. */
const PORTON = 0x5f4f47;
const JUNTA = 0x3a2f2a;
/** El frente mira al occidente y casi siempre está en sombra: sin otro tono, lo que sale del muro no se lee. */
export const MOLDURA = 0xdcd7cd;
const BAJO_MOLDURA = 0xb3aca0;
/** La orilla de arriba de las cornisas, manchada por la lluvia. */
const MANCHA = 0x5c5650;

/** Cornisa con su sombra por debajo. */
const cornisa = (
  en: readonly number[],
  ancho: number,
  base: number,
  alto: number,
  vuelo: number,
): readonly Detalle[] => [
  relieve(en, ancho, base, alto, vuelo, MOLDURA),
  relieve(en, ancho - 0.16, base - 0.07, 0.07, vuelo - 0.08, BAJO_MOLDURA),
];

const reparte = (largo: number, partes: number) =>
  Array.from({ length: partes - 1 }, (_, i) => (largo * (i + 1)) / partes - largo / 2);

/** Las tablas de una hoja: solo se ve la junta entre una y otra. */
const tablas = (ancho: number, cuantas: number, alto: number): Detalle =>
  plano(reparte(ancho, cuantas), 0, 0.015, tabla(0.025, alto), JUNTA);

/** Ventana de cuadrícula: marco de madera y vidrios pequeños. */
const deCuadricula = (
  en: number,
  base: number,
  [ancho, alto]: readonly [number, number],
  [columnas, filas]: readonly [number, number],
  vidrio: number,
): Detalle => ({
  tipo: 'vano',
  en: [en],
  ancho,
  base,
  alto,
  fondo: 0.2,
  color: vidrio,
  dentro: [
    { tipo: 'relieve', en: [0], ancho, base, alto, vuelo: 0.07, borde: 0.07, color: 0x7a5f48 },
    plano(reparte(ancho, columnas), base, 0.05, tabla(0.045, alto), 0x85796a),
    ...reparte(alto, filas).map((y) =>
      plano([0], base + alto / 2 + y - 0.02, 0.045, tabla(ancho, 0.045), 0x85796a),
    ),
  ],
});

/** Reja de rombos, de lado a lado de una ventana. */
const rombos = (en: number, base: number, ancho: number, alto: number): readonly Detalle[] => {
  const paso = 0.34;
  const sube = 1.5;
  const cuantas = Math.ceil((ancho + alto / sube) / paso) - 1;
  return Array.from({ length: cuantas }, (_, i) => {
    // Cada varilla entra por el piso o por un lado, y sale por el otro lado o por arriba.
    const x = -ancho / 2 - alto / sube + (i + 1) * paso;
    const a = Math.max(x, -ancho / 2);
    const b = Math.min(x + alto / sube, ancho / 2);
    return [1, -1].map((lado) =>
      plano(
        [en],
        base,
        0.02,
        barra([a * lado, (a - x) * sube], [b * lado, (b - x) * sube], 0.022),
        HIERRO,
      ),
    );
  }).flat();
};

const PILASTRAS = [-1.95, 1.95] as const;
const ARCO = { ancho: 2.4, alto: 4.3 };
const CORNISA = { base: 5.5, alto: 0.32 };

/** Medio frontón: un arco bajo, de la punta de la cornisa a lo más alto, junto a la ventana. */
const media = (lado: 1 | -1, [lejos, bajo]: Trazo[number], [cerca, alto]: Trazo[number]): Trazo =>
  Array.from({ length: 5 }, (_, i) => {
    const t = i / 4;
    return [
      lado * (lejos + (cerca - lejos) * t),
      bajo + (alto - bajo) * t + 0.13 * 4 * t * (1 - t),
    ] as const;
  });

const TIMPANO = CORNISA.base + CORNISA.alto;
/** Cada mitad del frontón: el fondo, la sombra y la moldura curva que lo cubre. */
const fronton = ([-1, 1] as const).flatMap((lado): readonly Detalle[] => {
  const [abajo, arriba] = [
    media(lado, [2.38, 0], [1.16, 0.78]),
    media(lado, [2.72, 0.12], [1.08, 1.1]),
  ];
  const canto = media(lado, [2.42, 0], [1.08, 0.86]);
  return [
    {
      tipo: 'silueta',
      en: [0],
      base: TIMPANO,
      puntos: [...abajo, [lado * 1.16, 0]],
      vuelo: 0.16,
      fondo: 0,
      color: MOLDURA,
    },
    plano([0], TIMPANO, 0.17, [...abajo, ...canto.toReversed()], BAJO_MOLDURA),
    {
      tipo: 'silueta',
      en: [0],
      base: TIMPANO,
      puntos: [[lado * 2.72, 0], ...arriba, ...canto.toReversed()],
      vuelo: 0.44,
      fondo: 0,
      color: MOLDURA,
    },
  ];
});

/** Arco entre pilastras, con cornisa y un frontón que se abre para dejar subir la ventana. */
const portada: readonly Detalle[] = [
  {
    tipo: 'vano',
    en: [0],
    ancho: ARCO.ancho,
    base: 0,
    alto: ARCO.alto,
    forma: 'arco',
    fondo: 0.5,
    color: PORTON,
    marco: { ancho: 0.36, color: MOLDURA },
    dentro: [
      tablas(ARCO.ancho, 10, 3.6),
      // El tapajuntas de las dos hojas.
      relieve([0], 0.09, 0, 4.2, 0.03, JUNTA),
    ],
  },
  // El filo que parte en dos la moldura del arco.
  plano([0], ARCO.alto - ARCO.ancho / 2, 0.13, rosca(1.4, 1.365, 8), BAJO_MOLDURA),
  relieve(PILASTRAS, 0.8, 0, CORNISA.base, 0.26, MOLDURA),
  relieve(PILASTRAS, 0.98, 0, 0.45, 0.34, MOLDURA),
  // Las impostas donde nace el arco.
  ...cornisa(PILASTRAS, 1.05, 3, 0.18, 0.38),
  // El arquitrabe cruza de una pilastra a la otra y sale sobre cada una.
  ...cornisa([0], 3.2, 4.8, 0.13, 0.17),
  ...cornisa(PILASTRAS, 1.05, 4.72, 0.24, 0.38),
  relieve(PILASTRAS, 0.98, CORNISA.base - 0.24, 0.17, 0.34, MOLDURA),
  // La cornisa también: queda más atrás en el centro, bajo la ventana.
  ...cornisa([0], 2.2, CORNISA.base, CORNISA.alto, 0.4),
  ...cornisa([-1.85, 1.85], 1.66, CORNISA.base, CORNISA.alto, 0.56),
  ...fronton,
  {
    tipo: 'torneado',
    en: [-1.8, 1.8],
    base: 6.95,
    separacion: 0.16,
    perfil: [
      [0.1, 0],
      [0.06, 0.2],
      [0.11, 0.35],
      [0, 0.6],
    ],
    color: MOLDURA,
  },
  deCuadricula(0, 5.87, [1.55, 2.35], [4, 6], 0x55604f),
];

const FRENTE_ALTO = 8.4;
/** Lo que sube del muro: las dos aguas, las puntas del alero y el pie de la espadaña. */
const hastial: readonly Detalle[] = [
  {
    tipo: 'silueta',
    en: [0],
    base: CIELO_RASO,
    // Empieza justo donde acaba el muro: montada sobre él, dejaba una costura a lo ancho del frente.
    puntos: [
      [-4.67, FRENTE_ALTO - CIELO_RASO],
      [-4.67, 0],
      [-5.6, 0],
      [-5.6, 0.45],
      [-2.35, 1.8],
      [-2.35, PIE_ESPADANA - CIELO_RASO],
      [2.35, PIE_ESPADANA - CIELO_RASO],
      [2.35, 1.8],
      [5.6, 0.45],
      [5.6, 0],
      [4.67, 0],
      [4.67, FRENTE_ALTO - CIELO_RASO],
    ],
    vuelo: 0,
    fondo: GRUESO,
  },
  // El alero del sur sigue hacia atrás sobre la capilla. El del norte es del costado.
  {
    tipo: 'silueta',
    en: [0],
    base: CIELO_RASO,
    puntos: tabla(VUELO_DEL_ALERO, CAJA_DEL_ALERO, 4.67 + VUELO_DEL_ALERO / 2),
    vuelo: -GRUESO,
    fondo: 9,
  },
  // La orilla de la teja sobre cada agua.
  ...([-1, 1] as const).map(
    (lado): Detalle => ({
      tipo: 'silueta',
      en: [0],
      base: CIELO_RASO,
      puntos: [
        [lado * 5.72, 0.4],
        [lado * 5.72, 0.57],
        [lado * 2.35, 1.96],
        [lado * 2.35, 1.79],
      ],
      vuelo: 0.12,
      fondo: GRUESO,
      color: TEJA,
    }),
  ),
];

const ARCOS = [-1.35, 0, 1.35] as const;
const LATERAL = { ancho: 0.58, alto: 1.5 };
const CENTRAL = { ancho: 0.8, alto: 2.55 };
const PIE_DE_LOS_ARCOS = PIE_ESPADANA + 0.1;

/** La campana cuelga de un yugo atravesado en su arco. */
const campana = (base: number, ancho: number): readonly Detalle[] => [
  {
    tipo: 'torneado',
    en: [0],
    base,
    separacion: 0,
    perfil: [
      [0, 0],
      [0.24, 0],
      [0.15, 0.2],
      [0.12, 0.42],
      [0, 0.52],
    ],
    color: 0x4a4c46,
  },
  relieve([0], ancho, base + 0.52, 0.06, 0.03, HIERRO),
];

/** Repisa donde nace cada arco, a los dos lados del vano. */
const impostas = (en: readonly number[], { ancho, alto }: typeof LATERAL): Detalle =>
  relieve(
    en.flatMap((centro) => [centro - ancho / 2 - 0.05, centro + ancho / 2 + 0.05]),
    0.12,
    PIE_DE_LOS_ARCOS + alto - ancho / 2 - 0.1,
    0.09,
    0.05,
    MOLDURA,
  );

const PILASTRAS_ALTAS = [-2.1, -0.72, 0.72, 2.1] as const;

/** Tres arcos abiertos entre cuatro pilastras. Por detrás se repite: no hay foto de ese lado. */
const espadana = (mira: 'occidente' | 'oriente', campanas: boolean) => ({
  mira,
  pisos: [],
  detalles: [
    {
      tipo: 'vano',
      en: [ARCOS[0], ARCOS[2]],
      ancho: LATERAL.ancho,
      base: PIE_DE_LOS_ARCOS,
      alto: LATERAL.alto,
      forma: 'arco',
      abierto: true,
      ...(campanas && { dentro: [...campana(PIE_ESPADANA + 0.62, LATERAL.ancho)] }),
    },
    {
      tipo: 'vano',
      en: [ARCOS[1]],
      ancho: CENTRAL.ancho,
      base: PIE_DE_LOS_ARCOS,
      alto: CENTRAL.alto,
      forma: 'arco',
      abierto: true,
      ...(campanas && { dentro: [...campana(PIE_ESPADANA + 1.6, CENTRAL.ancho)] }),
    },
    impostas([ARCOS[0], ARCOS[2]], LATERAL),
    impostas([ARCOS[1]], CENTRAL),
    relieve(PILASTRAS_ALTAS, 0.4, PIE_DE_LOS_ARCOS, 2.85, 0.09, MOLDURA),
    relieve(PILASTRAS_ALTAS, 0.48, PIE_DE_LOS_ARCOS, 0.12, 0.13, MOLDURA),
    relieve(PILASTRAS_ALTAS, 0.48, 12.92, 0.1, 0.13, MOLDURA),
    relieve(PILASTRAS_ALTAS, 0.5, 13.02, 0.14, 0.18, MOLDURA),
    { tipo: 'relieve', base: PIE_ESPADANA, alto: 0.1, vuelo: 0.12, color: MOLDURA },
    { tipo: 'relieve', base: 13.3, alto: 0.12, vuelo: 0.14, color: MOLDURA },
    { tipo: 'relieve', base: 13.55, alto: 0.05, vuelo: 0.16, color: BAJO_MOLDURA },
    { tipo: 'relieve', base: 13.6, alto: 0.15, vuelo: 0.24, color: MOLDURA },
    { tipo: 'relieve', base: 13.75, alto: 0.17, vuelo: 0.38, color: MOLDURA },
    { tipo: 'relieve', base: 13.92, alto: 0.03, vuelo: 0.4, color: MANCHA },
  ] satisfies Detalle[],
});

/** Medio punto que corona la espadaña, con una moldura alrededor de su fondo hundido y un pararrayos. */
const remate: readonly Detalle[] = [
  {
    tipo: 'silueta',
    en: [0],
    base: TOPE_ESPADANA,
    puntos: arcoDe(1.42, 10, 1.05),
    vuelo: -0.1,
    fondo: 0.7,
  },
  {
    tipo: 'silueta',
    en: [0],
    base: TOPE_ESPADANA,
    puntos: [...arcoDe(1.42, 10, 1.05), ...arcoDe(1.02, 10, 0.68).toReversed()],
    vuelo: 0.04,
    fondo: 0.14,
    color: MOLDURA,
  },
  plano([0], TOPE_ESPADANA, -0.09, rosca(1.02, 0.94, 10), BAJO_MOLDURA),
  {
    tipo: 'adorno',
    en: [0],
    base: TOPE_ESPADANA + 1.03,
    separacion: -0.35,
    piezas: [
      {
        forma: 'tubo',
        puntos: [
          [[0, 0, 0], 0.02],
          [[0, 0.95, 0], 0.012],
        ],
        lados: 3,
        color: HIERRO,
      },
    ],
  },
];

const LARGO_COSTADO = 35.3;
/** De metros desde la esquina del frente, que queda a la derecha, a metros desde el centro. */
const enElCostado = (puestos: readonly number[]) =>
  puestos.map((puesto) => LARGO_COSTADO / 2 + GRUESO - puesto);

const colores = {
  muro: BLANCO,
  techo: TEJA,
  carpinteria: 0x2b2d2e,
  hierro: HIERRO,
  piedra: BLANCO,
} as const;

/** Puerta de tablas, ventana con reja de rombos y techo de una sola agua, que baja hacia el sur. */
const capilla: readonly Detalle[] = [
  {
    tipo: 'vano',
    en: [-0.5],
    ancho: 1.7,
    base: 0,
    alto: 2.75,
    fondo: 0.3,
    color: PORTON,
    marco: { ancho: 0.35, color: MOLDURA },
    dentro: [tablas(1.7, 8, 2.75)],
  },
  deCuadricula(-0.45, 4.05, [1.25, 1.75], [3, 4], 0x3d424b),
  ...rombos(-0.45, 4.05, 1.25, 1.75),
  // Placa pequeña y oscura junto a la puerta. No se alcanza a leer: va lisa.
  relieve([1.3], 0.3, 2.35, 0.38, 0.05, JUNTA),
  {
    tipo: 'silueta',
    en: [0],
    base: 5.9,
    puntos: [
      [-2.34, 0],
      [-2.34, 1.45],
      [3, 0.05],
      [3, -0.15],
      [2.34, -0.15],
      [2.34, 0],
    ],
    vuelo: 0,
    fondo: GRUESO,
  },
  {
    tipo: 'silueta',
    en: [0],
    base: 5.9,
    puntos: [
      [-2.34, 1.45],
      [-2.34, 1.61],
      [3.1, 0.18],
      [3.1, 0.02],
    ],
    vuelo: 0.12,
    fondo: GRUESO,
    color: TEJA,
  },
];

export const ermita: Receta = {
  contorno: IGLESIA,
  altura: ALTO_NAVE,
  fachada: {
    techo: 'teja',
    colores,
    frentes: [
      {
        mira: 'norte',
        pisos: [],
        detalles: [
          {
            tipo: 'vano',
            en: enElCostado([7.7]),
            ancho: 1.1,
            base: 0,
            alto: 3.1,
            forma: 'arco',
            fondo: 0.45,
            color: PORTON,
          },
          ventanas(enElCostado([4.4, 9, 14]), 4, 1.7, 0.8),
          ventanas(enElCostado([23, 28.5]), 3.1, 1.6, 0.9),
          // Dos ventanas, una sobre otra, junto a la carrera 2.
          ventanas(enElCostado([33.7]), 1.1, 1.7, 1),
          ventanas(enElCostado([33.7]), 3.2, 1.7, 1),
          { tipo: 'relieve', base: CIELO_RASO, alto: CAJA_DEL_ALERO, vuelo: VUELO_DEL_ALERO },
        ],
      },
    ],
    cuerpos: [
      {
        contorno: FRENTE,
        altura: FRENTE_ALTO,
        techo: 'plano',
        colores: { ...colores, techo: BLANCO },
        frentes: [{ mira: 'occidente', pisos: [], detalles: [...portada, ...hastial] }],
      },
      {
        contorno: ESPADANA,
        desde: PIE_ESPADANA,
        altura: TOPE_ESPADANA,
        techo: 'plano',
        colores: { ...colores, techo: BLANCO },
        frentes: [
          (({ detalles, ...resto }) => ({ ...resto, detalles: [...detalles, ...remate] }))(
            espadana('occidente', true),
          ),
          espadana('oriente', false),
        ],
      },
      {
        contorno: CAPILLA,
        altura: 5.9,
        techo: 'plano',
        colores: { ...colores, techo: BLANCO },
        frentes: [{ mira: 'occidente', pisos: [], detalles: capilla }],
      },
      // Las alturas de estas dos son estimadas: de lejos solo asoman sus techos.
      { contorno: NAVE_LATERAL, altura: 5.7, techo: 'teja', colores, frentes: [] },
      { contorno: SACRISTIA, altura: 6.4, techo: 'teja', colores, frentes: [] },
    ],
  },
};
