import {
  crearAzar,
  crearProyeccion,
  crearTerreno,
  type FocoSuelto,
  type Medida,
  type Modelo,
  type Objeto,
  type Pieza,
} from '@popatown/core';
import { faroles } from '../fachadas/adornos.ts';
import { ORIGEN } from '../origen.ts';
import { paseo } from '../paseo.ts';
import {
  ANCHO_DEL_HUMILLADERO,
  ANCHO_DEL_RIO,
  ARCOS,
  GRUESO_DEL_HUMILLADERO,
  HUMILLADERO,
  MATERA,
  medirEje,
  RIO,
} from '../suelo/humilladero.ts';
import { terreno } from '../terreno.ts';

// Los faroles del Puente del Humilladero y las piedras y matas de alrededor. Los muros son de `suelo/ladrillo.ts`.

const HIERRO = 0x1d1d1f;
const proyeccion = crearProyeccion(ORIGEN);
const { aCoordenada, aMetros } = proyeccion;
const { terrenoEn } = crearTerreno(terreno, proyeccion);

const FAROL = 0.62;
/** La misma caja de los faroles de pared, parada sobre la baranda. */
export const farol = ([x, y, z]: Medida): Pieza[] => {
  const detalle = faroles([0], 0, FAROL);
  const piezas = detalle.tipo === 'adorno' ? detalle.piezas : [];
  return [
    {
      forma: 'torno',
      pie: [x, y, z],
      perfil: [
        [0.09, 0],
        [0.03, 0.12],
        [0.03, 0.55],
      ],
      lados: 5,
      color: 0x1d1d1f,
    },
    ...piezas.flatMap((pieza): Pieza[] =>
      pieza.forma === 'torno' ? [{ ...pieza, pie: [x, y + 0.5, z] }] : [],
    ),
  ];
};

/** Metros sobre el piso: encima de su machón. */
const PIE_DEL_FAROL = 1.05;
const ALTO_DEL_POSTE = 1.55;
/** Metros del eje del puente a la mitad de su baranda. */
const DEL_EJE = (ANCHO_DEL_HUMILLADERO + GRUESO_DEL_HUMILLADERO) / 4;
const [, ...cajaDelFarol] = farol([DEL_EJE, PIE_DEL_FAROL + ALTO_DEL_POSTE - 0.5, 0]);
const [, vidrio] = cajaDelFarol;
/** El del puente: un poste delgado con la caja en la punta. */
const farolDelPuente = (lados: number): Pieza[] => {
  const [base, , ...tapa] = cajaDelFarol;
  return [
    {
      forma: 'torno',
      pie: [DEL_EJE, PIE_DEL_FAROL - 0.1, 0],
      perfil: [
        [0.11, 0],
        [0.1, 0.16],
        [0.045, 0.28],
        [0.035, ALTO_DEL_POSTE + 0.12],
      ],
      lados,
      color: HIERRO,
    },
    ...(base && tapa ? [base, ...tapa] : []),
  ];
};

/** Junto a qué pila va cada uno, contadas desde el sur, y de qué lado: 1 es el oriente. */
const FAROLES = [
  [0, 1],
  [1, -1],
  [2, 1],
  [3, -1],
  [5, 1],
  [6, -1],
  [8, 1],
  [9, -1],
] as const;
/** Metros del puente entre la pila y el farol. */
const TRAS_LA_PILA = 1.4;

const enCadaFarol = <T>(
  poner: (s: number, lado: 1 | -1, i: number, eje: ReturnType<typeof medirEje>) => T,
) => {
  const eje = medirEje(HUMILLADERO);
  return FAROLES.flatMap(([pila, lado], i) => {
    const arco = ARCOS[pila];
    return arco ? [poner(eje.enZ(arco.hasta) + TRAS_LA_PILA, lado, i, eje)] : [];
  });
};

const ALTO_DEL_VIDRIO =
  vidrio?.forma === 'torno'
    ? vidrio.pie[1] +
      (Math.min(...vidrio.perfil.map(([, y]) => y)) +
        Math.max(...vidrio.perfil.map(([, y]) => y))) /
        2
    : 0;
/** Lo que se ve encendido en cada farol. Va suelto porque un foco de objeto se cuenta desde debajo del puente. */
export const lamparasDelHumilladero = enCadaFarol((s, lado, i, { en }): FocoSuelto => {
  const { x, z, altura } = en(s, lado * DEL_EJE);
  return {
    id: `lampara-del-humilladero-${i + 1}`,
    grupo: 'parque',
    en: aCoordenada({ x, z }),
    radio: 6,
    // Queda fuera del mapa de luz: tiene halo, pero no alumbra el piso.
    fuerza: 0,
    lampara: { altura: altura + ALTO_DEL_VIDRIO - terrenoEn({ x, z }), radio: 0.15 },
  };
});

export const farolesDelHumilladero = enCadaFarol((s, lado, i, { en }): Objeto[] => {
  const { x, z } = en(s);
  return ['farol', 'vidrio'].map((cual) => ({
    id: `${cual}-del-humilladero-${i + 1}`,
    modelo: `${cual}-del-humilladero`,
    en: aCoordenada({ x, z }),
    // El modelo va corrido hacia su derecha.
    giro: lado > 0 ? 180 : 0,
    enPuente: true,
  }));
}).flat();

const VERDES = [0x3f5229, 0x52652f, 0x34461f, 0x5e6e3a];
/** La enredadera que cuelga sobre el primer arco: montones de hojas, más ralos hacia abajo. */
const enredadera = (cuantos: number, grueso: number): Pieza[] => {
  const azar = crearAzar(1, 'enredadera', '');
  return Array.from({ length: cuantos }, (_, i): Pieza => {
    const baja = azar() ** 1.4;
    const x = (azar() - 0.5) * 3.6 * (1 - baja * 0.45);
    const radio = grueso * (0.7 + azar() * 0.6) * (1 - baja * 0.35);
    return {
      forma: 'torno',
      pie: [x, 0.75 - baja * 2.1, HASTA_LA_CARA + azar() * 0.22],
      perfil: [
        [0, -radio * 1.1],
        [radio, -radio * 0.15],
        [radio * 0.7, radio * 0.55],
        [0, radio * 0.8],
      ],
      lados: 4,
      color: VERDES[i % VERDES.length] ?? 0,
    };
  });
};
/** Metros del eje, donde se para, a la cara de afuera. */
const HASTA_LA_CARA = GRUESO_DEL_HUMILLADERO / 2 + 0.05;

const GALVANIZADO = 0x868a89;
/** Un poste de luz de la plaza, con su brazo. */
const posteDeLuz = (lados: number): Pieza[] => [
  {
    forma: 'torno',
    pie: [0, 0, 0],
    perfil: [
      [0.07, 0],
      [0.05, 6],
    ],
    lados,
    color: GALVANIZADO,
  },
  {
    forma: 'tubo',
    puntos: [
      [[0, 5.8, 0], 0.03],
      [[0, 6.15, 0.9], 0.03],
    ],
    lados: 3,
    color: GALVANIZADO,
  },
  { forma: 'caja', centro: [0, 6.17, 1.15], medidas: [0.18, 0.08, 0.5], color: 0xc9ccca },
];
/** El alto de la explanada, con sus reflectores. */
const posteAlto: readonly Pieza[] = [
  {
    forma: 'torno',
    pie: [0, 0, 0],
    perfil: [
      [0.16, 0],
      [0.09, 11],
    ],
    lados: 6,
    color: 0x8f8d86,
  },
  ...[9.6, 10.5].flatMap((y): Pieza[] => [
    { forma: 'caja', centro: [0, y, 0], medidas: [1.5, 0.07, 0.07], color: GALVANIZADO },
    ...[-0.65, 0.65].map(
      (x): Pieza => ({
        forma: 'caja',
        centro: [x, y + 0.16, 0.12],
        medidas: [0.34, 0.26, 0.14],
        color: 0x4a4d4e,
      }),
    ),
  ]),
];

/** Una piedra de río, medio hundida. */
const piedra = (lados: number): Pieza => ({
  forma: 'torno',
  pie: [0, 0, 0],
  perfil: [
    [0.62, -0.3],
    [0.7, 0.05],
    [0.45, 0.3],
    [0, 0.38],
  ],
  lados,
  color: 0x77746b,
});

const GUADUA = 0x9c8a62;
const POSTES_DE_CERCA = [-4, -2, 0, 2, 4];
/** Metros de un pedazo de cerca al siguiente. */
export const LARGO_DE_LA_CERCA = 8.2;
const cerca = (varas: readonly number[]): readonly Pieza[] => [
  ...POSTES_DE_CERCA.map(
    (x, i): Pieza => ({
      forma: 'tubo',
      puntos: [
        [[x, -0.2, 0], 0.06],
        [[x + (i % 2) * 0.05, 1.25 + (i % 3) * 0.1, 0.03], 0.055],
      ],
      lados: 5,
      color: 0x7d6f55,
    }),
  ),
  ...varas.map(
    (y, i): Pieza => ({
      forma: 'tubo',
      puntos: [
        [[-4.2, y, 0.08], 0.045],
        [[4.2, y + (i ? -0.08 : 0.06), 0.08], 0.04],
      ],
      lados: 5,
      color: GUADUA,
    }),
  ),
];

/** Con la parte de abajo pintada de azul, sin el dibujo que lleva. */
const posteDeConcreto: readonly Pieza[] = [
  {
    forma: 'torno',
    pie: [0, 0, 0],
    perfil: [
      [0.17, 0],
      [0.155, 2.6],
    ],
    lados: 8,
    color: 0x2f5c9c,
  },
  {
    forma: 'torno',
    pie: [0, 2.6, 0],
    perfil: [
      [0.155, 0],
      [0.1, 7],
      [0, 7],
    ],
    lados: 8,
    color: 0x8d8a84,
  },
];

/** El arco de ladrillo que quedó solo en el prado. */
const arcoSuelto = (partes: number): Pieza[] => {
  const [adentro, afuera, medio] = [1, 1.7, 0.35];
  const corte = (radio: number, angulo: number, z: number): Medida => [
    -Math.cos(angulo) * radio,
    1.5 + Math.sin(angulo) * radio,
    z,
  ];
  return [
    ...[-1, 1].map(
      (lado): Pieza => ({
        forma: 'caja',
        centro: [lado * 1.35, 0.7, 0],
        medidas: [0.7, 1.6, 0.7],
        color: 0x90776a,
      }),
    ),
    ...Array.from({ length: partes }, (_, i): Pieza => {
      const [a, b] = [(i / partes) * Math.PI, ((i + 1) / partes) * Math.PI];
      return {
        forma: 'casco',
        cortes: [a, b].map((angulo) => [
          corte(adentro, angulo, -medio),
          corte(adentro, angulo, medio),
          corte(afuera, angulo, medio),
          corte(afuera, angulo, -medio),
        ]),
        color: i % 2 ? 0xa38c7b : 0x90776a,
      };
    }),
  ];
};

/** La mata alta de la matera, con las flores rojas en la punta. */
const flores = (varas: number): Pieza[] => {
  const azar = crearAzar(1, 'flores-rojas', '');
  return Array.from({ length: varas }, (_, i): Pieza[] => {
    const angulo = (i / varas) * Math.PI * 2 * 2.6;
    const lejos = 0.12 + (i / varas) * 0.45;
    const alto = 1.9 - (i / varas) * 0.7 + azar() * 0.25;
    const [x, z] = [Math.cos(angulo) * lejos, Math.sin(angulo) * lejos];
    return [
      {
        forma: 'torno',
        pie: [x, 0.2, z],
        perfil: [
          [0.05, 0],
          [0.3, alto * 0.4],
          [0.05, alto * 0.85],
        ],
        lados: 4,
        color: VERDES[i % VERDES.length] ?? 0,
      },
      {
        forma: 'torno',
        pie: [x, 0.2 + alto * 0.85, z],
        perfil: [
          [0.03, 0],
          [0.12, 0.14],
          [0, 0.34],
        ],
        lados: 4,
        color: 0xc4231f,
      },
    ];
  }).flat();
};

/** Una loma de lejos: el filo, en metros a lo largo y de alto, con una falda hacia cada lado. */
const loma = (filo: readonly (readonly [x: number, y: number])[], color: number): Pieza => ({
  forma: 'lamina',
  filas: [
    filo.map(([x]): Medida => [x * 1.15, -8, -FALDA]),
    filo.map(([x, y]): Medida => [x * 1.06, y * 0.62, -FALDA * 0.45]),
    filo.map(([x, y]): Medida => [x, y, 0]),
    filo.map(([x, y]): Medida => [x * 1.06, y * 0.62, FALDA * 0.45]),
    filo.map(([x]): Medida => [x * 1.15, -8, FALDA]),
  ],
  color,
});
const FALDA = 170;
const PELADA = [
  [-190, 0],
  [-120, 36],
  [-55, 68],
  [0, 80],
  [50, 74],
  [120, 43],
  [190, 0],
] as const;
const CON_ARBOLES = [
  [-330, 0],
  [-270, 52],
  [-200, 83],
  [-150, 90],
  [-90, 87],
  [-30, 102],
  [30, 108],
  [80, 117],
  [140, 111],
  [210, 87],
  [280, 46],
  [340, 0],
] as const;

/** Los bloques sueltos que dejan en la calle 2, en fila. */
const TOPES = [-0.84, -0.28, 0.28, 0.84];

export const modelosDelHumilladero: Readonly<Record<string, Modelo>> = {
  'farol-del-humilladero': {
    piezas: farolDelPuente(6),
    lejos: [{ desde: 40, piezas: farolDelPuente(3) }],
  },
  // Aparte, porque es lo único que brilla de noche: el puente queda fuera del mapa de luz. Su halo está en
  // `lamparasDelHumilladero`.
  'vidrio-del-humilladero': { piezas: vidrio ? [vidrio] : [], brillo: 0.9 },
  enredadera: {
    piezas: enredadera(150, 0.2),
    lejos: [{ desde: 45, piezas: enredadera(50, 0.3) }],
  },
  'poste-de-luz': {
    piezas: posteDeLuz(6),
    lejos: [{ desde: 30, piezas: posteDeLuz(3) }],
    solidos: [{ en: [0, 0], radio: 0.12 }],
    // Fuera del mapa de luz: se ve encendido, pero no alumbra el piso.
    foco: {
      grupo: 'calle',
      en: [0, 1.15],
      radio: 6,
      fuerza: 0,
      lampara: { altura: 6.12, radio: 0.12 },
    },
  },
  'poste-de-reflectores': { piezas: posteAlto, solidos: [{ en: [0, 0], radio: 0.2 }] },
  'piedra-amarilla': {
    piezas: [{ ...piedra(7), color: 0xd9b21c }],
    lejos: [{ desde: 25, piezas: [{ ...piedra(4), color: 0xd9b21c }] }],
    solidos: [{ en: [0, 0], radio: 0.55 }],
  },
  'cerca-de-guadua': {
    piezas: cerca([0.55, 1.02]),
    solidos: POSTES_DE_CERCA.map((x) => ({ en: [x, 0], radio: 0.12 })),
  },
  'cerca-de-tres-varas': {
    piezas: cerca([0.36, 0.7, 1.04]),
    solidos: Array.from({ length: 11 }, (_, i) => ({ en: [i * 0.82 - 4.1, 0], radio: 0.3 })),
  },
  'topes-de-concreto': {
    piezas: TOPES.map(
      (x, i): Pieza => ({
        forma: 'caja',
        centro: [x, 0.11, (i % 2) * 0.04],
        medidas: [0.5, 0.3, 0.3],
        tapa: [0.44, 0.24],
        color: i % 2 ? 0xa7a49b : 0x98958d,
      }),
    ),
    solidos: TOPES.map((x) => ({ en: [x, 0], radio: 0.2 })),
  },
  'poste-de-concreto': { piezas: posteDeConcreto, solidos: [{ en: [0, 0], radio: 0.2 }] },
  'arco-suelto': {
    piezas: arcoSuelto(12),
    lejos: [{ desde: 35, piezas: arcoSuelto(6) }],
    solidos: [-1, 1].map((lado) => ({ en: [lado * 1.35, 0], radio: 0.42 })),
  },
  'loma-pelada': { piezas: [loma(PELADA, 0x5f7a2a)] },
  'loma-con-arboles': { piezas: [loma(CON_ARBOLES, 0x24380f)] },
  'flores-rojas': {
    piezas: flores(14),
    lejos: [{ desde: 40, piezas: flores(7) }],
    solidos: [{ en: [0, 0], radio: 0.9 }],
  },
  'piedra-de-rio': { piezas: [piedra(7)], lejos: [{ desde: 25, piezas: [piedra(4)] }] },
};

/** Piedras y matas a lo largo del río. Dónde queda cada una es estimado. */
const orillas = RIO.slice(1).flatMap(([x1, z1], i): Objeto[] => {
  const [x0, z0] = RIO[i] ?? [x1, z1];
  const largo = Math.hypot(x1 - x0, z1 - z0);
  const u = { x: (x1 - x0) / largo, z: (z1 - z0) / largo };
  const azar = crearAzar(1, 'orillas', String(i));
  return Array.from({ length: Math.round(largo / 1.6) }, (_, k): Objeto => {
    const esMata = k % 2 === 0;
    const lado = (azar() < 0.5 ? -1 : 1) * (ANCHO_DEL_RIO / 2 + 0.9 + azar() * 0.6);
    const avance = azar() * largo;
    return {
      id: `molino-orilla-${i + 1}-${k + 1}`,
      modelo: esMata ? 'mata' : 'piedra-de-rio',
      en: aCoordenada({
        x: x0 + u.x * avance - u.z * lado,
        z: z0 + u.z * avance + u.x * lado,
      }),
      giro: azar() * 360,
    };
  });
});

/** Piedras que asoman del agua. */
const enElCauce = RIO.slice(2, -2).flatMap(([x0, z0], i, eje): Objeto[] => {
  const [x1, z1] = eje[i + 1] ?? [x0, z0];
  const largo = Math.hypot(x1 - x0, z1 - z0);
  const azar = crearAzar(1, 'cauce', String(i));
  return Array.from({ length: Math.round(largo / 3) }, (_, k): Objeto => {
    const parte = azar();
    const lado = (k % 2 ? 1 : -1) * (0.5 + azar() * 0.8);
    return {
      id: `molino-cauce-${i + 1}-${k + 1}`,
      modelo: 'piedra-de-rio',
      en: aCoordenada({
        x: x0 + (x1 - x0) * parte - ((z1 - z0) / largo) * lado,
        z: z0 + (z1 - z0) * parte + ((x1 - x0) / largo) * lado,
      }),
      giro: azar() * 360,
    };
  });
});

const MATAS_DEL_JARDIN = 26;
/** El jardín que bordea el camino de arriba, junto al pretil. */
const jardin = Array.from({ length: MATAS_DEL_JARDIN }, (_, i): Objeto => {
  const azar = crearAzar(1, 'jardin-del-humilladero', String(i));
  const parte = (i + azar() * 0.7) / MATAS_DEL_JARDIN;
  return {
    id: `humilladero-mata-${i + 1}`,
    modelo: 'mata',
    en: aCoordenada({ x: 107 + parte * 19, z: -223.2 + parte * 4.6 + azar() * 0.9 }),
    giro: azar() * 360,
  };
});

const alumbradoDeLaPlaza = (
  [
    ['poste-de-luz', 128.4, -248.2, 90],
    ['poste-de-luz', 125.2, -231.4, 180],
    ['poste-de-reflectores', 106, -246, 90],
  ] as const
).map(
  ([modelo, x, z, giro], i): Objeto => ({
    id: `luz-de-la-plaza-${i + 1}`,
    modelo,
    en: aCoordenada({ x, z }),
    giro,
  }),
);

/** En la foto cuelga del comienzo del primer arco, por el oriente. */
const enredaderaDelPuente: Objeto = {
  id: 'humilladero-enredadera',
  modelo: 'enredadera',
  en: aCoordenada({ x: HUMILLADERO[0]?.[0] ?? 0, z: -218.9 }),
  giro: 90,
  enPuente: true,
};

const enLaPlazaBaja: readonly Objeto[] = [
  {
    id: 'flores-de-la-plaza',
    modelo: 'flores-rojas',
    en: aCoordenada({ x: MATERA[0], z: MATERA[1] }),
  },
  // Tres bancas de concreto, de espaldas al bosque.
  ...[0.12, 0.3, 0.48].map(
    (parte, i): Objeto => ({
      id: `banca-de-la-plaza-${i + 1}`,
      modelo: 'banca-de-piedra',
      en: aCoordenada({ x: 127.4 - 16 * parte, z: -278.2 - 10.4 * parte }),
      giro: 33,
    }),
  ),
];

/** Las dos que asoman sobre el puente mirando al oriente. Hacia dónde quedan y cuánto se ven es estimado. */
const LOMAS = [
  ['loma-pelada', 960, -230, 85],
  ['loma-con-arboles', 960, 110, 112],
] as const;
/** Cuánto más grandes que desde el parque se pueden ver, aunque uno camine hacia ellas hasta el borde. */
const CRECEN = 1.5;
/**
 * Se alejan y crecen por igual: desde el parque se ven idénticas, y desde el resto nunca quedan encima. Sale
 * de hasta dónde se puede caminar hacia ellas, así que si el mapa crece se alejan solas.
 */
const ALEJAR = Math.max(
  1,
  ...LOMAS.flatMap(([, x, z]) =>
    (paseo.limite ?? []).map(aMetros).map((borde) => {
      const avance = (borde.x * x + borde.z * z) / (x * x + z * z);
      return (avance * CRECEN) / (CRECEN - 1);
    }),
  ),
);
const lomas = LOMAS.map(
  ([modelo, x, z, giro]): Objeto => ({
    id: modelo,
    modelo,
    en: aCoordenada({ x: x * ALEJAR, z: z * ALEJAR }),
    giro,
    escala: ALEJAR,
  }),
);

/** Lo suelto del costado oriental, medido por perspectiva. */
const enElOriente = (
  [
    ['piedra-amarilla', 158.2, -217, 20],
    ['piedra-amarilla', 160.6, -217.4, 75],
    ['cerca-de-guadua', 166.6, -222.6, 60],
    ['poste-de-concreto', 146, -231, 0],
    ['arco-suelto', 148.6, -285.5, 35],
    ['mata', 138.9, -249, 40],
    ['mata', 139.2, -258, 100],
    ['mata', 139.4, -266, 200],
    ['mata', 138.8, -254, 300],
    ['mata', 152, -236, 80],
    ['mata', 146.4, -243, 10],
    ['mata', 157, -229, 130],
    ['topes-de-concreto', 172.5, -214.5, 17],
    // En las jardineras de los arcos, contra las pilas, y en el cuadro de la araucaria.
    ['arbusto', 137, -252.8, 0],
    ['arbusto', 136.8, -263.4, 80],
    ['arbusto', 136.9, -271.8, 200],
    ['arbusto', 137, -274.4, 310],
    ['arbusto', 129.4, -260.2, 40],
    // Entre las bancas y el bosque.
    ['arbusto', 124.8, -283.6, 120],
    ['arbusto', 118.6, -287.4, 250],
    ['arbusto', 113.6, -291, 15],
  ] as const
).map(
  ([modelo, x, z, giro], i): Objeto => ({
    id: `humilladero-oriente-${i + 1}`,
    modelo,
    en: aCoordenada({ x, z }),
    giro,
  }),
);

export const objetosDelHumilladero: readonly Objeto[] = [
  ...farolesDelHumilladero,
  ...alumbradoDeLaPlaza,
  enredaderaDelPuente,
  ...enLaPlazaBaja,
  ...lomas,
  ...enElOriente,
  ...orillas,
  ...enElCauce,
  ...jardin,
];
