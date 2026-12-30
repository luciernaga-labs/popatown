import type { Coordenada, Detalle } from '@popatown/core';
import { bajantes, desagues, faroles } from './adornos.ts';
import { asomar, canal, sobreLaCalle } from './calle-4.ts';
import { esquinaDeLaCalle5 } from './carrera-3.ts';
import {
  alNorte,
  alSur,
  barandas,
  casona,
  puertas,
  rejas,
  ventanas,
  ventanasDeReja,
} from './casona.ts';
import type { Receta } from './receta.ts';

// Calle 5, de la carrera 3 a la 2, y La Ermita. OpenStreetMap solo trae la iglesia: las casas eran
// estimadas. Los puestos salen de una foto de Uhernandez desde el atrio (2015) y de una de
// augusto_ibarra en la esquina de la carrera 3 (06-08-2016), con ±2 m en los linderos y ±1 m entre
// vanos. Junto a la iglesia las casas se ven de lado: lo que es estimado lo dice cada una.

const BLANCO = 0xf4f3ef;
const HIERRO = 0x1e1c1c;
const TEJA = 0x7a5545;
const MADERA = 0x33251e;
const HOJA_CAFE = 0x5f4a35;
const CREMA = 0xd9c39a;

// --- La Ermita ---

// Medida sobre dos fotos de Bernard Gagnon (19-01-2020) y una de Jimmy Suárez Campo (2015). La escala
// sale del frente de OpenStreetMap: 14 m con la capilla. Las alturas van con ±10 %, desde el piso de la
// puerta. El costado norte se miró en una de DavidSMSilva (2025) y en dos de kaxtillo (17-10-2015).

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
const ALERO_NAVE = 7.9;
const PIE_ESPADANA = 10.35;
const TOPE_ESPADANA = 13.95;
const PORTON = 0x5e3c33;
/** El frente mira al occidente y casi siempre está en sombra: sin otro tono, lo que sale del muro no se lee. */
const MOLDURA = 0xdcd7cd;
const BAJO_MOLDURA = 0xb3aca0;

const bloque = (
  en: readonly number[],
  ancho: number,
  base: number,
  alto: number,
  vuelo: number,
  color?: number,
): Detalle => ({
  tipo: 'relieve',
  en,
  ancho,
  base,
  alto,
  vuelo,
  ...(color !== undefined && { color }),
});

/** Cornisa con su sombra por debajo. */
const cornisa = (
  en: readonly number[],
  ancho: number,
  base: number,
  alto: number,
  vuelo: number,
): readonly Detalle[] => [
  bloque(en, ancho, base, alto, vuelo, MOLDURA),
  bloque(en, ancho - 0.16, base - 0.07, 0.07, vuelo - 0.08, BAJO_MOLDURA),
];

/** Ventana de cuadrícula: marco de madera y vidrios pequeños. */
const deCuadricula = (
  en: number,
  base: number,
  [ancho, alto]: readonly [number, number],
  [columnas, filas]: readonly [number, number],
): Detalle => {
  const reparte = (largo: number, partes: number) =>
    Array.from({ length: partes - 1 }, (_, i) => (largo * (i + 1)) / partes);
  return {
    tipo: 'vano',
    en: [en],
    ancho,
    base,
    alto,
    fondo: 0.2,
    color: 0x55604f,
    dentro: [
      { tipo: 'relieve', en: [0], ancho, base, alto, vuelo: 0.07, borde: 0.1, color: 0x5a463a },
      bloque(
        reparte(ancho, columnas).map((puesto) => puesto - ancho / 2),
        0.045,
        base,
        alto,
        0.05,
        0x8a7355,
      ),
      ...reparte(alto, filas).map((puesto) =>
        bloque([0], ancho, base + puesto - 0.022, 0.045, 0.04, 0x8a7355),
      ),
    ],
  };
};

const PILASTRAS = [-1.95, 1.95] as const;

/** Arco entre pilastras, con cornisa y un frontón que se abre para dejar subir la ventana. */
const portada: readonly Detalle[] = [
  {
    tipo: 'vano',
    en: [0],
    ancho: 2.4,
    base: 0,
    alto: 4.3,
    forma: 'arco',
    fondo: 0.5,
    color: PORTON,
    marco: { ancho: 0.3, color: MOLDURA },
    // La junta de las dos hojas.
    dentro: [bloque([0], 0.06, 0, 4.2, 0.02, 0x33211c)],
  },
  bloque(PILASTRAS, 0.8, 0, 5.5, 0.26, MOLDURA),
  bloque(PILASTRAS, 0.98, 0, 0.45, 0.34, MOLDURA),
  // Las impostas donde nace el arco.
  ...cornisa(PILASTRAS, 1.05, 3, 0.18, 0.38),
  ...cornisa(PILASTRAS, 1.05, 4.75, 0.2, 0.38),
  ...cornisa([0], 5.1, 5.5, 0.32, 0.56),
  // Cada mitad del frontón: el fondo, la moldura inclinada y su sombra.
  ...([-1, 1] as const).flatMap((lado): readonly Detalle[] => [
    {
      tipo: 'silueta',
      en: [0],
      base: 5.82,
      puntos: [
        [lado * 2.5, 0],
        [lado * 1.15, 0.85],
        [lado * 1.15, 0],
      ],
      vuelo: 0.16,
      fondo: 0,
      color: MOLDURA,
    },
    {
      tipo: 'silueta',
      en: [0],
      base: 5.82,
      puntos: [
        [lado * 2.3, 0],
        [lado * 1.15, 0.73],
        [lado * 1.15, 0.84],
        [lado * 2.45, 0.02],
      ],
      vuelo: 0.34,
      fondo: 0,
      color: BAJO_MOLDURA,
    },
    {
      tipo: 'silueta',
      en: [0],
      base: 5.82,
      puntos: [
        [lado * 2.7, 0],
        [lado * 2.7, 0.12],
        [lado * 1.08, 1.12],
        [lado * 1.08, 0.86],
        [lado * 2.42, 0],
      ],
      vuelo: 0.46,
      fondo: 0,
      color: MOLDURA,
    },
  ]),
  {
    tipo: 'torneado',
    en: [-1.8, 1.8],
    base: 6.85,
    separacion: 0.16,
    perfil: [
      [0.1, 0],
      [0.06, 0.2],
      [0.11, 0.35],
      [0, 0.6],
    ],
    color: MOLDURA,
  },
  deCuadricula(0, 5.87, [1.55, 2.35], [4, 6]),
];

/** Lo que sube del muro: las dos aguas y el pie de la espadaña. */
const hastial: readonly Detalle[] = [
  {
    tipo: 'silueta',
    en: [0],
    base: ALERO_NAVE,
    puntos: [
      [-4.67, 0],
      [-5.6, 0.15],
      [-5.6, 0.55],
      [-2.35, 1.9],
      [-2.35, PIE_ESPADANA - ALERO_NAVE],
      [2.35, PIE_ESPADANA - ALERO_NAVE],
      [2.35, 1.9],
      [5.6, 0.55],
      [5.6, 0.15],
      [4.67, 0],
    ],
    vuelo: 0.01,
    fondo: GRUESO,
  },
  // El borde de la teja sobre cada agua.
  ...([-1, 1] as const).map(
    (lado): Detalle => ({
      tipo: 'silueta',
      en: [0],
      base: ALERO_NAVE,
      puntos: [
        [lado * 5.7, 0.5],
        [lado * 5.7, 0.66],
        [lado * 2.35, 2.05],
        [lado * 2.35, 1.89],
      ],
      vuelo: 0.12,
      fondo: GRUESO,
      color: TEJA,
    }),
  ),
];

const ARCOS = [-1.35, 0, 1.35] as const;

const campana = (base: number): Detalle => ({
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
});

/** Tres arcos abiertos entre cuatro pilastras. Por detrás se repite: no hay foto de ese lado. */
const espadana = (mira: 'occidente' | 'oriente', campanas: boolean) => ({
  mira,
  pisos: [],
  detalles: [
    {
      tipo: 'vano',
      en: [ARCOS[0], ARCOS[2]],
      ancho: 0.58,
      base: PIE_ESPADANA + 0.1,
      alto: 1.5,
      forma: 'arco',
      abierto: true,
      ...(campanas && { dentro: [campana(PIE_ESPADANA + 0.75)] }),
    },
    {
      tipo: 'vano',
      en: [ARCOS[1]],
      ancho: 0.8,
      base: PIE_ESPADANA + 0.1,
      alto: 2.55,
      forma: 'arco',
      abierto: true,
      ...(campanas && { dentro: [campana(PIE_ESPADANA + 1.6)] }),
    },
    bloque([-2.1, -0.72, 0.72, 2.1], 0.4, PIE_ESPADANA + 0.1, 2.85, 0.09),
    { tipo: 'relieve', base: PIE_ESPADANA, alto: 0.1, vuelo: 0.12 },
    { tipo: 'relieve', base: 13.3, alto: 0.15, vuelo: 0.14 },
    { tipo: 'relieve', base: 13.6, alto: 0.15, vuelo: 0.24 },
    { tipo: 'relieve', base: 13.75, alto: 0.2, vuelo: 0.38 },
  ] satisfies Detalle[],
});

/** Medio punto que corona la espadaña. */
const remate: Detalle = {
  tipo: 'silueta',
  en: [0],
  base: TOPE_ESPADANA,
  puntos: Array.from({ length: 9 }, (_, i) => {
    const giro = Math.PI - (i * Math.PI) / 8;
    return [Math.cos(giro) * 1.25, Math.sin(giro) * 1.05] as const;
  }),
  vuelo: -0.1,
  fondo: 0.7,
};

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

const ermita: Receta = {
  contorno: IGLESIA,
  altura: ALERO_NAVE,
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
        ],
      },
    ],
    cuerpos: [
      {
        contorno: FRENTE,
        altura: 8.4,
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
          (({ detalles, ...resto }) => ({ ...resto, detalles: [...detalles, remate] }))(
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
        frentes: [
          {
            mira: 'occidente',
            pisos: [],
            detalles: [
              {
                tipo: 'vano',
                en: [-0.5],
                ancho: 1.7,
                base: 0,
                alto: 2.75,
                fondo: 0.3,
                color: PORTON,
                marco: { ancho: 0.35, color: MOLDURA },
              },
              deCuadricula(-0.45, 4.05, [1.25, 1.75], [3, 5]),
              // Una sola agua, que baja hacia el sur.
              {
                tipo: 'silueta',
                en: [0],
                base: 5.75,
                puntos: [
                  [-2.34, 0.15],
                  [-2.34, 1.6],
                  [3, 0.2],
                  [3, 0],
                  [2.34, 0],
                  [2.34, 0.15],
                ],
                vuelo: 0.01,
                fondo: GRUESO,
              },
              {
                tipo: 'silueta',
                en: [0],
                base: 5.75,
                puntos: [
                  [-2.34, 1.6],
                  [-2.34, 1.76],
                  [3.1, 0.33],
                  [3.1, 0.17],
                ],
                vuelo: 0.12,
                fondo: GRUESO,
                color: TEJA,
              },
            ],
          },
        ],
      },
      // Las alturas de estas dos son estimadas: de lejos solo asoman sus techos.
      { contorno: NAVE_LATERAL, altura: 5.7, techo: 'teja', colores, frentes: [] },
      { contorno: SACRISTIA, altura: 6.4, techo: 'teja', colores, frentes: [] },
    ],
  },
};

// --- Casa cural, al sur del atrio ---

const AZUL_GRIS = 0x8794a0;
const enLaCural = alSur(157.5, 170.6);
const PISO_CURAL = 3.9;
const PARES_CURAL = [-0.6, 3] as const;
const PUERTA_CURAL = -3.6;
const [BALCON_CURAL_A = 0, BALCON_CURAL_B = 0] = enLaCural([160.6, 165]);

/**
 * Casa blanca de dos pisos detrás de un muro de piedra. No está en OpenStreetMap: se ve en las fotos de
 * Jimmy Suárez Campo y de Bernard Gagnon, pero su sitio exacto, su fondo y sus medidas son estimados.
 */
const casaCural: Receta = {
  ...casona(
    7.2,
    { muro: BLANCO, techo: 0x6f5145, carpinteria: AZUL_GRIS, hierro: 0x8a9095, piedra: BLANCO },
    {
      norte: [
        {
          tipo: 'vano',
          en: [BALCON_CURAL_A, BALCON_CURAL_B],
          ancho: 1.2,
          base: PISO_CURAL,
          alto: 2.5,
          forma: 'arco',
          fondo: 0.25,
          marco: { ancho: 0.14 },
        },
        {
          ...barandas([BALCON_CURAL_A, BALCON_CURAL_B], 2.1, PISO_CURAL, 0.95, 0.6),
          mensula: true,
        },
        // Par de ventanas angostas de arco sobre una repisa.
        {
          tipo: 'vano',
          en: enLaCural([168.1, 168.9]),
          ancho: 0.5,
          base: 4.6,
          alto: 1.45,
          forma: 'arco',
          fondo: 0.2,
        },
        bloque(enLaCural([168.5]), 1.7, 4.4, 0.15, 0.16),
        ...ventanasDeReja(enLaCural([160.6]), 1.4, undefined, 0.9, 2),
        ...ventanasDeReja(enLaCural([168.5]), 0.8, undefined, 1.1, 1.5),
        {
          tipo: 'vano',
          en: [BALCON_CURAL_B],
          ancho: 1.2,
          base: 0,
          alto: 2.7,
          forma: 'arco',
          fondo: 0.3,
        },
        bajantes(enLaCural([162.8]), 7.2, 0.3, AZUL_GRIS),
      ],
      // Lo que asoma sobre los techos al subir: pares de ventanas de arco y, hacia la calle, una puerta
      // alta con su balcón. Se ven dos pares; que sigan hasta el fondo es estimado.
      occidente: [
        {
          tipo: 'vano',
          en: PARES_CURAL.flatMap((en) => [en - 0.42, en + 0.42]),
          ancho: 0.55,
          base: 4.7,
          alto: 1.5,
          forma: 'arco',
          fondo: 0.2,
          marco: { ancho: 0.12, color: MOLDURA },
        },
        bloque(PARES_CURAL, 1.8, 4.52, 0.14, 0.16, MOLDURA),
        {
          tipo: 'vano',
          en: [PUERTA_CURAL],
          ancho: 1.2,
          base: PISO_CURAL,
          alto: 2.5,
          forma: 'rebajado',
          fondo: 0.25,
          marco: { ancho: 0.14, color: MOLDURA },
        },
        barandas([PUERTA_CURAL], 1.9, PISO_CURAL, 0.95, 0.5),
      ],
    },
  ),
  contorno: [
    [-76.6029501, 2.440201],
    [-76.6028365, 2.4401695],
    [-76.6028624, 2.4400754],
    [-76.6029758, 2.4401073],
    [-76.6029515, 2.4401958],
    [-76.6029787, 2.4402476],
    [-76.6029751, 2.4402503],
  ],
};

/** Tapia de ladrillo entre las casas y la cural. */
const TAPIA: readonly Coordenada[] = [
  [-76.6029501, 2.440201],
  [-76.6029515, 2.4401958],
  [-76.6029787, 2.4402476],
  [-76.6029751, 2.4402503],
];

// --- Acera sur ---

const enLaDelPilar = alSur(108.4, 124);
const LADRILLO = 0x9f8070;
const MORTERO = 0x85786b;
/** Los grises y cafés de las piedras, para que no haya dos iguales juntas. */
const PIEDRAS = [0xa0958a, 0x8d8277, 0xb2a89c, 0x938274, 0xa89b8c] as const;
const CANAL_CAFE = 0x5b4a3e;

/** De abajo hacia arriba: alto de cada hilada y ancho de sus piezas, en partes. Las de una pieza son de ladrillo. */
const HILADAS: readonly (readonly [alto: number, piezas: readonly number[]])[] = [
  [0.42, [5, 4, 3]],
  [0.36, [3, 4, 5]],
  [0.2, [1]],
  [0.38, [4, 3, 5]],
  [0.34, [6, 5]],
  [0.18, [1]],
  [0.36, [3, 5, 3]],
  [0.3, [5, 4]],
  [0.14, [1]],
  [0.34, [4, 5]],
  [0.3, [3, 3, 4]],
  [0.12, [1]],
  [0.32, [5, 3]],
  [0.24, [4, 4]],
];

/**
 * Pilar de piedra sin emparejar, con hiladas de ladrillo entre medio. `orilla` es el borde de la esquina, y
 * `hacia` el lado al que crece. Los tamaños de las piedras son estimados; las hiladas de ladrillo se ven.
 */
const pilarDePiedra = (
  orilla: number,
  hacia: 1 | -1,
  anchoEn: (base: number) => number,
): readonly Detalle[] => {
  let base = 0;
  return HILADAS.flatMap(([alto, piezas], fila) => {
    const desde = base;
    base += alto;
    const ancho = anchoEn(desde);
    const total = piezas.reduce((suma, parte) => suma + parte, 0);
    let corrido = 0;
    return [
      bloque([orilla + (hacia * ancho) / 2], ancho, desde, alto, 0.03, MORTERO),
      ...piezas.map((parte, i) => {
        const largo = (ancho * parte) / total;
        const centro = orilla + hacia * (corrido + largo / 2);
        corrido += largo;
        return bloque(
          [centro],
          largo - 0.03,
          desde + 0.015,
          alto - 0.03,
          0.07 + ((fila * 2 + i) % 3) * 0.012,
          piezas.length === 1
            ? LADRILLO
            : (PIEDRAS[(fila * 2 + i * 3) % PIEDRAS.length] ?? MORTERO),
        );
      }),
    ];
  });
};

const ANCHO_DEL_PILAR = 1.1;
const POR_LA_CALLE = 0.75;
const enLaEsquina = sobreLaCalle([-76.6033394, 2.4404343], [-76.6032041, 2.4403969]);
const PILAR: readonly Coordenada[] = [
  enLaEsquina(0, 0),
  enLaEsquina(POR_LA_CALLE, 0),
  enLaEsquina(POR_LA_CALLE, ANCHO_DEL_PILAR),
  enLaEsquina(0, ANCHO_DEL_PILAR),
];

/** El cuerpo del pilar, 5 cm por fuera del muro: las piedras de cada cara no se tocan y se vería la arista blanca. */
const conPilar = (receta: Receta): Receta => ({
  ...receta,
  fachada: {
    ...receta.fachada,
    cuerpos: [
      {
        contorno: asomar(PILAR, 0.05),
        desde: 0.01,
        altura: 4.02,
        techo: 'plano',
        colores: { muro: MORTERO, techo: TEJA },
        frentes: [],
      },
    ],
  },
});

/** El remate de hierro de una reja, con sus tres puntas. */
const copete = (en: readonly number[], base: number, ancho: number): Detalle => ({
  tipo: 'silueta',
  en,
  base,
  puntos: [
    [-ancho / 2, 0],
    [-ancho / 2, 0.12],
    [-ancho / 4, 0.06],
    [0, 0.3],
    [ancho / 4, 0.06],
    [ancho / 2, 0.12],
    [ancho / 2, 0],
  ],
  vuelo: 0.05,
  fondo: 0,
  color: HIERRO,
});

const REJAS_DEL_PILAR = enLaDelPilar([111.1, 115.2, 119.9, 122.4]);

/** Esquina con la carrera 3: pilar de piedra y ladrillo, zócalo de ladrillo y vanos altos y angostos. */
const casaDelPilar: Receta = conPilar({
  ...casona(
    4.1,
    { muro: 0xf0ede8, techo: 0x866453, hierro: HIERRO },
    {
      norte: [
        // Por la calle 5 casi solo asoma el ladrillo.
        ...pilarDePiedra(enLaDelPilar([108.4])[0] ?? 0, -1, () => POR_LA_CALLE),
        ...(
          [
            [109.15, 112.3],
            [113.5, 116.6],
          ] as const
        ).flatMap(([desde, hasta]): readonly Detalle[] => {
          const medio = enLaDelPilar([(desde + hasta) / 2]);
          return [
            bloque(medio, hasta - desde, 0, 0.8, 0.05, LADRILLO),
            // Unas juntas, para que se lea como ladrillo.
            ...[0.16, 0.32, 0.48, 0.64].map((base) =>
              bloque(medio, hasta - desde, base, 0.025, 0.055, MORTERO),
            ),
          ];
        }),
        ...ventanasDeReja(REJAS_DEL_PILAR, 0.95, undefined, 0.8, 2.4),
        copete(REJAS_DEL_PILAR, 3.2, 0.95),
        canal(15.6, 4.1, CANAL_CAFE),
        puertas(enLaDelPilar([112.9]), 1, MADERA),
        puertas(enLaDelPilar([117.1]), 0.95, 0x9a938b),
        faroles(enLaDelPilar([113.9, 118.4]), 2.7),
        desagues(enLaDelPilar([110, 116, 121.2]), 4.1),
      ],
      // Por la carrera 3 solo se vio el pilar y el muro liso que le sigue.
      occidente: [
        // Se ensancha hacia abajo en dos escalones.
        ...pilarDePiedra(-13.95, 1, (base) =>
          base < 1.6 ? 1.35 : base < 2.6 ? 1.2 : ANCHO_DEL_PILAR,
        ),
        canal(27.9, 4.1, CANAL_CAFE),
      ],
    },
  ),
  contorno: [
    [-76.6033394, 2.4404343],
    [-76.6032041, 2.4403969],
    [-76.6032712, 2.4401544],
    [-76.6034065, 2.4401917],
  ],
});

const enLaDelMedio = alSur(124, 139.2);

const casaDelMedio: Receta = {
  ...casona(
    4.2,
    { muro: BLANCO, techo: 0x755141, hierro: HIERRO },
    {
      norte: [
        ...ventanasDeReja(enLaDelMedio([125.4, 130.8, 133.6, 136.6]), 0.95, undefined, 0.95, 2.2),
        puertas(enLaDelMedio([128.3]), 1.1, MADERA),
        faroles(enLaDelMedio([126.9, 138.4]), 2.6),
        desagues(enLaDelMedio([129.5, 135.2]), 4.2),
        canal(15.2, 4.2, CANAL_CAFE),
      ],
    },
  ),
  contorno: [
    [-76.6032041, 2.4403969],
    [-76.6030723, 2.4403605],
    [-76.6031394, 2.4401179],
    [-76.6032712, 2.4401544],
  ],
};

const enLaDelAtrio = alSur(139.2, 153.2);

const VENTANA_DEL_ATRIO = enLaDelAtrio([150.4]);

/** La última antes del atrio: puerta con marco crema y ventana de reja salida. */
const casaDelAtrio: Receta = {
  ...casona(
    4.3,
    { muro: 0xf3f0ea, techo: TEJA, hierro: HIERRO },
    {
      norte: [
        ...ventanasDeReja(enLaDelAtrio([141.3, 143.6, 145.8]), 0.95, undefined, 1, 2.2),
        {
          tipo: 'vano',
          en: enLaDelAtrio([148]),
          ancho: 1.05,
          base: 0,
          alto: 2.6,
          fondo: 0.3,
          color: MADERA,
          marco: { ancho: 0.28, color: CREMA },
        },
        // Reja salida sobre una repisa. En otra foto, sin fecha, el marco es blanco y no crema.
        ventanas(VENTANA_DEL_ATRIO, 0.95, 1.9, 1.1),
        { ...barandas(VENTANA_DEL_ATRIO, 1.25, 0.95, 1.9, 0.24), cantidad: 7 },
        bloque(VENTANA_DEL_ATRIO, 1.5, 0.77, 0.18, 0.3, BLANCO),
        // Canecillos de madera bajo el alero.
        bloque(
          enLaDelAtrio([140.6, 142.9, 145.2, 147.4, 149.4, 151.4]),
          0.14,
          3.84,
          0.14,
          0.75,
          MADERA,
        ),
        faroles(enLaDelAtrio([140.2]), 2.6),
        desagues(enLaDelAtrio([142.4, 146.9]), 4.3),
      ],
    },
  ),
  contorno: [
    [-76.6030723, 2.4403605],
    [-76.6029509, 2.440327],
    [-76.6029713, 2.4402534],
    [-76.6030927, 2.4402869],
  ],
};

// --- Acera norte ---

const enLaDeLaCarrera3 = alNorte(108.1, 126.8);

const casaDeLaCarrera3: Receta = {
  ...casona(
    4.3,
    { muro: 0xf3f1ec, techo: 0x8a6856, hierro: HIERRO },
    {
      sur: [
        ...ventanasDeReja(enLaDeLaCarrera3([111.8, 115.5, 121.6]), 0.95, undefined, 1, 2.1),
        // La foto solo deja ver el borde de esta puerta.
        puertas(enLaDeLaCarrera3([118.6]), 1.1, MADERA),
        faroles(enLaDeLaCarrera3([110.2]), 2.6),
        desagues(enLaDeLaCarrera3([113.6, 120.2, 125.4]), 4.3),
      ],
      occidente: esquinaDeLaCalle5,
    },
  ),
  contorno: [
    [-76.603315, 2.4405207],
    [-76.6031528, 2.4404759],
    [-76.6030498, 2.4408485],
    [-76.6031907, 2.4408929],
  ],
};

const enLaDeLaVerde = alNorte(126.8, 137.1);

const casaDeLaVentanaVerde: Receta = {
  ...casona(
    4.6,
    { muro: BLANCO, techo: 0x7f5b49, hierro: HIERRO },
    {
      sur: [
        puertas(enLaDeLaVerde([128.4]), 1, 0x8b857c),
        ...ventanasDeReja(enLaDeLaVerde([131.4]), 1, undefined, 1, 2.1),
        ventanas(enLaDeLaVerde([134.6]), 0.95, 2.15, 1.1, 0x2f4a3c),
        faroles(enLaDeLaVerde([130]), 2.7),
        desagues(enLaDeLaVerde([133]), 4.6),
      ],
    },
  ),
  contorno: [
    [-76.6031528, 2.4404759],
    [-76.6030635, 2.4404513],
    [-76.6029605, 2.4408238],
    [-76.6030498, 2.4408485],
  ],
};

const enLaAngosta = alNorte(137.1, 143.2);

const casaAngosta: Receta = {
  ...casona(
    4.9,
    { muro: 0xefeeeb, techo: TEJA, hierro: HIERRO },
    {
      sur: [
        ...ventanasDeReja(enLaAngosta([139.3]), 1.6, undefined, 1, 2),
        puertas(enLaAngosta([141.7]), 0.95, MADERA),
      ],
    },
  ),
  contorno: [
    [-76.6030635, 2.4404513],
    [-76.6030106, 2.4404366],
    [-76.6029076, 2.4408092],
    [-76.6029605, 2.4408238],
  ],
};

const VERDE_CANAL = 0x2f4d42;
const enLaDeLasDobles = alNorte(143.2, 155);

/** Muro alto con dos puertas de madera café, hundidas y dobles, y canal verde. */
const casaDeLasPuertasDobles: Receta = {
  ...casona(
    5.2,
    { muro: 0xf3f3f1, techo: 0x775444, hierro: HIERRO },
    {
      sur: [
        { tipo: 'relieve', base: 5, alto: 0.16, vuelo: 0.12, color: VERDE_CANAL },
        ...ventanasDeReja(enLaDeLasDobles([145.1]), 1.2, undefined, 1.2, 2.2),
        ...(
          [
            [148.5, 2.5],
            [152, 1.4],
          ] as const
        ).flatMap(([puesto, ancho]): readonly Detalle[] => [
          {
            tipo: 'vano',
            en: enLaDeLasDobles([puesto]),
            ancho,
            base: 0,
            alto: 2.9,
            fondo: 0.5,
            color: HOJA_CAFE,
          },
        ]),
        bajantes(enLaDeLasDobles([154.6]), 5.2, 0.3, VERDE_CANAL),
      ],
    },
  ),
  contorno: [
    [-76.6030106, 2.4404366],
    [-76.6029083, 2.4404084],
    [-76.6028052, 2.4407809],
    [-76.6029076, 2.4408092],
  ],
};

/** Ventanas de reja salida bajo un tejadillo de madera, como las que se ven frente a la iglesia. */
const ventanasConTejadillo = (en: readonly number[]): readonly Detalle[] => [
  ventanas(en, 0.95, 2.4, 1.15, MADERA),
  { ...barandas(en, 1.25, 0.95, 2.4, 0.22), cantidad: 6 },
  { tipo: 'relieve', en, ancho: 1.5, base: 3.35, alto: 0.16, vuelo: 0.34, color: MADERA },
];

const enLaDeLosTejadillos = alNorte(155, 168);

/** Se ve de lado en dos fotos: son ciertos los tejadillos y los faroles; la cuenta de vanos es estimada. */
const casaDeLosTejadillos: Receta = {
  ...casona(
    4.8,
    { muro: BLANCO, techo: 0x7d5a4a, hierro: HIERRO },
    {
      sur: [
        ...ventanasConTejadillo(enLaDeLosTejadillos([157, 163.8])),
        puertas(enLaDeLosTejadillos([160.4]), 1.2, MADERA),
        faroles(enLaDeLosTejadillos([158.6, 165.8]), 2.7),
        desagues(enLaDeLosTejadillos([162, 167]), 4.8),
      ],
    },
  ),
  contorno: [
    [-76.6029083, 2.4404084],
    [-76.6027956, 2.4403773],
    [-76.6026925, 2.4407498],
    [-76.6028052, 2.4407809],
  ],
};

const enLaDelMarcoCrema = alNorte(168, 184);

/** Igual que la anterior: vanos estimados. */
const casaDelMarcoCrema: Receta = {
  ...casona(
    4.7,
    { muro: 0xf2f0ea, techo: 0x856150, hierro: HIERRO },
    {
      sur: [
        ...ventanasConTejadillo(enLaDelMarcoCrema([170, 177.4, 181])),
        {
          tipo: 'vano',
          en: enLaDelMarcoCrema([173.6]),
          ancho: 1.2,
          base: 0,
          alto: 2.7,
          fondo: 0.3,
          color: MADERA,
          marco: { ancho: 0.25, color: CREMA },
        },
        faroles(enLaDelMarcoCrema([171.8, 179.2]), 2.7),
        desagues(enLaDelMarcoCrema([175.4, 182.8]), 4.7),
      ],
    },
  ),
  contorno: [
    [-76.6027956, 2.4403773],
    [-76.6026568, 2.4403389],
    [-76.6025538, 2.4407115],
    [-76.6026925, 2.4407498],
  ],
};

const ROJIZO = 0x6b3a30;
const enLaDeLaCarrera2 = alNorte(184, 198.4);
const [PUERTA_ROJIZA = 0, REJA_A = 0, FAROL_CARRERA_2 = 0, REJA_B = 0] = [2.4, 5.4, 7.3, 9.6].map(
  (puesto) => puesto - 7.5,
);
const zocaloCrema: Detalle = { tipo: 'relieve', base: 0, alto: 0.95, vuelo: 0.03, color: CREMA };

/** Esquina con la carrera 2. Ese costado se vio en kaxtillo (2015); el de la calle 5 es estimado. */
const casaDeLaCarrera2: Receta = {
  ...casona(
    4.8,
    { muro: 0xf0f0ee, techo: 0x7a5646, hierro: HIERRO },
    {
      sur: [
        zocaloCrema,
        ...ventanasDeReja(enLaDeLaCarrera2([187, 191.4, 195.8]), 1.2, CREMA, 1.35, 2),
        faroles(enLaDeLaCarrera2([189.2]), 2.7),
      ],
      oriente: [
        zocaloCrema,
        puertas([PUERTA_ROJIZA], 1.5, ROJIZO),
        ventanas([REJA_A, REJA_B], 1.35, 2.1, 1.2, ROJIZO),
        {
          tipo: 'relieve',
          en: [REJA_A, REJA_B],
          ancho: 1.6,
          base: 1.15,
          alto: 2.5,
          vuelo: 0.05,
          borde: 0.2,
          color: CREMA,
        },
        rejas([REJA_A, REJA_B], 1.35, 2.1, 1.2),
        faroles([FAROL_CARRERA_2], 2.7),
      ],
    },
  ),
  contorno: [
    [-76.6026568, 2.4403389],
    [-76.602532, 2.4403045],
    [-76.602496, 2.4404344],
    [-76.6024289, 2.440677],
    [-76.6024323, 2.440678],
    [-76.6024995, 2.4404354],
    [-76.6026209, 2.4404689],
  ],
};

/** Tapia encalada que sigue por la carrera 2. */
const SOLAR: readonly Coordenada[] = [
  [-76.602496, 2.4404344],
  [-76.6024289, 2.440677],
  [-76.6024323, 2.440678],
  [-76.6024995, 2.4404354],
];

const conTapia = (
  receta: Receta,
  contorno: readonly Coordenada[],
  altura: number,
  color: number,
): Receta => ({
  ...receta,
  fachada: {
    ...receta.fachada,
    cuerpos: [
      { contorno, altura, techo: 'plano', colores: { muro: color, techo: TEJA }, frentes: [] },
    ],
  },
});

export const calle5Carrera3: Readonly<Record<string, Receta>> = {
  'edificio-94796859': ermita,
  'estimada-calle-5-norte-k3-1': casaDeLaCarrera3,
  'estimada-calle-5-norte-k3-2': casaDeLaVentanaVerde,
  'estimada-calle-5-norte-k3-3': casaAngosta,
  'estimada-calle-5-norte-k3-4': casaDeLasPuertasDobles,
  'estimada-calle-5-norte-k3-5': casaDeLosTejadillos,
  'estimada-calle-5-norte-k3-6': casaDelMarcoCrema,
  'estimada-calle-5-norte-k3-7': conTapia(casaDeLaCarrera2, SOLAR, 3.2, 0xe6e3dd),
  'estimada-calle-5-sur-k3-1': casaDelPilar,
  'estimada-calle-5-sur-k3-2': casaDelMedio,
  'estimada-calle-5-sur-k3-3': casaDelAtrio,
  'estimada-calle-5-sur-k3-4': conTapia(casaCural, TAPIA, 3, 0xa07d68),
};
