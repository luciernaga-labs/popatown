import type { Coordenada, Detalle, Medida, Pieza } from '@popatown/core';
import { EJE_DE_LA_PORTADA, enSantoDomingo } from '../suelo/santo-domingo.ts';
import { bajantes, faroles } from './adornos.ts';
import { barandas } from './casona.ts';
import { HIERRO } from './colores.ts';
import {
  asomar,
  PIEDRA_CAFE,
  piedrasDeEsquina,
  plano,
  relieve,
  TONOS_DE_ARENISCA,
  type Trazo,
  tabla,
} from './piezas.ts';
import type { Receta } from './receta.ts';

// Iglesia de Santo Domingo y el ala del claustro que cierra su plazoleta. La fachada se midió sobre una foto de
// frente de Bernard Gagnon (19-01-2020), con los 18,97 m de muro del mapa como escala: ±0,2 m a lo ancho. Las
// alturas de arriba, la torre y el claustro, sobre otra suya de esquina: ±0,5 m. Los colores y las tallas de la
// portada se miraron de cerca en una de Xemenendura (16-07-2025). El costado de la calle 4, en las de
// augusto_ibarra (06-08-2016) y en dos de Gagnon. Vuelos y fondos, estimados.
//
// La portada, de ladrillo y cantera de Pisojé, se terminó en 1741: lo dice su clave. La torre octogonal es de
// Adolfo Dueñas; Wikipedia la pone hacia 1885 en el texto y en el siglo XX en un pie de foto.

const VERDE = 0x26382f;
const BLANCO = 0xf4f2ed;
const HUECO = 0x2b2a28;
const COLORES = { muro: BLANCO, techo: 0x7d5e48, carpinteria: HUECO, piedra: BLANCO } as const;

const ALTO_DEL_MURO = 5.7;
const ANCHO_DE_LA_TORRE = 4.9;
/** El de su lado sobre la calle 4. */
const FONDO_DE_LA_TORRE = 6;
/** Hasta aquí llega la fachada alta; sigue la nave lateral, más baja. */
const HASTA_LA_ALTA = 13.9;
const FIN = 18.95;
/** El muro de la plazoleta no queda a escuadra con la calle 4. */
const muroDelPoniente = (alSur: number) => enSantoDomingo((-0.23 / 18.97) * alSur, alSur);

const elipse = (ancho: number, alto: number, lados = 14): Trazo =>
  Array.from({ length: lados }, (_, i) => {
    const giro = (i / lados) * Math.PI * 2;
    return [(Math.cos(giro) * ancho) / 2, (Math.sin(giro) * alto) / 2] as const;
  });

interface Oculo {
  /** Ancho y alto del aro. */
  readonly aro: readonly [number, number];
  readonly vidrio: readonly [number, number];
  /** Metros que el vidrio se ve más abajo que el aro, por mirarlo desde la calle. */
  readonly baja?: number;
}

/** Óculo abocinado. Va pintado por capas: el fondo se ve más chico y más oscuro que la boca. */
const oculo = (
  en: readonly number[],
  centro: number,
  { aro: [ancho, alto], vidrio, baja = 0 }: Oculo,
): readonly Detalle[] => [
  {
    tipo: 'silueta',
    en,
    base: centro,
    puntos: elipse(ancho, alto),
    vuelo: 0.12,
    fondo: 0,
    color: BLANCO,
  },
  plano(en, centro, 0.13, elipse(ancho - 0.3, alto - 0.3), 0xe9e6de),
  plano(en, centro - baja, 0.14, elipse(vidrio[0] + 0.3, vidrio[1] + 0.3), 0xd2cdc2),
  plano(en, centro - baja, 0.15, elipse(vidrio[0], vidrio[1]), HUECO),
];

/** Filas de clavos de una puerta. */
const clavos = (ancho: number, desde: number, hasta: number): Detalle[] => {
  const filas = Math.round((hasta - desde) / 0.45);
  const puestos = Array.from({ length: 6 }, (_, i) => ((i + 0.5) / 6 - 0.5) * ancho);
  return Array.from({ length: filas + 1 }, (_, i) =>
    plano(puestos, desde + ((hasta - desde) * i) / filas, 0.012, tabla(0.08, 0.08), 0x121815),
  );
};

/** Piedras de un arco. `largo` da lo que cada una sale del radio de adentro. */
const dovelas = (
  en: number,
  centro: number,
  vuelo: number,
  radio: number,
  cuantas: number,
  piedra: (i: number) => { readonly largo: number; readonly color: number },
): Detalle[] =>
  Array.from({ length: cuantas }, (_, i) => {
    const { largo, color } = piedra(i);
    const [a, b] = [i + 0.05, i + 0.95].map((parte) => Math.PI * (1 - parte / cuantas));
    const punta = (giro = 0, lejos = 0) =>
      [Math.cos(giro) * lejos, Math.sin(giro) * lejos] as const;
    const puntos = [
      punta(a, radio),
      punta(a, radio + largo),
      punta(b, radio + largo),
      punta(b, radio),
    ];
    return plano([en], centro, vuelo, puntos, color);
  });

const tono = (i: number) => TONOS_DE_ARENISCA[i % TONOS_DE_ARENISCA.length] ?? PIEDRA_CAFE;

// --- La portada ---

const CENTRO_DE_LA_ALTA = (ANCHO_DE_LA_TORRE + HASTA_LA_ALTA) / 2;
const EJE = EJE_DE_LA_PORTADA - CENTRO_DE_LA_ALTA;
const enElEje = (lados: readonly number[]) => lados.map((lado) => EJE + lado);
const aLosDos = (...lados: readonly number[]) => enElEje(lados.flatMap((lado) => [-lado, lado]));

const CANTERA = 0x8f8373;
const CANTERA_CLARA = 0xafa088;
const CANTERA_ROSADA = 0x94796f;
const MOLDURA = 0xa5937a;
/** El ladrillo del remate. */
const LADRILLO_CREMA = 0xe0d3b4;
const PUERTA = { ancho: 2.56, alto: 4.5 };
const BOCA = { ancho: 3.5, alto: 5.4, marco: 0.58 };
const PEDESTAL = 1.2;
const CORNISA = 6.5;

/** Columna abalaustrada: una urna con su escudo, un bulbo de hojas y el fuste con anillos. */
const columnaLabrada = (en: readonly number[], separacion: number): Detalle => {
  const torno = (color: number, ...perfil: readonly (readonly [number, number])[]): Pieza => ({
    forma: 'torno',
    pie: [0, 0, 0],
    perfil,
    lados: 8,
    color,
  });
  return {
    tipo: 'adorno',
    en,
    base: PEDESTAL,
    separacion,
    piezas: [
      torno(CANTERA, [0.26, 0], [0.26, 0.14], [0.15, 0.26]),
      torno(CANTERA_CLARA, [0.15, 0.26], [0.3, 0.52], [0.3, 0.85], [0.17, 1.05]),
      torno(CANTERA_ROSADA, [0.17, 1.05], [0.2, 1.45], [0.31, 1.95], [0.2, 2.02]),
      torno(
        CANTERA,
        [0.2, 2.02],
        [0.2, 3.1],
        [0.27, 3.18],
        [0.19, 3.3],
        [0.18, 4.35],
        [0.27, 4.5],
        [0.18, 4.65],
        [0.28, 5.05],
      ),
      { forma: 'caja', centro: [0, 5.17, 0], medidas: [0.6, 0.25, 0.6], color: CANTERA_CLARA },
    ],
  };
};

/** El remate sube en dos puntas y entre ellas baja en curva, abrazando el óculo. */
const REMATE: Trazo = [
  [-3.4, 0],
  [-1.93, 1.5],
  [-1.6, 1.12],
  [-1.2, 0.76],
  [-0.65, 0.48],
  [0, 0.38],
  [0.65, 0.48],
  [1.2, 0.76],
  [1.6, 1.12],
  [1.93, 1.5],
  [3.4, 0],
];

/** La moldura que sigue el borde de arriba de una forma. */
const moldura = (borde: Trazo, grueso: number): Trazo => [
  ...borde,
  ...borde.toReversed().map(([lado, alto]) => [lado, Math.max(alto - grueso, -0.02)] as const),
];

const placas: readonly Detalle[] = Array.from({ length: 10 }, (_, i) => {
  const centro = PEDESTAL + 0.3 + i * 0.52;
  return [
    plano(aLosDos(3.08), centro, 0.14, tabla(0.42, 0.46, 0, -0.23), tono(i)),
    plano(aLosDos(4.02), centro, 0.14, tabla(0.28, 0.46, 0, -0.23), tono(i + 2)),
    // La roseta labrada en cada piedra.
    plano(aLosDos(3.08), centro, 0.15, elipse(0.3, 0.3, 6), tono(i + 1)),
  ];
}).flat();

const portada: readonly Detalle[] = [
  {
    tipo: 'vano',
    en: [EJE],
    ancho: BOCA.ancho,
    base: 0,
    alto: BOCA.alto,
    forma: 'arco',
    fondo: 0.55,
    color: CANTERA,
    marco: { ancho: BOCA.marco, color: 0x655b4e },
    dentro: [
      {
        tipo: 'vano',
        en: [0],
        ancho: PUERTA.ancho,
        base: 0,
        alto: PUERTA.alto,
        forma: 'arco',
        fondo: 0.35,
        color: VERDE,
        marco: { ancho: 0.4, color: CANTERA_CLARA },
        dentro: [
          ...clavos(PUERTA.ancho - 0.2, 0.35, 3.5),
          plano([0], 0.05, 0.01, tabla(0.04, 4.3), 0x121815),
        ],
      },
      relieve([-1.5, 1.5], 0.5, 3.1, 0.22, 0.16, CANTERA_CLARA),
    ],
  },
  // La piedra de los lados y la que queda sobre el arco, sin tapar el hueco.
  relieve(aLosDos(3.25), 1.86, 0, CORNISA, 0.12, CANTERA),
  ...([-1, 1] as const).map((lado): Detalle => {
    const orilla = BOCA.ancho / 2 + BOCA.marco;
    const giros = [0, 15, 30, 45, 60, 75, 90].map((grados) => (grados * Math.PI) / 180);
    const arranque = BOCA.alto - BOCA.ancho / 2;
    return {
      tipo: 'silueta',
      en: [EJE],
      base: arranque,
      puntos: [
        ...giros.map((giro) => [lado * Math.cos(giro) * orilla, Math.sin(giro) * orilla] as const),
        [0, CORNISA - arranque],
        [lado * orilla, CORNISA - arranque],
      ],
      vuelo: 0.12,
      fondo: 0,
      color: CANTERA,
    };
  }),
  ...placas,
  ...dovelas(EJE, BOCA.alto - BOCA.ancho / 2, 0.13, BOCA.ancho / 2 + 0.05, 19, (i) => ({
    largo: BOCA.marco - 0.08,
    color: i % 2 === 0 ? 0xcfc5b0 : 0x7c6c58,
  })),
  relieve(aLosDos(2.04), 0.62, 3.4, 0.28, 0.22, 0xcfc5b0),
  // El friso de piedras cuadradas y las dos tallas oscuras sobre el arco.
  ...[0.85, 1.22, 1.59, 1.96].map((lado, i) =>
    plano(aLosDos(lado), 6.08, 0.14, tabla(0.31, 0.34), tono(i + 1)),
  ),
  plano(aLosDos(1.85), 5.55, 0.14, tabla(0.72, 0.42), 0x5f5549),
  // Los pedestales, con dos recuadros labrados.
  relieve(aLosDos(2.55), 0.78, 0, PEDESTAL - 0.12, 0.72, CANTERA),
  relieve(aLosDos(2.55), 0.92, PEDESTAL - 0.12, 0.12, 0.8, CANTERA_CLARA),
  relieve(aLosDos(3.6), 0.7, 0, PEDESTAL - 0.12, 0.52, CANTERA),
  relieve(aLosDos(3.6), 0.82, PEDESTAL - 0.12, 0.12, 0.6, CANTERA_CLARA),
  ...[0.12, 0.6].flatMap((alto, i) => [
    plano(aLosDos(2.55), alto, 0.73, tabla(0.5, 0.38), tono(i * 2)),
    plano(aLosDos(3.6), alto, 0.53, tabla(0.44, 0.38), tono(i + 2)),
  ]),
  columnaLabrada(aLosDos(2.55), 0.42),
  columnaLabrada(aLosDos(3.6), 0.26),
  // La cornisa: más salida en el centro que en los lados.
  relieve(aLosDos(3.75), 0.94, CORNISA, 0.32, 0.6, MOLDURA),
  relieve([EJE], 6.8, CORNISA, 0.16, 0.76, MOLDURA),
  relieve([EJE], 7, CORNISA + 0.16, 0.2, 0.88, CANTERA_CLARA),
  ...([-1, 1] as const).flatMap((lado): Detalle[] => {
    const faldon: Trazo = [
      [lado * 4.22, 0],
      [lado * 3.05, 0.86],
    ];
    const comun = { tipo: 'silueta', en: [EJE], base: CORNISA + 0.32, fondo: 0 } as const;
    return [
      {
        ...comun,
        puntos: [...faldon, [lado * 2.4, 0.86], [lado * 2.4, 0]],
        vuelo: 0.4,
        color: LADRILLO_CREMA,
      },
      { ...comun, puntos: moldura(faldon, 0.2), vuelo: 0.58, color: MOLDURA },
    ];
  }),
  {
    tipo: 'silueta',
    en: [EJE],
    base: CORNISA + 0.36,
    puntos: REMATE,
    vuelo: 0.56,
    fondo: 0,
    color: LADRILLO_CREMA,
  },
  {
    tipo: 'silueta',
    en: [EJE],
    base: CORNISA + 0.36,
    puntos: moldura(REMATE, 0.22),
    vuelo: 0.82,
    fondo: 0,
    color: MOLDURA,
  },
  // La clave labrada, que sube hasta la cornisa.
  {
    tipo: 'silueta',
    en: [EJE],
    base: 5.75,
    puntos: [
      [-0.32, 0],
      [-0.55, 0.3],
      [-0.5, 0.95],
      [0.5, 0.95],
      [0.55, 0.3],
      [0.32, 0],
    ],
    vuelo: 0.42,
    fondo: 0,
    color: 0x7c6c58,
  },
  plano([EJE], 6.25, 0.43, elipse(0.5, 0.6, 8), CANTERA_CLARA),
  plano(aLosDos(0.38), 6.4, 0.43, elipse(0.24, 0.3, 6), CANTERA_CLARA),
  // La grada de losas al pie.
  relieve([EJE], 8.4, 0, 0.13, 1.5, 0x827d74),
];

const OCULO = 8.65;

const fachadaAlta: readonly Detalle[] = [
  ...portada,
  ...oculo([EJE], OCULO, { aro: [3.1, 3.05], vidrio: [1.25, 1.25], baja: 0.12 }),
  // Las piedras del aro, marcadas en el revoque, y los hierros del vidrio.
  ...Array.from({ length: 16 }, (_, i) => {
    const giro = ((i + 0.5) / 16) * Math.PI * 2;
    const punta = (radio: number, abre: number) =>
      [Math.cos(giro + abre) * radio, Math.sin(giro + abre) * radio] as const;
    const raya = [punta(1.05, -0.02), punta(1.36, -0.015), punta(1.36, 0.015), punta(1.05, 0.02)];
    return plano([EJE], OCULO, 0.14, raya, 0xbdb8ad);
  }),
  plano(enElEje([-0.22, 0.22]), OCULO - 0.12, 0.16, tabla(0.05, 1.12, 0, -0.56), 0x8a918c),
  plano([EJE], OCULO - 0.12, 0.16, tabla(1.12, 0.05, 0, 0.2), 0x8a918c),
  plano([EJE], OCULO - 0.12, 0.16, tabla(1.12, 0.05, 0, -0.25), 0x8a918c),
  // Dos pilastras lisas parten el muro y sostienen el frontón.
  relieve(aLosDos(2.25), 0.34, 7.2, 4.9, 0.09),
  { tipo: 'relieve', base: 12.1, alto: 0.2, vuelo: 0.14 },
  { tipo: 'relieve', base: 12.3, alto: 0.3, vuelo: 0.32 },
  {
    tipo: 'silueta',
    en: [EJE],
    base: 12.6,
    puntos: [
      [-2.6, 0],
      [0, 1.3],
      [2.6, 0],
    ],
    vuelo: 0.06,
    fondo: 0.5,
  },
  {
    tipo: 'silueta',
    en: [EJE],
    base: 12.6,
    puntos: moldura(
      [
        [-2.85, 0.05],
        [0, 1.5],
        [2.85, 0.05],
      ],
      0.24,
    ),
    vuelo: 0.3,
    fondo: 0.5,
  },
  {
    tipo: 'adorno',
    en: [EJE],
    base: 14.05,
    separacion: 0,
    piezas: [
      {
        forma: 'torno',
        pie: [0, 0, 0],
        perfil: [
          [0.26, 0],
          [0.2, 0.2],
          [0.24, 0.42],
          [0.07, 0.6],
          [0, 0.85],
        ],
        lados: 6,
        color: BLANCO,
      },
    ],
  },
];

// --- La torre ---

/** Las dos rayas que recorren el muro blanco. */
const rayas: readonly Detalle[] = [
  { tipo: 'relieve', base: 2.8, alto: 0.08, vuelo: 0.05 },
  { tipo: 'relieve', base: 4.8, alto: 0.25, vuelo: 0.14 },
];

const CENTRO = [2.7, 2.45] as const;
const RADIO = { bajo: 2.55, alto: 2.2 };
const APOTEMA = RADIO.bajo * Math.cos(Math.PI / 8);
const ALTO_DE_LA_BASE = 5.05;
const CAMPANARIO = 9.8;
const ALTO_DE_LA_TORRE = 13.7;

const octagono = (radio: number): Coordenada[] =>
  Array.from({ length: 8 }, (_, i) => {
    const giro = ((i + 0.5) * Math.PI) / 4;
    return enSantoDomingo(CENTRO[0] + radio * Math.cos(giro), CENTRO[1] + radio * Math.sin(giro));
  });

/** Un anillo de ocho lados, por alturas de abajo hacia arriba. */
const anillo = (...perfil: readonly (readonly [radio: number, y: number])[]): Pieza => ({
  forma: 'casco',
  cortes: perfil.map(([radio, y]) =>
    Array.from({ length: 8 }, (_, i): Medida => {
      const giro = ((i + 0.5) * Math.PI) / 4;
      return [Math.sin(giro) * radio, y, Math.cos(giro) * radio];
    }),
  ),
  color: BLANCO,
});

/** Un punto medido desde el eje de la torre: a lo largo de una de sus caras, hacia arriba y hacia afuera. */
const enLaCara =
  (giro: number) =>
  (lado: number, y: number, fuera: number): Medida => [
    lado * Math.cos(giro) + fuera * Math.sin(giro),
    y,
    fuera * Math.cos(giro) - lado * Math.sin(giro),
  ];

/** Las filas van de abajo hacia arriba: medio ancho y altura. */
const enCadaCara = (
  caras: readonly number[],
  fuera: number,
  filas: readonly (readonly [medio: number, y: number])[],
  color: number,
): Pieza[] =>
  caras.map((cara) => {
    const punto = enLaCara((cara * Math.PI) / 4);
    return {
      forma: 'lamina',
      filas: filas.map(([medio, y]) => [punto(-medio, y, fuera), punto(medio, y, fuera)]),
      color,
    };
  });

const arco = (ancho: number, base: number, alto: number) => {
  const radio = ancho / 2;
  return [
    [radio, base],
    ...[0, 35, 65, 85].map((grados) => {
      const giro = (grados * Math.PI) / 180;
      return [radio * Math.cos(giro), base + alto - radio + radio * Math.sin(giro)] as const;
    }),
  ] as const;
};

/** Una caja en cada arista del campanario. */
const enCadaArista = (
  ancho: number,
  [adentro, afuera]: readonly [number, number],
  [y0, y1]: readonly [number, number],
): Pieza[] =>
  Array.from({ length: 8 }, (_, i): Pieza => {
    const punto = enLaCara(((i + 0.5) * Math.PI) / 4);
    return {
      forma: 'casco',
      cortes: [y0, y1].map((y) => [
        punto(-ancho / 2, y, adentro),
        punto(ancho / 2, y, adentro),
        punto(ancho / 2, y, afuera),
        punto(-ancho / 2, y, afuera),
      ]),
      color: BLANCO,
    };
  });

const TODAS = [0, 1, 2, 3, 4, 5, 6, 7];
/** Las que no quedan contra la iglesia. Cero mira a la plazoleta. */
const LIBRES = [-3, -2, -1, 0, 1];
const APOTEMA_ALTA = RADIO.alto * Math.cos(Math.PI / 8);

/**
 * Los dos cuerpos de ocho lados. Se arman alrededor del eje y no por frentes, porque la cara que más se ve, la de
 * la esquina, no mira a ningún rumbo. Cuelgan del muro de la base. Detrás de los arcos está el cilindro de la cúpula: van pintados.
 */
const torre: Detalle = {
  tipo: 'adorno',
  en: [0],
  base: 0,
  separacion: -CENTRO[0],
  piezas: [
    anillo([2.72, 5.05], [2.72, 5.35], [2.56, 5.55]),
    anillo([2.62, 8.3], [2.62, 8.4]),
    anillo([2.56, 9.1], [2.72, 9.25], [2.72, 9.4], [2.92, 9.55], [2.92, 9.72], [2.5, 9.86]),
    ...enCadaCara(LIBRES, APOTEMA + 0.03, arco(1, 5.95, 1.95), 0xe9e6de),
    ...enCadaCara(LIBRES, APOTEMA + 0.05, arco(0.72, 5.95, 1.8), HUECO),
    anillo([2.38, 9.8], [2.38, 10.65], [2.46, 10.7], [2.46, 10.82], [2.2, 10.88]),
    ...enCadaCara(LIBRES, APOTEMA_ALTA + 0.03, arco(0.94, 10.88, 1.72), 0xe9e6de),
    ...enCadaCara(TODAS, APOTEMA_ALTA + 0.05, arco(0.74, 10.88, 1.6), HUECO),
    // Las campanas.
    ...enCadaCara(
      LIBRES,
      APOTEMA_ALTA + 0.07,
      [
        [0.27, 11.35],
        [0.19, 11.5],
        [0.15, 11.8],
        [0.06, 11.95],
      ],
      0x6b5a3c,
    ),
    ...enCadaArista(0.42, [2, 2.34], [10.85, 12.85]),
    ...enCadaArista(0.54, [2, 2.42], [12.72, 13]),
    anillo([2.24, 13], [2.36, 13.12], [2.36, 13.3], [2.56, 13.42], [2.56, 13.6], [2.1, 13.74]),
    ...enCadaArista(0.5, [2.3, 2.72], [13.12, 13.62]),
    // El plato bajo la perilla y el pararrayos.
    {
      forma: 'torno',
      pie: [0, 0, 0],
      perfil: [
        [0.3, 15.3],
        [0.42, 15.62],
        [0.3, 15.7],
      ],
      lados: 8,
      color: BLANCO,
    },
    {
      forma: 'tubo',
      puntos: [
        [[0, 16.3, 0], 0.025],
        [[0, 18.2, 0], 0.015],
      ],
      lados: 3,
      color: HIERRO,
    },
  ],
};

const OCULO_DE_LA_TORRE: Oculo = { aro: [1.5, 1.76], vidrio: [0.46, 0.72] };
/** La esquina está sin revoque abajo. */
const HILADAS = [
  [0.62, 0.42],
  [0.66, 0.4],
  [0.54, 0.42],
  [0.5, 0.36],
] as const;

// --- El costado de la calle 4 ---

const LARGO_DE_LA_NAVE = 51.6;
/** De metros desde la torre a metros desde el centro. La torre queda a la derecha de quien mira. */
const enElCostado = (puestos: readonly number[]) =>
  puestos.map((puesto) => (51.8 - FONDO_DE_LA_TORRE) / 2 - puesto);
const [PUERTA_LATERAL = 0] = enElCostado([10.5]);
const LATERAL = { ancho: 2.2, alto: 3.5 };
const GRADA = 0x8d8a83;

/** Puerta de arco con jambas de piedra, en un nicho blanco de dintel curvo. */
const puertaLateral: Detalle = {
  tipo: 'vano',
  en: [PUERTA_LATERAL],
  ancho: 3.6,
  base: 0.3,
  alto: 4.4,
  forma: 'rebajado',
  fondo: 0.25,
  color: BLANCO,
  dentro: [
    {
      tipo: 'vano',
      en: [0],
      ancho: LATERAL.ancho,
      base: 0.3,
      alto: LATERAL.alto,
      forma: 'arco',
      fondo: 0.25,
      color: VERDE,
      dentro: [
        ...clavos(LATERAL.ancho - 0.2, 0.6, 2.9),
        plano([0], 0.3, 0.01, tabla(0.04, 3.4), 0x121815),
      ],
    },
    ...[0.42, 0.28, 0.36, 0.26, 0.34].map((ancho, i) =>
      relieve(
        [-1, 1].map((lado) => (lado * (LATERAL.ancho + ancho)) / 2),
        ancho,
        0.3 + i * 0.46,
        0.44,
        0.05,
        tono(i),
      ),
    ),
    relieve([-1.33, 1.33], 0.52, 2.6, 0.12, 0.12, CANTERA_CLARA),
    plano([0], 4.12, 0.03, tabla(3.3, 0.12), 0x33443c),
  ],
};

export const santoDomingo: Receta = {
  altura: ALTO_DEL_MURO,
  fachada: {
    techo: 'teja',
    colores: { ...COLORES, piedra: PIEDRA_CAFE },
    frentes: [
      {
        mira: 'norte',
        pisos: [],
        detalles: [
          puertaLateral,
          ...oculo(enElCostado([6]), 3.4, { aro: [1.15, 1.75], vidrio: [0.5, 0.95] }),
          // Tres ventanas angostas. El puesto de la primera es estimado. Son poco hondas para que la madera se vea
          // desde la calle: más adentro, de lado solo asomaba el dintel, como un triángulo suelto.
          {
            tipo: 'vano',
            en: enElCostado([20, 28.8, 36.2]),
            ancho: 0.65,
            base: 2,
            alto: 2.4,
            fondo: 0.1,
          },
          faroles(enElCostado([3.5, 13.4, 25, 33]), 2.9, 0.7),
          // Contrafuertes bajos, del mismo muro.
          relieve(enElCostado([15.6, 22.5]), 0.9, 0, 4.7, 0.35, BLANCO),
          // Las hiladas de ladrillo bajo la teja.
          { tipo: 'relieve', base: ALTO_DEL_MURO - 0.42, alto: 0.2, vuelo: 0.12, color: 0x9b6f57 },
          // La grada larga al pie.
          { tipo: 'relieve', base: 0, alto: 0.16, vuelo: 0.6, color: GRADA },
          { tipo: 'relieve', base: 0.16, alto: 0.14, vuelo: 0.3, color: GRADA },
        ],
      },
    ],
    cuerpos: [
      {
        contorno: asomar([
          muroDelPoniente(0),
          enSantoDomingo(FONDO_DE_LA_TORRE, 0),
          enSantoDomingo(FONDO_DE_LA_TORRE, ANCHO_DE_LA_TORRE),
          muroDelPoniente(ANCHO_DE_LA_TORRE),
        ]),
        altura: ALTO_DE_LA_BASE,
        techo: 'plano',
        colores: COLORES,
        frentes: [
          {
            mira: 'norte',
            pisos: [],
            detalles: [
              ...rayas,
              ...oculo([0.2], 3.83, OCULO_DE_LA_TORRE),
              ...piedrasDeEsquina(FONDO_DE_LA_TORRE / 2, -1, HILADAS),
            ],
          },
          {
            mira: 'occidente',
            pisos: [],
            detalles: [
              torre,
              ...rayas,
              ...oculo([0.25], 3.83, OCULO_DE_LA_TORRE),
              ...piedrasDeEsquina(-ANCHO_DE_LA_TORRE / 2, 1, HILADAS),
            ],
          },
        ],
      },
      {
        contorno: octagono(RADIO.bajo),
        desde: ALTO_DE_LA_BASE,
        altura: CAMPANARIO,
        techo: 'plano',
        colores: COLORES,
        frentes: [],
      },
      {
        contorno: octagono(RADIO.alto),
        desde: CAMPANARIO,
        altura: ALTO_DE_LA_TORRE,
        techo: 'plano',
        colores: COLORES,
        frentes: [],
      },
      // La fachada sube más que la nave. Su grueso es estimado.
      {
        contorno: asomar([
          muroDelPoniente(ANCHO_DE_LA_TORRE),
          enSantoDomingo(1.6, ANCHO_DE_LA_TORRE),
          enSantoDomingo(1.6, HASTA_LA_ALTA),
          muroDelPoniente(HASTA_LA_ALTA),
        ]),
        altura: 12.6,
        techo: 'plano',
        colores: COLORES,
        frentes: [{ mira: 'occidente', pisos: [], detalles: fachadaAlta }],
      },
      // La nave del sur, con su alero hacia la plazoleta.
      {
        contorno: asomar([
          muroDelPoniente(HASTA_LA_ALTA),
          enSantoDomingo(6, HASTA_LA_ALTA),
          enSantoDomingo(6, FIN),
          muroDelPoniente(FIN),
        ]),
        altura: 10.1,
        techo: 'teja',
        colores: COLORES,
        frentes: [
          {
            mira: 'occidente',
            pisos: [],
            detalles: [
              ...rayas,
              ...oculo([-0.86], 3.9, OCULO_DE_LA_TORRE),
              { tipo: 'vano', en: [0.08], ancho: 0.73, base: 5.65, alto: 1.2, fondo: 0.2 },
              // El poyo de piedra que llega al claustro.
              relieve([0.5], 3.9, 0.33, 0.13, 0.45, 0x77726a),
              relieve([-1.2, -0.05, 1.1, 2.25], 0.3, 0, 0.33, 0.3, 0x77726a),
            ],
          },
        ],
      },
      // La nave alta, detrás del muro de la calle. Cuánto se retira es estimado.
      {
        contorno: asomar([
          enSantoDomingo(6, 3.6),
          enSantoDomingo(LARGO_DE_LA_NAVE, 3.6),
          enSantoDomingo(LARGO_DE_LA_NAVE, HASTA_LA_ALTA),
          enSantoDomingo(1.6, HASTA_LA_ALTA),
          enSantoDomingo(1.6, ANCHO_DE_LA_TORRE),
          enSantoDomingo(6, ANCHO_DE_LA_TORRE),
        ]),
        desde: ALTO_DEL_MURO,
        altura: 9.4,
        techo: 'teja',
        colores: COLORES,
        frentes: [
          {
            mira: 'norte',
            pisos: [],
            detalles: [
              // Nueve ventanitas de arco, pintadas. Las del fondo siguen el ritmo de las primeras: estimado.
              plano(
                Array.from({ length: 9 }, (_, i) => 28.8 - 11.9 - i * 4.25),
                7.5,
                0.02,
                [
                  [-0.3, 0],
                  [0.3, 0],
                  [0.3, 0.75],
                  [0.17, 0.99],
                  [-0.17, 0.99],
                  [-0.3, 0.75],
                ],
                0x4a4640,
              ),
            ],
          },
        ],
      },
    ],
    cupula: {
      centro: enSantoDomingo(...CENTRO),
      radio: 1.75,
      arranque: ALTO_DE_LA_TORRE,
      tope: 15.35,
    },
  },
};

// --- El ala del claustro que da a la plazoleta ---

/** Metros desde el rincón con la iglesia hacia la carrera 5. El muro sigue 7,4 m por detrás de la iglesia. */
const enElAla = (puestos: readonly number[]) => puestos.map((puesto) => puesto - 3.35);
const LARGO_A_LA_VISTA = 14.1;
const GRIS = 0x6f6a62;
const GRISES = [0x77726a, 0x615c55, 0x837d72] as const;
const gris = (i: number) => GRISES[i % GRISES.length] ?? GRIS;

/** Las piedras que salen del marco de una ventana, a los lados y arriba. */
const dientes = (en: number, ancho: number, base: number, alto: number): readonly Detalle[] => {
  const filas = Math.round(alto / 0.36);
  const lado = ancho / 2 + 0.24;
  return [
    ...Array.from({ length: filas }, (_, i) =>
      plano(
        [en - lado, en + lado],
        base + (alto * i) / filas,
        0.11,
        tabla(i % 2 === 0 ? 0.48 : 0.32, alto / filas - 0.04),
        gris(i),
      ),
    ),
    ...Array.from({ length: 5 }, (_, i) =>
      plano(
        [en + ((i - 2) * ancho) / 5],
        base + alto,
        0.11,
        tabla(ancho / 5 - 0.04, i === 2 ? 0.52 : i % 2 === 0 ? 0.3 : 0.38),
        gris(i + 1),
      ),
    ),
  ];
};

const ventanaDePiedra = (
  en: number,
  ancho: number,
  base: number,
  alto: number,
): readonly Detalle[] => [
  { tipo: 'vano', en: [en], ancho, base, alto, fondo: 0.25, color: 0x1f1c1a },
  ...dientes(en, ancho, base, alto),
];

const [PORTON = 0, SEGUNDA = 0, BAJA = 0] = enElAla([5.45, 10.4, 10.45]);
const ARCO_DEL_PORTON = { ancho: 2, alto: 3.1 };

interface PiezasDelAla {
  readonly cinta: Detalle;
  readonly alero: number;
  readonly piso: number;
}

/** El portón de la Facultad de Derecho, con sus dos faroles, y las ventanas de marco de piedra sin labrar. */
export const claustroEnLaPlazoleta = ({ cinta, alero, piso }: PiezasDelAla): readonly Detalle[] => [
  cinta,
  {
    tipo: 'vano',
    en: [PORTON],
    ...ARCO_DEL_PORTON,
    base: 0,
    forma: 'arco',
    fondo: 0.35,
    color: 0x3b3630,
    dentro: [
      plano([0], 0, 0.01, tabla(0.04, 3), 0x1c1916),
      // Las bisagras largas de bronce.
      plano([-0.5, 0.5], 0.62, 0.015, tabla(0.8, 0.07), 0xa88a4a),
      plano([-0.5, 0.5], 2, 0.015, tabla(0.8, 0.07), 0xa88a4a),
    ],
  },
  ...dovelas(PORTON, ARCO_DEL_PORTON.alto - 1, 0.05, 1, 11, (i) => ({
    largo: i === 5 ? 0.75 : i % 2 === 0 ? 0.48 : 0.62,
    color: i === 5 ? 0x9a9284 : gris(i),
  })),
  ...[0.8, 0.55, 0.62, 0.5, 0.75].map((ancho, i) =>
    plano(
      [-1, 1].map((lado) => PORTON + lado * (1 + ancho / 2)),
      i * 0.42,
      0.05,
      tabla(ancho, 0.39),
      gris(i),
    ),
  ),
  ...enElAla([5.3]).flatMap((en) => ventanaDePiedra(en, 1.35, piso + 0.05, 2.4)),
  { ...barandas(enElAla([5.3]), 1.95, piso, 0.8, 0.12), cantidad: 7 },
  ...ventanaDePiedra(SEGUNDA, 1.1, piso, 2.45),
  ...ventanaDePiedra(BAJA, 1.1, 1.45, 1.3),
  relieve([BAJA], 1.8, 1.2, 0.24, 0.06, GRIS),
  faroles(enElAla([2.6, 7.45]), 2.6, 0.75),
  bajantes(enElAla([7.95]), alero, piso),
  // Dos hiladas de piedra que asoman en el revoque.
  plano(enElAla([12.7]), 6.4, 0.02, tabla(2.4, 0.24), 0x9a9488),
  plano(enElAla([13]), 5.95, 0.02, tabla(1.9, 0.24), 0x8d877b),
  // En la esquina de la carrera 5 las piedras suben en gradas.
  ...piedrasDeEsquina(LARGO_A_LA_VISTA - 3.35, -1, [
    [2.1, 0.38],
    [1.6, 0.38],
    [1.05, 0.38],
    [0.9, 0.36],
  ]),
];
