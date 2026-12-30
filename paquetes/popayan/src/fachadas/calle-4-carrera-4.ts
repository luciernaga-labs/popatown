import type { Coordenada, Cuerpo, Detalle } from '@popatown/core';
import { enElPalacio, FONDO, lote, OCCIDENTE } from '../suelo/palacio-nacional.ts';
import { bajantes, faroles, materas } from './adornos.ts';
import {
  barandas,
  casona,
  desdeLaIzquierda,
  parejos,
  peldanos,
  puertas,
  rejas,
  ventanas,
} from './casona.ts';
import { HIERRO } from './colores.ts';
import {
  asomar,
  balconesConMarco,
  canal,
  conMarco,
  portadaDeArco,
  relieve,
  sobreLaCalle,
} from './piezas.ts';
import type { Receta } from './receta.ts';

// Calle 4, de la carrera 4 a la 3. Los puestos se calcularon por perspectiva sobre fotos de Wikimedia Commons
// de DavidSMSilva (el Carmen, 2023; la Casa Rosada, 28-05-2022) y de Mapillary (augusto_ibarra, 07-10-2016;
// kaxtillo, 11-07-2015), con ±1,5 m. De la carrera 3 no hay fotos: lo que mira hacia ella es estimado.

// --- El Carmen: el antiguo monasterio y la iglesia, en un solo contorno ---

const LADRILLO = 0x8a5647;
const LADRILLO_ROSADO = 0xc48a72;
const VERDE_OSCURO = 0x1d2a28;
const GRIS = 0xa9a59c;
const BLANCO = 0xf4f2ec;

const enElCarmen = sobreLaCalle([-76.6038896, 2.44166], [-76.6030983, 2.4414022]);
const LARGO_DEL_CARMEN = 92.5;
/** Metros desde la carrera 4 donde termina el monasterio y empieza la iglesia. */
const IGLESIA_DESDE = 59.5;
const FONDO_DE_LA_NAVE = 12;
const ALTO_DEL_MONASTERIO = 7.6;
const ALTO_DE_LA_IGLESIA = 10.8;

const enElMonasterio = (puestos: readonly number[]) => desdeLaIzquierda(IGLESIA_DESDE, puestos);
// Se ven las seis últimas, cada 3,44 m, y la de la esquina. Las del medio siguen el mismo ritmo.
const VENTANAS_DEL_MONASTERIO = enElMonasterio(
  Array.from({ length: 15 }, (_, i) => 5.24 + i * 3.44),
);

/** Ventana alta con marco de ladrillo dentado: unas hiladas salen más que otras. */
const deLadrilloDentado = (en: readonly number[]): readonly Detalle[] => [
  conMarco(en, {
    ancho: 1.05,
    base: 0.95,
    alto: 2.1,
    marco: 0.2,
    piedra: LADRILLO,
    hoja: 0x33211b,
  }),
  ...[1.2, 1.75, 2.3, 2.85].map((base) =>
    relieve(
      en.flatMap((eje) => [eje - 0.77, eje + 0.77]),
      0.1,
      base,
      0.26,
      0.05,
      LADRILLO,
    ),
  ),
];

/** Ventana de arco rebajado, con una baranda ciega de balaustres debajo. */
const deBalaustresCiegos = (en: readonly number[]): readonly Detalle[] => [
  {
    tipo: 'vano',
    en,
    ancho: 0.9,
    base: 5.1,
    alto: 1.75,
    forma: 'rebajado',
    fondo: 0.3,
    marco: { ancho: 0.12, color: BLANCO },
  },
  relieve(en, 1.2, 4.98, 0.12, 0.12, BLANCO),
  relieve(en, 1.05, 4.36, 0.1, 0.09, BLANCO),
  relieve(
    en.flatMap((eje) => [-0.42, -0.14, 0.14, 0.42].map((paso) => eje + paso)),
    0.12,
    4.46,
    0.52,
    0.07,
    BLANCO,
  ),
];

const PUERTA_DEL_MONASTERIO = enElMonasterio([57.1]);
/** Lo que da a la carrera 4: hasta donde empieza el ala del Palacio Nacional. */
const LARGO_POR_LA_CARRERA_4 = 61.2;
const LADO_CARRERA_4 = parejos(LARGO_POR_LA_CARRERA_4, 11);

const enLaIglesia = (puestos: readonly number[]) =>
  desdeLaIzquierda(
    LARGO_DEL_CARMEN - IGLESIA_DESDE,
    puestos.map((puesto) => puesto - IGLESIA_DESDE),
  );
const PORTADAS_DE_LA_IGLESIA = enLaIglesia([71, 78.5]);
const VENTANAS_DE_LA_IGLESIA = enLaIglesia([71, 74.75, 78.5]);
const [CENTRO_DE_LA_IGLESIA = 0] = enLaIglesia([74.75]);

const naveDelCarmen: Cuerpo = {
  ...casona(
    ALTO_DE_LA_IGLESIA,
    { muro: 0xf1eee6, techo: 0x7d5e48, carpinteria: VERDE_OSCURO, piedra: GRIS },
    {
      sur: [
        ...PORTADAS_DE_LA_IGLESIA.flatMap((en) =>
          portadaDeArco(en, {
            ancho: 2.1,
            alto: 3.9,
            marco: 0.3,
            pilastra: 0.45,
            friso: 0.85,
            piedra: LADRILLO_ROSADO,
            hoja: VERDE_OSCURO,
          }),
        ),
        {
          tipo: 'vano',
          en: VENTANAS_DE_LA_IGLESIA,
          ancho: 1.1,
          base: 5.85,
          alto: 1.9,
          forma: 'rebajado',
          fondo: 0.45,
        },
        // La moldura que corre de ventana a ventana y sube sobre cada una.
        relieve(VENTANAS_DE_LA_IGLESIA, 1.6, 7.85, 0.16, 0.12, GRIS),
        relieve(
          [CENTRO_DE_LA_IGLESIA - 1.875, CENTRO_DE_LA_IGLESIA + 1.875],
          2.15,
          7.65,
          0.14,
          0.1,
          GRIS,
        ),
        // Lo que queda del friso pintado: una franja ocre con recuadros claros.
        relieve([CENTRO_DE_LA_IGLESIA], 5, 8.9, 0.65, 0.02, 0xc99a4e),
        relieve(
          [CENTRO_DE_LA_IGLESIA - 1.8, CENTRO_DE_LA_IGLESIA + 1.8],
          1.1,
          9.02,
          0.41,
          0.03,
          0xe9e2d2,
        ),
        // La moldura de dentículos, bajo el alero.
        { tipo: 'relieve', base: 10.15, alto: 0.2, vuelo: 0.16, color: 0x6f6152 },
        faroles(
          PORTADAS_DE_LA_IGLESIA.flatMap((en) => [en - 2.2, en + 2.2]),
          2.9,
          0.75,
        ),
        bajantes(enLaIglesia([61.5, 67.2, 82.5, 88.5]), ALTO_DE_LA_IGLESIA, 5.5, HIERRO),
      ],
    },
  ).fachada,
  altura: ALTO_DE_LA_IGLESIA,
  contorno: asomar([
    enElCarmen(IGLESIA_DESDE, 0),
    [-76.6030983, 2.4414022],
    enElCarmen(92.56, -FONDO_DE_LA_NAVE),
    enElCarmen(IGLESIA_DESDE, -FONDO_DE_LA_NAVE),
  ]),
};

const COLORES_DEL_HASTIAL = { muro: BLANCO, techo: LADRILLO, piedra: LADRILLO } as const;
/** Un pedazo del muro angosto que cierra la nave por el occidente y sostiene la espadaña. */
const pedazoDeHastial = (desde: number, hasta: number): Coordenada[] => [
  enElCarmen(IGLESIA_DESDE, -desde),
  enElCarmen(IGLESIA_DESDE + 0.8, -desde),
  enElCarmen(IGLESIA_DESDE + 0.8, -hasta),
  enElCarmen(IGLESIA_DESDE, -hasta),
];

/** Remate en triángulo de lado a lado, con el filo de ladrillo. */
const remate = (medio: number, base: number, alto: number): readonly Detalle[] => [
  {
    tipo: 'silueta',
    en: [0],
    base,
    puntos: [
      [-medio, 0],
      [0, alto],
      [medio, 0],
    ],
    vuelo: 0,
    fondo: 0.8,
    color: BLANCO,
  },
  {
    tipo: 'silueta',
    en: [0],
    base,
    puntos: [
      [-medio - 0.2, 0],
      [0, alto + 0.2],
      [medio + 0.2, 0],
      [medio - 0.3, 0],
      [0, alto - 0.1],
      [-medio + 0.3, 0],
    ],
    vuelo: 0.15,
    fondo: 0.8,
    color: LADRILLO_ROSADO,
  },
];

const cornisaDeLadrillo = (base: number): Detalle => ({
  tipo: 'relieve',
  base,
  alto: 0.22,
  vuelo: 0.15,
  color: LADRILLO_ROSADO,
});

const arcosDeCampana = (en: readonly number[], base: number, alto: number): Detalle => ({
  tipo: 'vano',
  en,
  ancho: 0.95,
  base,
  alto,
  forma: 'arco',
  abierto: true,
});

const MEDIO_DE_LA_NAVE = FONDO_DE_LA_NAVE / 2;
const CARAS_DEL_HASTIAL = ['occidente', 'oriente'] as const;
/** La espadaña: dos arcos abajo, uno arriba, y ladrillo en los filos. */
const espadana: readonly Cuerpo[] = [
  {
    // Arranca sobre el techo del monasterio: así el core lo toma como un muro a la vista.
    contorno: pedazoDeHastial(0, FONDO_DE_LA_NAVE),
    desde: ALTO_DEL_MONASTERIO - 1,
    altura: ALTO_DE_LA_IGLESIA,
    techo: 'plano',
    colores: COLORES_DEL_HASTIAL,
    frentes: [
      {
        mira: 'occidente',
        pisos: [],
        detalles: [cornisaDeLadrillo(10.4), ...remate(MEDIO_DE_LA_NAVE, ALTO_DE_LA_IGLESIA, 2.2)],
      },
    ],
  },
  {
    contorno: pedazoDeHastial(MEDIO_DE_LA_NAVE - 2.2, MEDIO_DE_LA_NAVE + 2.2),
    desde: 11.6,
    altura: 14.9,
    techo: 'plano',
    colores: COLORES_DEL_HASTIAL,
    frentes: CARAS_DEL_HASTIAL.map((mira) => ({
      mira,
      pisos: [],
      detalles: [arcosDeCampana([-0.9, 0.9], 13.1, 1.3), cornisaDeLadrillo(14.6)],
    })),
  },
  {
    contorno: pedazoDeHastial(MEDIO_DE_LA_NAVE - 1.25, MEDIO_DE_LA_NAVE + 1.25),
    desde: 14.9,
    altura: 16.6,
    techo: 'plano',
    colores: COLORES_DEL_HASTIAL,
    frentes: CARAS_DEL_HASTIAL.map((mira) => ({
      mira,
      pisos: [],
      detalles: [
        arcosDeCampana([0], 15, 1.25),
        cornisaDeLadrillo(16.4),
        ...(mira === 'occidente' ? remate(1.25, 16.6, 0.9) : []),
      ],
    })),
  },
];

const carmen: Receta = {
  // OpenStreetMap le suma el ala y la galería del Palacio Nacional, que dan a la plazoleta.
  contorno: [
    ...lote([
      [0, FONDO],
      [0, 34.5],
    ]),
    [-76.6034354, 2.4420718],
    [-76.6034479, 2.4420336],
    [-76.6029456, 2.44187],
    [-76.6030983, 2.4414022],
    [-76.6038896, 2.44166],
    enElPalacio(OCCIDENTE, FONDO),
  ],
  altura: ALTO_DEL_MONASTERIO,
  fachada: {
    ...casona(
      ALTO_DEL_MONASTERIO,
      { muro: BLANCO, techo: 0x74584a, carpinteria: 0x2b2a28, hierro: HIERRO, piedra: LADRILLO },
      {
        sur: [
          canal(IGLESIA_DESDE, ALTO_DEL_MONASTERIO),
          { tipo: 'relieve', base: 4, alto: 0.22, vuelo: 0.12, color: 0x8b6f62 },
          { tipo: 'relieve', base: 7, alto: 0.2, vuelo: 0.14, color: 0x8b6f62 },
          ...deLadrilloDentado(VENTANAS_DEL_MONASTERIO),
          ...deBalaustresCiegos(VENTANAS_DEL_MONASTERIO),
          // La puerta pequeña junto a la iglesia, con su frontón de ladrillo.
          conMarco(PUERTA_DEL_MONASTERIO, {
            ancho: 1.1,
            base: 0,
            alto: 2.7,
            marco: 0.35,
            piedra: LADRILLO,
            hoja: 0x33211b,
          }),
          relieve(PUERTA_DEL_MONASTERIO, 2.1, 3.05, 0.14, 0.22, LADRILLO),
          {
            tipo: 'silueta',
            en: PUERTA_DEL_MONASTERIO,
            base: 3.19,
            puntos: [
              [-0.95, 0],
              [0, 0.7],
              [0.95, 0],
            ],
            vuelo: 0.14,
            fondo: 0,
            color: LADRILLO,
          },
          faroles(enElMonasterio([10.4, 27.6, 41.4]), 2.6, 0.75),
          bajantes(
            enElMonasterio([7, 20.7, 34.5, 41.4, 48.3, 55.1]),
            ALTO_DEL_MONASTERIO,
            4.3,
            HIERRO,
          ),
        ],
        // Hacia la carrera 4 solo se ve la esquina. El resto repite las ventanas de la calle 4.
        occidente: [
          canal(LARGO_POR_LA_CARRERA_4, ALTO_DEL_MONASTERIO),
          { tipo: 'relieve', base: 4, alto: 0.22, vuelo: 0.12, color: 0x8b6f62 },
          ventanas(LADO_CARRERA_4, 0.95, 2.1, 1.05, 0x33211b),
          ventanas(LADO_CARRERA_4, 5.1, 1.75, 0.9),
        ],
      },
    ).fachada,
    cuerpos: [naveDelCarmen, ...espadana],
  },
};

// --- Casa Rosada de Posgrados, en la esquina de la carrera 4 ---

const PIEDRA_OCRE = 0x84745f;
const LARGO_DE_LA_ROSADA = 45.8;
/** Los puestos se midieron sobre el contorno del mapa, que se metía 3,3 m en la carrera 4. */
const RECORTE = LARGO_DE_LA_ROSADA / 48.9;
const ALTO_DE_LA_ROSADA = 8.5;
const PISO_DE_LA_ROSADA = 4.55;
/** Desde la carrera 4, que queda a la derecha de quien mira. */
const enLaRosada = (puestos: readonly number[]) =>
  puestos.map((puesto) => (24.6 - puesto) * RECORTE);
const BALCONES_ROSADA = enLaRosada([4.2, 7.9, 11.6, 22.2, 27.9, 32.9, 44.3]);
const SOBRE_PORTADA = enLaRosada([17.5, 39.6]);
const PORTADAS_ROSADA = enLaRosada([7.9, 17.5, 39.6]);

/** Balcón de marco y repisa de piedra, con una cornisa suelta encima. */
const balconesDePiedra = (en: readonly number[], ancho = 1.6): readonly Detalle[] => [
  ...balconesConMarco(en, {
    piso: PISO_DE_LA_ROSADA,
    ancho,
    barrotes: Math.round(ancho * 4.5),
    marco: 0.22,
    piedra: PIEDRA_OCRE,
  }),
  relieve(en, ancho - 0.2, PISO_DE_LA_ROSADA - 0.42, 0.24, 0.3, PIEDRA_OCRE),
  relieve(en, 1.75, 7.35, 0.12, 0.14, PIEDRA_OCRE),
  relieve(en, 1.95, 7.47, 0.13, 0.26, PIEDRA_OCRE),
];

const LARGO_CARRERA_4 = 47.74;
/** Desde la esquina de la calle 4, que queda a la izquierda. */
const haciaElSur = (puestos: readonly number[]) => desdeLaIzquierda(LARGO_CARRERA_4, puestos);
// Los siete se ven en las fotos de Mapillary de la carrera (augusto_ibarra, 02-10-2016), con ±1 m.
const BALCONES_CARRERA_4 = haciaElSur([4, 9.3, 15.4, 22.7, 30, 36.6, 42.7]);
const REJAS_CARRERA_4 = haciaElSur([9.6, 17.8, 26.2, 32.9, 39.8, 45.8]);

const casaRosada: Receta = {
  contorno: [
    // El muro de la carrera 4 va 3,3 m más adentro que en el mapa, que ahí deja una calle de 3,7 m.
    [-76.6040691, 2.4411796],
    [-76.6039281, 2.4415849],
    [-76.6035367, 2.4414572],
    [-76.6035968, 2.4412796],
    [-76.6035416, 2.441261],
    [-76.6035715, 2.4411726],
    [-76.6036293, 2.4411921],
    [-76.603741, 2.4412298],
    [-76.6037896, 2.4410859],
    [-76.6038196, 2.441096],
    [-76.6038587, 2.4411092],
    [-76.6040079, 2.4411595],
  ],
  ...casona(
    ALTO_DE_LA_ROSADA,
    { muro: BLANCO, techo: 0x6f5344, carpinteria: 0x2a2421, hierro: HIERRO, piedra: PIEDRA_OCRE },
    {
      norte: [
        canal(LARGO_DE_LA_ROSADA + 1.8, ALTO_DE_LA_ROSADA),
        { tipo: 'relieve', base: 4.3, alto: 0.2, vuelo: 0.1, color: PIEDRA_OCRE },
        { tipo: 'relieve', base: 8, alto: 0.24, vuelo: 0.2, color: PIEDRA_OCRE },
        ...balconesDePiedra(BALCONES_ROSADA),
        ...balconesDePiedra(SOBRE_PORTADA, 2.6),
        // Sobre dos de las portadas, la piedra sigue hasta el alero.
        relieve(
          SOBRE_PORTADA.flatMap((en) => [en - 0.95, en + 0.95]),
          0.3,
          PISO_DE_LA_ROSADA,
          3.45,
          0.14,
          PIEDRA_OCRE,
        ),
        ...PORTADAS_ROSADA.flatMap((en) =>
          portadaDeArco(en, {
            ancho: 1.7,
            alto: 3.05,
            marco: 0.25,
            pilastra: 0.45,
            friso: 0.4,
            piedra: 0x8c7259,
            hoja: 0x33231c,
          }),
        ),
        ventanas(enLaRosada([4.1, 11.9]), 1, 2.1, 1.1),
        rejas(enLaRosada([4.1, 11.9]), 1, 2.1, 1.1),
        puertas(enLaRosada([23.3, 28.8, 34])),
        faroles(enLaRosada([6, 26, 36.6]), 2.7, 0.7),
        bajantes(enLaRosada([5.9, 14.5, 19.8, 29.9, 37.3]), ALTO_DE_LA_ROSADA, 4.6, HIERRO),
      ],
      occidente: [
        canal(LARGO_CARRERA_4 + 1.8, ALTO_DE_LA_ROSADA),
        { tipo: 'relieve', base: 4.3, alto: 0.2, vuelo: 0.1, color: PIEDRA_OCRE },
        { tipo: 'relieve', base: 8, alto: 0.24, vuelo: 0.2, color: PIEDRA_OCRE },
        ...balconesDePiedra(BALCONES_CARRERA_4),
        // La de la esquina es más grande y tiene dintel negro.
        ventanas(haciaElSur([4.1]), 0.75, 2.6, 1.3),
        rejas(haciaElSur([4.1]), 0.75, 2.6, 1.3),
        relieve(haciaElSur([4.1]), 1.6, 3.35, 0.14, 0.2, 0x2a2421),
        ventanas(REJAS_CARRERA_4, 1.15, 1.75, 0.95),
        { ...barandas(REJAS_CARRERA_4, 1.05, 1.1, 1.85, 0.12), cantidad: 5 },
        // La cresta de hierro de cada reja.
        relieve(REJAS_CARRERA_4, 0.65, 2.97, 0.14, 0.1, HIERRO),
        puertas(haciaElSur([14, 21.6, 29.4, 36.2, 42.9]), 1.05, 0x2c211d),
        faroles(haciaElSur([20.5, 38.3]), 2.7, 0.75),
        bajantes(haciaElSur([17.6, 25.2, 32.4, 39.4, 45.2]), ALTO_DE_LA_ROSADA, 4.6, HIERRO),
        // Sillares a la vista en la esquina.
        ...(
          [
            [0.55, 0, 0.75],
            [0.4, 0.75, 0.65],
            [0.6, 1.4, 0.7],
          ] as const
        ).map(([ancho, base, alto]) =>
          relieve([(ancho - LARGO_CARRERA_4) / 2], ancho, base, alto, 0.05, PIEDRA_OCRE),
        ),
      ],
    },
  ),
};

// --- La casa baja y la del café, junto a la carrera 3 ---

// En el mapa la casa del café se adelanta 1,5 m a la baja y deja un diente. Aquí las dos van sobre la misma
// línea, a 9,3 m del Carmen, y la Casa Rosada también.
const PUNTA_OCCIDENTAL: Coordenada = [-76.6034601, 2.4414322];
const PUNTA_ORIENTAL: Coordenada = [-76.6032597, 2.4413669];
const enLasDos = sobreLaCalle(PUNTA_OCCIDENTAL, PUNTA_ORIENTAL);
const DURAZNO = 0xdcb48e;
const LARGO_DE_LA_CASA_BAJA = 12;
const ALTO_DE_LA_CASA_BAJA = 4.3;
/** La carrera 4 queda a la derecha de quien mira, y los puestos se cuentan desde allí. */
const enLaCasaBaja = (puestos: readonly number[]) =>
  puestos.map((puesto) => LARGO_DE_LA_CASA_BAJA / 2 - puesto);
const LARGO_DEL_CAFE = 11.4;
const ALTO_DEL_CAFE = 7.7;
const enElCafe = (puestos: readonly number[]) =>
  puestos.map((puesto) => LARGO_DEL_CAFE / 2 - puesto);
// Solo se ve el balcón vecino a la casa baja. Los otros dos son estimados.
const BALCONES_DEL_CAFE = enElCafe([2.1, 5.7, 9.3]);

const casaDelCafe: Cuerpo = {
  ...casona(
    ALTO_DEL_CAFE,
    { muro: BLANCO, techo: 0x7a5a48, carpinteria: 0x3d1f1b, hierro: 0x3a2524, piedra: DURAZNO },
    {
      norte: [
        canal(LARGO_DEL_CAFE, ALTO_DEL_CAFE),
        { tipo: 'relieve', base: 3.65, alto: 0.32, vuelo: 0.1, color: DURAZNO },
        ...balconesConMarco(BALCONES_DEL_CAFE, {
          piso: 4.1,
          ancho: 1.9,
          barrotes: 9,
          marco: 0.2,
          piedra: DURAZNO,
        }),
        materas(
          BALCONES_DEL_CAFE.flatMap((en) => [en - 0.6, en + 0.6]),
          5.1,
          0xc23a4a,
        ),
        conMarco(BALCONES_DEL_CAFE, {
          ancho: 1.3,
          base: 0,
          alto: 2.7,
          marco: 0.24,
          piedra: DURAZNO,
          hoja: 0x241a17,
        }),
      ],
    },
  ).fachada,
  altura: ALTO_DEL_CAFE,
  contorno: asomar([
    enLasDos(12, 0),
    PUNTA_ORIENTAL,
    [-76.6032636, 2.4413555],
    enLasDos(23.25, 18),
    enLasDos(12, 18),
  ]),
};

const casaBaja: Receta = {
  contorno: [
    PUNTA_OCCIDENTAL,
    PUNTA_ORIENTAL,
    [-76.6032636, 2.4413555],
    [-76.6033512, 2.4410963],
    [-76.6034169, 2.4411185],
    [-76.603428, 2.4410858],
    [-76.6034567, 2.4410955],
    [-76.6034908, 2.4409946],
    [-76.603514, 2.4410024],
    [-76.6034661, 2.4411442],
    [-76.6035257, 2.4411643],
    [-76.6035421, 2.4411157],
    [-76.6036435, 2.44115],
    [-76.6036293, 2.4411921],
    [-76.6035715, 2.4411726],
    [-76.6035416, 2.441261],
    [-76.6034981, 2.4412463],
    [-76.6034859, 2.4412823],
    [-76.6034465, 2.441269],
    [-76.6034309, 2.4413152],
    [-76.6034926, 2.441336],
  ],
  altura: ALTO_DE_LA_CASA_BAJA,
  fachada: {
    ...casona(
      ALTO_DE_LA_CASA_BAJA,
      { muro: 0xf0ece4, techo: 0x7d6250, carpinteria: 0x201d1c, hierro: 0x201d1c },
      {
        norte: [
          canal(LARGO_DE_LA_CASA_BAJA, ALTO_DE_LA_CASA_BAJA),
          puertas(enLaCasaBaja([10]), 1.3),
          peldanos(enLaCasaBaja([10])),
          // La segunda ventana es estimada.
          ventanas(enLaCasaBaja([6.6, 2.6]), 1.45, 2, 1.35),
          rejas(enLaCasaBaja([6.6, 2.6]), 1.45, 2, 1.35),
          relieve(enLaCasaBaja([6.6, 2.6]), 1.6, 3.46, 0.09, 0.16, 0x201d1c),
          bajantes(enLaCasaBaja([8.4]), ALTO_DE_LA_CASA_BAJA, 3.2, HIERRO),
        ],
      },
    ).fachada,
    cuerpos: [casaDelCafe],
  },
};

export const calle4Carrera4: Readonly<Record<string, Receta>> = {
  'conjunto-10302741': carmen,
  'conjunto-10303018': casaRosada,
  'conjunto-10303017': casaBaja,
};
