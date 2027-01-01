import type { Coordenada, Cuerpo, Detalle, Pieza } from '@popatown/core';
import { bajantes, desagues, faroles, matas } from './adornos.ts';
import {
  alNorte,
  alSur,
  balcones,
  casona,
  desdeLaIzquierda,
  loQueBaja,
  puertas,
  puertasEnBajada,
  rejas,
  ventanas,
} from './casona.ts';
import { HIERRO, TEJA } from './colores.ts';
import {
  asomar,
  canal,
  conMarco,
  deBarriga,
  plano,
  relieve,
  sobreLaCalle,
  zocalo,
} from './piezas.ts';
import type { Receta } from './receta.ts';

// Calle 3, de la carrera 8 a la 9. Los puestos se calcularon con quince tomas seguidas de kaxtillo en Mapillary
// (06-02-2017), ajustadas todas a la vez con los linderos del mapa: ±1 m. Las alturas tienen ±15 %. Los letreros
// y placas que se ven en las fotos no van. Todo se mide en metros desde el cruce con la carrera 8 hacia el occidente.

/** Con la cuenta al revés de las otras calles: aquí los metros crecen hacia el occidente. */
const enElSur = alNorte;
const enElNorte = alSur;

const BLANCO = 0xf4f2ec;
const HIERRO_DE_REJA = 0x24211f;
const COLORES = { muro: BLANCO, techo: TEJA, hierro: HIERRO } as const;

interface DeHierro {
  readonly base?: number;
  readonly alto?: number;
  readonly ancho?: number;
  /** Cuánto se abomba abajo. */
  readonly barriga?: number;
}

/** Reja de hierro que sale del muro, rematada en punta. A diferencia de `deBarriga`, no lleva madera. */
const deHierro = (
  en: readonly number[],
  { base = 1, alto = 2.4, ancho = 1.15, barriga = 0.14 }: DeHierro = {},
): readonly Detalle[] => {
  const SALE = 0.2;
  const barrote = (i: number): Pieza => {
    const lado = (i / 4 - 0.5) * ancho;
    return {
      forma: 'tubo',
      puntos: [
        [[lado, 0, SALE], 0.015],
        [[lado, alto * 0.2, SALE + barriga], 0.015],
        [[lado, alto, SALE], 0.015],
      ],
      lados: 3,
      color: HIERRO_DE_REJA,
    };
  };
  const travesano = (y: number, sale: number): Pieza => ({
    forma: 'caja',
    centro: [0, y, sale / 2],
    medidas: [ancho + 0.04, 0.04, sale],
    color: HIERRO_DE_REJA,
  });
  return [
    ventanas(en, base, alto, ancho, 0x2b2522),
    {
      tipo: 'adorno',
      en,
      base,
      piezas: [
        ...[0, 1, 2, 3, 4].map(barrote),
        travesano(0, SALE),
        travesano(alto * 0.5, SALE + barriga * 0.6),
        travesano(alto, SALE),
      ],
    },
    plano(
      en,
      base + alto,
      SALE,
      [
        [-ancho / 2, 0],
        [-ancho / 4, 0.12],
        [0, 0.34],
        [ancho / 4, 0.12],
        [ancho / 2, 0],
      ],
      HIERRO_DE_REJA,
    ),
  ];
};

const enArco = (en: readonly number[], ancho: number, alto: number): Detalle => ({
  tipo: 'vano',
  en,
  ancho,
  base: 0,
  alto,
  forma: 'arco',
  fondo: 0.35,
});

// --- Acera sur: tres casas en un contorno del mapa. La esquina está en `carrera-8-calle-4.ts` ---

const DOS_PISOS = 7.6;
const PISO = 4.4;
const FLORES = 0xb5483f;
const LINDERO: Coordenada = [-76.6076145, 2.4437688];
const enLaPrimera = sobreLaCalle(LINDERO, [-76.60717, 2.4435958]);

const ESQUINA = 3.4;
const DONDE_BAJA = 35.8;
const FIN_DE_LA_PRIMERA = 55.2;
const enLaAlta = enElSur(ESQUINA, DONDE_BAJA);
const FLORIDOS = enLaAlta([14.2, 18]);
const DE_CUATRO = enLaAlta([25.3, 28.3, 30.9, 33.5]);

/** El frente de las dos casas altas: la de la esquina, de rejas arriba y abajo, y la de cuatro balcones. */
/** La calle 3 baja 2 m a lo largo de las tres casas, que están en un solo piso. */
const HACIA_LA_9 = { alta: -31.2, caida: 0.0365 } as const;
export const frenteDeLasAltas: readonly Detalle[] = [
  ...deHierro(enLaAlta([7.1]), { base: 4.7, alto: 2.1, ancho: 1.7, barriga: 0 }),
  ...deHierro(enLaAlta([10.8]), { base: 4.7, alto: 2.1, barriga: 0 }),
  ...balcones(FLORIDOS, { piso: PISO, ancho: 1.4, barrotes: 6 }),
  matas(FLORIDOS, PISO + 1, { ancho: 1, caida: 0.4, flores: FLORES }),
  ventanas(enLaAlta([21.4]), 4.8, 2, 1),
  rejas(enLaAlta([21.4]), 4.8, 2, 1),
  ventanas(enLaAlta([7.2, 9.4]), 1.1, 1.6, 0.7),
  ...puertasEnBajada(HACIA_LA_9, enLaAlta([12]), 1.1),
  ...deHierro(enLaAlta([15, 18.7, 22])),
  faroles(enLaAlta([16.8]), 2.7, 0.8),
  bajantes(enLaAlta([23.3]), DOS_PISOS),

  ...balcones(DE_CUATRO, { piso: PISO, ancho: 1.6, mensula: false, barrotes: 7 }),
  // Los cuatro descansan en una misma repisa.
  relieve(enLaAlta([29.5]), 12, PISO - 0.32, 0.2, 0.3),
  ...deHierro(enLaAlta([25.9])),
  faroles(enLaAlta([27.1]), 2.7, 0.8),
  ...puertasEnBajada(HACIA_LA_9, enLaAlta([29.4, 32, 34.3]), 1.15),
  canal(DONDE_BAJA - ESQUINA, DOS_PISOS),
];

const ALTO_DE_LA_BAJA = 4.8;
const enLaBaja = enElSur(DONDE_BAJA, FIN_DE_LA_PRIMERA);
const REJAS_DE_LA_BAJA = enLaBaja([38.7, 43.4, 47.7, 50.5, 53.3]);
const ARCOS_DE_LA_BAJA = enLaBaja([41.2, 45.6]);

const DE_LA_BAJA = { alta: -4.3, caida: 0.0295, desde: 1.86 } as const;

/** La tercera, de un piso. Rodea el patio, que queda en la parte alta. */
export const casaBajaDeRejas: Cuerpo = {
  ...casona(ALTO_DE_LA_BAJA, COLORES, {
    norte: [
      ...deHierro(REJAS_DE_LA_BAJA),
      relieve(REJAS_DE_LA_BAJA, 1.4, 0.82, 0.08, 0.1),
      ...ARCOS_DE_LA_BAJA.map((puesto) =>
        enArco([puesto], 1.15, 2.8 - loQueBaja(DE_LA_BAJA, puesto)),
      ),
      faroles(enLaBaja([37.1, 54.6]), 2.6, 0.8),
      // La cornisa bajo el alero.
      relieve([0], FIN_DE_LA_PRIMERA - DONDE_BAJA, 4.2, 0.16, 0.12),
      canal(FIN_DE_LA_PRIMERA - DONDE_BAJA, ALTO_DE_LA_BAJA),
      desagues(enLaBaja([40, 49]), ALTO_DE_LA_BAJA),
    ],
  }).fachada,
  altura: ALTO_DE_LA_BAJA,
  contorno: asomar([
    LINDERO,
    enLaPrimera(FIN_DE_LA_PRIMERA - DONDE_BAJA, 0),
    enLaPrimera(FIN_DE_LA_PRIMERA - DONDE_BAJA, 8),
    enLaPrimera(7.9, 8),
    enLaPrimera(7.9, 15.4),
    enLaPrimera(8.8, 15.4),
    [-76.607607, 2.4435594],
    [-76.6076189, 2.4435289],
    [-76.6076963, 2.443559],
    [-76.607677, 2.4436085],
  ]),
};

// --- Acera sur: la casa de cinco balcones y el edificio republicano de la carrera 9 ---

const FIN_DE_LA_DE_CINCO = 74.05;
const enLaSegunda = sobreLaCalle([-76.6077727, 2.4438289], LINDERO);
const ALTO_DE_LA_DE_CINCO = 7.2;
const enLaDeCinco = enElSur(FIN_DE_LA_PRIMERA, FIN_DE_LA_DE_CINCO);

const casaDeCincoBalcones: Cuerpo = {
  ...casona(ALTO_DE_LA_DE_CINCO, COLORES, {
    norte: [
      ...balcones(enLaDeCinco([57, 60.3, 63.6, 66.9, 72]), {
        piso: 4.1,
        ancho: 1.4,
        barrotes: 6,
      }),
      ...deHierro(enLaDeCinco([57.8, 60.9, 69.3, 72.7]), { alto: 2, ancho: 1, barriga: 0 }),
      puertas(enLaDeCinco([64.4, 71]), 1.1),
      puertas(enLaDeCinco([67.2]), 1.9, 0x4c2a22),
      canal(FIN_DE_LA_DE_CINCO - FIN_DE_LA_PRIMERA, ALTO_DE_LA_DE_CINCO),
      bajantes(enLaDeCinco([62, 69.8]), ALTO_DE_LA_DE_CINCO),
    ],
  }).fachada,
  altura: ALTO_DE_LA_DE_CINCO,
  // Llega hasta el patio: por detrás el mapa sigue de largo y las fotos no lo muestran.
  contorno: asomar([
    [-76.6077727, 2.4438289],
    LINDERO,
    enLaSegunda(18.7, 7.2),
    enLaSegunda(0, 7.2),
  ]),
};

/** Donde el muro empieza a redondearse. */
const OCHAVA = 95;
const ALTO_DEL_REPUBLICANO = 4.7;
const ANTEPECHO = 0.85;
const enElRepublicano = enElSur(FIN_DE_LA_DE_CINCO, OCHAVA);
const REJAS_DEL_REPUBLICANO = enElRepublicano([75.9, 78.4, 80.9, 83.4, 85.9, 90.1, 92.1, 94]);
const PUERTA_DEL_REPUBLICANO = enElRepublicano([88.1]);
const LARGO_POR_LA_CARRERA_9 = 18.1;
const YESO = 0xfaf9f5;

/** Ventana con su arco de yeso, la repisa y el recuadro de abajo. */
const ventanasRepublicanas = (en: readonly number[]): readonly Detalle[] => [
  ...deHierro(en, { base: 1.35, alto: 2.35, ancho: 1.05, barriga: 0 }),
  relieve(en, 1.35, 1.16, 0.1, 0.12, YESO),
  {
    tipo: 'relieve',
    en,
    ancho: 1.15,
    base: 0.5,
    alto: 0.55,
    vuelo: 0.03,
    borde: 0.05,
    color: YESO,
  },
];

/** Las pilastras delgadas entre ventana y ventana. */
const pilastras = (en: readonly number[]): readonly Detalle[] => [
  relieve(en, 0.3, 0.4, ALTO_DEL_REPUBLICANO - 0.75, 0.05, YESO),
  relieve(en, 0.38, 3.75, 0.5, 0.1, YESO),
];

/** El trenzado del antepecho, en eslabones. Sus curvas de verdad no caben a este tamaño. */
const trenzado = (largo: number): Detalle => {
  const PASO = 0.75;
  const cuantos = Math.floor((largo - 0.8) / PASO);
  return plano(
    desdeLaIzquierda(
      cuantos * PASO,
      Array.from({ length: cuantos }, (_, i) => (i + 0.5) * PASO),
    ),
    ALTO_DEL_REPUBLICANO + 0.4,
    0.02,
    [
      [-0.36, 0],
      [0, 0.22],
      [0.36, 0],
      [0, -0.22],
    ],
    0xd9d5ca,
  );
};

const molduras: readonly Detalle[] = [
  { tipo: 'relieve', base: 4.25, alto: 0.12, vuelo: 0.14, color: YESO },
  { tipo: 'relieve', base: ALTO_DEL_REPUBLICANO - 0.12, alto: 0.2, vuelo: 0.26, color: YESO },
  { tipo: 'relieve', base: 5.4, alto: 0.15, vuelo: 0.1, color: YESO },
];

const frentesDelRepublicano = casona(ALTO_DEL_REPUBLICANO, COLORES, {
  norte: [
    ...ventanasRepublicanas(REJAS_DEL_REPUBLICANO),
    enArco(PUERTA_DEL_REPUBLICANO, 1.35, 3.3),
    ...pilastras(enElRepublicano([77.2, 82.2, 87.1, 91.1])),
    faroles(enElRepublicano([77.1, 89.1]), 2.5, 0.8),
    trenzado(OCHAVA - FIN_DE_LA_DE_CINCO),
    ...molduras,
  ],
  // Las cuatro ventanas, el farol y la puerta angosta se ven en la serie de `carrera-9-calle-3.ts`.
  occidente: [
    ...ventanasRepublicanas([-6.3, -2.1, 2.1, 6.3]),
    ...pilastras([-4.2, 0, 4.2]),
    faroles([0.8], 2.5, 0.8),
    puertas([8.3], 0.9, 0x2b2522),
    trenzado(LARGO_POR_LA_CARRERA_9),
    ...molduras,
  ],
}).fachada;

const republicano: Receta = {
  altura: ALTO_DEL_REPUBLICANO,
  fachada: {
    ...frentesDelRepublicano,
    frentes: [
      ...frentesDelRepublicano.frentes,
      { mira: 'norte', muro: 0, pisos: [], detalles: molduras },
    ],
    antepecho: ANTEPECHO,
    cuerpos: [casaDeCincoBalcones],
  },
  // En el mapa su frente queda 2,7 m más adentro que el de la vecina. En las fotos van en una sola línea, y la
  // esquina es redonda: aquí es un chaflán, que sí puede llevar la cornisa.
  contorno: [
    enLaSegunda(FIN_DE_LA_DE_CINCO - OCHAVA, 0),
    LINDERO,
    [-76.607677, 2.4436085],
    [-76.6079291, 2.4437056],
    [-76.6079321, 2.4436976],
    [-76.6080257, 2.4437336],
    enLaSegunda(FIN_DE_LA_DE_CINCO - 96.55, 1.65),
  ],
};

// --- Acera norte: el costado del edificio de los arcos, que está en `carrera-8-calle-3.ts` ---

const FIN_DE_LOS_ARCOS = 20.2;
const DONDE_BAJAN_LOS_ARCOS = 14.3;
const enElCostado = enElNorte(6.7, DONDE_BAJAN_LOS_ARCOS);
const enElAla = enElNorte(DONDE_BAJAN_LOS_ARCOS, FIN_DE_LOS_ARCOS);
const CREMA = 0xf0ead9;
const OSCURO = 0x5b5954;
const GRIS = 0x6d6c68;

const altasCon = (en: readonly number[], base: number): Detalle =>
  conMarco(en, { ancho: 0.95, base, alto: 1.6, marco: 0.1, piedra: 0xf3eee0 });

/** Un arco en la esquina, una ventana y dos hileras arriba. */
export const costadoDeLosArcos: readonly Detalle[] = [
  altasCon(enElCostado([8.2, 11.4]), 4.9),
  altasCon(enElCostado([8.2, 11.4]), 7.6),
  enArco(enElCostado([8.6]), 1.6, 2.7),
  ventanas(enElCostado([11.8]), 0.9, 2.1, 0.9),
  relieve([0], 7.5, 3.65, 0.5, 0.45, GRIS),
];

/** El ala baja, de dos pisos y con su propio tejado. El fondo es estimado. */
export const alaDeLosArcos: Cuerpo = {
  ...casona(
    6.6,
    { ...COLORES, muro: 0xe9e2cd },
    {
      sur: [
        altasCon(enElAla([16.7]), 4.5),
        ventanas(enElAla([14.9, 17.9]), 0.95, 2.1, 0.9, 0x4a463f),
        relieve(enElAla([14.9, 17.9]), 1.1, 0.82, 0.1, 0.08, CREMA),
        relieve([0], 5.8, 0, 0.8, 0.04, OSCURO),
        canal(5.9, 6.6),
      ],
    },
  ).fachada,
  altura: 6.6,
  contorno: asomar([
    [-76.607302, 2.4437053],
    [-76.6072248, 2.4439064],
    [-76.607175, 2.443888],
    [-76.6072525, 2.4436863],
  ]),
};

// --- Acera norte: cuatro casas de un piso ---

const LADRILLO_CLARO = 0xc9b2a0;
const POSTIGO = 0x3b2a22;

const ALTO_1 = 4.6;
const enLa1 = enElNorte(FIN_DE_LOS_ARCOS, 32.6);
const casaDeLaPuertaDeMadera: Receta = casona(ALTO_1, COLORES, {
  sur: [
    zocalo(LADRILLO_CLARO, 0.85),
    puertas(enLa1([21.7]), 1.2, 0x2b2927),
    ...deBarriga(enLa1([23.9, 29.4]), { madera: POSTIGO }),
    puertas(enLa1([27.2]), 1.3, 0x5a3220),
    faroles(enLa1([22.7]), 2.6, 0.8),
    canal(12.4, ALTO_1),
    desagues(enLa1([20.8, 31.8]), ALTO_1),
  ],
});

const ALTO_2 = 4;
const enLa2 = enElNorte(32.6, 48.4);
const casaDeLosLocales: Receta = casona(ALTO_2, COLORES, {
  sur: [
    puertas(enLa2([33.7, 40.3]), 1, 0x2b2927),
    ventanas(enLa2([35.4, 42.9]), 0, 2.6, 1.7, 0x3a332d),
    ...deBarriga(enLa2([37.5, 45.7]), { alto: 2.1, madera: 0x2c2420 }),
    faroles(enLa2([44.2]), 2.3, 0.7),
    canal(15.8, ALTO_2),
    desagues(enLa2([39, 47.6]), ALTO_2),
  ],
});

const ALTO_3 = 4.6;
const enLa3 = enElNorte(48.4, 62.1);
const PIEDRA_VIEJA = 0x8f8270;
const [PORTADA = 0] = enLa3([56.6]);

/** Dos pilastras de piedra, entablamento y un frontón en punta con roleos a los lados. */
const portadaDeFronton: readonly Detalle[] = [
  { tipo: 'vano', en: [PORTADA], ancho: 1.5, base: 0, alto: 2.7, fondo: 0.4, color: 0x2b2522 },
  relieve([PORTADA - 0.98, PORTADA + 0.98], 0.44, 0, 2.5, 0.16, PIEDRA_VIEJA),
  // La faja de ladrillo que se ve en las dos pilastras.
  relieve([PORTADA - 0.98, PORTADA + 0.98], 0.45, 1.6, 0.42, 0.165, 0x8c6d5c),
  relieve([PORTADA - 0.98, PORTADA + 0.98], 0.58, 2.5, 0.2, 0.26, PIEDRA_VIEJA),
  relieve([PORTADA - 0.98, PORTADA + 0.98], 0.32, 2.7, 0.45, 0.12, 0xb7a08a),
  relieve([PORTADA], 2.7, 3.15, 0.18, 0.32, PIEDRA_VIEJA),
  {
    tipo: 'silueta',
    en: [PORTADA],
    base: 3.33,
    puntos: [
      [-0.85, 0],
      [0, 0.95],
      [0.85, 0],
    ],
    vuelo: 0.16,
    fondo: 0,
    color: PIEDRA_VIEJA,
  },
  plano(
    [PORTADA],
    3.4,
    0.17,
    [
      [-0.6, 0],
      [0, 0.67],
      [0.6, 0],
    ],
    BLANCO,
  ),
  relieve([PORTADA], 0.22, 3.4, 0.42, 0.19, 0x7c6c5a),
  {
    tipo: 'silueta',
    en: [PORTADA - 1.12, PORTADA + 1.12],
    base: 3.33,
    puntos: [
      [-0.16, 0],
      [-0.1, 0.3],
      [-0.14, 0.5],
      [0.02, 0.68],
      [0.12, 0.46],
      [0.16, 0],
    ],
    vuelo: 0.14,
    fondo: 0,
    color: PIEDRA_VIEJA,
  },
];

const casaDelFronton: Receta = casona(ALTO_3, COLORES, {
  sur: [
    ...portadaDeFronton,
    puertas(enLa3([49.4]), 0.95, 0x4c382c),
    ...deHierro(enLa3([53, 60.4]), { base: 1.05, alto: 2.2 }),
    relieve(enLa3([53, 60.4]), 1.3, 0.72, 0.06, 0.06),
    canal(13.7, ALTO_3),
    desagues(enLa3([51.2, 58.6]), ALTO_3),
  ],
});

const enLa4 = enElNorte(62.1, 77.4);
const MARCO_DE_PIEDRA = 0x77716a;
const PORTON = enLa4([71.8]);
const casaDelPorton: Receta = casona(ALTO_3, COLORES, {
  sur: [
    zocalo(OSCURO, 0.8),
    puertas(enLa4([63.7, 67.5]), 1, 0x3a2620),
    puertas(enLa4([76.4]), 1.1, 0x5a2f22),
    ...deBarriga(enLa4([65.5, 69.3, 74.5]), { base: 1.05, alto: 2, ancho: 1.1, madera: 0x54382b }),
    conMarco(PORTON, {
      ancho: 2.3,
      base: 0,
      alto: 2.85,
      marco: 0.3,
      piedra: MARCO_DE_PIEDRA,
      hoja: 0x4a2a20,
    }),
    relieve(PORTON, 3.2, 3.15, 0.14, 0.24, MARCO_DE_PIEDRA),
    faroles(enLa4([65.4]), 3.3, 0.65),
    canal(15.3, ALTO_3),
    desagues(enLa4([64.6, 75.4]), ALTO_3),
  ],
  // La culata de ladrillo claro que asoma sobre el lote. Su muro no tiene ventanas.
  occidente: [relieve([0], 11, 0, ALTO_3 - 0.3, 0.02, 0xd8c79d)],
});

const LARGO_DEL_LOTE = 20.2;
const enElLote = enElNorte(77.4, 77.4 + LARGO_DEL_LOTE);
const ENTRADA = enElLote([85.6]);
/** El muro de un parqueadero, con su portón de tablas blancas y la franja pintada de amarillo y negro. */
const muroDelLote: Receta = {
  altura: 2.7,
  fachada: {
    techo: 'plano',
    colores: { muro: 0xe9e7e2, techo: 0xb9b5ac },
    ciegos: ['norte', 'oriente', 'occidente'],
    frentes: [
      {
        mira: 'sur',
        pisos: [],
        detalles: [
          relieve(ENTRADA, 2.8, 0, 2.35, 0.03, 0xd9d8d4),
          relieve(ENTRADA, 2.8, 0, 0.8, 0.04, 0xc99b2c),
          relieve(
            [-0.95, 0, 0.95].map((lado) => (ENTRADA[0] ?? 0) + lado),
            0.42,
            0,
            0.8,
            0.05,
            0x2a2a2a,
          ),
          relieve(
            [-1.55, 1.55].map((lado) => (ENTRADA[0] ?? 0) + lado),
            0.35,
            0,
            2.69,
            0.08,
            0xf0eee9,
          ),
        ],
      },
    ],
  },
};

export const calle3Carrera8: Readonly<Record<string, Receta>> = {
  'conjunto-9900482': republicano,
  'edificio-745996528': casaDeLaPuertaDeMadera,
  'conjunto-10302447': casaDeLosLocales,
  'conjunto-10302448': casaDelFronton,
  'edificio-745996532': casaDelPorton,
  'calle-3-lote': muroDelLote,
};
