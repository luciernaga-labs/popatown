import type { Coordenada, Detalle } from '@popatown/core';
import { bajantes, desagues, faroles, matas } from './adornos.ts';
import { balconDeChaflan } from './balcon-de-chaflan.ts';
import { costadoNorteDeLaCarrera8 } from './carrera-8-calle-4.ts';
import {
  alNorte,
  alSur,
  balcones,
  barandas,
  casona,
  entre,
  franja,
  portada,
  puertas,
  puertasEnBajada,
  rejas,
  ventanas,
} from './casona.ts';
import { FLORES, HIERRO, TEJA } from './colores.ts';
import { camaraDeComercio, dhl, dulceFragancia, laCosechaParrillada } from './letreros.ts';
import { canal, conMarco, MADERA, relieve, sobreLaCalle } from './piezas.ts';
import type { Receta } from './receta.ts';

// Calle 4, de la carrera 7 a la 8. Lo de hoy sale de dos fotos propias del 29-12-2026: una de la calle y
// otra de la esquina de La Cosecha Parrillada. Los puestos se calcularon sobre siete fotos seguidas de
// augusto_ibarra (06-08-2016), con los linderos de OpenStreetMap: ±1,5 m. La acera norte solo se ve
// completa en las de 2016. Las alturas, los vuelos y los fondos son estimados.

/** Metros desde la carrera 7 hacia el occidente, y metros hacia el norte desde el eje de la calle. */
const alOccidente = sobreLaCalle([-76.606582, 2.4424564], [-76.6074631, 2.4427619]);
const MURO = 4.92;
const lote = (puntos: readonly (readonly [number, number])[]): Coordenada[] =>
  puntos.map(([s, t]) => alOccidente(s, t));

// Aquí los metros crecen hacia el occidente: en la acera sur eso queda a la derecha.
const enElSur = alNorte;
const enElNorte = alSur;

const BLANCO = 0xf6f5f1;

// --- Acera sur ---

const enLaDelParque = enElSur(6.6, 36.2);
const JUNTO_A_LA_PORTADA = enLaDelParque([9.1, 17, 25]);
/** Los tres que siguen a la bajante, más juntos. */
const HACIA_EL_OCCIDENTE = enLaDelParque([29.9, 32.4, 34.9]);
const BAJOS_CON_REJA = enLaDelParque([14.2, 18.7, 22.6]);
/** El costado norte de la casa del parque: su receta está en `occidente.ts`. */
export const costadoDeLaCalle4: readonly Detalle[] = [
  ...portada(JUNTO_A_LA_PORTADA[0] ?? 0, { piedra: 0x8a7d72 }),
  ...balcones([...JUNTO_A_LA_PORTADA, ...HACIA_EL_OCCIDENTE], { ancho: 1.6 }),
  matas(JUNTO_A_LA_PORTADA, 5.4, { ancho: 1.2, caida: 0.5, flores: FLORES }),
  bajantes(enLaDelParque([12.6, 28.4]), 8.5),
  ventanas(BAJOS_CON_REJA, 0.5, 2.3, 1.1),
  rejas(BAJOS_CON_REJA, 0.5, 2.3, 1.1),
  puertas(enLaDelParque([27.4, 29.9]), 1.2),
  faroles(enLaDelParque([28.6]), 2.5),
  puertas(enLaDelParque([32.2]), 0.9),
  puertas(enLaDelParque([34.8]), 1.3, 0x2f4a38),
  ...enLaDelParque([33.4]).flatMap(camaraDeComercio),
];
export const loteDelParque = lote([
  [36.2, -MURO],
  [6.6, -MURO],
  [7.3, -29.9],
  [39.7, -29.1],
  [39.6, -24.7],
  [36.7, -24.7],
]);

const ALERO_DE_CINCO = 7.6;
const enLaDeCinco = enElSur(36.2, 49.5);
const CINCO = enLaDeCinco([37.7, 40.3, 42.9, 45.5, 48.1]);
/** Cinco balcones iguales, cada uno sobre una repisa en forma de copa. */
const casaDeCincoBalcones: Receta = {
  ...casona(
    ALERO_DE_CINCO,
    { muro: BLANCO, techo: TEJA, hierro: HIERRO },
    {
      norte: [
        ventanas(CINCO, 4.1, 2.35, 0.95, 0x3b2420),
        { ...barandas(CINCO, 1.5, 4.1, 0.95, 0.5), cantidad: 7 },
        ...(
          [
            [1.3, 3.78, 0.15, 0.42],
            [1.05, 3.6, 0.18, 0.3],
            [0.6, 3.42, 0.18, 0.18],
          ] as const
        ).map(([ancho, base, alto, vuelo]) => relieve(CINCO, ancho, base, alto, vuelo)),
        puertas(enLaDeCinco([37.6, 40.2, 42.6, 45.3, 47.8]), 1.15, 0x33231d),
        faroles(enLaDeCinco([38.9, 46.6]), 2.3),
        ...enLaDeCinco([37.7]).flatMap(dulceFragancia),
        ...enLaDeCinco([44.2]).map(dhl),
        canal(13.2, ALERO_DE_CINCO),
        desagues(enLaDeCinco([41.6, 46.8]), ALERO_DE_CINCO),
      ],
    },
  ),
  contorno: lote([
    [36.2, -MURO],
    [36.7, -24.7],
    [39.6, -24.7],
    [39.7, -29.1],
    [44.2, -28.9],
    [48.5, -28.8],
    [51.8, -28.7],
    [51.8, -25.8],
    [47.8, -25.9],
    [47.5, -15.7],
    [49.8, -15.6],
    [49.5, -MURO],
  ]),
};

const ALERO_BAJO = 4.5;
/** Casa de un piso con locales. En la foto de hoy se cuentan las puertas, pero no se miden: puestos estimados. */
const casaDeLocales = (
  [desde, hasta]: readonly [number, number],
  { locales, farol, tubos }: Readonly<Record<'locales' | 'farol' | 'tubos', readonly number[]>>,
  fondo: readonly (readonly [number, number])[],
): Receta => {
  const enCasa = enElSur(desde, hasta);
  return {
    ...casona(
      ALERO_BAJO,
      { muro: BLANCO, techo: TEJA, hierro: HIERRO },
      {
        norte: [
          puertas(enCasa(locales), 1.3),
          faroles(enCasa(farol), 2.4),
          canal(hasta - desde - 0.1, ALERO_BAJO),
          desagues(enCasa(tubos), ALERO_BAJO),
        ],
      },
    ),
    contorno: lote([[desde, -MURO], ...fondo, [hasta, -MURO]]),
  };
};

const PISO = 4.2;
const ALERO_DE_LA_COSECHA = 7.4;
const CORTE = 1.9;
const FIN_DEL_FRENTE = 97.74;
const LADRILLO = 0xa58a74;
const OCRE = 0x9c8a68;
const MIEL = 0x8c6a50;
const GRIS = 0x5b5c60;
const REJILLA = 0x3d2a24;
const enLaCosecha = enElSur(78.2, FIN_DEL_FRENTE);
const EJES = enLaCosecha([81.1, 84, 87.1, 90, 92.9]);
const [EJE_DE_LA_PORTADA = 0] = enLaCosecha([87.1]);
const [JUNTO_AL_CHAFLAN = 0, ESQUINA = 0] = enLaCosecha([96, FIN_DEL_FRENTE]);

/** El muro de la carrera 8, de la esquina hacia el sur, que queda a la derecha: metros desde el chaflán. */
const LARGO_CARRERA_8 = 9.08;
const enLaCarrera8 = (puestos: readonly number[]) =>
  puestos.map((puesto) => puesto - LARGO_CARRERA_8 / 2);

/** Balcón de hierro sobre tres vigas de madera, con jambas de ladrillo y un farol encima. */
const balconesDeMiel = (en: readonly number[]): readonly Detalle[] => [
  conMarco(en, { ancho: 1, base: PISO, alto: 2.2, marco: 0.13, piedra: LADRILLO, hoja: MIEL }),
  { ...barandas(en, 1.8, PISO, 1, 0.55), cantidad: 6 },
];
const vigas = (en: readonly number[]): Detalle =>
  relieve(
    en.flatMap((uno) => [uno - 0.65, uno, uno + 0.65]),
    0.17,
    PISO - 0.4,
    0.2,
    0.5,
    0x4d2c21,
  );

/** Ladrillo a la vista alrededor de la puerta de marco ocre que toca el chaflán. */
const esquinaDeLadrillo = (puerta: number, orilla: number): readonly Detalle[] => {
  const hacia = Math.sign(orilla - puerta);
  const hasta = Math.abs(orilla - puerta);
  const pedazo = (desde: number, fin: number, base: number, alto: number) =>
    relieve([puerta + (hacia * (desde + fin)) / 2], fin - desde, base, alto, 0.05, LADRILLO);
  return [
    conMarco([puerta], {
      ancho: 0.95,
      base: 0,
      alto: 2.75,
      marco: 0.32,
      piedra: OCRE,
      hoja: REJILLA,
    }),
    pedazo(-1.4, -0.8, 0, 3.75),
    pedazo(0.8, hasta, 0, 3.75),
    pedazo(-0.8, 0.8, 3.07, 0.68),
  ];
};

/** La casa de La Cosecha Parrillada como está hoy: en 2016 no tenía balcones ni ladrillo. */
const laCosecha: Receta = {
  ...casona(
    ALERO_DE_LA_COSECHA,
    { muro: 0xf8f7f3, techo: 0x6e5145, hierro: HIERRO },
    {
      norte: [
        ...balconesDeMiel(EJES),
        vigas(enLaCosecha([81.1, 84, 90, 92.9])),
        conMarco([JUNTO_AL_CHAFLAN], {
          ancho: 1,
          base: PISO,
          alto: 2.2,
          marco: 0.13,
          piedra: LADRILLO,
          hoja: MIEL,
        }),
        faroles([...EJES, JUNTO_AL_CHAFLAN], PISO + 2.42, 0.42),
        ...esquinaDeLadrillo(JUNTO_AL_CHAFLAN, ESQUINA),
        balconDeChaflan({
          en: ESQUINA,
          corte: CORTE,
          piso: PISO,
          lado: 2.9,
          vuelo: 0.8,
          losa: 0xf8f7f3,
          hierro: HIERRO,
          panos: [
            { ancho: CORTE * Math.SQRT2, entre: [0, 3.75], color: LADRILLO },
            { ancho: 2.2, entre: [0, 3.05], color: OCRE },
            { ancho: 1.7, entre: [0.1, 2.75], color: REJILLA },
            { ancho: 1.35, entre: [PISO, PISO + 2.45], color: LADRILLO },
            { ancho: 1.1, entre: [PISO, PISO + 2.3], color: MIEL },
          ],
        }),
        // Abajo: ventana hasta el piso, dos de reja, la portada y una puerta de marco ocre.
        conMarco(enLaCosecha([92.9]), {
          ancho: 1.35,
          base: 0.45,
          alto: 2.4,
          marco: 0.14,
          piedra: LADRILLO,
          hoja: REJILLA,
        }),
        ventanas(enLaCosecha([90, 84]), 0.95, 1.9, 1.3),
        rejas(enLaCosecha([90, 84]), 0.95, 1.9, 1.3),
        conMarco(enLaCosecha([81.1]), {
          ancho: 1.05,
          base: 0,
          alto: 2.5,
          marco: 0.25,
          piedra: OCRE,
          hoja: REJILLA,
        }),
        {
          tipo: 'vano',
          en: [EJE_DE_LA_PORTADA],
          ancho: 1.4,
          base: 0,
          alto: 2.85,
          forma: 'arco',
          fondo: 0.45,
          color: REJILLA,
          marco: { ancho: 0.24, color: LADRILLO },
        },
        relieve([EJE_DE_LA_PORTADA - 1.12, EJE_DE_LA_PORTADA + 1.12], 0.36, 0, 3.3, 0.3, GRIS),
        ...(
          [
            [2.6, 3.3, 0.26, 0.45],
            [2.8, 3.56, 0.22, 0.6],
            [3, 3.78, 0.24, 0.75],
          ] as const
        ).map(([ancho, base, alto, vuelo]) =>
          relieve([EJE_DE_LA_PORTADA], ancho, base, alto, vuelo, GRIS),
        ),
        faroles(enLaCosecha([82.4, 94.3]), 2.3, 0.7),
        ...enLaCosecha([91.4]).flatMap(laCosechaParrillada),
        canal(19.5, ALERO_DE_LA_COSECHA),
        bajantes(enLaCosecha([79, 85.5, 88.5, 94.4]), ALERO_DE_LA_COSECHA, 5.3),
      ],
      // Sobre la carrera 8, después del balcón corrido: dos balcones y dos arcos con vidrio y persiana.
      occidente: [
        ...balconesDeMiel(enLaCarrera8([4.5, 7.4])),
        vigas(enLaCarrera8([4.5, 7.4])),
        conMarco(enLaCarrera8([1.74]), {
          ancho: 1,
          base: PISO,
          alto: 2.2,
          marco: 0.13,
          piedra: LADRILLO,
          hoja: MIEL,
        }),
        faroles(enLaCarrera8([1.74, 4.5, 7.4]), PISO + 2.42, 0.42),
        ...esquinaDeLadrillo(enLaCarrera8([1.74])[0] ?? 0, -LARGO_CARRERA_8 / 2),
        {
          tipo: 'vano',
          en: enLaCarrera8([4.9, 7.5]),
          ancho: 1.4,
          base: 0.5,
          alto: 2.6,
          forma: 'arco',
          fondo: 0.25,
          color: 0x6b6c66,
          marco: { ancho: 0.24, color: OCRE },
        },
        relieve(enLaCarrera8([4.9, 7.5]), 1.4, 2.25, 0.12, 0.03, 0xe8e6df),
        faroles(enLaCarrera8([3.5]), 2.3, 0.7),
        canal(9, ALERO_DE_LA_COSECHA),
        bajantes(enLaCarrera8([3.1, 8.85]), ALERO_DE_LA_COSECHA, 5.3),
      ],
    },
  ),
  contorno: lote([
    [78.2, -MURO],
    [78.5, -16.5],
    [87.9, -16.3],
    [99.98, -15.9],
    [FIN_DEL_FRENTE + CORTE, -MURO - CORTE],
    [FIN_DEL_FRENTE, -MURO],
  ]),
};

// --- Acera norte ---

const ALERO = 7.8;
const enLaPrimera = enElNorte(22, 36.9);
const TRES = enLaPrimera([24.8, 29.4, 33.9]);
/** Sigue a la casa vino tinto. El primer balcón y las puertas de ese lado son estimados. */
const casaDeTresBalcones: Receta = {
  ...casona(
    ALERO,
    { muro: BLANCO, techo: TEJA, hierro: HIERRO },
    {
      sur: [
        franja(),
        ...balcones(TRES, { barrotes: 8 }),
        matas(TRES, 5.4, { ancho: 1.2, caida: 0.45, flores: FLORES }),
        puertas(enLaPrimera([24.8, 27.4, 30.2]), 1.2),
        puertas(enLaPrimera([33.3]), 2),
        faroles(enLaPrimera([31.7]), 2.5),
        canal(14.8, ALERO),
        bajantes(enLaPrimera([36.2]), ALERO),
        desagues(enLaPrimera([27.2, 31.7]), ALERO),
      ],
    },
  ),
  contorno: lote([
    [22, MURO],
    [21.9, 16],
    [36.7, 16.2],
    [36.9, MURO],
  ]),
};

/** Puntas de viga oscuras, a la vista bajo el alero. */
const canecillos = (largo: number): Detalle => {
  const cuantos = Math.round(largo / 0.8);
  return relieve(
    Array.from({ length: cuantos }, (_, i) => ((i + 0.5) / cuantos - 0.5) * largo),
    0.15,
    ALERO - 0.42,
    0.15,
    0.8,
    0x33241d,
  );
};
const MATAS_ESPESAS = { ancho: 1.6, caida: 0.75 } as const;

const enLaDelCopete = enElNorte(36.9, 52.5);
const [COPETE = 0] = enLaDelCopete([43.4]);
const DEL_COPETE = enLaDelCopete([39.5, 44, 49.6]);
/** Vigas a la vista, matas espesas en los balcones y una portada blanca de arco con copete. */
const casaDelCopete: Receta = {
  ...casona(
    ALERO,
    { muro: BLANCO, techo: TEJA, hierro: HIERRO },
    {
      sur: [
        franja(),
        ...balcones(DEL_COPETE, { barrotes: 8 }),
        matas(DEL_COPETE, 5.4, MATAS_ESPESAS),
        canecillos(15.4),
        faroles(enLaDelCopete([41, 47.6]), 6.3, 0.45),
        ventanas(enLaDelCopete([38, 40.4]), 0.4, 2.3, 0.95),
        {
          tipo: 'vano',
          en: [COPETE],
          ancho: 1.4,
          base: 0,
          alto: 2.8,
          forma: 'arco',
          fondo: 0.4,
          color: MADERA,
          marco: { ancho: 0.24 },
        },
        // En la foto el copete se ve borroso: la curva es estimada.
        {
          tipo: 'silueta',
          en: [COPETE],
          base: 3.1,
          puntos: [
            [-1.15, 0],
            [-1.15, 0.18],
            [-0.6, 0.28],
            [-0.35, 0.6],
            [0, 0.75],
            [0.35, 0.6],
            [0.6, 0.28],
            [1.15, 0.18],
            [1.15, 0],
          ],
          vuelo: 0.12,
          fondo: 0,
          color: 0xf8f7f3,
        },
        puertas(enLaDelCopete([47.2, 51.3]), 1.1),
        faroles(enLaDelCopete([49.3]), 2.5),
        canal(15.5, ALERO),
      ],
    },
  ),
  contorno: lote([
    [36.9, MURO],
    [36.7, 16.2],
    [36.7, 19.3],
    [52.3, 19.5],
    [52.5, MURO],
  ]),
};

const enLaLarga = enElNorte(52.5, 76);
const DE_LA_LARGA = enLaLarga([54.4, 59.4, 64.2, 69, 73.8]);
/** Sigue con las mismas vigas. Del tercer balcón en adelante y todo el primer piso son estimados. */
const casaDeLasVigas: Receta = {
  ...casona(
    ALERO,
    { muro: BLANCO, techo: TEJA, hierro: HIERRO },
    {
      sur: [
        franja(),
        ...balcones(DE_LA_LARGA, { ancho: 1.6 }),
        matas(DE_LA_LARGA, 5.4, MATAS_ESPESAS),
        canecillos(23.3),
        puertas(enLaLarga([54.4, 60.4, 66.6, 72.6]), 1.2),
        ventanas(enLaLarga([57.4, 63.4, 69.6]), 0.7, 2, 1),
        faroles(enLaLarga([58.9, 68.1]), 2.5),
        canal(23.4, ALERO),
      ],
    },
  ),
  contorno: lote([
    [52.5, MURO],
    [52.3, 19.5],
    [54.6, 19.6],
    [64.6, 19.7],
    [64.5, 25.7],
    [54.4, 25.5],
    [52.9, 25.5],
    [52.9, 27.4],
    [52.8, 34.7],
    [75.6, 35],
    [75.7, 30.7],
    [75.7, 25.4],
    [76, MURO],
  ]),
};

const enLaDeLaEsquina = enElNorte(76, 99.1);
const DE_LA_ESQUINA = enLaDeLaEsquina([85, 88.1, 91.6, 94.7, 97.4]);
/** Blanca, con cinco balcones seguidos hacia la carrera 8 y el resto del muro liso. */
const casaDeLaEsquina: Receta = {
  ...casona(
    7.6,
    { muro: BLANCO, techo: TEJA, hierro: HIERRO },
    {
      sur: [
        franja(),
        ...balcones(DE_LA_ESQUINA, { ancho: 1.6, barrotes: 7 }),
        ...puertasEnBajada(
          { alta: 9.1, caida: 0.0382 },
          enLaDeLaEsquina([77.6, 80.6, 84.6, 90, 93.4, 96.8]),
        ),
        faroles(enLaDeLaEsquina([87.4]), 2.5),
        canal(23, 7.6),
        bajantes(enLaDeLaEsquina([82.7]), 7.6),
        desagues(entre(DE_LA_ESQUINA, [0, 2]), 7.6),
      ],
      occidente: costadoNorteDeLaCarrera8,
    },
  ),
  contorno: lote([
    [76, MURO],
    [75.7, 25.4],
    [81.5, 25.5],
    [81.4, 30.8],
    [75.7, 30.7],
    [75.6, 35],
    [75.5, 39.3],
    [83.1, 39.4],
    [83.2, 34.8],
    [89.1, 34.9],
    [89.1, 38.6],
    [91.9, 38.6],
    [98.6, 38.7],
    [99.1, MURO],
  ]),
};

export const calle4Carrera7: Readonly<Record<string, Receta>> = {
  'edificio-712154984': casaDeCincoBalcones,
  'edificio-712154986': casaDeLocales(
    [49.5, 62.6],
    { locales: [51.6, 54.6, 57.6, 61], farol: [59.3], tubos: [53, 58.5] },
    [
      [49.8, -15.6],
      [62.9, -15.3],
    ],
  ),
  'conjunto-9900491': casaDeLocales(
    [62.6, 78.2],
    { locales: [64.6, 67.6, 71.6, 75.8], farol: [69.6], tubos: [66, 73.6] },
    [
      [62.9, -15.3],
      [63, -19],
      [70.3, -18.8],
      [78.5, -18.6],
      [78.5, -16.5],
    ],
  ),
  'conjunto-9900492': laCosecha,
  'edificio-712154936': casaDeTresBalcones,
  'edificio-712154937': casaDelCopete,
  'edificio-712154939': casaDeLasVigas,
  'conjunto-9900474': casaDeLaEsquina,
};
