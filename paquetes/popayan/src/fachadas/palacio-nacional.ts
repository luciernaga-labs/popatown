import {
  type Coordenada,
  type Cuerpo,
  crearAzar,
  type Detalle,
  type Frente,
  type Pieza,
  type Rumbo,
} from '@popatown/core';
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
import { alNorte, alSur, barandas, ventanas } from './casona.ts';
import { HIERRO } from './colores.ts';
import { conMarco, portadaDeArco, relieve } from './piezas.ts';
import type { Receta } from './receta.ts';

// Palacio Nacional «Francisco de Paula Santander», calle 3 # 3-31, hoy Palacio de Justicia. Lo hizo el Ministerio de
// Obras Públicas entre 1938 y 1941, con diseño de Hernando González Varona. Se miró en fotos de Gumersindo Cuéllar
// (1941), de MariacamilaT (30-08-2011) y de Cronista (2008), y de ejegg (08-02-2020), kaxtillo (2015) y augusto_ibarra
// (07-10-2016) en Mapillary. Los vanos se contaron. Los puestos y las alturas se calcularon por perspectiva, con ±10 %.
// Dos fotos de autor ajeno, que no se publican, mandan sobre las demás.

const MURO = 0xefe3bd;
const CLARO = 0xf6edd0;
const SILLAR = 0x675e52;
const TEJA = 0x7c5040;
const PIEDRA = 0x8d897f;
const MADERA = 0x35241b;
const SOMBRA = 0x39332c;
/** El yeso tallado, un poco más oscuro por las sombras de la talla. */
const ORNATO = 0xdccda2;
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

const SILLARES = [0x736a5d, 0x5b5348, 0x7d7568] as const;
/** Unos bloques más claros y otros más oscuros en el zócalo. Cuáles son es a ojo: en la foto se ven revueltos. */
const sillares = (desde: number, hasta: number): readonly Detalle[] => {
  const [ancho, alto] = [1.3, 0.4];
  const azar = crearAzar(1, 'sillares', desde.toFixed(1));
  const casillas = Array.from({ length: Math.floor((hasta - desde) / ancho) * 4 }, () =>
    Math.floor(azar() * 9),
  );
  return SILLARES.flatMap((color, tono) =>
    [0, 1, 2, 3].flatMap((fila): Detalle[] => {
      const en = casillas
        .flatMap((sale, i) => (sale === tono && i % 4 === fila ? [Math.floor(i / 4)] : []))
        .map((columna) => desde + (columna + (fila % 2 ? 0.75 : 0.5)) * ancho)
        .filter((centro) => centro + ancho / 2 < hasta);
      return en.length > 0 ? [plano(en, fila * 0.42 + 0.02, 0.14, tabla(ancho, alto), color)] : [];
    }),
  );
};

const cornisa = (base: number, vuelo = 0.35): Detalle => ({
  tipo: 'relieve',
  base,
  alto: 0.24,
  vuelo,
  color: CLARO,
});

type Trazo = readonly (readonly [lado: number, alto: number])[];

const tabla = (ancho: number, alto: number, x = 0, y = 0): Trazo => [
  [x - ancho / 2, y],
  [x - ancho / 2, y + alto],
  [x + ancho / 2, y + alto],
  [x + ancho / 2, y],
];

/** Solo la cara de una forma, a esa distancia del muro: sin cantos ni espalda cuesta muy pocos triángulos. */
const plano = (
  en: Puestos,
  base: number,
  vuelo: number,
  puntos: Trazo,
  color: number,
): Detalle => ({ tipo: 'silueta', en, base, puntos, vuelo, soloCara: true, color });

const circulo = (radio: number, lados = 8): Trazo =>
  Array.from({ length: lados }, (_, i) => {
    const angulo = (i / lados) * Math.PI * 2;
    return [Math.cos(angulo) * radio, Math.sin(angulo) * radio] as const;
  });

const COPETE: Trazo = [
  [-0.86, 0],
  [-0.72, 0.17],
  [-0.24, 0.13],
  [0, 0.42],
  [0.24, 0.13],
  [0.72, 0.17],
  [0.86, 0],
];

/** La base de yeso se abre hacia arriba y descansa en dos ménsulas. */
const baseDeBalcon = (en: Puestos, piso: number): Detalle => ({
  tipo: 'adorno',
  en,
  base: piso,
  piezas: [
    {
      forma: 'caja',
      centro: [0, -0.29, 0.21],
      medidas: [1.45, 0.26, 0.42],
      tapa: [1.85, 0.8],
      color: CLARO,
    },
    ...[-0.52, 0.52].map(
      (lado): Pieza => ({
        forma: 'caja',
        centro: [lado, -0.6, 0.07],
        medidas: [0.2, 0.36, 0.14],
        tapa: [0.24, 0.56],
        color: CLARO,
      }),
    ),
  ],
});

/** Reja que sale del muro, más grande que el vano, con un copete curvo arriba y otro abajo. */
const rejaSalida = (en: Puestos, base: number, alto: number, ancho: number): readonly Detalle[] => {
  const vuelo = 0.12;
  const curva = (hacia: 1 | -1): Trazo => [
    [-ancho / 2, 0],
    [-ancho * 0.36, 0.13 * hacia],
    [0, 0.21 * hacia],
    [ancho * 0.36, 0.13 * hacia],
    [ancho / 2, 0],
    [ancho * 0.33, 0.09 * hacia],
    [0, 0.17 * hacia],
    [-ancho * 0.33, 0.09 * hacia],
  ];
  return [
    ...Array.from({ length: 6 }, (_, i) =>
      plano(en, base, vuelo, tabla(0.035, alto, (i / 5 - 0.5) * (ancho - 0.035)), HIERRO),
    ),
    ...[0, 0.5, 1].map((parte) =>
      plano(en, base + parte * (alto - 0.05), vuelo, tabla(ancho, 0.05), HIERRO),
    ),
    plano(en, base + alto, vuelo, curva(1), HIERRO),
    plano(en, base, vuelo, curva(-1), HIERRO),
  ];
};

/** Puerta de balcón con marco y copete, y debajo una ventana de reja. */
const balconesConReja = (en: Puestos, piso = PISO_ALTO): readonly Detalle[] => [
  conMarco(en, { ancho: 1.1, base: piso, alto: 2.3, marco: 0.2, piedra: CLARO }),
  { tipo: 'silueta', en, base: piso + 2.5, puntos: COPETE, vuelo: 0.14, fondo: 0, color: CLARO },
  { ...barandas(en, 1.9, piso, 1, 0.6), cantidad: 8 },
  // Dos barras cerca del piso: entre ellas va la franja de aros, que de lejos no se distingue.
  ...[0.06, 0.24].map((alto) => plano(en, piso + alto, 0.6, tabla(1.9, 0.03), HIERRO)),
  baseDeBalcon(en, piso),
  ventanas(en, 3.1, 1.7, 1.15),
  ...rejaSalida(en, 2.95, 2, 1.4),
];

const ventanitas = (en: Puestos, bases: Puestos): readonly Detalle[] =>
  bases.flatMap((base) => [
    conMarco(en, { ancho: 0.55, base, alto: 1.3, marco: 0.1, piedra: CLARO }),
    relieve(en, 0.95, base - 0.2, 0.1, 0.16, CLARO),
  ]);

const medioPunto = (ancho: number, alto: number): Trazo => {
  const radio = ancho / 2;
  return [
    [-radio, 0],
    ...Array.from({ length: 7 }, (_, i) => {
      const angulo = Math.PI * (1 - i / 6);
      return [Math.cos(angulo) * radio, alto - radio + Math.sin(angulo) * radio] as const;
    }),
    [radio, 0],
  ];
};

/** Arcos pintados sobre el muro, con su arquivolta. Quedan a más de 10 m del piso: la hondura no se nota. */
const arcosLisos = (en: Puestos, ancho: number, base: number, alto: number): readonly Detalle[] => [
  plano(en, base, 0.03, medioPunto(ancho + 0.24, alto + 0.12), CLARO),
  plano(en, base, 0.055, medioPunto(ancho, alto), SOMBRA),
];

interface Arcada {
  /** El centro de cada arco, por grupos, y lo que hay de un arco al siguiente. */
  readonly grupos: readonly { readonly arcos: Puestos; readonly paso: number }[];
  /** Columnas redondas entre grupo y grupo. */
  readonly columnas: Puestos;
}

const PILASTRA: Trazo = [
  [-0.09, 0],
  [-0.09, 0.82],
  [-0.17, 0.98],
  [0.17, 0.98],
  [0.09, 0.82],
  [0.09, 0],
];

/** La galería del último piso: arcos seguidos sobre pilastras, y una columna donde cambia el grupo. */
const arcada = ({ grupos, columnas }: Arcada): readonly Detalle[] => {
  const pilastras = grupos.flatMap(({ arcos, paso }) => arcos.slice(1).map((en) => en - paso / 2));
  return [
    ...grupos.flatMap(({ arcos, paso }) => arcosLisos(arcos, paso * 0.74, GALERIA + 0.1, 1.55)),
    ...(pilastras.length > 0
      ? [
          plano(pilastras, GALERIA + 0.06, 0.1, PILASTRA, CLARO),
          plano(pilastras, GALERIA + 1.52, 0.05, circulo(0.13, 6), ORNATO),
        ]
      : []),
    {
      tipo: 'adorno',
      en: columnas,
      base: GALERIA + 0.06,
      separacion: 0.12,
      piezas: [
        {
          forma: 'torno',
          pie: [0, 0, 0],
          perfil: [
            [0.17, 0],
            [0.1, 0.14],
            [0.09, 1.2],
            [0.2, 1.42],
          ],
          lados: 5,
          color: CLARO,
        },
        // La ménsula que la recibe debajo de la cornisa.
        {
          forma: 'caja',
          centro: [0, -0.78, 0.02],
          medidas: [0.2, 0.44, 0.16],
          tapa: [0.26, 0.5],
          color: CLARO,
        },
      ],
    },
  ];
};

/** Antepecho entre dos molduras, y otra moldura sobre los arcos. */
const BANDAS_DE_LA_GALERIA: readonly Detalle[] = [
  cornisa(CORNISA),
  { tipo: 'relieve', base: GALERIA - 0.06, alto: 0.12, vuelo: 0.14, color: CLARO },
  { tipo: 'relieve', base: GALERIA + 1.84, alto: 0.08, vuelo: 0.08, color: CLARO },
];

const cadaTanto = (desde: number, hasta: number, cada: number): Puestos => {
  const cuantos = Math.round((hasta - desde) / cada);
  return Array.from({ length: cuantos }, (_, i) => desde + ((i + 0.5) / cuantos) * (hasta - desde));
};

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

const enTorno = (
  en: Puestos,
  base: number,
  separacion: number,
  perfil: Trazo,
  color: number,
): Detalle => ({
  tipo: 'adorno',
  en,
  base,
  separacion,
  piezas: [{ forma: 'torno', pie: [0, 0, 0], perfil, lados: 4, color }],
});

/** Las copas blancas sobre el ático: pie delgado, plato ancho y tapa. */
const copas = (en: Puestos, base: number, alto = 0.95): Detalle =>
  enTorno(
    en,
    base,
    -0.17,
    [
      [0.17, 0],
      [0.07, alto * 0.16],
      [0.27, alto * 0.56],
      [0, alto],
    ],
    CLARO,
  );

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

const PIEDRA_CLARA = 0xa09c91;
const PILASTRAS_DE_LA_PORTADA = [-2.02, -1.58, 1.58, 2.02].map((lado) => CENTRO + lado);
/** Una varilla del abanico, desde el centro del arco. */
const rayo = (grados: number, largo: number): Trazo => {
  const angulo = (grados / 180) * Math.PI;
  const [x, y] = [Math.cos(angulo), Math.sin(angulo)];
  return [
    [y * 0.02, x * -0.02],
    [x * largo + y * 0.02, y * largo - x * 0.02],
    [x * largo - y * 0.02, y * largo + x * 0.02],
    [y * -0.02, x * 0.02],
  ];
};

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
  // Pilastras dobles con capitel, sobre un pedestal del alto del zócalo.
  relieve([CENTRO - 1.8, CENTRO + 1.8], 0.9, 0, 1.86, 0.4, PIEDRA),
  relieve(PILASTRAS_DE_LA_PORTADA, 0.3, 1.86, 2.7, 0.32, PIEDRA),
  {
    tipo: 'adorno',
    en: PILASTRAS_DE_LA_PORTADA,
    base: 4.56,
    piezas: [
      {
        forma: 'caja',
        centro: [0, 0.2, 0.17],
        medidas: [0.3, 0.4, 0.34],
        tapa: [0.42, 0.52],
        color: PIEDRA_CLARA,
      },
    ],
  },
  plano([CENTRO - 1.05, CENTRO + 1.05], 4.42, 0.13, circulo(0.17), PIEDRA_CLARA),
  // La hoja va 40 cm adentro: sobre ella, el abanico de hierro y los tableros de los postigos.
  ...[-0.64, 0.64].flatMap((lado) =>
    [0.3, 1.05].map((alto) =>
      plano([CENTRO + lado], UMBRAL + alto, -0.385, tabla(0.86, 0.6), 0x4a3427),
    ),
  ),
  plano([CENTRO], UMBRAL, -0.38, tabla(0.05, 2.05), 0x1f1510),
  plano([CENTRO], 3.5, -0.36, tabla(2.3, 0.07), HIERRO),
  ...[30, 60, 90, 120, 150].map((grados) =>
    plano([CENTRO], 3.55, -0.36, rayo(grados, 1.12), HIERRO),
  ),
  relieve([CENTRO], 4.6, 4.95, 0.14, 0.38, PIEDRA),
  // El friso lleva letras talladas. Se lee «Fco. DE P. SANTANDER», pero no la primera palabra: aquí va liso.
  relieve([CENTRO], 2.6, 5.35, 0.6, 0.27, PIEDRA_CLARA),
  enTorno(
    [CENTRO - 1.8, CENTRO + 1.8],
    6.36,
    0.24,
    [
      [0.3, 0],
      [0.3, 0.42],
      [0.14, 0.5],
      [0.24, 0.8],
      [0.11, 0.98],
      [0.17, 1.2],
      [0, 1.75],
    ],
    PIEDRA,
  ),
  plano([CENTRO - 0.42, CENTRO, CENTRO + 0.42], 6.42, 0.115, tabla(0.34, 0.24), PIEDRA_CLARA),
  ...([-1, 1] as const).map(
    (lado): Detalle => ({
      tipo: 'silueta',
      en: [CENTRO],
      base: 6.36,
      puntos: [
        [lado * 1.1, 0],
        [lado * 1.5, 0],
        [lado * 1.44, 0.34],
        [lado * 1.24, 0.6],
        [lado * 1.22, 1.15],
        [lado * 1.1, 1.3],
      ],
      vuelo: 0.12,
      fondo: 0,
      color: PIEDRA,
    }),
  ),
  conMarco([CENTRO], { ancho: 1.05, base: 6.75, alto: 1.75, marco: 0.3, piedra: PIEDRA }),
  relieve([CENTRO - 0.98, CENTRO + 0.98], 0.24, 6.36, 2.35, 0.18, PIEDRA),
  relieve([CENTRO], 2.7, 8.62, 0.18, 0.34, PIEDRA),
  {
    tipo: 'silueta',
    en: [CENTRO],
    base: 8.8,
    puntos: [
      [-1.35, 0],
      [0, 0.75],
      [1.35, 0],
    ],
    vuelo: 0.3,
    fondo: 0,
    color: PIEDRA,
  },
];

/** De occidente a oriente: 3, 3, 1, 9, 1, 3, 3, 3 y 3. En la punta oriental queda un tramo de muro liso. */
const trio = (centro: number, paso: number) => ({
  arcos: [centro - paso, centro, centro + paso],
  paso,
});
const LA_ARCADA: Arcada = {
  grupos: [
    ...enLaCalle([...aLosLados(15.1, 10.4), PUERTA + 19.8, PUERTA + 24.5]).map((en) =>
      trio(en, 1.54),
    ),
    ...enLaCalle(aLosLados(7.05)).map((en) => ({ arcos: [en], paso: 1.38 })),
    { arcos: Array.from({ length: 9 }, (_, i) => CENTRO + (i - 4) * 1.38), paso: 1.38 },
  ],
  columnas: enLaCalle([...aLosLados(6.27, 7.85, 12.75, 17.45), PUERTA + 22.15, PUERTA + 26.85]),
};
const PILARES_DEL_ATICO = Array.from({ length: 10 }, (_, i) => FIN_DE_LA_TORRE + 0.6 + i * 5.15);

const porLaCalle = frente('norte', [
  ...ZOCALOS.flatMap(([desde, hasta]) =>
    zocaloDeSillar(enLaCalle([(desde + hasta) / 2]), hasta - desde),
  ),
  ...ZOCALOS.flatMap((tramo) => {
    const [desde = 0, hasta = 0] = enLaCalle(tramo).toSorted((a, b) => a - b);
    return sillares(desde, hasta);
  }),
  ...balconesConReja(enLaCalle([...aLosLados(4.4, 10.4, 15.1), PUERTA + 19.8, PUERTA + 24.5])),
  ...ventanitas(enLaCalle(aLosLados(7.4)), [3.4, 6.9]),
  ...BANDAS_DE_LA_GALERIA,
  ...arcada(LA_ARCADA),
  tejadillo(LARGO_DE_LA_CALLE, ALERO),
  atico(ALERO),
  copas(enLaCalle(PILARES_DEL_ATICO), ALERO + ATICO),
  faroles(enLaCalle(aLosLados(3)), 3.2, 0.8),
  faroles(enLaCalle(aLosLados(8.4, 17.4)), 3.7, 0.7),
  ...portadaDeLaCalle,
]);

// --- El costado de la carrera 3 ---

/** Metros hacia el sur desde la esquina de la calle 3. Quien mira este frente tiene el norte a la derecha. */
const desdeLaEsquina = (metros: Puestos) => metros.map((m) => FONDO / 2 - m);
const BALCONES_DE_LA_CARRERA_3 = desdeLaEsquina(
  Array.from({ length: 6 }, (_, i) => 3.25 + i * 4.45),
);
const FIN_DE_LOS_BALCONES = 28.6;
/** Portón de reja en el muro liso del sur. El ancho y el alto son estimados. */
const PORTON = { en: desdeLaEsquina([31.1]), ancho: 1.9, base: 0.2, alto: 5 };
const alOriente = frente('oriente', [
  ...zocaloDeSillar(),
  ...sillares(FONDO / 2 - 30, FONDO / 2),
  ...balconesConReja(BALCONES_DE_LA_CARRERA_3),
  ...BANDAS_DE_LA_GALERIA,
  // Los arcos se ven borrosos en la foto: el grupo de tres sobre cada balcón es estimado.
  ...arcada({
    grupos: BALCONES_DE_LA_CARRERA_3.map((en) => trio(en, 1.3)),
    columnas: desdeLaEsquina(Array.from({ length: 7 }, (_, i) => 1.025 + i * 4.45)),
  }),
  relieve(desdeLaEsquina([FIN_DE_LOS_BALCONES]), 0.5, 1.86, CORNISA - 1.86, 0.14, CLARO),
  // La calle sube hacia el sur: el portón va sobre un umbral.
  relieve(PORTON.en, PORTON.ancho, 0, PORTON.base, 0.12, SILLAR),
  ventanas(PORTON.en, PORTON.base, PORTON.alto, PORTON.ancho, SOMBRA),
  ...Array.from({ length: 11 }, (_, i) =>
    plano(PORTON.en, PORTON.base, -0.05, tabla(0.04, PORTON.alto, (i / 10 - 0.5) * 1.84), HIERRO),
  ),
  ...[0.1, 1.2, 3.1, 4.8].map((alto) =>
    plano(PORTON.en, PORTON.base + alto, -0.045, tabla(PORTON.ancho, 0.07), HIERRO),
  ),
  tejadillo(FONDO, ALERO),
  atico(ALERO),
  // La de la esquina ya la pone el frente de la calle 3.
  copas([-16, -10.8, -5.4, 0, 5.4, 10.8], ALERO + ATICO),
  faroles(desdeLaEsquina([5.5, 23.3]), 3.7, 0.7),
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
    puntos: circulo(suyo),
    vuelo,
    fondo: 0,
    color,
  }));

const baseDeLaTorre = cuerpo(cuadro([0, FIN_DE_LA_TORRE], [0, FONDO_DE_LA_TORRE]), ALERO, [
  frente('norte', [
    ...zocaloDeSillar(),
    ...sillares(-FIN_DE_LA_TORRE / 2, FIN_DE_LA_TORRE / 2),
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
    enTorno(
      [PORTAL],
      5.85,
      0.2,
      [
        [0.17, 0],
        [0.22, 0.58],
        [0, 1.3],
      ],
      PIEDRA,
    ),
    ...ojoDeBuey([PORTAL], 8.1, 0.42),
    conMarco(alPieDeLaTorre([1.6]), {
      ancho: 1.1,
      base: 3.1,
      alto: 1.7,
      marco: 0.14,
      piedra: CLARO,
    }),
    ...rejaSalida(alPieDeLaTorre([1.6]), 2.95, 2, 1.4),
    faroles([PORTAL - 1.75, PORTAL + 1.75], 3.9, 0.7),
  ]),
]);

const LADOS_DE_LA_TORRE = [
  ['norte', FIN_DE_LA_TORRE],
  ['occidente', FONDO_DE_LA_TORRE],
  ['oriente', FONDO_DE_LA_TORRE],
  ['sur', FIN_DE_LA_TORRE],
] as const;

/** Lo que va de un pilar a otro en el remate. */
const TRAMOS_DE_LA_CRESTA = 5;

/** Las aspas de yeso entre remate y remate, en una cinta que sube y baja. */
const aspa = (orilla: number, lado: 1 | -1): Pieza => ({
  forma: 'lamina',
  filas: [0, 0.09].map((grueso) =>
    Array.from(
      { length: TRAMOS_DE_LA_CRESTA * 2 + 1 },
      (_, i) =>
        [
          (i / TRAMOS_DE_LA_CRESTA - 1) * orilla,
          (i % 2 ? 1 : -1) * lado * 0.21 + 0.32 + grueso,
          0.02,
        ] as const,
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
  const tramo = (orilla * 2) / TRAMOS_DE_LA_CRESTA;
  /** El de cada esquina derecha: el de la izquierda ya lo pone el otro lado. */
  const pilares = Array.from({ length: TRAMOS_DE_LA_CRESTA }, (_, i) => orilla - i * tramo);
  return frente(mira, [
    relieve([0], 5, 12.75, 0.2, 0.2, CLARO),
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
            marco: { ancho: 0.16 },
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
            cantidad: 5,
          },
          relieve([-2.17, -0.725, 0.725, 2.17], 0.2, 12.95, 1.45, 0.15, CLARO),
          relieve([-2.17, -0.725, 0.725, 2.17], 0.32, 14.4, 0.12, 0.2, CLARO),
          { tipo: 'relieve', base: 15.75, alto: 0.12, vuelo: 0.12, color: CLARO },
          plano(cadaTanto(-largo / 2, largo / 2, 0.9), 16.42, 0.04, circulo(0.21), ORNATO),
        ] satisfies Detalle[])
      : arcosLisos(ARCOS, 1, 13, 1.95)),
    cornisa(TORRE - 0.3, 0.4),
    cresta(largo, deFrente),
    {
      tipo: 'adorno',
      en: pilares,
      base: TORRE,
      separacion: -0.17,
      piezas: [{ forma: 'caja', centro: [0, 0.39, 0], medidas: [0.36, 0.78, 0.36], color: CLARO }],
    },
    copas(pilares, TORRE + 0.78, 0.85),
    enTorno(
      pilares.map((en) => en - tramo / 2),
      TORRE + 0.7,
      -0.17,
      [
        [0.11, 0],
        [0, 0.4],
      ],
      CLARO,
    ),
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
        ...BANDAS_DE_LA_GALERIA,
        ...arcada({
          grupos: enElSalido([12]).map((en) => trio(en, 1.3)),
          columnas: enElSalido([9.95, 14.05]),
        }),
        tejadillo(6.8, ALERO, 0.4),
        atico(ALERO),
        copas(enElSalido([9.3, 12, 14.7]), ALERO + ATICO),
      ]),
      frente('sur', [
        ventanas(enSuEspalda([2.5, 6]), 11.3, 0.9, 1),
        tejadillo(HASTA_EL_PATIO + 1.7, ALERO),
        atico(ALERO),
        copas(enSuEspalda([1, 4.5, 7.8]), ALERO + ATICO),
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
        copas(enElRincon([-5.7, -2.1]), ALTO_DEL_RINCON + 0.8),
      ]),
      frente('occidente', [
        cornisa(9.9),
        tejadillo(6.86, ALTO_DEL_RINCON),
        atico(ALTO_DEL_RINCON, 0.8),
        copas(enElCostado([18.4, 21.5]), ALTO_DEL_RINCON + 0.8),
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
        puntos: circulo(0.27),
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
const CALADOS = [-7.6, -2.5, 2.5, 7.6];
/** Cuatro hojas alrededor de un centro. */
const cuadrifolio = (radio: number): Trazo =>
  Array.from({ length: 16 }, (_, i) => {
    const angulo = (i / 16) * Math.PI * 2;
    const largo = radio * ([1, 0.9, 0.55, 0.9][i % 4] ?? 1);
    return [Math.cos(angulo) * largo, Math.sin(angulo) * largo] as const;
  });
const muroDelFondo: readonly Cuerpo[] = [
  cuerpo(trasElCorredor, ALTO_DEL_CORREDOR, []),
  cuerpo(
    trasElCorredor,
    ALTO_DEL_FONDO,
    [
      frente('norte', [
        plano(CALADOS, 8.25, 0.03, cuadrifolio(0.56), CLARO),
        plano(CALADOS, 8.25, 0.05, cuadrifolio(0.44), SOMBRA),
        tejadillo(LARGO_DEL_CORREDOR, ALTO_DEL_FONDO),
        atico(ALTO_DEL_FONDO, 0.75),
        copas([-9, -4.5, 0, 4.5, 9], ALTO_DEL_FONDO + 0.75),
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
      copas(enElAla([-32.3, -30.2, -28.1]), ALTO_DEL_ALA + 0.8),
    ]),
    frente('occidente', [
      ...zocaloDeSillar(),
      ...balconesConReja(enLaCarrera4([20.3, 25.2, 30.1])),
      faroles(enLaCarrera4([22.75]), 3.7, 0.7),
      cornisa(9),
      tejadillo(FONDO - 17.87, ALTO_DEL_ALA),
      atico(ALTO_DEL_ALA, 0.8),
      copas(enLaCarrera4([22.7, 27.6, 32.1]), ALTO_DEL_ALA + 0.8),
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
