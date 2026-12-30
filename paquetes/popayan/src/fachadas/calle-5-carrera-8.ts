import type { Detalle } from '@popatown/core';
import { bajantes, banderas, COLOMBIA, desagues, faroles, materas } from './adornos.ts';
import { alaDelClaustro, costadoDelClaustro } from './carrera-9-calle-4.ts';
import {
  alNorte,
  alSur,
  balcones,
  barandas,
  casona,
  franja,
  peldanos,
  portada,
  puertas,
  ventanas,
} from './casona.ts';
import { FLORES, HIERRO, TEJA } from './colores.ts';
import {
  canal,
  conMarco,
  deRejaSalida,
  MADERA,
  PIEDRA_CAFE,
  plano,
  portadaDeArco,
  relieve,
  sobreLaCalle,
  tabla,
} from './piezas.ts';
import type { Receta } from './receta.ts';

// Calle 5, de la carrera 9 a la 8. Los puestos salen de quince fotos seguidas de kaxtillo (29-07-2016),
// ajustadas entre sí y con los linderos de OpenStreetMap: ±1 m. Las alturas son estimadas (±0,5 m), y también
// los vuelos y los fondos. Los letreros de esas fotos no van: nadie ha confirmado que esos locales sigan.
// Los frentes de estas mismas casas sobre la carrera 8 no tienen receta: los llenan las estimadas. El claustro da a la 9: `carrera-9-calle-4.ts`.

/** Metros desde la carrera 9 hacia el oriente, y metros hacia el sur desde el eje de la calle. */
const punto = sobreLaCalle([-76.6086567, 2.4421844], [-76.6077846, 2.4418969]);

const BLANCO = 0xf4f2ec;
const LADRILLO = 0x8f7463;
const NARANJA = 0xa86a52;

/** Remate de ladrillo de dos hiladas, más ancho arriba. */
const cornisita = (en: readonly number[], base: number, ancho: number, color: number) => [
  relieve(en, ancho, base, 0.12, 0.1, color),
  relieve(en, ancho + 0.25, base + 0.12, 0.12, 0.18, color),
];

// --- Acera norte: el claustro ---

const enElClaustro = alNorte(5.88, 77.52);
const PISO_DEL_CLAUSTRO = 4.2;
const VENTANAS_DEL_CLAUSTRO = enElClaustro([11.4, 20.9, 30.4, 39.3, 45.8, 61, 67.2, 74.2]);
const ARCOS_DEL_CLAUSTRO = enElClaustro([11.4, 20.9, 30.4, 39.3, 46, 53.9, 61, 67.2, 74.2]);
const [PORTADA_DEL_CLAUSTRO = 0] = enElClaustro([42.8]);
const ALERO_DEL_CLAUSTRO = 8;

/** Muro blanco de 72 m: ventanas con marco de ladrillo abajo y balcones de arco arriba. */
const frentesDelClaustro: Receta = casona(
  ALERO_DEL_CLAUSTRO,
  { muro: BLANCO, techo: TEJA, hierro: HIERRO },
  {
    sur: [
      franja(3.8, 0.2, 0.08),
      franja(4, 0.18, 0.18),
      {
        tipo: 'vano',
        en: VENTANAS_DEL_CLAUSTRO,
        ancho: 0.8,
        base: 0.6,
        alto: 2.3,
        fondo: 0.3,
        marco: { ancho: 0.22, color: LADRILLO },
      },
      relieve(VENTANAS_DEL_CLAUSTRO, 1.5, 3.12, 0.12, 0.16, LADRILLO),
      {
        tipo: 'vano',
        en: ARCOS_DEL_CLAUSTRO,
        ancho: 0.9,
        base: PISO_DEL_CLAUSTRO,
        alto: 2.5,
        forma: 'arco',
        fondo: 0.3,
        marco: { ancho: 0.18, color: LADRILLO },
      },
      { ...barandas(ARCOS_DEL_CLAUSTRO, 1.15, PISO_DEL_CLAUSTRO, 0.95, 0.45), cantidad: 6 },
      materas(ARCOS_DEL_CLAUSTRO, PISO_DEL_CLAUSTRO + 0.9, FLORES, 0.55),
      ...portada(PORTADA_DEL_CLAUSTRO, { alto: 2.85, dintel: 0.45, piedra: LADRILLO }),
      banderas(enElClaustro([43.9]), PISO_DEL_CLAUSTRO, COLOMBIA),
      puertas(enElClaustro([52.7]), 1.25),
      faroles(enElClaustro([23.7, 40.7, 58.5, 76.9]), 2.6, 0.7),
      canal(71.5, ALERO_DEL_CLAUSTRO),
    ],
    occidente: costadoDelClaustro,
  },
);
const claustro: Receta = {
  ...frentesDelClaustro,
  fachada: { ...frentesDelClaustro.fachada, cuerpos: [alaDelClaustro] },
};

// --- Acera sur ---

const PISO = 3.7;
const ALERO = 7.6;
const FRISO = 6.95;

interface CasaGemela {
  readonly enCasa: (puestos: readonly number[]) => readonly number[];
  readonly desde: number;
  readonly hasta: number;
  readonly centro: number;
  readonly balcones: readonly number[];
  readonly color: number;
}

/**
 * Media casa de ladrillo: molduras, balcones con marco y, en el centro, portada de arco con el balcón ancho
 * encima. Las dos mitades son iguales y una es espejo de la otra; solo cambia la pintura.
 */
const gemela = ({ enCasa, desde, hasta, centro, balcones: ejes, color }: CasaGemela): Detalle[] => {
  const medio = enCasa([(desde + hasta) / 2]);
  const largo = hasta - desde;
  const [eje = 0] = enCasa([centro]);
  const en = enCasa(ejes);
  return [
    relieve(medio, largo, PISO - 0.24, 0.12, 0.1, color),
    relieve(medio, largo, PISO - 0.12, 0.12, 0.22, color),
    relieve(medio, largo, FRISO, 0.2, 0.1, color),
    conMarco(en, { ancho: 0.95, base: PISO, alto: 2.2, marco: 0.2, piedra: color }),
    relieve(en, 1.6, PISO + 2.38, 0.14, 0.13, color),
    { ...barandas(en, 1.5, PISO, 0.95, 0.35), cantidad: 8 },
    conMarco([eje], { ancho: 1.05, base: PISO, alto: 2.2, marco: 0.2, piedra: color }),
    // El arco ciego que corona la puerta del balcón.
    {
      tipo: 'vano',
      en: [eje],
      ancho: 1.05,
      base: PISO + 2.4,
      alto: 0.53,
      forma: 'arco',
      soloCara: true,
      color: BLANCO,
      marco: { ancho: 0.2, color },
    },
    relieve([eje - 1.75, eje + 1.75], 0.42, PISO, FRISO - PISO, 0.14, color),
    { ...barandas([eje], 3.1, PISO, 1, 0.6), cantidad: 14 },
    relieve([eje], 2.9, PISO - 0.4, 0.2, 0.42, color),
    ...portadaDeArco(eje, {
      ancho: 1.4,
      alto: 2.45,
      marco: 0.22,
      pilastra: 0.4,
      friso: 0.25,
      piedra: color,
    }),
  ];
};

const LINDERO_DE_LAS_GEMELAS = 29.2;
const enLasGemelas = alSur(3.57, 50.32);
/** OpenStreetMap la trae como una sola casa, y en las fotos lo es: la mitad de la carrera 9 está pintada. */
const casasGemelas: Receta = casona(
  ALERO,
  { muro: BLANCO, techo: TEJA, hierro: HIERRO },
  {
    norte: [
      ...gemela({
        enCasa: enLasGemelas,
        desde: 3.6,
        hasta: LINDERO_DE_LAS_GEMELAS,
        centro: 20.1,
        balcones: [7.2, 14.3, 25],
        color: NARANJA,
      }),
      ...gemela({
        enCasa: enLasGemelas,
        desde: LINDERO_DE_LAS_GEMELAS,
        hasta: 50.3,
        centro: 36.8,
        balcones: [31.1, 41.5, 45.7],
        color: LADRILLO,
      }),
      relieve(enLasGemelas([4]), 0.8, PISO, ALERO - PISO, 0.12, NARANJA),
      relieve(enLasGemelas([49.95]), 0.7, PISO, ALERO - PISO, 0.12, LADRILLO),
      conMarco(enLasGemelas([7.4, 11.7, 14.4, 25, 27.6]), {
        ancho: 1.05,
        base: 0,
        alto: 2.5,
        marco: 0.2,
        piedra: NARANJA,
      }),
      conMarco(enLasGemelas([45.9]), {
        ancho: 1.05,
        base: 0,
        alto: 2.5,
        marco: 0.16,
        piedra: NARANJA,
        hoja: NARANJA,
      }),
      puertas(enLasGemelas([31, 40.3, 43.4, 48.2]), 1.25),
      ventanas(enLasGemelas([48.3]), PISO, 2.2, 0.8),
      faroles(enLasGemelas([10.1, 29.8, 44.7]), 2.4, 0.7),
      canal(46.6, ALERO),
      bajantes(enLasGemelas([9.7, 17.2, 28.2, 33.2, 40, 47]), ALERO, PISO),
    ],
  },
);

const PRINCIPIO_DE_LA_BAJA = 53.6;
const ALERO_BAJO = 4.3;
const enLaBaja = alSur(PRINCIPIO_DE_LA_BAJA, 72.91);
const enLaAngosta = alSur(50.32, PRINCIPIO_DE_LA_BAJA);
const PIEDRA_DEL_ZOCALO = 0x8d8271;
const ARCO_DE_PIEDRA = 61.4;

/** Zócalo de piedra con recuadros, en un pedazo del frente. */
const zocaloDeRecuadros = (desde: number, hasta: number): Detalle[] => {
  const largo = hasta - desde;
  const cuantos = Math.round(largo / 0.8);
  const recuadros = Array.from(
    { length: cuantos },
    (_, i) => desde + ((i + 0.5) * largo) / cuantos,
  );
  const medio = enLaBaja([(desde + hasta) / 2]);
  return [
    relieve(medio, largo, 0, 0.85, 0.08, PIEDRA_DEL_ZOCALO),
    relieve(medio, largo, 0.85, 0.12, 0.14, PIEDRA_DEL_ZOCALO),
    plano(enLaBaja(recuadros), 0.2, 0.09, tabla(0.5, 0.5), 0xa2978a),
  ];
};

/** De un piso, con portada de arco en piedra. Al occidente lleva una casa angosta de dos pisos, de un balcón. */
const casaBaja: Receta = {
  altura: ALERO_BAJO,
  fachada: {
    ...casona(
      ALERO_BAJO,
      { muro: BLANCO, techo: TEJA, hierro: HIERRO },
      {
        norte: [
          ...zocaloDeRecuadros(PRINCIPIO_DE_LA_BAJA + 0.05, ARCO_DE_PIEDRA - 1.1),
          ...zocaloDeRecuadros(ARCO_DE_PIEDRA + 1.1, 72.85),
          ...deRejaSalida(enLaBaja([55.4, 58.6, 65.8, 70.4])),
          {
            tipo: 'vano',
            en: enLaBaja([ARCO_DE_PIEDRA]),
            ancho: 1.45,
            base: 0,
            alto: 2.75,
            forma: 'arco',
            fondo: 0.4,
            color: MADERA,
            marco: { ancho: 0.35, color: PIEDRA_CAFE },
          },
          faroles(enLaBaja([68.3]), 2.2, 0.7),
          desagues(enLaBaja([57, 63.8, 69.3]), ALERO_BAJO),
        ],
      },
    ).fachada,
    cuerpos: [
      {
        contorno: [
          punto(50.32, 3.41),
          punto(PRINCIPIO_DE_LA_BAJA, 3.46),
          punto(PRINCIPIO_DE_LA_BAJA, 13.5),
          punto(50.15, 13.45),
        ],
        altura: ALERO,
        techo: 'teja',
        colores: {
          muro: BLANCO,
          techo: TEJA,
          carpinteria: 0x2a211d,
          hierro: HIERRO,
          piedra: 0xf8f7f3,
        },
        frentes: [
          {
            mira: 'norte',
            pisos: [],
            detalles: [
              ...balcones(enLaAngosta([51.95]), { piso: PISO, ancho: 1.7, barrotes: 8 }),
              puertas(enLaAngosta([52]), 1.4),
            ],
          },
        ],
      },
    ],
  },
};

const PISO_DE_LA_ESQUINA = 3.7;
const ALERO_DE_LA_ESQUINA = 7.8;
const enLaEsquina = alSur(72.91, 98.12);
const BALCONES_DE_LA_ESQUINA = enLaEsquina([75.1, 80, 89.3, 94.8]);
const [PORTADA_DE_LA_ESQUINA = 0] = enLaEsquina([85.1]);
const VANOS_DE_ARRIBA = [...BALCONES_DE_LA_ESQUINA, PORTADA_DE_LA_ESQUINA];

/** Cinco balcones con remates de ladrillo sueltos; el del centro descansa en la portada de piedra. */
const casaDeLaEsquina: Receta = casona(
  ALERO_DE_LA_ESQUINA,
  { muro: BLANCO, techo: TEJA, hierro: HIERRO },
  {
    norte: [
      franja(PISO_DE_LA_ESQUINA - 0.25, 0.2, 0.08),
      conMarco(VANOS_DE_ARRIBA, {
        ancho: 0.95,
        base: PISO_DE_LA_ESQUINA,
        alto: 2.2,
        marco: 0.18,
        piedra: LADRILLO,
      }),
      ...cornisita(VANOS_DE_ARRIBA, 6.45, 1.15, LADRILLO),
      { ...barandas(BALCONES_DE_LA_ESQUINA, 1.45, PISO_DE_LA_ESQUINA, 0.95, 0.4), cantidad: 7 },
      relieve(BALCONES_DE_LA_ESQUINA, 1.25, PISO_DE_LA_ESQUINA - 0.3, 0.16, 0.32, LADRILLO),
      relieve(BALCONES_DE_LA_ESQUINA, 0.95, PISO_DE_LA_ESQUINA - 0.44, 0.14, 0.2, LADRILLO),
      materas(BALCONES_DE_LA_ESQUINA, PISO_DE_LA_ESQUINA + 0.9, FLORES, 0.5),
      { ...barandas([PORTADA_DE_LA_ESQUINA], 3, PISO_DE_LA_ESQUINA, 1, 0.6), cantidad: 14 },
      ...portada(PORTADA_DE_LA_ESQUINA, { alto: 2.7, dintel: 0.6, piedra: PIEDRA_CAFE }),
      peldanos([PORTADA_DE_LA_ESQUINA], 2),
      puertas(enLaEsquina([75, 80.1, 89.3]), 1.15),
      faroles(enLaEsquina([96.6]), 2.6, 0.7),
      canal(25.1, ALERO_DE_LA_ESQUINA),
      desagues(enLaEsquina([77.6, 82.6, 87.4, 92]), ALERO_DE_LA_ESQUINA),
    ],
  },
);

export const calle5Carrera8: Readonly<Record<string, Receta>> = {
  'conjunto-9900485': claustro,
  'conjunto-9900495': casasGemelas,
  'conjunto-9900494': casaBaja,
  'conjunto-9900493': casaDeLaEsquina,
};
