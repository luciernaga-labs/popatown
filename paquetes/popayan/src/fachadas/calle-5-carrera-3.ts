import type { Coordenada, Cuerpo, Detalle } from '@popatown/core';
import { bajantes, desagues, faroles, matas } from './adornos.ts';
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
import { HIERRO, TEJA } from './colores.ts';
import { BLANCO, ermita, MOLDURA } from './ermita.ts';
import { asomar, canal, plano, relieve, rosca, sobreLaCalle, tabla } from './piezas.ts';
import type { Receta } from './receta.ts';

// Calle 5, de la carrera 3 a la 2, y La Ermita. OpenStreetMap solo trae la iglesia: las casas eran
// estimadas. Los puestos salen de una foto de Uhernandez desde el atrio (2015) y de una de
// augusto_ibarra en la esquina de la carrera 3 (06-08-2016), con ±2 m en los linderos y ±1 m entre
// vanos. Junto a la iglesia las casas se ven de lado: lo que es estimado lo dice cada una.

const MADERA = 0x33251e;
const HOJA_CAFE = 0x5f4a35;
const CREMA = 0xd9c39a;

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
        relieve(enLaCural([168.5]), 1.7, 4.4, 0.15, 0.16),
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
        relieve(PARES_CURAL, 1.8, 4.52, 0.14, 0.16, MOLDURA),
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

/** Dos arcos ciegos y la enredadera que cae por encima, vistos en la foto de 2015. Sus medidas son estimadas. */
const TAPIA_DEL_ATRIO: Cuerpo['frentes'][number] = {
  mira: 'oriente',
  pisos: [],
  detalles: [
    plano([-1.6, 1.4], 1.15, 0.03, rosca(1.12, 0.92, 8), 0x7d5f50),
    plano([-1.6 - 1.02, -1.6 + 1.02, 1.4 - 1.02, 1.4 + 1.02], 0, 0.03, tabla(0.2, 1.15), 0x7d5f50),
    { tipo: 'relieve', base: 0, alto: 0.3, vuelo: 0.05, color: 0x8b8379 },
    matas([-1.7, 0.7], 3.02, { ancho: 2.6, caida: 1 }),
    matas([-0.5, 1.9], 3.1, { ancho: 1.9, caida: 0.55 }),
  ],
};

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
      relieve([orilla + (hacia * ancho) / 2], ancho, desde, alto, 0.03, MORTERO),
      ...piezas.map((parte, i) => {
        const largo = (ancho * parte) / total;
        const centro = orilla + hacia * (corrido + largo / 2);
        corrido += largo;
        return relieve(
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
            relieve(medio, hasta - desde, 0, 0.8, 0.05, LADRILLO),
            // Unas juntas, para que se lea como ladrillo.
            ...[0.16, 0.32, 0.48, 0.64].map((base) =>
              relieve(medio, hasta - desde, base, 0.025, 0.055, MORTERO),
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
        relieve(VENTANA_DEL_ATRIO, 1.5, 0.77, 0.18, 0.3, BLANCO),
        // Canecillos de madera bajo el alero.
        relieve(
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
  frentes: Cuerpo['frentes'] = [],
): Receta => ({
  ...receta,
  fachada: {
    ...receta.fachada,
    cuerpos: [{ contorno, altura, techo: 'plano', colores: { muro: color, techo: TEJA }, frentes }],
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
  'estimada-calle-5-sur-k3-4': conTapia(casaCural, TAPIA, 3, 0xa07d68, [TAPIA_DEL_ATRIO]),
};
