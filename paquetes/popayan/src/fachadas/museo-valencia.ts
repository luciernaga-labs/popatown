import type { Coordenada, Detalle, Pieza } from '@popatown/core';
import { bajantes, desagues, faroles } from './adornos.ts';
import { alNorte, barandas, casona, portada, puertas, ventanasDeReja } from './casona.ts';
import { HIERRO, TEJA } from './colores.ts';
import { balconesConMarco, canal, MADERA, relieve } from './piezas.ts';
import type { Receta } from './receta.ts';

// Museo Guillermo Valencia y la casa que comparte su contorno por la calle 3. Los puestos se calcularon por
// perspectiva: el frente de la plazoleta, con fotos de Mapillary (alejo1595, 08-08-2016) y Aliman5040
// (27-01-2014), ±1 m; el de la calle 3, con otras de alejo1595 (08 y 12-08-2016), ±2 m. Las alturas tienen ±10 %.
// Las galerías de atrás se contaron en dos fotos de Aliman5040 del mismo día: siete arcos no caben en el cuadro
// y salen de repetir el paso de los que sí se ven, que cuadra con el muro del mapa.

/**
 * El de OpenStreetMap, con la esquina de la calle 3 en punta: en las fotos no es redonda. Tampoco va la tira
 * angosta que el mapa le agrega al norte: en las fotos el ala termina en el corredor.
 */
const CONTORNO: readonly Coordenada[] = [
  [-76.6047234, 2.4435331],
  [-76.6047749, 2.4433854],
  [-76.6048077, 2.443397],
  [-76.6048246, 2.4433491],
  [-76.6047917, 2.4433374],
  [-76.6048183, 2.4432609],
  [-76.6048668, 2.4432781],
  [-76.6049276, 2.4431065],
  [-76.6048782, 2.4430891],
  [-76.6049274, 2.442948],
  [-76.6053171, 2.4430869],
  [-76.6051911, 2.4434405],
  [-76.6049745, 2.4433639],
  [-76.6049183, 2.4435227],
  [-76.6048409, 2.4434953],
  [-76.6048159, 2.4435658],
];

const ALTO = 9;
const PISO = 4.7;
const CREMA = 0xd9cdb0;
const OCRE = 0xc08c33;
const PIEDRA_CLARA = 0xb9ad98;
const PUERTA_ROJIZA = 0x5a2b20;
const CASETON = 0x7a3e2d;

/** Lo que el marco crema se ensancha arriba. */
const oreja = (en: readonly number[], piedra: number) =>
  relieve(en, 1.76, PISO + 2.36, 0.28, 0.12, piedra);

/** Las volutas de hierro que coronan una reja: dos ces acostadas y una punta en medio. */
const copetes = (en: readonly number[], base: number): Detalle => {
  const voluta = (lado: 1 | -1): Pieza => ({
    forma: 'lamina',
    filas: [0.17, 0.13].map((radio) =>
      [0, 1, 2, 3, 4].map((i) => {
        const angulo = (i / 4) * Math.PI;
        return [lado * 0.24 + Math.cos(angulo) * radio * 1.3, Math.sin(angulo) * radio, 0] as const;
      }),
    ),
    color: HIERRO,
  });
  return {
    tipo: 'adorno',
    en,
    base,
    separacion: 0.03,
    piezas: [
      voluta(-1),
      voluta(1),
      {
        forma: 'lamina',
        filas: [
          [
            [-0.05, 0.12, 0],
            [0.05, 0.12, 0],
          ],
          [
            [0, 0.36, 0],
            [0, 0.36, 0],
          ],
        ],
        color: HIERRO,
      },
    ],
  };
};

/** Los balcones, su repisa corrida y las rejas de abajo. */
const dosPisos = (
  altos: readonly number[],
  bajos: readonly number[],
  piedra: number,
): readonly Detalle[] => [
  ...balconesConMarco(altos, { piso: PISO, ancho: 1.75, barrotes: 6, marco: 0.22, piedra }),
  oreja(altos, piedra),
  relieve(altos, 1.95, PISO - 0.2, 0.2, 0.45, piedra),
  relieve(altos, 1.7, PISO - 0.38, 0.18, 0.24, piedra),
  ...ventanasDeReja(bajos, 1.1, undefined, 1.1, 2.3),
  copetes(bajos, 3.4),
];

// --- La portada ---

/** Los casetones de una hoja: `ancho` y `alto` son los de cada uno, y `en` va desde el centro de la puerta. */
const casetones = (
  en: readonly number[],
  bases: readonly number[],
  ancho: number,
  alto: number,
): readonly Detalle[] => bases.map((base) => relieve(en, ancho, base, alto, 0.05, CASETON));

/** La puerta se conoce por una foto de frente (Aliman5040, 27-01-2014): de ahí salen el orden y las proporciones. */
function portadaDelMuseo(en: number): readonly Detalle[] {
  const [UMBRAL, DINTEL, CORNISA] = [0.3, 3.35, 4];
  const aLosLados = [en - 1.3, en + 1.3];
  const piedra = (
    puestos: readonly number[],
    ancho: number,
    [base, tope]: readonly [number, number],
    vuelo: number,
  ) => relieve(puestos, ancho, base, tope - base, vuelo, PIEDRA_CLARA);
  return [
    {
      tipo: 'vano',
      en: [en],
      ancho: 1.8,
      base: UMBRAL,
      alto: DINTEL - UMBRAL,
      fondo: 0.35,
      marco: { ancho: 0.2, color: PIEDRA_CLARA },
      color: PUERTA_ROJIZA,
      dentro: [
        ...casetones([-0.66, -0.24, 0.24, 0.66], [0.36, 1.2, 2.04, 2.98], 0.34, 0.24),
        ...casetones([-0.77, -0.17, 0.17, 0.77], [0.68, 0.95, 1.52, 1.79, 2.36, 2.66], 0.18, 0.2),
        ...[0.68, 1.52, 2.36].flatMap((base) => casetones([-0.47, 0.47], [base], 0.17, 0.47)),
        relieve([0], 0.03, UMBRAL, DINTEL - UMBRAL, 0.02, 0x2c130d),
        // Los dos llamadores.
        relieve([-0.17, 0.17], 0.09, 1.42, 0.42, 0.09, 0x8f7a45),
      ],
    },
    piedra(aLosLados, 0.86, [0, CORNISA], 0.1),
    piedra(aLosLados, 0.68, [0, 0.62], 0.27),
    piedra(aLosLados, 0.5, [0.62, CORNISA], 0.2),
    piedra(aLosLados, 0.64, [3.02, 3.24], 0.28),
    piedra([en], 2.2, [DINTEL, CORNISA], 0.12),
    // Las juntas de las dovelas.
    relieve(
      [-0.82, -0.56, -0.3, 0.3, 0.56, 0.82].map((lado) => en + lado),
      0.025,
      DINTEL,
      CORNISA - DINTEL,
      0.125,
      0x8d8476,
    ),
    // La cornisa sale más sobre cada pilastra.
    piedra([en], 2, [CORNISA, CORNISA + 0.27], 0.3),
    piedra(aLosLados, 0.72, [CORNISA - 0.1, CORNISA + 0.08], 0.32),
    piedra(aLosLados, 0.92, [CORNISA + 0.08, CORNISA + 0.27], 0.42),
    {
      tipo: 'silueta',
      en: [en],
      base: DINTEL + 0.08,
      puntos: Array.from({ length: 10 }, (_, i) => {
        const angulo = Math.PI - (i / 10) * Math.PI * 2;
        return [Math.cos(angulo) * 0.17, 0.27 + Math.sin(angulo) * 0.27] as const;
      }),
      vuelo: 0.2,
      fondo: 0,
      color: 0xe4ddcd,
    },
    // Dos escalones gastados.
    relieve([en], 1.8, 0, UMBRAL, 0.15, PIEDRA_CLARA),
    relieve([en], 2.05, 0, 0.15, 0.4, 0x8b857c),
  ];
}

// --- Plazoleta, en metros al norte desde la calle 3 ---

const LARGO_DE_LA_PLAZOLETA = 41.7;
/** El muro mira al occidente: el norte queda a la izquierda. */
const enLaPlazoleta = (puestos: readonly number[]) =>
  puestos.map((puesto) => LARGO_DE_LA_PLAZOLETA / 2 - puesto);
const [ENTRADA = 0] = enLaPlazoleta([23.1]);

const porLaPlazoleta: readonly Detalle[] = [
  canal(LARGO_DE_LA_PLAZOLETA, ALTO),
  relieve([0], LARGO_DE_LA_PLAZOLETA, PISO - 0.35, 0.18, 0.08, CREMA),
  ...dosPisos(
    enLaPlazoleta([2.9, 7.1, 11.3, 15.4, 18.9, 23.1, 27.9, 31.2, 35.2, 38.5]),
    enLaPlazoleta([2.9, 11.3, 15.4, 18.9, 27.9, 31.2, 38.5]),
    CREMA,
  ),
  puertas(enLaPlazoleta([7.1, 35.2]), 1.4, PUERTA_ROJIZA),
  ...portadaDelMuseo(ENTRADA),
  // Placa de bronce con el nombre del museo. Se vio de cerca; el puesto junto a la portada es estimado.
  relieve([ENTRADA + 2.35], 0.72, 1.55, 0.46, 0.03, 0x9a7f45),
  relieve([ENTRADA + 2.35], 0.66, 1.58, 0.4, 0.04, 0x34312c),
  // La placa de mármol de la esquina.
  relieve(enLaPlazoleta([1]), 0.5, 3.15, 0.34, 0.03, 0xcabfac),
  faroles(enLaPlazoleta([5, 20.9, 25.4]), 2.7, 0.8),
  bajantes(enLaPlazoleta([5.4, 13.4, 21, 29.6, 36.9]), ALTO, 4.5),
];

// --- Calle 3, en metros desde la carrera 6 ---

const enLaCalle3 = alNorte(7.7, 53.7);
/** Donde el museo da paso a la casa de balcones ocres. */
const LINDERO = 36.5;
const [PORTADA_VIEJA = 0] = enLaCalle3([44.4]);

const porLaCalle3: readonly Detalle[] = [
  canal(46, ALTO),
  relieve(enLaCalle3([(7.7 + LINDERO) / 2]), LINDERO - 7.7, PISO - 0.35, 0.18, 0.08, CREMA),
  relieve(enLaCalle3([(LINDERO + 53.7) / 2]), 53.7 - LINDERO, PISO - 0.35, 0.18, 0.08, OCRE),
  ...dosPisos(
    enLaCalle3([10.6, 16.2, 19.8, 23.4, 27.6, 31.6]),
    enLaCalle3([10.6, 16.2, 19.8, 24.6, 28.2, 31.6]),
    CREMA,
  ),
  ...dosPisos(enLaCalle3([40.6, 46.6, 51.2]), enLaCalle3([49]), OCRE),
  puertas(enLaCalle3([39.4, 52]), 1.4, MADERA),
  ...portada(PORTADA_VIEJA, { alto: 2.8, dintel: 0.45, piedra: 0x6f6559 }),
  // Zócalo gris de la casa ocre, entre sus puertas.
  relieve(enLaCalle3([48.4]), 4.4, 0, 0.8, 0.05, 0x8d8a85),
  faroles(enLaCalle3([21.8, 47.1]), 2.7, 0.8),
  bajantes(enLaCalle3([13.6, 18, 21.7, 25.6, 34.6]), ALTO, 4.5),
];

// --- Las galerías de atrás ---

/** Lo que miden, estimado sobre las fotos con el alto de la casa. Ancho y altos en metros. */
const ZOCALO = 0.45;
const ENTREPISO = 4.95;
const PRIMERO = { base: ZOCALO, alto: 3.95 };
const SEGUNDO = { base: ENTREPISO, alto: 3.3 };
const HONDO = 2.2;
const CAL = 0xf7f5ef;
const CREMA_CLARO = 0xefe5c8;
const SOMBRA = 0x3a2a22;

interface Arcada {
  readonly ejes: readonly number[];
  /** El de cada arco. */
  readonly ancho: number;
  /** Donde van las pilastras. */
  readonly pilastras: readonly number[];
  /** El pilar grueso de la esquina, si le toca. */
  readonly esquina?: number;
  /** Si falta, el zócalo y las molduras recorren todo el frente y doblan en la esquina. */
  readonly largo?: number;
}

/** Zócalo y grada de piedra oscura, y las molduras de los dos pisos. Con `largo`, van centradas en `en`. */
function corridas(largo?: number, en = 0): readonly Detalle[] {
  const franjas = [
    { base: 0, alto: ZOCALO, vuelo: 0.3, color: 0x5f5a53 },
    { base: 0, alto: ZOCALO / 2, vuelo: 0.65, color: 0x6b655d },
    { base: ENTREPISO - 0.42, alto: 0.3, vuelo: 0.08, color: CAL },
    { base: 8.3, alto: 0.25, vuelo: 0.14, color: CAL },
  ];
  return franjas.map((franja) => ({
    tipo: 'relieve',
    ...franja,
    ...(largo !== undefined && { en: [en], ancho: largo }),
  }));
}

/**
 * Un piso de la galería: el corredor es un solo hueco, y delante va una pantalla recortada con todos sus arcos.
 * Así se ve el fondo corrido de un arco a otro, y cuesta menos que un nicho por arco.
 */
function corredor({ ejes, ancho }: Arcada, base: number, alto: number, sube: number): Detalle[] {
  const [desde, hasta] = [Math.min(...ejes) - ancho / 2, Math.max(...ejes) + ancho / 2];
  const centro = (desde + hasta) / 2;
  const radio = ancho / 2;
  const LADOS = 6;
  const arcos = ejes
    .toSorted((a, b) => b - a)
    .flatMap((eje) => [
      ...(eje + radio < hasta - 0.01 ? [[eje + radio - centro, 0] as const] : []),
      ...Array.from({ length: LADOS + 1 }, (_, i) => {
        const angulo = (i / LADOS) * Math.PI;
        return [
          eje - centro + Math.cos(angulo) * radio,
          sube - radio + Math.sin(angulo) * radio,
        ] as const;
      }),
      ...(eje - radio > desde + 0.01 ? [[eje - radio - centro, 0] as const] : []),
    ]);
  return [
    {
      tipo: 'vano',
      en: [centro],
      ancho: hasta - desde,
      base,
      alto,
      fondo: HONDO,
      color: CREMA_CLARO,
      dentro: [
        {
          tipo: 'vano',
          en: ejes.map((eje) => eje - centro),
          ancho: 1.25,
          base,
          alto: 2.6,
          color: SOMBRA,
        },
      ],
    },
    {
      tipo: 'silueta',
      en: [centro],
      base,
      puntos: [[desde - centro, alto], [hasta - centro, alto], ...arcos],
      vuelo: 0,
      fondo: 0.4,
      color: CREMA_CLARO,
    },
  ];
}

/** Base, alto y lo que sale del muro. */
const PILASTRA = {
  fuste: [ZOCALO, 8.3 - ZOCALO, 0.13],
  pie: [ZOCALO, 0.4, 0.18],
  capitel: [ENTREPISO - 0.3, 0.2, 0.19],
} as const;

/** El pilar grueso. Sigue de largo lo que sale del muro, y así cierra la arista con el del otro frente. */
const pilarDeEsquina = (en: number): readonly Detalle[] =>
  Object.values(PILASTRA).map(([base, alto, vuelo]): Detalle => {
    const [adentro, afuera] = [-0.58, 0.6 + vuelo].map((lado) => lado * Math.sign(en));
    return {
      tipo: 'silueta',
      en: [en],
      base,
      puntos: [
        [adentro ?? 0, 0],
        [adentro ?? 0, alto],
        [afuera ?? 0, alto],
        [afuera ?? 0, 0],
      ],
      vuelo,
      fondo: 0,
      color: CAL,
    };
  });

const galeria = (arcada: Arcada): readonly Detalle[] => {
  const { ejes, ancho, pilastras, esquina, largo } = arcada;
  return [
    ...corredor(arcada, PRIMERO.base, PRIMERO.alto, 3.75),
    ...corredor(arcada, SEGUNDO.base, SEGUNDO.alto, 2.75),
    { ...barandas(ejes, ancho, ENTREPISO, 0.95, 0), cantidad: 9 },
    ...corridas(largo),
    relieve(pilastras, 0.5, ...PILASTRA.fuste, CAL),
    relieve(pilastras, 0.62, ...PILASTRA.pie, CAL),
    relieve(pilastras, 0.62, ...PILASTRA.capitel, CAL),
    ...(esquina === undefined ? [] : pilarDeEsquina(esquina)),
    // La imposta de donde arranca cada arco de abajo.
    relieve(pilastras, 0.9, ZOCALO + 3.75 - ancho / 2 - 0.1, 0.12, 0.07, CAL),
  ];
};

/** `cantidad` arcos seguidos desde `inicio`, y las pilastras que los separan. */
const arcada = (
  inicio: number,
  cantidad: number,
  paso: number,
  ancho: number,
): Pick<Arcada, 'ancho' | 'ejes' | 'pilastras'> => ({
  ancho,
  ejes: Array.from({ length: cantidad }, (_, i) => inicio + (i + 0.5) * paso),
  pilastras: Array.from({ length: cantidad - 1 }, (_, i) => inicio + (i + 1) * paso),
});

const PASO = 3.5;
/** Da al norte: el rincón queda a la izquierda. */
const alFondo = galeria({ ...arcada(-12.6, 7, PASO, 2.55), esquina: 12.17, largo: 25.4 });
/** El ala da al occidente: la esquina queda a la izquierda y el rincón, a la derecha. */
const enElAla = galeria({ ...arcada(-8.1, 5, PASO, 2.55), esquina: -8.78 });
/** La punta del ala da al norte: la esquina queda a la derecha. */
const enLaPunta = galeria({ ...arcada(-4.45, 3, 2.6, 1.85), esquina: 3.95 });

/** Después de la punta, el ala sigue en un corredor de un solo vano, con dos arcos ciegos por debajo. */
const corredorSuelto = (en: number, ancho: number): readonly Detalle[] => [
  {
    tipo: 'vano',
    en: [en],
    ancho,
    base: ENTREPISO,
    alto: 2.95,
    fondo: HONDO,
    color: CREMA_CLARO,
  },
  { ...barandas([en], ancho, ENTREPISO, 0.95, 0), cantidad: Math.round(ancho / 0.26) },
];
const alCostado: readonly Detalle[] = [
  ...corredorSuelto(0.3, 6.5),
  ...corridas(),
  {
    tipo: 'vano',
    en: [-1.35, 1.95],
    ancho: 2.2,
    base: ZOCALO,
    alto: 3.6,
    forma: 'arco',
    fondo: 0.15,
    color: CREMA_CLARO,
  },
];
const alFinal: readonly Detalle[] = [
  ...corredorSuelto(3.15, 2.3),
  ...corridas(4.5, 3.15),
  {
    tipo: 'vano',
    en: [3.15],
    ancho: 2.3,
    base: ZOCALO,
    alto: 3.75,
    fondo: 0.12,
    color: CREMA_CLARO,
  },
];

const casa = casona(
  ALTO,
  { muro: 0xf5f4f0, techo: TEJA, carpinteria: 0x4a2b20, hierro: HIERRO },
  {
    occidente: porLaPlazoleta,
    sur: porLaCalle3,
    norte: [...alFondo, desagues([-12.35 + PASO * 2, -12.35 + PASO * 5], ALTO)],
  },
);

export const museoValencia: Receta = {
  ...casa,
  contorno: CONTORNO,
  // Sin el segundo patio del mapa, que quedaba en la tira que no se ve en las fotos.
  patios: [
    [
      [-76.6051541, 2.4432585],
      [-76.6050558, 2.443225],
      [-76.6050924, 2.4431178],
      [-76.6051907, 2.4431514],
    ],
  ],
  fachada: {
    ...casa.fachada,
    frentes: [
      ...casa.fachada.frentes,
      { mira: 'occidente', muro: 1, pisos: [], detalles: enElAla },
      { mira: 'norte', muro: 2, pisos: [], detalles: enLaPunta },
      { mira: 'occidente', muro: 2, pisos: [], detalles: alCostado },
      { mira: 'norte', muro: 4, pisos: [], detalles: alFinal },
    ],
  },
};
