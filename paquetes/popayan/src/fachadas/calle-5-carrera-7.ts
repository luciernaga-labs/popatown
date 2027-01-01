import type { Coordenada, Detalle } from '@popatown/core';
import { bajantes, desagues, faroles, matas } from './adornos.ts';
import { colaDeLaCarrera8, costadoDeLaCarrera8, muroDeLaCarrera8 } from './carrera-8.ts';
import {
  alNorte,
  alSur,
  balcones,
  barandas,
  casona,
  entre,
  franja,
  loQueBaja,
  puertas,
  puertasEnBajada,
  ventanas,
} from './casona.ts';
import { FLORES, HIERRO, TEJA } from './colores.ts';
import {
  balconesConMarco,
  canal,
  conMarco,
  MADERA,
  PIEDRA_CAFE,
  portadaDeArco,
  relieve,
  sobreLaCalle,
} from './piezas.ts';
import type { Receta } from './receta.ts';

// Calle 5, de la carrera 8 a la 7. Los puestos salen de once fotos seguidas de kaxtillo (29-07-2016),
// ajustadas entre sí y con los linderos de OpenStreetMap: ±1 m. Las alturas son estimadas, y también los
// vuelos y los fondos. Los letreros de esas fotos no van: nadie ha confirmado que esos locales sigan.
// Los muros se corrieron a lo ancho, hasta 2,9 m, para que la calle quede derecha y de 10 m: ver `cuadras`.

/** Metros desde la carrera 8 hacia el oriente, y metros hacia el sur desde el eje de la calle. */
const punto = sobreLaCalle([-76.6077826, 2.4419025], [-76.6069105, 2.4415971]);
/** Dos centímetros por detrás de la línea de la calle, para que no recorte el muro. */
const MURO = 5.02;
const lote = (puntos: readonly (readonly [number, number])[]): Coordenada[] =>
  puntos.map(([s, t]) => punto(s, t));

const BLANCO = 0xf4f2ec;
const LADRILLO = 0x8f7463;
const OCRE = 0xc4ab7c;
const ROJO = 0x7f453c;
const PISO = 4.3;
const ALERO = 8;

/** Balcón de hierro con marco de color y repisa escalonada. */
const conRepisa = (
  en: readonly number[],
  { marco, repisa, barrotes = 7 }: { marco: number; repisa: number; barrotes?: number },
): readonly Detalle[] => [
  ...balconesConMarco(en, { piso: PISO, ancho: 1.6, barrotes, marco: 0.18, piedra: marco }),
  relieve(en, 1.4, PISO - 0.32, 0.14, 0.4, repisa),
  relieve(en, 1.1, PISO - 0.46, 0.14, 0.25, repisa),
];

/** Moldura entre los dos pisos en un pedazo del frente. */
const molduraEntre = (
  enCasa: (puestos: readonly number[]) => readonly number[],
  [desde, hasta]: readonly [number, number],
  [base, alto, vuelo]: readonly [number, number, number],
  color: number,
): Detalle => relieve(enCasa([(desde + hasta) / 2]), hasta - desde, base, alto, vuelo, color);

// --- Acera norte ---

const enLaDeLadrillo = alNorte(3.5, 46.2);
const EJES_LADRILLO = enLaDeLadrillo([5.6, 10, 25.1, 29.7]);
const [PORTADA = 0] = enLaDeLadrillo([17.3]);
/** La calle baja 1,2 m hasta la esquina de la carrera 8. */
const HACIA_LA_8 = { alta: 22, caida: 0.029 } as const;
const EJES_OCRES = enLaDeLadrillo([33.6, 39.3, 44]);

/** La de la esquina: marcos de ladrillo y portada de piedra; hacia el oriente cambia a repisas ocre. */
const casaDeLadrillo: Receta = {
  altura: ALERO,
  fachada: {
    ...casona(
      ALERO,
      { muro: BLANCO, techo: TEJA, hierro: HIERRO },
      {
        sur: [
          molduraEntre(enLaDeLadrillo, [3.6, 31.6], [PISO - 0.2, 0.2, 0.12], LADRILLO),
          molduraEntre(enLaDeLadrillo, [31.6, 46.15], [PISO - 0.2, 0.2, 0.12], OCRE),
          ...conRepisa([...EJES_LADRILLO, PORTADA], { marco: LADRILLO, repisa: LADRILLO }),
          ...conRepisa(EJES_OCRES, { marco: BLANCO, repisa: OCRE }),
          conMarco(enLaDeLadrillo([12.3]), {
            ancho: 0.95,
            base: PISO + 0.5,
            alto: 1.9,
            marco: 0.18,
            piedra: LADRILLO,
          }),
          ...portadaDeArco(PORTADA, {
            ancho: 1.5,
            alto: 2.75 - loQueBaja(HACIA_LA_8, PORTADA),
            friso: 0.3,
          }),
          ...puertasEnBajada(
            HACIA_LA_8,
            enLaDeLadrillo([5.2, 8.6, 13.6, 24.6, 28.3, 32.8, 36.1, 44.3]),
            1.3,
          ),
          ventanas(enLaDeLadrillo([11.2, 38.9, 41.9]), 0.4, 2.3, 1.2),
          faroles(enLaDeLadrillo([22]), 2.5),
          canal(42.6, ALERO),
          desagues(enLaDeLadrillo([7.8, 14.6, 21.5, 27.4, 36.5, 41.6]), ALERO),
        ],
        occidente: costadoDeLaCarrera8,
      },
    ).fachada,
    cuerpos: [colaDeLaCarrera8],
  },
  contorno: [
    ...lote([
      [46.2, -MURO],
      [46.9, -33.2],
      [41.8, -33.3],
      [41.6, -25.7],
      [36.6, -25.8],
      [36.8, -33.4],
      [33.5, -33.5],
      [33.6, -37.8],
      [11.1, -38.3],
    ]),
    ...muroDeLaCarrera8,
  ],
};

/** Dónde empieza el muro blanco y liso que sigue hasta el parque. */
const LINDERO = 57.3;
const enLaRoja = alNorte(46.2, LINDERO);
const enLaBlanca = alNorte(LINDERO, 68);
const ALERO_BLANCO = 8.5;
const BALCONES_ROJOS = enLaRoja([52, 55.6]);

/**
 * OpenStreetMap la dibuja entera; en las fotos son una casa angosta de marcos rojos y el comienzo del muro
 * blanco que llega al parque.
 */
const casaRojaDelNorte: Receta = {
  altura: ALERO,
  fachada: {
    ...casona(
      ALERO,
      { muro: BLANCO, techo: TEJA, hierro: HIERRO },
      {
        sur: [
          ...conRepisa(enLaRoja([47.8]), { marco: BLANCO, repisa: OCRE }),
          conMarco(BALCONES_ROJOS, {
            ancho: 1.1,
            base: PISO,
            alto: 2.45,
            marco: 0.2,
            piedra: ROJO,
          }),
          { ...barandas(BALCONES_ROJOS, 1.7, PISO, 1, 0.45), cantidad: 7 },
          // El balcón descansa en una sola moldura roja, gruesa y de lado a lado.
          molduraEntre(enLaRoja, [49.4, LINDERO - 0.05], [PISO - 0.2, 0.22, 0.55], ROJO),
          molduraEntre(enLaRoja, [49.4, LINDERO - 0.05], [PISO - 0.45, 0.25, 0.3], ROJO),
          puertas(enLaRoja([47.4, 51.8, 55.3]), 1.2),
          faroles(enLaRoja([49.8]), 2.7, 0.7),
          desagues(enLaRoja([49, 56.9]), ALERO),
        ],
      },
    ).fachada,
    cuerpos: [
      {
        contorno: lote([
          [LINDERO, -MURO],
          [68, -MURO],
          [68.45, -23.6],
          [LINDERO, -23.6],
        ]),
        altura: ALERO_BLANCO,
        techo: 'teja',
        colores: {
          muro: 0xf1eee7,
          techo: TEJA,
          carpinteria: 0x2a211d,
          hierro: HIERRO,
          piedra: 0xf8f7f3,
        },
        frentes: [
          {
            mira: 'sur',
            pisos: [],
            detalles: [
              franja(),
              ...balcones(enLaBlanca([62.6])),
              matas(enLaBlanca([62.6]), 5.4, { ancho: 1.2, caida: 0.5, flores: FLORES }),
              // Tres puertas blancas de arco bajo, muy seguidas.
              {
                tipo: 'vano',
                en: enLaBlanca([58.5, 60.4, 62.3]),
                ancho: 1.05,
                base: 0,
                alto: 2.85,
                forma: 'rebajado',
                fondo: 0.4,
              },
              puertas(enLaBlanca([64.9, 67]), 1.2),
              desagues(enLaBlanca([65.6]), ALERO_BLANCO),
            ],
          },
        ],
      },
    ],
  },
  contorno: lote([
    [46.2, -MURO],
    [68, -MURO],
    [68.6, -29.4],
    [65, -29.5],
    [58.1, -29.7],
    [58, -23.7],
    [51.9, -23.9],
    [52.1, -33.1],
    [50.6, -33.1],
    [46.9, -33.2],
  ]),
};

const enLaDelParque = alNorte(68, 96.8);
/** Lo que el costado de la calle 5 muestra de la casa del parque: su receta está en `occidente.ts`. */
export const costadoDeLaCalle5: readonly Detalle[] = [
  franja(),
  ...balcones(enLaDelParque([69, 72.5, 76.7, 85.5, 91.9])),
  // Entre el tercer balcón y el cuarto hay una ventana sin balcón, con repisa.
  ventanas(enLaDelParque([80.1]), 4.75, 2.05, 0.95),
  relieve(enLaDelParque([80.1]), 1.35, 4.6, 0.14, 0.16),
  {
    tipo: 'vano',
    en: enLaDelParque([71.6]),
    ancho: 1.25,
    base: 0,
    alto: 2.95,
    forma: 'arco',
    fondo: 0.45,
    marco: { ancho: 0.32, color: LADRILLO },
  },
  ventanas(enLaDelParque([73.9]), 2.2, 0.75, 0.4),
  puertas(enLaDelParque([75.4]), 1.1),
  puertas(enLaDelParque([79]), 1.5),
  puertas(enLaDelParque([89.6]), 1),
  faroles(enLaDelParque([77.3]), 2.5),
  desagues(enLaDelParque([70.8, 78.4, 83, 88.7, 94.5]), ALERO_BLANCO),
];
/** Las dos casas del parque que hacen esquina, con el muro de la calle 5 en su línea. */
export const lotesDelParque = {
  norte: lote([
    [68, -MURO],
    [96.8, -MURO],
    [97.6, -38.2],
    [65.3, -39],
    [65, -29.5],
    [68.6, -29.4],
  ]),
  // En la foto la esquina está cortada; OpenStreetMap la trae entera. El corte es estimado.
  sur: lote([
    [85.8, MURO],
    [97.3, MURO],
    [98.8, 6.5],
    [98.3, 20.3],
    [87, 20],
    [85.3, 19.9],
  ]),
};

// --- Acera sur ---

const ALERO_BAJO = 4.6;
const enLaBaja = alSur(3.7, 26.5);
/** De un piso, en la esquina con la carrera 8. Las dos puertas junto a la esquina son estimadas. */
const casaBaja: Receta = {
  ...casona(
    ALERO_BAJO,
    { muro: BLANCO, techo: TEJA, hierro: HIERRO },
    {
      norte: [
        puertas(enLaBaja([6.2, 10, 13.4, 15.6, 19.9, 25.2]), 1.2),
        ventanas(enLaBaja([17.8]), 0.3, 2.4, 0.9),
        ventanas(enLaBaja([22.8]), 2.1, 0.75, 0.7),
        canal(22.7, ALERO_BAJO),
        desagues(enLaBaja([8, 14.5, 21.4]), ALERO_BAJO),
      ],
    },
  ),
  contorno: lote([
    [26.5, MURO],
    [26.3, 10.8],
    [20.7, 10.7],
    [20.6, 12.7],
    [12.2, 12.4],
    [12, 20.8],
    [3.3, 20.6],
    [3.7, MURO],
  ]),
};

const enLaDelArco = alSur(26.5, 49.4);
const EJES_DEL_ARCO = enLaDelArco([29, 33.2, 37.2, 41.9, 46.3]);
/** Marcos de ladrillo, cinco balcones y una puerta de arco de piedra. */
const casaDelArco: Receta = {
  ...casona(
    ALERO,
    { muro: BLANCO, techo: TEJA, hierro: HIERRO },
    {
      norte: [
        franja(PISO - 0.2, 0.2, 0.08),
        ...conRepisa(EJES_DEL_ARCO, { marco: LADRILLO, repisa: 0xf8f7f3, barrotes: 8 }),
        {
          tipo: 'vano',
          en: enLaDelArco([36.7]),
          ancho: 1.5,
          base: 0,
          alto: 3,
          forma: 'arco',
          fondo: 0.4,
          color: MADERA,
          marco: { ancho: 0.3, color: PIEDRA_CAFE },
        },
        puertas(enLaDelArco([29.2, 32.6, 40.4, 42.9, 45.3, 47.8]), 1.2),
        faroles(enLaDelArco([34.8]), 2.6, 0.7),
        canal(22.8, ALERO),
        bajantes(entre(EJES_DEL_ARCO, [0, 2, 3]), ALERO, 6.6),
      ],
    },
  ),
  contorno: lote([
    [49.4, MURO],
    [48.9, 15.4],
    [48.4, 40.6],
    [38.8, 40.3],
    [38.9, 36.7],
    [33.5, 36.6],
    [33.5, 38.9],
    [30.8, 38.8],
    [25.5, 38.7],
    [26, 21.2],
    [26.3, 10.8],
    [26.5, MURO],
  ]),
};

const enLaRojaDelSur = alSur(49.4, 68.1);
const EJES_ROJOS = enLaRojaDelSur([53.3, 58.1, 62, 65.8]);
/** Marcos rojos y una moldura roja corrida que recibe los balcones. */
const casaRojaDelSur: Receta = {
  ...casona(
    ALERO,
    { muro: BLANCO, techo: TEJA, hierro: HIERRO },
    {
      norte: [
        relieve([0], 18.65, PISO - 0.2, 0.22, 0.5, ROJO),
        relieve([0], 18.65, PISO - 0.38, 0.2, 0.22, ROJO),
        conMarco(EJES_ROJOS, { ancho: 1.05, base: PISO, alto: 2.45, marco: 0.2, piedra: ROJO }),
        { ...barandas(EJES_ROJOS, 1.65, PISO, 1, 0.42), cantidad: 7 },
        // Portón del parqueadero, donde lo trae el mapa. En las fotos sale 2 m más al occidente.
        puertas(enLaRojaDelSur([54]), 2.4),
        puertas(enLaRojaDelSur([51.2, 57.6, 64.2, 66.8]), 1.15),
        puertas(enLaRojaDelSur([61]), 1.15, ROJO),
        faroles(enLaRojaDelSur([50]), 2.6, 0.7),
        canal(18.6, ALERO),
        bajantes(entre(EJES_ROJOS, [0, 1, 2]), ALERO, 6.6),
      ],
    },
  ),
  contorno: lote([
    [68.1, MURO],
    [67.4, 19.4],
    [59, 19.2],
    [59.1, 15.7],
    [53.6, 15.5],
    [48.9, 15.4],
    [49.4, MURO],
  ]),
};

const enLaAngosta = alSur(68.1, 77.1);
/** Dos balcones con marcos de ladrillo. */
const casaAngosta: Receta = {
  ...casona(
    ALERO,
    { muro: BLANCO, techo: TEJA, hierro: HIERRO },
    {
      norte: [
        franja(PISO - 0.2, 0.2, 0.08),
        ...conRepisa(enLaAngosta([69.7, 73.6]), {
          marco: LADRILLO,
          repisa: 0xf8f7f3,
          barrotes: 8,
        }),
        puertas(enLaAngosta([69.8, 72.7, 75.7]), 1.2),
        faroles(enLaAngosta([71.2]), 2.6),
        canal(8.9, ALERO),
        bajantes(enLaAngosta([71.6]), ALERO, 6.6),
        desagues(enLaAngosta([76.4]), ALERO),
      ],
    },
  ),
  contorno: lote([
    [77.1, MURO],
    [76.9, 11.5],
    [71.3, 11.3],
    [71.1, 16],
    [76.8, 16.2],
    [76.7, 19.7],
    [71.9, 19.6],
    [67.4, 19.4],
    [68.1, MURO],
  ]),
};

const HOJA_CAFE = 0x5b3626;
const ALERO_DE_LA_LISA = 7.8;
const enLaLisa = alSur(77.1, 85.8);
/** Muro liso, sin marcos, con puertas de madera café y rejas adornadas. */
const casaLisa: Receta = {
  ...casona(
    ALERO_DE_LA_LISA,
    { muro: 0xf5f3ee, techo: TEJA, hierro: HIERRO },
    {
      norte: [
        franja(3.85, 0.15, 0.06),
        ...balcones(enLaLisa([78.5, 82.2]), {
          piso: 4.1,
          ancho: 1.6,
          color: HOJA_CAFE,
          barrotes: 8,
        }),
        puertas(enLaLisa([78.1, 80.3, 82.3, 84.3]), 1.15),
        canal(8.6, ALERO_DE_LA_LISA),
        bajantes(enLaLisa([80.4, 84.4]), ALERO_DE_LA_LISA, 5.4),
      ],
    },
  ),
  contorno: lote([
    [85.8, MURO],
    [85.3, 19.9],
    [81.6, 19.8],
    [76.7, 19.7],
    [76.8, 16.2],
    [76.9, 11.5],
    [77.1, MURO],
  ]),
};

const enLaDelBalcon = alSur(85.8, 97.3);
/** El costado de la casa del balcón de madera: un solo balcón de hierro antes del esquinero. */
export const costadoSurDeLaCalle5: readonly Detalle[] = [
  franja(3.5, 0.2, 0.07),
  ...balcones(enLaDelBalcon([87]), { piso: 3.8, ancho: 1.6, color: HOJA_CAFE }),
  puertas(enLaDelBalcon([87.2, 92.6]), 1.1),
  faroles(enLaDelBalcon([91.3]), 2.4),
  bajantes(enLaDelBalcon([89]), 7.5, 5),
];

export const calle5Carrera7: Readonly<Record<string, Receta>> = {
  'conjunto-9900486': casaDeLadrillo,
  'edificio-712154999': casaRojaDelNorte,
  'edificio-712155023': casaBaja,
  'conjunto-9900497': casaDelArco,
  'edificio-712155053': casaRojaDelSur,
  'edificio-712155049': casaAngosta,
  'edificio-712155048': casaLisa,
};
