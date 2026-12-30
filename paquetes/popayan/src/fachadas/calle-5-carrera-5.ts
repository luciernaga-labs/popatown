import type { Coordenada, Detalle } from '@popatown/core';
import { bajantes, desagues, faroles, materas } from './adornos.ts';
import { casaDeUnPiso, EN_LA_CARRERA_4, JUNTO_A_LA_IGLESIA } from './calle-4-carrera-5.ts';
import { claustroEnLaCarrera4, claustroHundido } from './carrera-4.ts';
import { alaEnLaCarrera5, claustroEnLaCarrera5, esquinaEnLaCarrera5 } from './carrera-5.ts';
import {
  alNorte,
  alSur,
  barandas,
  casona,
  entre,
  PIEDRA,
  puertas,
  ventanas,
  ventanasDeReja,
} from './casona.ts';
import { HIERRO, TEJA } from './colores.ts';
import { piedrasDeEsquina } from './piezas.ts';
import type { Receta } from './receta.ts';
import { claustroEnLaPlazoleta } from './santo-domingo.ts';

// Calle 5, de la carrera 5 a la 4. Los puestos salen de catorce fotos seguidas de kaxtillo (29-07-2016),
// ajustadas a los dos muros en OpenStreetMap: ±0,5 m. El Paraninfo se miró de frente en una foto de
// DavidSMSilva (16-01-2022) y la cinta de ladrillo en otra suya (18-01-2022). Las alturas se calcularon
// con la gente que pasa junto al muro, con ±12 %. Los vuelos y los fondos son estimados.
// Los muros de la calle se corrieron a lo ancho, hasta 2,4 m, para dejarla derecha y de 10 m: ver `cuadras`.

const BLANCO = 0xf4f3ef;

// --- Claustro de Santo Domingo ---

const LADRILLO = 0xa3806a;
/** La cinta entre los dos pisos es más roja que los marcos. */
const CINTA = 0x945f4e;
const ALERO = 7.5;
const PISO = 4.5;

const PARANINFO_DESDE = 40.7;
const PARANINFO_HASTA = 51.8;
const LARGO_CLAUSTRO = 94;

const cinta: Detalle = { tipo: 'relieve', base: PISO - 0.28, alto: 0.24, vuelo: 0.1, color: CINTA };

const marcosDeLadrillo = (
  en: readonly number[],
  ancho = 1.25,
  alto = 2.75,
): Extract<Detalle, { tipo: 'vano' }> => ({
  tipo: 'vano',
  en,
  ancho,
  base: 0,
  alto,
  forma: 'rebajado',
  fondo: 0.35,
  marco: { ancho: 0.32, color: LADRILLO },
});

const EN_LA_CARRERA_5 = {
  cinta,
  puertaDeLadrillo: marcosDeLadrillo,
};

/** Ventanas altas y angostas, sin marco. */
const rendijas = (en: readonly number[]) => ventanas(en, 1.1, 2.2, 0.75);

/** Puertas de balcón sin ménsula, con la baranda casi a ras. */
const balconesDelClaustro = (en: readonly number[]): readonly Detalle[] => [
  ventanas(en, PISO, 2.4, 1),
  { ...barandas(en, 1.35, PISO, 1, 0.28), cantidad: 5 },
];

/** Puerta de piedra sin labrar: dos medias columnas y un dintel grueso. */
const portadaTosca = (en: number): readonly Detalle[] => [
  { tipo: 'vano', en: [en], ancho: 1.35, base: 0, alto: 2.7, fondo: 0.4 },
  {
    tipo: 'columna',
    en: [en - 0.9, en + 0.9],
    forma: 'cuadrada',
    ancho: 0.4,
    base: 0,
    alto: 2.75,
    separacion: 0,
  },
  { tipo: 'relieve', en: [en], ancho: 2.5, base: 2.7, alto: 0.5, vuelo: 0.3, color: PIEDRA },
];

const COLORES = {
  muro: BLANCO,
  techo: TEJA,
  carpinteria: 0x241f1b,
  hierro: HIERRO,
  piedra: PIEDRA,
} as const;

const enElAla = alNorte;

/** De la carrera 5 al Paraninfo. */
const alPoniente = enElAla(0, PARANINFO_DESDE);
const BALCONES_PONIENTE = alPoniente([3, 8.4, 13.3, 17.6, 21.8, 26, 30, 34, 38.3]);
/** Del Paraninfo a la carrera 4. */
const alLevante = enElAla(PARANINFO_HASTA, LARGO_CLAUSTRO);
const BALCONES_LEVANTE = alLevante([53.4, 57.9, 63, 66.2, 70.6, 74.3, 79.8, 87.1, 91.5]);

const [PORTADA_PONIENTE = 0] = alPoniente([24.6]);
const [PORTADA_LEVANTE = 0] = alLevante([79.1]);

const ALA: readonly Coordenada[] = [
  [-76.6050921, 2.4410692],
  [-76.604743, 2.4409597],
  [-76.6047088, 2.4410597],
  [-76.6050553, 2.4411773],
];

const SALON: readonly Coordenada[] = [
  [-76.604743, 2.4409597],
  [-76.6046478, 2.4409297],
  [-76.6046143, 2.4410277],
  [-76.6047088, 2.4410597],
];

// --- Paraninfo Caldas ---

/** En 2016 era beige; desde antes de 2022 es salmón con molduras blancas. */
const SALMON = 0xe9ab95;
const YESO = 0xf1eeea;
const VITRAL = 0x414a45;
const MUROS_DEL_SALON = 9.4;
/** Del eje de la puerta al de las ventanas. */
const LADO = 3.3;

const yeso = (
  en: readonly number[],
  ancho: number,
  base: number,
  alto: number,
  vuelo: number,
): Extract<Detalle, { tipo: 'relieve' }> => ({
  tipo: 'relieve',
  en,
  ancho,
  base,
  alto,
  vuelo,
  color: YESO,
});

const corrida = (base: number, alto: number, vuelo: number): Detalle => ({
  tipo: 'relieve',
  base,
  alto,
  vuelo,
  color: YESO,
});

const arcoDeYeso = (
  en: readonly number[],
  ancho: number,
  base: number,
  alto: number,
  marco: number,
  forma: 'arco' | 'rebajado' = 'arco',
  color = VITRAL,
): Extract<Detalle, { tipo: 'vano' }> => ({
  tipo: 'vano',
  en,
  ancho,
  base,
  alto,
  forma,
  fondo: 0.22,
  color,
  marco: { ancho: marco, color: YESO },
});

/** La cornisa se levanta en medio punto sobre la ventana del centro. */
const cejaDelCentro: Detalle = {
  tipo: 'silueta',
  en: [0],
  base: 8.75,
  puntos: [
    ...[0, 30, 60, 90, 120, 150, 180].map((grados) => {
      const giro = Math.PI - (grados * Math.PI) / 180;
      return [Math.cos(giro) * 1.75, Math.sin(giro) * 1.45] as const;
    }),
    ...[180, 150, 120, 90, 60, 30, 0].map((grados) => {
      const giro = Math.PI - (grados * Math.PI) / 180;
      return [Math.cos(giro) * 1.4, Math.sin(giro) * 1.12] as const;
    }),
  ],
  vuelo: 0.24,
  fondo: 0,
  color: YESO,
};

/** Remate en curva con las puntas enroscadas. Las puntas van romas; su alto es estimado. */
const remate = (ancho: number, alto: number, vuelo: number, color: number): Detalle => ({
  tipo: 'silueta',
  en: [0],
  base: MUROS_DEL_SALON - 0.12,
  puntos: (
    [
      [-1, 0],
      [-1, 0.2],
      [-0.86, 0.22],
      [-0.66, 0.34],
      [-0.5, 0.58],
      [-0.4, 0.86],
      [-0.28, 1],
      [0.28, 1],
      [0.4, 0.86],
      [0.5, 0.58],
      [0.66, 0.34],
      [0.86, 0.22],
      [1, 0.2],
      [1, 0],
    ] as const
  ).map(([x, y]) => [x * ancho, y * alto] as const),
  vuelo,
  fondo: 0.35,
  color,
});

const ventanaGemela: Detalle = {
  tipo: 'vano',
  en: [-0.5, 0.5],
  ancho: 0.72,
  base: 5.3,
  alto: 1.6,
  forma: 'arco',
  color: VITRAL,
};

const paraninfo: readonly Detalle[] = [
  // Primer piso: el portón y dos ventanas con antepecho de balaustres.
  yeso([-3.4, 3.4], 4.1, 0, 0.9, 0.1),
  arcoDeYeso([0], 1.8, 0, 3.4, 0.36, 'arco', 0x2a2c2e),
  arcoDeYeso([-LADO, LADO], 1.2, 1.75, 1.85, 0.3, 'rebajado', 0x2a2c2e),
  { ...yeso([-LADO, LADO], 1.9, 0.9, 0.8, 0.1), borde: 0.16 },
  yeso([-LADO, LADO], 2.05, 1.67, 0.1, 0.2),
  { ...barandas([-LADO, LADO], 1.2, 1.02, 0.6, 0), material: 'balaustres', cantidad: 5 },
  corrida(4.05, 0.18, 0.14),
  corrida(4.23, 0.2, 0.28),
  // Segundo piso.
  yeso([-5.2, -4.25, -2.35, -1, 1, 2.35, 4.25, 5.2], 0.3, 4.43, 0.75, 0.08),
  corrida(5.18, 0.12, 0.16),
  { ...barandas([-LADO, 0, LADO], 1.5, 4.5, 0.66, 0.02), material: 'balaustres', cantidad: 6 },
  arcoDeYeso([-LADO, LADO], 1.05, 5.3, 1.75, 0.27),
  // Dos arcos juntos dentro de uno grande.
  {
    ...arcoDeYeso([0], 2.15, 5.3, 2.1, 0.12, 'arco', YESO),
    fondo: 0.1,
    dentro: [ventanaGemela],
  },
  // Pilastras de los dos pisos altos.
  yeso([-5.2, -1.95, 1.95, 5.2], 0.48, 5.3, 3, 0.12),
  yeso([-5.2, -1.95, 1.95, 5.2], 0.66, 8.3, 0.22, 0.18),
  // Tercer piso.
  arcoDeYeso([-LADO, LADO], 1.2, 7.4, 0.85, 0.2, 'rebajado'),
  arcoDeYeso([0], 1.75, 7.75, 1.4, 0.24),
  yeso([-3.62, 3.62], 3.85, 8.6, 0.16, 0.14),
  yeso([-3.62, 3.62], 3.85, 8.76, 0.24, 0.3),
  cejaDelCentro,
  remate(5.5, 2.35, -0.12, YESO),
  remate(5.1, 2.05, 0.06, SALMON),
];

/**
 * La manzana de la universidad. Va en tres partes para que cada tramo de la calle 5 tenga sus medidas:
 * el ala hacia la carrera 5, el Paraninfo y lo demás. El fondo de las dos primeras es estimado. La casa de la
 * calle 4 es otro cuerpo.
 */
const santoDomingo: Receta = {
  // El de OpenStreetMap, con el muro de la calle 5 corrido y los puntos donde se parte: sin ellos queda una rendija.
  contorno: [
    [-76.6048803, 2.441692],
    [-76.6050553, 2.4411773],
    [-76.6050921, 2.4410692],
    [-76.604743, 2.4409597],
    [-76.6046478, 2.4409297],
    [-76.6042858, 2.4408161],
    // Sobre la carrera 4, el quiebre que se ve en las fotos.
    [-76.6041542, 2.4411978],
    [-76.6041593, 2.4411995],
    [-76.6041125, 2.441334],
    [-76.6041072, 2.4413327],
    EN_LA_CARRERA_4,
    JUNTO_A_LA_IGLESIA,
    [-76.6042731, 2.4416123],
    [-76.6042382, 2.4416005],
    [-76.6042628, 2.4415282],
    [-76.6046829, 2.4416708],
    [-76.6046969, 2.4416298],
    [-76.6047601, 2.4416512],
  ],
  altura: ALERO,
  fachada: {
    techo: 'teja',
    colores: COLORES,
    frentes: [
      {
        mira: 'sur',
        pisos: [],
        detalles: [
          cinta,
          ...balconesDelClaustro(BALCONES_LEVANTE),
          marcosDeLadrillo(alLevante([53.2, 57.6, 63.2, 70.5])),
          // La última es más pequeña y de piedra.
          {
            ...marcosDeLadrillo(alLevante([90.8]), 1, 2.35),
            marco: { ancho: 0.25, color: 0xb0a48f },
          },
          rendijas(alLevante([55.2, 60, 65.6, 73, 85.9])),
          ...portadaTosca(PORTADA_LEVANTE),
          faroles([...alLevante([54.3]), PORTADA_LEVANTE - 1.6], 2.7),
          materas(
            BALCONES_LEVANTE.filter((_, i) => i > 3),
            PISO + 1,
            0xb5473a,
          ),
          bajantes(entre(BALCONES_LEVANTE, [0, 1, 3, 4, 5, 6, 7]), ALERO, PISO),
        ],
      },
      { mira: 'oriente', pisos: [], detalles: claustroEnLaCarrera4 },
      { mira: 'occidente', pisos: [], detalles: claustroEnLaCarrera5(EN_LA_CARRERA_5) },
      {
        mira: 'norte',
        // El más largo queda contra la iglesia.
        muro: 0,
        pisos: [],
        detalles: claustroEnLaPlazoleta({ cinta, alero: ALERO, piso: PISO }),
      },
    ],
    cuerpos: [
      casaDeUnPiso,
      {
        contorno: ALA,
        altura: ALERO,
        techo: 'teja',
        colores: COLORES,
        frentes: [
          {
            mira: 'sur',
            pisos: [],
            detalles: [
              cinta,
              ...balconesDelClaustro(BALCONES_PONIENTE),
              marcosDeLadrillo(alPoniente([2.5, 7.9, 13.6, 18.7, 29, 34.1, 38.8])),
              rendijas(alPoniente([10.6, 16, 21.3, 26.9, 31.4, 36.3])),
              ...portadaTosca(PORTADA_PONIENTE),
              faroles(alPoniente([17.2, 36.9]), 2.7),
              materas(
                BALCONES_PONIENTE.filter((_, i) => i > 0),
                PISO + 1,
                0xb5473a,
              ),
              bajantes(entre(BALCONES_PONIENTE, [0, 1, 2, 3, 4, 5, 6, 7]), ALERO, PISO),
              // Por esta calle solo asoma el canto de la piedra de la esquina.
              ...piedrasDeEsquina(-PARANINFO_DESDE / 2, 1, [
                [0.3, 0.38],
                [0.24, 0.38],
                [0.3, 0.38],
                [0.24, 0.36],
                [0.3, 0.36],
              ]),
            ],
          },
          { mira: 'occidente', pisos: [], detalles: alaEnLaCarrera5(EN_LA_CARRERA_5) },
        ],
      },
      {
        contorno: SALON,
        altura: MUROS_DEL_SALON,
        techo: 'plano',
        colores: { muro: SALMON, techo: TEJA, carpinteria: 0x2a2c2e, piedra: YESO },
        frentes: [{ mira: 'sur', pisos: [], detalles: paraninfo }],
      },
      claustroHundido,
    ],
  },
};

// --- Costado sur ---

const enLaEsquina = alSur(-3.1, 24.6);
const BALCONES_ESQUINA = enLaEsquina([2.1, 7, 12, 17.5, 22.7]);
const ALERO_ESQUINA = 6.7;
const PISO_ESQUINA = 3.55;
const [PORTON = 0] = enLaEsquina([11.2]);
const molduraDeEsquina: Detalle[] = [
  { tipo: 'relieve', base: 3.05, alto: 0.2, vuelo: 0.1 },
  { tipo: 'relieve', base: 3.25, alto: 0.2, vuelo: 0.24 },
];

/** Casa de dos pisos bajos, con una cornisa que sirve de piso a los balcones. */
const casaDeLaEsquina: Receta = {
  ...casona(
    ALERO_ESQUINA,
    { muro: 0xf0eee8, techo: 0x7a5440, hierro: HIERRO },
    {
      norte: [
        ...molduraDeEsquina,
        ventanas(BALCONES_ESQUINA, PISO_ESQUINA, 2.3, 1),
        { ...barandas(BALCONES_ESQUINA, 1.6, PISO_ESQUINA, 0.95, 0.45), cantidad: 6 },
        ventanas(enLaEsquina([1.6]), 0, 2.3, 1.2, 0x26364a),
        ventanas(enLaEsquina([6, 15.3, 20.1]), 0, 2.2, 1.05),
        // Portón de madera rojiza entre jambas oscuras.
        {
          tipo: 'vano',
          en: [PORTON],
          ancho: 1.7,
          base: 0,
          alto: 2.6,
          fondo: 0.35,
          color: 0x5a2c22,
        },
        {
          tipo: 'relieve',
          en: [PORTON - 1.05, PORTON + 1.05],
          ancho: 0.38,
          base: 0,
          alto: 2.6,
          vuelo: 0.12,
          color: 0x544a42,
        },
        {
          tipo: 'relieve',
          en: [PORTON],
          ancho: 2.6,
          base: 2.6,
          alto: 0.3,
          vuelo: 0.2,
          color: 0x544a42,
        },
        faroles(enLaEsquina([13.3]), 2.05),
        bajantes(enLaEsquina([4.6, 9.5, 14.8, 20.1]), ALERO_ESQUINA, PISO_ESQUINA),
      ],
      occidente: esquinaEnLaCarrera5(molduraDeEsquina, ALERO_ESQUINA),
    },
  ),
  contorno: [
    [-76.6049086, 2.440917],
    [-76.605146, 2.4409916],
    [-76.605246, 2.4407038],
    [-76.6051486, 2.4406701],
    [-76.6051383, 2.4407001],
    [-76.6051074, 2.4406894],
    [-76.6050372, 2.4408916],
    [-76.6049302, 2.4408546],
  ],
};

const ALERO_BAJO = 4.3;
const MADERA = 0x5c4435;

const enLaLarga = alSur(24.6, 50.8);
const [PORTADA_LARGA = 0] = enLaLarga([43.2]);

/** Casa larga de un piso, con ventanas de madera y una portada labrada. */
const casaLarga: Receta = {
  ...casona(
    ALERO_BAJO,
    { muro: 0xf3f1eb, techo: TEJA, hierro: 0x3a2a22, piedra: 0x6b5a4c },
    {
      norte: [
        ...ventanasDeReja(enLaLarga([27.8, 34.1, 39.1, 47.4]), 1.15, MADERA),
        {
          tipo: 'vano',
          en: [PORTADA_LARGA],
          ancho: 1.5,
          base: 0,
          alto: 2.85,
          fondo: 0.35,
          color: 0x6a4a34,
        },
        {
          tipo: 'columna',
          en: [PORTADA_LARGA - 0.98, PORTADA_LARGA + 0.98],
          forma: 'cuadrada',
          ancho: 0.4,
          base: 0,
          alto: 2.9,
          separacion: 0,
        },
        ...(
          [
            [2.5, 2.9, 0.45, 0.2],
            [2.75, 3.35, 0.14, 0.34],
            [3, 3.49, 0.12, 0.46],
          ] as const
        ).map(
          ([ancho, base, alto, vuelo]): Detalle => ({
            tipo: 'relieve',
            en: [PORTADA_LARGA],
            ancho,
            base,
            alto,
            vuelo,
            color: MADERA,
          }),
        ),
        faroles(enLaLarga([25.4, 45.4]), 2.45),
        desagues(enLaLarga([30.9, 36.6, 41, 49.6]), ALERO_BAJO),
      ],
    },
  ),
  contorno: [
    [-76.6049086, 2.440917],
    [-76.6046836, 2.4408463],
    [-76.6048044, 2.4404972],
    [-76.6048236, 2.4404418],
    [-76.6048642, 2.4404559],
    [-76.6048238, 2.4405725],
    [-76.6049432, 2.4406139],
    [-76.6049836, 2.4404972],
    [-76.605029, 2.4405129],
    [-76.6050021, 2.4405906],
    [-76.6049487, 2.4407446],
    [-76.6049432, 2.4407427],
    [-76.6049072, 2.4408466],
    [-76.6049302, 2.4408546],
  ],
};

const enLaCasaDeLaCultura = alSur(50.8, 72.7);

/** Un piso, muy parecida a la anterior: las ventanas son angostas, de hierro y sin marco. */
const casaDeLaCultura: Receta = {
  ...casona(
    ALERO_BAJO,
    { muro: 0xf5f3ee, techo: 0x805a48, hierro: HIERRO },
    {
      norte: [
        ...ventanasDeReja(enLaCasaDeLaCultura([53.4, 58.4, 64.5, 70.7]), 0.95),
        puertas(enLaCasaDeLaCultura([61.2]), 1.15),
        faroles(enLaCasaDeLaCultura([63.3]), 2.45),
        desagues(enLaCasaDeLaCultura([55.9, 66.6, 71.9]), ALERO_BAJO),
      ],
    },
  ),
  contorno: [
    [-76.6046836, 2.4408463],
    [-76.6044958, 2.4407874],
    [-76.6045721, 2.4405664],
    [-76.6046184, 2.4404329],
    [-76.6047612, 2.4404823],
    [-76.6048044, 2.4404972],
  ],
};

const TAPIA = { muro: 0xe9e6dd, techo: 0xb9b2a4 } as const;
const ALTO_TAPIA = 2.4;

/**
 * Lote cercado por un muro bajo hasta la carrera 4, como se ve en 2016. OpenStreetMap dibuja dos casas
 * que ninguna foto muestra; en una de Bernard Gagnon (19-01-2020) la esquina está en obra.
 */
const tapia: Receta = {
  contorno: [
    [-76.6043723, 2.4407486],
    [-76.6044959, 2.4407874],
    [-76.604497, 2.4407838],
    [-76.6043734, 2.4407451],
  ],
  altura: ALTO_TAPIA,
  fachada: {
    techo: 'plano',
    colores: TAPIA,
    frentes: [{ mira: 'norte', pisos: [], detalles: [ventanas([-4.2], 0, 2, 1)] }],
  },
};

/** Que doble por la carrera 4 es estimado. */
const tapiaDeEsquina: Receta = {
  contorno: [
    [-76.604307, 2.4407281],
    [-76.6043723, 2.4407486],
    [-76.6043734, 2.4407451],
    [-76.6043118, 2.4407257],
    [-76.6043938, 2.4404865],
    [-76.6043902, 2.4404853],
  ],
  altura: ALTO_TAPIA,
  fachada: { techo: 'plano', colores: TAPIA, frentes: [] },
};

export const calle5Carrera5: Readonly<Record<string, Receta>> = {
  'conjunto-7969080': santoDomingo,
  'edificio-746033693': casaDeLaEsquina,
  'conjunto-10303009': casaLarga,
  'conjunto-10303008': casaDeLaCultura,
  'edificio-746033687': tapia,
  'edificio-746033686': tapiaDeEsquina,
};
