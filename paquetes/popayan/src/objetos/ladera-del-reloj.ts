import {
  crearAzar,
  crearProyeccion,
  crearTerreno,
  type Medida,
  type Modelo,
  type Objeto,
  type Pieza,
} from '@popatown/core';
import { ORIGEN } from '../origen.ts';
import { JARDIN_DEL_RELOJ, SITIO_DEL_RELOJ } from '../suelo/ladera-del-reloj.ts';
import { terreno } from '../terreno.ts';
import { farol, LARGO_DE_LA_CERCA } from './humilladero.ts';

// El Reloj de Sol y los puentes de las carreras 7, 8, 9 y 11 sobre el río Molino. Las fotos están en CREDITOS.md. Las formas
// y los colores son vistos; las medidas son estimadas, por comparación con la gente y los carros.

type Metros = readonly [x: number, z: number];

const proyeccion = crearProyeccion(ORIGEN);
const { terrenoEn } = crearTerreno(terreno, proyeccion);
/** Con este giro, la x del modelo va al oriente y la z al sur, como en el mapa. */
const COMO_EL_MAPA = 180;

// --- El Reloj de Sol ---

/** Rojo vino, visto de cerca en una foto propia del proyecto. */
const ROJO = 0x7b2a26;
const NEGRO = 0x26272a;
const ALTO_DE_LA_BASE = 0.8;
/** El perfil de un brazo: metros desde el eje y altura sobre la base. */
const BRAZO: readonly (readonly [lejos: number, y: number])[] = [
  [0.05, 0.1],
  [0.55, 0.16],
  [0.95, 0.42],
  [1.18, 0.85],
  [1.27, 1.35],
  [1.28, 1.75],
];

/** Una cinta plana que sale del pie y se dobla hacia arriba. `estira` hace más alto el del norte. */
function brazo(giro: number, estira: number): Pieza {
  const [c, s] = [Math.cos(giro), Math.sin(giro)];
  const en = (lejos: number, lado: number, y: number): Medida => [
    c * lejos - s * lado,
    y,
    s * lejos + c * lado,
  ];
  return {
    forma: 'casco',
    cortes: BRAZO.map(([lejos, alto], i) => {
      const medio = 0.24 - i * 0.028;
      const y = ALTO_DE_LA_BASE + alto * estira;
      return [
        en(lejos, -medio, y),
        en(lejos, medio, y),
        en(lejos - 0.08, medio, y + 0.05),
        en(lejos - 0.08, -medio, y + 0.05),
      ];
    }),
    color: ROJO,
  };
}

const GIROS = [0, 1, 2, 3].map((i) => (i * Math.PI) / 2 + Math.PI / 4);
const RADIO_DE_LA_REJA = 1.45;

const rejaRedonda = (varillas: number): Pieza[] => {
  const en = (i: number, y: number): Medida => {
    const angulo = (i / varillas) * Math.PI * 2;
    return [Math.cos(angulo) * RADIO_DE_LA_REJA, y, Math.sin(angulo) * RADIO_DE_LA_REJA];
  };
  const todas = Array.from({ length: varillas }, (_, i) => i);
  return [
    ...todas.map(
      (i): Pieza => ({
        forma: 'tubo',
        puntos: [
          [en(i, 0), 0.014],
          [en(i, 1.1), 0.014],
        ],
        lados: 3,
        color: NEGRO,
      }),
    ),
    ...[0.18, 0.98].map(
      (y): Pieza => ({
        forma: 'tubo',
        puntos: [...todas, varillas].map((i) => [en(i, y), 0.022]),
        lados: 3,
        color: NEGRO,
      }),
    ),
  ];
};

function reloj(fino: boolean): Pieza[] {
  const [estira, bajo] = [1.14, 1];
  const punta = (giro: number, alto: number): Medida => {
    const [lejos, y] = BRAZO.at(-1) ?? [0, 0];
    return [
      Math.cos(giro) * (lejos - 0.06),
      ALTO_DE_LA_BASE + y * alto,
      Math.sin(giro) * (lejos - 0.06),
    ];
  };
  const [a = 0, , b = 0] = GIROS;
  const [desde, hasta] = [punta(b, estira), punta(a, bajo)];
  const medio: Medida = [
    (desde[0] + hasta[0]) / 2,
    (desde[1] + hasta[1]) / 2,
    (desde[2] + hasta[2]) / 2,
  ];
  const piezas: Pieza[] = [
    {
      forma: 'caja',
      centro: [0, ALTO_DE_LA_BASE / 2 - 0.1, 0],
      medidas: [0.95, ALTO_DE_LA_BASE + 0.1, 0.95],
      color: 0x9a5440,
    },
    // La placa roja doble donde se paran los brazos.
    ...[0, 1].map(
      (i): Pieza => ({
        forma: 'caja',
        centro: [0, ALTO_DE_LA_BASE + 0.01 + i * 0.06, 0],
        medidas: [0.86 - i * 0.24, 0.06, 0.86 - i * 0.24],
        color: ROJO,
      }),
    ),
    ...GIROS.map((giro, i) => brazo(giro, i === 2 ? estira : bajo)),
    ...rejaRedonda(fino ? 40 : 16),
  ];
  if (!fino) return piezas;
  return [
    ...piezas,
    // La placa oscura, del lado de la carrera 7. No se alcanza a leer en las fotos.
    {
      forma: 'caja',
      centro: [-0.49, 0.42, 0],
      medidas: [0.03, 0.34, 0.5],
      color: 0x3a3633,
    },
    // El cable de punta a punta y la pieza ovalada que da la sombra.
    {
      forma: 'tubo',
      puntos: [
        [desde, 0.012],
        [hasta, 0.012],
      ],
      lados: 3,
      color: NEGRO,
    },
    {
      forma: 'torno',
      pie: [medio[0], medio[1] - 0.16, medio[2]],
      perfil: [
        [0, 0],
        [0.08, 0.07],
        [0.1, 0.16],
        [0.08, 0.25],
        [0, 0.32],
      ],
      lados: 8,
      color: ROJO,
    },
    // Las marcas de las horas, por dentro de los brazos.
    ...GIROS.flatMap((giro, i) =>
      [2, 3, 4].map((k): Pieza => {
        const [lejos, y] = BRAZO[k] ?? [0, 0];
        return {
          forma: 'caja',
          centro: [
            Math.cos(giro) * (lejos - 0.1),
            ALTO_DE_LA_BASE + y * (i === 2 ? estira : bajo) + 0.04,
            Math.sin(giro) * (lejos - 0.1),
          ],
          medidas: [0.05, 0.05, 0.05],
          color: 0xf0ece2,
        };
      }),
    ),
  ];
}

// --- Los puentes de las calles ---

const BLANCO = 0xe9e7e1;
const BOCA = 0x2b2a27;
const ALTO_DE_LA_BARANDA = 0.95;
const GRUESO = 0.26;

interface PuenteDeCalle {
  /** Dos puntos del eje de la calle, de sur a norte. */
  readonly eje: readonly [Metros, Metros];
  /** Metros del primer punto del eje al río. */
  readonly rio: number;
  /** Metros del eje a la mitad de la baranda. */
  readonly lejos: number;
  /** Metros de baranda a cada lado del río: hacia el sur y hacia el norte. */
  readonly tramo: readonly [sur: number, norte: number];
  /** Alturas del agua al oriente y al occidente. */
  readonly agua: readonly [oriente: number, occidente: number];
  /** Tableros que se turnan con balaustres, tableros hundidos entre pilastrillas, o un muro liso. */
  readonly baranda: 'balaustres' | 'tableros' | 'lisa';
}

const LARGO_DEL_TABLERO = 2;

/** Una baranda con la cara del puente debajo, que llega hasta el agua. */
function barandaDe(puente: PuenteDeCalle, lado: 1 | -1) {
  const [a, b] = puente.eje;
  const largo = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const u = [(b[0] - a[0]) / largo, (b[1] - a[1]) / largo] as const;
  const n = [-u[1] * lado, u[0] * lado] as const;
  const enMapa = (s: number, afuera: number) => ({
    x: a[0] + u[0] * (puente.rio + s) + n[0] * (puente.lejos + afuera),
    z: a[1] + u[1] * (puente.rio + s) + n[1] * (puente.lejos + afuera),
  });
  const pie = enMapa(0, 0);
  const cero = terrenoEn(pie);
  /** Metros a lo largo desde el río, metros hacia afuera y metros sobre el andén. */
  const punto = (s: number, afuera: number, y: number): Medida => {
    const en = enMapa(s, afuera);
    return [en.x - pie.x, terrenoEn(enMapa(s, 0)) - cero + y, en.z - pie.z];
  };
  const bloque = (
    [desde, hasta]: readonly [number, number],
    [abajo, arriba]: readonly [number, number],
    grueso: number,
    color = BLANCO,
  ): Pieza => ({
    forma: 'casco',
    cortes: [desde, hasta].map((s) => {
      // Del mismo lado del mapa en las dos barandas: al revés, las caras mirarían hacia adentro.
      const medio = (grueso / 2) * lado;
      return [
        punto(s, -medio, abajo),
        punto(s, medio, abajo),
        punto(s, medio, arriba),
        punto(s, -medio, arriba),
      ];
    }),
    color,
  });
  const [sur, norte] = puente.tramo;
  const cuantos = Math.round((sur + norte) / LARGO_DEL_TABLERO);
  /** El macizo donde termina la baranda de tableros, con uno hundido en cada cara. */
  const remateDeEsquina = (s: number): Pieza[] => [
    bloque([s - 0.55, s + 0.55], [-0.3, 1.2], 0.42),
    bloque([s - 0.62, s + 0.62], [1.2, 1.32], 0.62),
    bloque([s - 0.55, s + 0.55], [-0.3, 0.24], 0.52),
    bloque([s - 0.55, s + 0.55], [1.02, 1.2], 0.52),
    ...[-0.46, 0.46].map((k) => bloque([s + k - 0.09, s + k + 0.09], [0.24, 1.02], 0.52)),
  ];
  const agua = puente.agua[lado === 1 ? 0 : 1] - cero;
  const medir = (fino: boolean): Pieza[] => {
    const tableros = Array.from({ length: cuantos }, (_, i): Pieza[] => {
      const desde = -sur + i * LARGO_DEL_TABLERO;
      const hasta = desde + LARGO_DEL_TABLERO;
      const remate = bloque(
        [desde, hasta],
        [ALTO_DE_LA_BARANDA - 0.14, ALTO_DE_LA_BARANDA],
        GRUESO + 0.08,
      );
      const muro = (grueso: number) =>
        bloque([desde, hasta], [-0.3, ALTO_DE_LA_BARANDA - 0.14], grueso);
      if (puente.baranda === 'tableros') {
        const cara = GRUESO + 0.06;
        return [
          remate,
          muro(GRUESO - 0.04),
          bloque([desde - 0.14, desde + 0.14], [-0.3, ALTO_DE_LA_BARANDA - 0.14], cara + 0.02),
          bloque([desde, hasta], [-0.3, 0.2], cara),
          ...(fino ? [bloque([desde, hasta], [0.67, ALTO_DE_LA_BARANDA - 0.14], cara)] : []),
        ];
      }
      if (puente.baranda === 'lisa' || i % 2 === 0) return [remate, muro(GRUESO)];
      return [
        remate,
        bloque([desde, hasta], [-0.3, 0.16], GRUESO),
        ...Array.from({ length: fino ? 6 : 3 }, (_, k) => {
          const s = desde + (LARGO_DEL_TABLERO * (k + 0.5)) / (fino ? 6 : 3);
          return bloque([s - 0.07, s + 0.07], [0.16, ALTO_DE_LA_BARANDA - 0.14], 0.14);
        }),
      ];
    }).flat();
    const pilastras = [-sur, norte].flatMap((s) =>
      puente.baranda === 'tableros'
        ? remateDeEsquina(s)
        : [
            bloque([s - 0.25, s + 0.25], [-0.3, 1.25], 0.5),
            ...(puente.baranda === 'balaustres' ? farol(punto(s, 0, 1.25)) : []),
          ],
    );
    // El arco no se ve en ninguna foto: la forma de la boca es estimada.
    const alto = Math.min(2.2, -agua - 0.5);
    const curva = (radio: number) =>
      Array.from({ length: 9 }, (_, i): Medida => {
        const angulo = Math.PI * (1 - i / 8);
        return punto(Math.cos(angulo) * radio, 0.3, agua + Math.sin(angulo) * (radio / 2.5) * alto);
      });
    return [
      ...tableros,
      ...pilastras,
      bloque([-5, 5], [agua - 0.6, -0.25], 0.5, 0xb9b3a6),
      { forma: 'lamina', filas: [curva(2.5), curva(0.01)], color: BOCA },
    ];
  };
  // Un farol de poste junto al macizo de la esquina. Se ve uno en la foto; de qué lado va es estimado.
  const conFarol = puente.baranda === 'tableros' && lado === 1;
  const [x, piso, z] = punto(norte + 1.1, 0, 0);
  const deLaEsquina: readonly Pieza[] = conFarol
    ? [
        {
          forma: 'torno',
          pie: [x, piso, z],
          perfil: [
            [0.13, 0],
            [0.11, 0.5],
            [0.05, 0.62],
            [0.045, 3],
          ],
          lados: 6,
          color: NEGRO,
        },
        ...farol([x, piso + 2.6, z]).slice(1),
      ]
    : [];
  const deBalaustres = puente.baranda === 'balaustres' ? [-sur, norte] : [];
  const encima: readonly Medida[] = [
    ...deBalaustres.map((s) => punto(s, 0, 1.25)),
    ...(conFarol ? [[x, piso + 2.6, z] as const] : []),
  ];
  const modelo: Modelo = {
    focos: encima.map(([lugarX, pieDelFarol, lugarZ]) => ({
      grupo: 'parque',
      en: [lugarX, lugarZ],
      radio: 9,
      fuerza: 0.7,
      lampara: { altura: pieDelFarol + 0.73, radio: 0.15 },
    })),
    piezas: [...medir(true), ...deLaEsquina],
    lejos: [{ desde: 40, piezas: [...medir(false), ...deLaEsquina] }],
    solidos: [
      ...Array.from({ length: Math.ceil(sur + norte) + 1 }, (_, i) => {
        const [x, , z] = punto(-sur + i, 0, 0);
        return { en: [x, z] as const, radio: 0.55 };
      }),
      ...(conFarol ? [{ en: [x, z] as const, radio: 0.15 }] : []),
    ],
  };
  return { pie, modelo };
}

const PUENTES: Readonly<Record<string, PuenteDeCalle>> = {
  'carrera-8': {
    eje: [
      [-49.5, -317.1],
      [-41.6, -339.6],
    ],
    rio: 11.6,
    lejos: 5.25,
    tramo: [9, 9],
    agua: [-10.3, -11.2],
    baranda: 'balaustres',
  },
  'carrera-7': {
    eje: [
      [42.6, -282.2],
      [54.6, -320.2],
    ],
    rio: 24.6,
    lejos: 5.15,
    // Larga por los dos lados, hasta la esquina de la calle 1.
    tramo: [13, 13],
    agua: [-8.6, -9.2],
    baranda: 'tableros',
  },
  // De estos dos no hay foto: cómo es la baranda es estimado.
  'carrera-9': {
    eje: [
      [-147.5, -341.7],
      [-139.7, -364.9],
    ],
    rio: 11.8,
    lejos: 5.25,
    tramo: [9, 9],
    agua: [-11.2, -11.8],
    baranda: 'lisa',
  },
  'carrera-11': {
    eje: [
      [-324.4, -428.1],
      [-316.1, -456.1],
    ],
    rio: 14.5,
    lejos: 4.25,
    tramo: [9, 9],
    agua: [-11.8, -12.6],
    baranda: 'lisa',
  },
};

const barandas = Object.entries(PUENTES).flatMap(([id, puente]) =>
  ([1, -1] as const).map(
    (lado) =>
      [`puente-${id}-${lado === 1 ? 'oriente' : 'occidente'}`, barandaDe(puente, lado)] as const,
  ),
);

export const modelosDeLaLadera: Readonly<Record<string, Modelo>> = {
  'reloj-de-sol': {
    piezas: reloj(true),
    lejos: [{ desde: 30, piezas: reloj(false) }],
    solidos: [{ en: [0, 0], radio: RADIO_DE_LA_REJA + 0.05 }],
  },
  ...Object.fromEntries(barandas.map(([id, { modelo }]) => [id, modelo])),
};

/** Las matas que siguen el borde del jardín. Dónde queda cada una es estimado. */
const matas = JARDIN_DEL_RELOJ.flatMap(([x0, z0], lado): Objeto[] => {
  // Los otros dos lados llevan seto.
  if (lado < 2) return [];
  const [x1, z1] = JARDIN_DEL_RELOJ[(lado + 1) % JARDIN_DEL_RELOJ.length] ?? [x0, z0];
  const azar = crearAzar(1, 'jardin-del-reloj', String(lado));
  const centro = [51.4, -255.6] as const;
  return Array.from({ length: 8 }, (_, i): Objeto => {
    const parte = (i + 0.5 + azar() * 0.4) / 8;
    const [x, z] = [x0 + (x1 - x0) * parte, z0 + (z1 - z0) * parte];
    const lejos = Math.hypot(centro[0] - x, centro[1] - z);
    const adentro = (0.7 + azar() * 0.5) / lejos;
    return {
      id: `reloj-mata-${lado + 1}-${i + 1}`,
      modelo: 'mata',
      en: proyeccion.aCoordenada({
        x: x + (centro[0] - x) * adentro,
        z: z + (centro[1] - z) * adentro,
      }),
      giro: azar() * 360,
    };
  });
});

/** El giro de algo que va a lo largo de una dirección. */
const giroAlo = (dx: number, dz: number) => (Math.atan2(dx, -dz) * 180) / Math.PI + 90;
/** Setos recortados de hoja amarillenta: el redondo que casi tapa el reloj, y los que bordean su jardín. */
const SETOS = 1.2;
const setos: readonly Objeto[] = [
  ...Array.from({ length: 10 }, (_, i): readonly [number, number, number] => {
    // Queda abierto hacia la carrera 7.
    const angulo = ((i + 1) / 11) * Math.PI * 2 - Math.PI;
    const [c, s] = [Math.cos(angulo), Math.sin(angulo)];
    return [SITIO_DEL_RELOJ[0] + c * 2.25, SITIO_DEL_RELOJ[1] + s * 2.25, giroAlo(-s, c)];
  }),
  ...[0, 1].flatMap((lado) => {
    const [x0, z0] = JARDIN_DEL_RELOJ[lado] ?? [0, 0];
    const [x1, z1] = JARDIN_DEL_RELOJ[lado + 1] ?? [0, 0];
    const largo = Math.hypot(x1 - x0, z1 - z0);
    const [dx, dz] = [(x1 - x0) / largo, (z1 - z0) / largo];
    return Array.from(
      { length: Math.floor((largo - 1.6) / SETOS) },
      (_, i): readonly [number, number, number] => {
        const avance = 0.8 + (i + 0.5) * SETOS;
        // Por dentro del bordillo.
        return [x0 + dx * avance - dz * 0.6, z0 + dz * avance + dx * 0.6, giroAlo(dx, dz)];
      },
    );
  }),
].map(
  ([x, z, giro], i): Objeto => ({
    id: `reloj-seto-${i + 1}`,
    modelo: 'seto-amarillo',
    en: proyeccion.aCoordenada({ x, z }),
    giro,
  }),
);

/** La cerca del borde del bosque, por el andén de la calle 1. Dónde empieza y dónde termina es estimado. */
const cercas = Array.from({ length: 5 }, (_, i): Objeto => {
  const avance = 4.3 + i * LARGO_DE_LA_CERCA;
  const [dx, dz] = [0.989, 0.144];
  return {
    id: `cerca-del-bosque-${i + 1}`,
    modelo: 'cerca-de-tres-varas',
    en: proyeccion.aCoordenada({ x: 64 + dx * avance, z: -324.6 + dz * avance }),
    giro: giroAlo(dx, dz),
  };
});

const [x, z] = SITIO_DEL_RELOJ;
export const objetosDeLaLadera: readonly Objeto[] = [
  {
    id: 'reloj-de-sol',
    modelo: 'reloj-de-sol',
    en: proyeccion.aCoordenada({ x, z }),
    giro: COMO_EL_MAPA,
  },
  ...barandas.map(([id, { pie }]) => ({
    id,
    modelo: id,
    en: proyeccion.aCoordenada(pie),
    giro: COMO_EL_MAPA,
  })),
  ...matas,
  ...setos,
  ...cercas,
];
