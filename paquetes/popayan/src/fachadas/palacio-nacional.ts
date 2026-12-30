import type { Coordenada, Cuerpo, Detalle, Frente, Pieza, Rumbo } from '@popatown/core';
import {
  ALTO_DE_LA_PLAZOLETA,
  cuadro,
  FONDO,
  GRADAS_DEL_PORTAL,
  LARGO,
  lote,
  OCCIDENTE,
  PLANTA,
  PUERTA,
  UMBRAL,
} from '../suelo/palacio-nacional.ts';
import { faroles } from './adornos.ts';
import { alNorte, alSur, barandas, rejas, ventanas } from './casona.ts';
import { HIERRO } from './colores.ts';
import { conMarco, portadaDeArco, relieve } from './piezas.ts';
import type { Receta } from './receta.ts';

// Palacio Nacional «Francisco de Paula Santander», calle 3 # 3-31, hoy Palacio de Justicia. Se miró en fotos de
// MariacamilaT (30-08-2011) y de Cronista (2008) en Wikimedia Commons, y de ejegg (08-02-2020), kaxtillo (2015) y
// augusto_ibarra (2016) en Mapillary. Los vanos se contaron. Los puestos y las alturas se calcularon por
// perspectiva, con ±10 %. Dos fotos de autor ajeno, que no se publican, mandan sobre las demás. Por la carrera 3 se ven los balcones,
// pero no cuántos son con certeza.

const MURO = 0xefe3bd;
const CLARO = 0xf6edd0;
const SILLAR = 0x675e52;
const TEJA = 0x7c5040;
const PIEDRA = 0x8d897f;
const MADERA = 0x35241b;
const SOMBRA = 0x39332c;
const colores = { muro: MURO, piedra: CLARO, carpinteria: MADERA, hierro: HIERRO, techo: TEJA };

// Metros desde el andén de la calle 3.
const PISO_ALTO = 6;
const CORNISA = 9.55;
const GALERIA = 10.05;
const ALERO = 12.4;
const ATICO = 0.95;
const TORRE = 17.3;

/** Metros hacia el oriente donde termina la torre. */
const FIN_DE_LA_TORRE = 10.5;
const FONDO_DE_LA_TORRE = 9;
/** Hasta dónde llegan los cuerpos de atrás: ahí empieza el patio. */
const HASTA_EL_PATIO = 8.2;

type Puestos = readonly number[];

const zocaloDeSillar = (en?: Puestos, ancho?: number): readonly Detalle[] =>
  (
    [
      [0, 1.7, 0.12, SILLAR],
      [1.7, 0.16, 0.2, CLARO],
    ] as const
  ).map(([base, alto, vuelo, color]) => ({
    tipo: 'relieve',
    ...(en && { en }),
    ...(ancho !== undefined && { ancho }),
    base,
    alto,
    vuelo,
    color,
  }));

const cornisa = (base: number, vuelo = 0.35): Detalle => ({
  tipo: 'relieve',
  base,
  alto: 0.24,
  vuelo,
  color: CLARO,
});

/** Puerta de balcón con marco y cornisita, y debajo una ventana de reja. */
const balconesConReja = (en: Puestos, piso = PISO_ALTO): readonly Detalle[] => [
  conMarco(en, { ancho: 1.1, base: piso, alto: 2.3, marco: 0.16, piedra: CLARO }),
  relieve(en, 1.75, piso + 2.5, 0.14, 0.2, CLARO),
  { ...barandas(en, 1.9, piso, 1, 0.6), cantidad: 6 },
  relieve(en, 1.7, piso - 0.42, 0.3, 0.42, CLARO),
  ventanas(en, 3.1, 1.7, 1.15),
  rejas(en, 3.1, 1.7, 1.15),
];

const ventanitas = (en: Puestos, bases: Puestos): readonly Detalle[] =>
  bases.map((base) => ventanas(en, base, 1.3, 0.55));

/** Arcos lisos, sin hondura: quedan a más de 10 m del piso y así cuestan la mitad. */
const arcosLisos = (
  en: Puestos,
  { ancho, base, alto, color }: Readonly<Record<'ancho' | 'base' | 'alto' | 'color', number>>,
): Detalle => {
  const recto = alto - ancho / 2;
  return {
    tipo: 'adorno',
    en,
    base,
    separacion: 0.02,
    piezas: [
      {
        forma: 'lamina',
        filas: (
          [
            [1, 0],
            [1, recto],
            [0.6, recto + ancho * 0.42],
          ] as const
        ).map(([parte, y]) => [
          [(-parte * ancho) / 2, y, 0],
          [(parte * ancho) / 2, y, 0],
        ]),
        color,
      },
    ],
  };
};

/** Grupos de tres arcos entre pilastras, bajo el alero. */
const galeria = (en: Puestos, ancho: number): readonly Detalle[] => [
  arcosLisos(
    en.flatMap((eje) => [-1, 0, 1].map((lado) => eje + lado * ancho)),
    { ancho: ancho * 0.76, base: GALERIA + 0.1, alto: 1.55, color: SOMBRA },
  ),
  relieve(en, ancho * 3.1, GALERIA - 0.06, 0.12, 0.12, CLARO),
];

/** Teja que asoma bajo el ático. Recorre un muro de ese largo. */
const tejadillo = (largo: number, altura: number, en = 0): Detalle => ({
  tipo: 'adorno',
  en: [en],
  base: altura,
  piezas: [
    {
      forma: 'lamina',
      filas: (
        [
          [0.38, 0],
          [0, 0.85],
          [-0.12, 0.85],
          [-0.12, 0],
        ] as const
      ).map(([y, z]) => [
        [-largo / 2, y, z],
        [largo / 2, y, z],
      ]),
      color: TEJA,
    },
  ],
});

/** Los remates blancos en punta, sobre el ático. */
const remates = (
  en: Puestos,
  base: number,
  alto = 0.95,
  separacion = -0.17,
  color = CLARO,
): Detalle => ({
  tipo: 'adorno',
  en,
  base,
  separacion,
  piezas: [
    {
      forma: 'torno',
      pie: [0, 0, 0],
      perfil: [
        [0.17, 0],
        [0.22, alto * 0.45],
        [0, alto],
      ],
      lados: 4,
      color,
    },
  ],
});

const atico = (altura: number, alto = ATICO): Detalle => ({
  tipo: 'relieve',
  base: altura + alto - 0.14,
  alto: 0.14,
  vuelo: 0.08,
  color: CLARO,
});

const frente = (mira: Rumbo, detalles: readonly Detalle[]): Frente => ({
  mira,
  pisos: [],
  detalles,
});

/** Un cuerpo de muro liso. */
const cuerpo = (
  contorno: readonly Coordenada[],
  altura: number,
  frentes: readonly Frente[],
  resto: Partial<Pick<Cuerpo, 'desde' | 'antepecho' | 'techo'>> = {},
): Cuerpo => ({ contorno, altura, techo: 'plano', colores, frentes, ...resto });

// --- El frente de la calle 3 ---

const enLaCalle = alSur(FIN_DE_LA_TORRE, LARGO);
const LARGO_DE_LA_CALLE = LARGO - FIN_DE_LA_TORRE;
const [CENTRO = 0] = enLaCalle([PUERTA]);
const aLosLados = (...metros: number[]) => metros.flatMap((m) => [PUERTA - m, PUERTA + m]);
const ZOCALOS = [
  [FIN_DE_LA_TORRE, PUERTA - 2.35],
  [PUERTA + 2.35, LARGO],
] as const;

/** Arco de piedra entre dos pares de pilastras, con pináculos y una ventana de piedra encima. */
const portadaDeLaCalle: readonly Detalle[] = [
  ...portadaDeArco(CENTRO, {
    piso: UMBRAL,
    ancho: 2.3,
    alto: 4.7,
    marco: 0.25,
    pilastra: 0.8,
    friso: 1.25,
    piedra: PIEDRA,
    hoja: MADERA,
  }),
  relieve(
    [-1.98, -1.58, 1.58, 1.98].map((lado) => CENTRO + lado),
    0.26,
    0,
    4.95,
    0.34,
    PIEDRA,
  ),
  relieve([CENTRO], 4.6, 4.95, 0.14, 0.38, PIEDRA),
  // El friso lleva letras talladas: no se alcanzan a leer y aquí va liso.
  relieve([CENTRO], 2.6, 5.35, 0.6, 0.27, 0xa09c91),
  remates([CENTRO - 1.95, CENTRO + 1.95], 6.36, 1.5, 0.24, PIEDRA),
  conMarco([CENTRO], { ancho: 1.05, base: 6.75, alto: 1.75, marco: 0.3, piedra: PIEDRA }),
  relieve([CENTRO - 0.98, CENTRO + 0.98], 0.24, 6.36, 2.35, 0.18, PIEDRA),
  relieve([CENTRO], 2.5, 8.62, 0.16, 0.26, PIEDRA),
  {
    tipo: 'silueta',
    en: [CENTRO],
    base: 8.78,
    puntos: [
      [-1.15, 0],
      [0, 0.62],
      [1.15, 0],
    ],
    vuelo: 0.2,
    fondo: 0,
    color: PIEDRA,
  },
];

/** Los ejes de los grupos de arcos siguen los de los balcones. */
const EJES_DE_LA_GALERIA = [...aLosLados(15.1, 10.4, 5.2), PUERTA, PUERTA + 19.8, PUERTA + 24.5];
const PILARES_DEL_ATICO = Array.from({ length: 10 }, (_, i) => FIN_DE_LA_TORRE + 0.6 + i * 5.15);

const porLaCalle = frente('norte', [
  ...ZOCALOS.flatMap(([desde, hasta]) =>
    zocaloDeSillar(enLaCalle([(desde + hasta) / 2]), hasta - desde),
  ),
  ...balconesConReja(enLaCalle([...aLosLados(4.4, 10.4, 15.1), PUERTA + 19.8, PUERTA + 24.5])),
  ...ventanitas(enLaCalle(aLosLados(7.4)), [3.4, 6.9]),
  cornisa(CORNISA),
  ...galeria(enLaCalle(EJES_DE_LA_GALERIA), 1.1),
  tejadillo(LARGO_DE_LA_CALLE, ALERO),
  atico(ALERO),
  remates(enLaCalle(PILARES_DEL_ATICO), ALERO + ATICO),
  faroles(enLaCalle(aLosLados(3)), 3.2, 0.8),
  faroles(enLaCalle(aLosLados(8.4, 17.4)), 3.7, 0.7),
  ...portadaDeLaCalle,
]);

// --- El costado de la carrera 3 ---

const EN_LA_CARRERA_3 = [-13.5, -8.1, -2.7, 2.7, 8.1, 13.5];
const alOriente = frente('oriente', [
  ...zocaloDeSillar(),
  ...balconesConReja(EN_LA_CARRERA_3),
  cornisa(CORNISA),
  ...galeria(EN_LA_CARRERA_3, 1.1),
  tejadillo(FONDO, ALERO),
  atico(ALERO),
  remates([-16, -10.8, -5.4, 0, 5.4, 10.8, 16], ALERO + ATICO),
  faroles([-5.4, 5.4], 3.7, 0.7),
]);

// --- La torre ---

/** De un frente que mira al occidente: metros hacia el sur, contados desde donde empieza. */
const haciaElSur = (desde: number, hasta: number) => (puestos: Puestos) =>
  puestos.map((puesto) => puesto - (desde + hasta) / 2);

const enLaTorre = alSur(0, FIN_DE_LA_TORRE);
const alPieDeLaTorre = haciaElSur(0, FONDO_DE_LA_TORRE);
const [PORTAL = 0] = alPieDeLaTorre([5]);

/** Un cuarto de arco que no llega al centro: el frontón partido. */
const medioFronton = (lado: 1 | -1): Detalle => ({
  tipo: 'silueta',
  en: [PORTAL],
  base: 5.85,
  puntos: [
    [lado * 1.45, 0],
    [lado * 1.38, 0.42],
    [lado * 1.05, 0.8],
    [lado * 0.55, 0.95],
    [lado * 0.5, 0.7],
    [lado * 0.9, 0.55],
    [lado * 1.1, 0.28],
    [lado * 1.12, 0],
  ],
  vuelo: 0.3,
  fondo: 0,
  color: PIEDRA,
});

const redondel = (radio: number): (readonly [number, number])[] =>
  Array.from({ length: 8 }, (_, i) => {
    const angulo = (i / 8) * Math.PI * 2;
    return [Math.cos(angulo) * radio, Math.sin(angulo) * radio] as const;
  });

const ojoDeBuey = (en: Puestos, centro: number, radio: number): readonly Detalle[] =>
  (
    [
      [radio * 1.4, 0.08, PIEDRA],
      [radio, 0.1, SOMBRA],
    ] as const
  ).map(([suyo, vuelo, color]) => ({
    tipo: 'silueta',
    en,
    base: centro,
    puntos: redondel(suyo),
    vuelo,
    fondo: 0,
    color,
  }));

const baseDeLaTorre = cuerpo(cuadro([0, FIN_DE_LA_TORRE], [0, FONDO_DE_LA_TORRE]), ALERO, [
  frente('norte', [
    ...zocaloDeSillar(),
    ...balconesConReja(enLaTorre([4.55, 9.25])),
    ...ventanitas(enLaTorre([4.55, 9.25]), [10.3]),
  ]),
  frente('occidente', [
    ...portadaDeArco(PORTAL, {
      piso: ALTO_DE_LA_PLAZOLETA + GRADAS_DEL_PORTAL,
      ancho: 1.6,
      alto: 4.7,
      marco: 0.2,
      pilastra: 0.42,
      friso: 0.75,
      piedra: PIEDRA,
      hoja: MADERA,
    }),
    medioFronton(-1),
    medioFronton(1),
    remates([PORTAL], 5.85, 1.3, 0.2, PIEDRA),
    ...ojoDeBuey([PORTAL], 8.1, 0.42),
    conMarco(alPieDeLaTorre([1.6]), {
      ancho: 1.1,
      base: 3.1,
      alto: 1.7,
      marco: 0.14,
      piedra: CLARO,
    }),
    rejas(alPieDeLaTorre([1.6]), 3.1, 1.7, 1.1),
    faroles([PORTAL - 1.75, PORTAL + 1.75], 3.9, 0.7),
  ]),
]);

const LADOS_DE_LA_TORRE = [
  ['norte', FIN_DE_LA_TORRE],
  ['occidente', FONDO_DE_LA_TORRE],
  ['oriente', FONDO_DE_LA_TORRE],
  ['sur', FIN_DE_LA_TORRE],
] as const;

/** Las aspas de yeso entre remate y remate, en una cinta que sube y baja. */
const aspa = (orilla: number, lado: 1 | -1): Pieza => ({
  forma: 'lamina',
  filas: [0, 0.09].map((grueso) =>
    Array.from(
      { length: 7 },
      (_, i) =>
        [((i - 3) * orilla) / 3, (i % 2 ? 1 : -1) * lado * 0.21 + 0.32 + grueso, 0.02] as const,
    ),
  ),
  color: CLARO,
});

/** Reja calada de yeso entre los pilares del remate. */
const cresta = (largo: number, calada: boolean): Detalle => {
  const orilla = largo / 2 - 0.2;
  const barra = (y: number, alto: number) => ({
    forma: 'caja' as const,
    centro: [0, y, 0] as const,
    medidas: [orilla * 2, alto, 0.12] as const,
    color: CLARO,
  });
  return {
    tipo: 'adorno',
    en: [0],
    base: TORRE,
    separacion: -0.17,
    piezas: [
      barra(0.06, 0.12),
      barra(0.62, 0.09),
      ...(calada ? [aspa(orilla, 1), aspa(orilla, -1)] : []),
    ],
  };
};

const ladoDeLaTorre = ([mira, largo]: (typeof LADOS_DE_LA_TORRE)[number]): Frente => {
  const ARCOS = [-1.45, 0, 1.45];
  /** A la espalda, los mismos arcos van sin marco, sin fondo y sin baranda. */
  const deFrente = mira === 'norte' || mira === 'occidente';
  const orilla = largo / 2 - 0.2;
  /** El de cada esquina derecha: el de la izquierda ya lo pone el otro lado. */
  const puntas = Array.from({ length: 6 }, (_, i) => orilla - (i * orilla) / 3);
  return frente(mira, [
    relieve([0], 5.4, 12.75, 0.16, 0.16, CLARO),
    ...(deFrente
      ? ([
          {
            tipo: 'vano',
            en: ARCOS,
            ancho: 1,
            base: 13,
            alto: 1.95,
            forma: 'arco',
            fondo: 0.5,
            marco: { ancho: 0.12 },
            color: SOMBRA,
          },
          {
            tipo: 'baranda',
            en: ARCOS,
            ancho: 1,
            base: 13,
            alto: 0.75,
            material: 'balaustres',
            vuelo: 0,
            cantidad: 4,
          },
        ] satisfies Detalle[])
      : [arcosLisos(ARCOS, { ancho: 1, base: 13, alto: 1.95, color: SOMBRA })]),
    cornisa(TORRE - 0.3, 0.4),
    cresta(largo, deFrente),
    remates(puntas, TORRE, 1.2),
  ]);
};

const altoDeLaTorre = cuerpo(
  cuadro([0, FIN_DE_LA_TORRE], [0, FONDO_DE_LA_TORRE]),
  TORRE,
  LADOS_DE_LA_TORRE.map(ladoDeLaTorre),
  { desde: ALERO },
);

// --- Los cuerpos que bajan hacia la plazoleta ---

const enElSalido = haciaElSur(9, 15);
const enSuEspalda = alNorte(-1.7, HASTA_EL_PATIO);
const PLANTA_DEL_SALIDO = cuadro([-1.7, HASTA_EL_PATIO], [9, 15]);
/** El piso de los arcos va montado: así su costado sur se ve por encima del rincón. */
const salido: readonly Cuerpo[] = [
  cuerpo(PLANTA_DEL_SALIDO, CORNISA, [
    frente('occidente', balconesConReja(enElSalido([10.5, 13.5]))),
  ]),
  cuerpo(
    PLANTA_DEL_SALIDO,
    ALERO,
    [
      frente('occidente', [
        cornisa(CORNISA),
        {
          tipo: 'vano',
          en: enElSalido([10.8, 12, 13.2]),
          ancho: 0.92,
          base: GALERIA + 0.1,
          alto: 1.55,
          forma: 'arco',
          color: SOMBRA,
        },
        relieve(enElSalido([12]), 3.7, GALERIA - 0.06, 0.12, 0.12, CLARO),
        tejadillo(6.8, ALERO, 0.4),
        atico(ALERO),
        remates(enElSalido([9.3, 12, 14.7]), ALERO + ATICO),
      ]),
      frente('sur', [
        ventanas(enSuEspalda([2.5, 6]), 11.3, 0.9, 1),
        tejadillo(HASTA_EL_PATIO + 1.7, ALERO),
        atico(ALERO),
        remates(enSuEspalda([1, 4.5, 7.8]), ALERO + ATICO),
      ]),
    ],
    { desde: CORNISA, antepecho: ATICO, techo: 'teja' },
  ),
];

const enElRincon = alSur(-6.04, -1.7);
const enElCostado = haciaElSur(15, 21.86);
const ALTO_DEL_RINCON = 11;
const SOBRE_EL_RINCON = { antepecho: 0.8, techo: 'teja' } as const;
/** Va en dos: un frente solo cuenta si todo su muro da afuera. */
const rincon: readonly Cuerpo[] = [
  cuerpo(
    cuadro([-6.04, -1.7], [15, 21.86]),
    ALTO_DEL_RINCON,
    [
      frente('norte', [
        ...balconesConReja(enElRincon([-3.6])),
        faroles(enElRincon([-5.3, -2.1]), 3.7, 0.7),
        cornisa(9.9),
        tejadillo(5.2, ALTO_DEL_RINCON, -0.4),
        atico(ALTO_DEL_RINCON, 0.8),
        remates(enElRincon([-5.7, -2.1]), ALTO_DEL_RINCON + 0.8),
      ]),
      frente('occidente', [
        cornisa(9.9),
        tejadillo(6.86, ALTO_DEL_RINCON),
        atico(ALTO_DEL_RINCON, 0.8),
        remates(enElCostado([18.4, 21.5]), ALTO_DEL_RINCON + 0.8),
      ]),
    ],
    SOBRE_EL_RINCON,
  ),
  cuerpo(
    lote([
      [-1.7, 15],
      [HASTA_EL_PATIO, 15],
      [HASTA_EL_PATIO, FONDO],
      [-6.04, FONDO],
      [-6.04, 21.86],
      [-1.7, 21.86],
    ]),
    ALTO_DEL_RINCON,
    [],
    SOBRE_EL_RINCON,
  ),
];

const FIN_DEL_CORREDOR = 25.9;
const TRAMO_DEL_CORREDOR = [-27.68, -6.04] as const;
const LARGO_DEL_CORREDOR = TRAMO_DEL_CORREDOR[1] - TRAMO_DEL_CORREDOR[0];
const ARCOS_DEL_CORREDOR = Array.from({ length: 7 }, (_, i) => (i - 3) * 3.05);
const ALTO_DEL_CORREDOR = 6.3;

/** Las baldosas oscuras del piso, alternadas. */
const ajedrez = (en: Puestos, base: number): Detalle => ({
  tipo: 'adorno',
  en,
  base,
  piezas: Array.from({ length: 8 }, (_, i): Pieza => {
    const fila = Math.floor(i / 2);
    const x = -1.12 + ((i % 2) * 2 + (fila % 2)) * 0.56;
    const z = -0.05 - fila * 0.56;
    return {
      forma: 'lamina',
      filas: [z - 0.56, z].map((hondo) => [
        [x, 0.015, hondo],
        [x + 0.56, 0.015, hondo],
      ]),
      color: 0x4d574f,
    };
  }),
});

/** La galería de siete arcos, con techo de teja. Adentro hay un corredor. */
const corredor = cuerpo(
  cuadro(TRAMO_DEL_CORREDOR, [21.86, FIN_DEL_CORREDOR]),
  ALTO_DEL_CORREDOR,
  [
    frente('norte', [
      {
        tipo: 'vano',
        en: ARCOS_DEL_CORREDOR,
        ancho: 2.3,
        base: ALTO_DE_LA_PLAZOLETA,
        alto: 3.55,
        forma: 'arco',
        fondo: 2.6,
        color: 0xd8ceb4,
        dentro: [ventanas([0], ALTO_DE_LA_PLAZOLETA, 2.3, 1.1)],
      },
      ajedrez(ARCOS_DEL_CORREDOR, ALTO_DE_LA_PLAZOLETA),
      relieve(
        ARCOS_DEL_CORREDOR.flatMap((en, i) => (i === 6 ? [] : [en + 1.525])),
        0.62,
        ALTO_DE_LA_PLAZOLETA,
        2.3,
        0.06,
        CLARO,
      ),
      // Un medallón entre arco y arco.
      {
        tipo: 'silueta',
        en: ARCOS_DEL_CORREDOR.slice(1).map((en) => en - 1.525),
        base: 4.75,
        puntos: redondel(0.27),
        vuelo: 0.07,
        fondo: 0,
        color: CLARO,
      },
    ]),
  ],
  { techo: 'teja' },
);

const trasElCorredor = cuadro(TRAMO_DEL_CORREDOR, [FIN_DEL_CORREDOR, FONDO]);
const ALTO_DEL_FONDO = 9.4;
const muroDelFondo: readonly Cuerpo[] = [
  cuerpo(trasElCorredor, ALTO_DEL_CORREDOR, []),
  cuerpo(
    trasElCorredor,
    ALTO_DEL_FONDO,
    [
      frente('norte', [
        // Rombos calados.
        {
          tipo: 'silueta',
          en: [-7.6, -2.5, 2.5, 7.6],
          base: 8.25,
          puntos: Array.from({ length: 8 }, (_, i) => {
            const angulo = (i / 8) * Math.PI * 2;
            const radio = i % 2 ? 0.3 : 0.46;
            return [Math.cos(angulo) * radio, Math.sin(angulo) * radio] as const;
          }),
          vuelo: 0.03,
          fondo: 0,
          color: SOMBRA,
        },
        tejadillo(LARGO_DEL_CORREDOR, ALTO_DEL_FONDO),
        atico(ALTO_DEL_FONDO, 0.75),
        remates([-9, -4.5, 0, 4.5, 9], ALTO_DEL_FONDO + 0.75),
      ]),
    ],
    { desde: ALTO_DEL_CORREDOR, antepecho: 0.75, techo: 'teja' },
  ),
];

const enElAla = alSur(OCCIDENTE, -27.68);
const enLaCarrera4 = haciaElSur(17.87, FONDO);
const ALTO_DEL_ALA = 9.8;
/** El ala que da a la carrera 4. */
const ala = cuerpo(
  cuadro([OCCIDENTE, -27.68], [17.87, FONDO]),
  ALTO_DEL_ALA,
  [
    frente('norte', [
      ...balconesConReja(enElAla([-30.2])),
      faroles(enElAla([-31.9, -28.5]), 3.7, 0.7),
      cornisa(9),
      tejadillo(5.9, ALTO_DEL_ALA, -0.4),
      atico(ALTO_DEL_ALA, 0.8),
      remates(enElAla([-32.3, -30.2, -28.1]), ALTO_DEL_ALA + 0.8),
    ]),
    frente('occidente', [
      ...zocaloDeSillar(),
      ...balconesConReja(enLaCarrera4([20.3, 25.2, 30.1])),
      faroles(enLaCarrera4([22.75]), 3.7, 0.7),
      cornisa(9),
      tejadillo(FONDO - 17.87, ALTO_DEL_ALA),
      atico(ALTO_DEL_ALA, 0.8),
      remates(enLaCarrera4([22.7, 27.6, 32.1]), ALTO_DEL_ALA + 0.8),
    ]),
  ],
  { antepecho: 0.8, techo: 'teja' },
);

export const palacioNacional: Receta = {
  contorno: PLANTA,
  altura: ALERO,
  fachada: {
    techo: 'teja',
    antepecho: ATICO,
    desgaste: 0.6,
    colores,
    frentes: [porLaCalle, alOriente],
    cuerpos: [baseDeLaTorre, altoDeLaTorre, ...salido, ...rincon, corredor, ...muroDelFondo, ala],
  },
};
