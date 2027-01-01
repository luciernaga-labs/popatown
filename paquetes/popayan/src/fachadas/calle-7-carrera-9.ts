import type { Detalle, Pieza } from '@popatown/core';
import { faroles } from './adornos.ts';
import {
  alNorte,
  alSur,
  balcones,
  barandas,
  casona,
  franja,
  puertas,
  rejas,
  ventanas,
  ventanasDeReja,
} from './casona.ts';
import { HIERRO, TEJA } from './colores.ts';
import { conHoja } from './hojas.ts';
import { arcoDe, canal, conMarco, plano, relieve, type Trazo, zocalo } from './piezas.ts';
import type { Receta } from './receta.ts';

// Calle 7, de la carrera 9 a la 10. Casas, puertas, ventanas y colores se vieron en la serie de kaxtillo en Mapillary
// (21-05-2020) y, la esquina de la carrera 9, también en la suya del 6-02-2017. Los puestos salen de la perspectiva
// (±1 m; ±3 m llegando a la carrera 9) y las alturas son a ojo (±0,5 m). Sin letreros ni grafitis. Todo se cuenta en
// metros desde la punta occidental de cada casa.

const BLANCO = 0xf4f2ec;
const VIEJO = 0xe3ddcf;
const TEJA_VIEJA = 0x6f5045;
const COLORES = { muro: BLANCO, techo: TEJA, hierro: HIERRO } as const;
const NEGRO = 0x2a2725;
const PERSIANA = 0x6f716e;
const GRIS = 0x8f8e88;
const CAFE = 0x4a3226;
const MADERA_ROJIZA = 0x6e3a26;
const ROJO = 0x7b3527;
const BLANCO_DE_REJA = 0xd9d8d2;

const UN_PISO = 4.3;
/** Las tres de alero de tablilla son de un piso, pero más altas que sus vecinas. */
const UN_PISO_ALTO = 4.9;
const DOS_PISOS = 7.4;
const PISO = 4;

/** Reja alta con su copete labrado, resumido en una tira. */
const conCopete = (en: readonly number[], ancho = 1.3, postigos = NEGRO): readonly Detalle[] => [
  ventanas(en, 0.9, 2.3, ancho, postigos),
  rejas(en, 0.8, 2.6, ancho + 0.1),
  relieve(en, ancho * 0.5, 3.4, 0.18, 0.08, HIERRO),
];

// --- Acera sur. Quien la mira tiene la carrera 10 a la derecha ---

/** Puerta de madera rojiza con balcón de hierro abombado, sobre repisa. */
const balconesDeBarriga = (en: readonly number[]): readonly Detalle[] => {
  const ancho = 1.9;
  const hierro = (centro: readonly [number, number, number], medidas: typeof centro): Pieza => ({
    forma: 'caja',
    centro,
    medidas,
    color: HIERRO,
  });
  return [
    ...conHoja('balcon', [ventanas(en, PISO, 2.4, 1.3, MADERA_ROJIZA)]),
    relieve(en, ancho + 0.2, PISO - 0.28, 0.28, 0.55, BLANCO),
    {
      tipo: 'adorno',
      en,
      base: PISO,
      piezas: [
        hierro([0, 0.95, 0.5], [ancho, 0.05, 0.05]),
        hierro([-ancho / 2, 0.95, 0.25], [0.05, 0.05, 0.5]),
        hierro([ancho / 2, 0.95, 0.25], [0.05, 0.05, 0.5]),
        ...Array.from({ length: 7 }, (_, i): Pieza => {
          const lado = (i / 6 - 0.5) * ancho;
          return {
            forma: 'tubo',
            puntos: [
              [[lado, 0, 0.48], 0.016],
              [[lado, 0.3, 0.72], 0.016],
              [[lado, 0.95, 0.5], 0.016],
            ],
            lados: 3,
            color: HIERRO,
          };
        }),
      ],
    },
  ];
};

const enLaDeBarriga = alSur(0, 10);
/** La carrera 10, contada desde la calle 7, que queda a la izquierda. */
const enLaCarrera10 = alNorte(0, 20);
/** La esquina de la carrera 10. Por la carrera se ven los primeros 6 m; lo demás va liso. */
const esquinaDeBarriga: Receta = casona(DOS_PISOS, COLORES, {
  norte: [
    ...balconesDeBarriga(enLaDeBarriga([2.4, 5.1])),
    ...ventanasDeReja(enLaDeBarriga([7.9]), 0.9, undefined, 4.5, 1.9),
    franja(3.7, 0.2),
    puertas(enLaDeBarriga([2.4]), 1.5, NEGRO),
    ...conHoja('dos-hojas', [puertas(enLaDeBarriga([5.1, 7.7]), 1.15, MADERA_ROJIZA)]),
    canal(10, DOS_PISOS),
  ],
  occidente: [
    ...balconesDeBarriga(enLaCarrera10([2.4, 5])),
    franja(3.7, 0.2),
    ventanas(enLaCarrera10([2.4]), 0.8, 2.3, 1.8, 0x49616c),
    rejas(enLaCarrera10([2.4]), 0.7, 2.6, 1.9),
    puertas(enLaCarrera10([5]), 1.6, NEGRO),
  ],
});

const LADRILLO_CLARO = 0xa08a6c;
const enLaDelBalcon = alSur(0, 8);
const casaDelBalconCorrido: Receta = casona(
  7,
  { ...COLORES, hierro: BLANCO_DE_REJA },
  {
    norte: [
      ventanas(enLaDelBalcon([0.8]), 4.4, 1.5, 0.7, CAFE),
      ventanas(enLaDelBalcon([3, 4.9, 6.9]), PISO, 2.3, 0.9, MADERA_ROJIZA),
      { ...barandas(enLaDelBalcon([5]), 5.4, PISO, 0.95, 0.7), cantidad: 16 },
      zocalo(LADRILLO_CLARO, 0.95),
      ...ventanasDeReja(enLaDelBalcon([2.3, 4.7]), 1.7, undefined, 1.15, 1.9),
      puertas(enLaDelBalcon([7.1]), 1, CAFE),
      relieve(enLaDelBalcon([6.4, 7.8]), 0.32, 0.95, 2, 0.05, LADRILLO_CLARO),
    ],
  },
);

const enLaDeDosTonos = alSur(0, 10);
/** Blanca arriba y gris abajo, con ventanas pequeñas y altas de reja abombada. */
const casaDeDosTonos: Receta = casona(
  UN_PISO_ALTO,
  { ...COLORES, techo: TEJA_VIEJA },
  {
    norte: [
      zocalo(GRIS, 1.3),
      ventanas(enLaDeDosTonos([2.3, 8.2]), 1.9, 1.7, 0.75, 0x5d6b6c),
      { ...barandas(enLaDeDosTonos([2.3, 8.2]), 0.9, 1.75, 0.65, 0.18), cantidad: 3 },
      faroles(enLaDeDosTonos([4.4]), 2.8, 0.75),
      conMarco(enLaDeDosTonos([5.6]), {
        ancho: 1,
        base: 0,
        alto: 2.7,
        marco: 0.2,
        piedra: GRIS,
        hoja: 0xa9a8a1,
      }),
    ],
  },
);

const enLaRaspada = alSur(0, 8);
/** Revoque gris café raspado y puertas de dos hojas con calado encima. */
const casaRaspada: Receta = casona(
  UN_PISO_ALTO,
  { ...COLORES, muro: 0xa39a8a, techo: TEJA_VIEJA },
  {
    norte: [
      zocalo(0x85827b, 1.3),
      ...conHoja('dos-hojas', [puertas(enLaRaspada([1.2, 6.4]), 1.4, CAFE)]),
      relieve(enLaRaspada([1.2, 6.4]), 1.5, 2.72, 0.32, 0.03, NEGRO),
      ventanas(enLaRaspada([3.9]), 1.75, 1.5, 1.2, 0xb9bcb6),
      { ...barandas(enLaRaspada([3.9]), 1.2, 1.75, 1.5, 0), cantidad: 3 },
    ],
  },
);

const AMARILLO = 0xc79a2e;
const enLaDelParqueadero = alSur(0, 8.5);
/** El parqueadero del sur: portón de madera y jambas a rayas amarillas y negras. */
const casaDelPortonNaranja: Receta = casona(
  UN_PISO_ALTO,
  { ...COLORES, techo: TEJA_VIEJA },
  {
    norte: [
      puertas(enLaDelParqueadero([2.5]), 3, 0xa4562b),
      relieve(enLaDelParqueadero([0.75, 4.25]), 0.3, 0, 1.6, 0.04, AMARILLO),
      relieve(enLaDelParqueadero([0.75, 4.25]), 0.3, 0.45, 0.35, 0.05, NEGRO),
      relieve(enLaDelParqueadero([0.75, 4.25]), 0.3, 1.1, 0.3, 0.05, NEGRO),
      faroles(enLaDelParqueadero([5]), 2.8, 0.75),
      puertas(enLaDelParqueadero([6.5]), 1.9, PERSIANA),
    ],
  },
);

const enLaDeRejaBlanca = alSur(0, 8);
const casaDeRejaBlanca: Receta = casona(
  4.1,
  { ...COLORES, techo: TEJA_VIEJA, hierro: BLANCO_DE_REJA },
  {
    norte: [
      puertas(enLaDeRejaBlanca([1.2]), 0.95, GRIS),
      rejas(enLaDeRejaBlanca([1.2]), 0, 2.7, 0.95),
      ...ventanasDeReja(enLaDeRejaBlanca([4.1]), 1.6, undefined, 1.3, 1.6),
      puertas(enLaDeRejaBlanca([6.9]), 0.9, 0xa3a9b0),
    ],
  },
);

const enLaRoja = alSur(0, 8.5);
const casaDelPortonRojo: Receta = casona(UN_PISO, COLORES, {
  norte: [
    ...conHoja('porton', [puertas(enLaRoja([1.8]), 2.5, ROJO)]),
    ...conCopete(enLaRoja([5]), 1.4, 0x254a33),
    puertas(enLaRoja([7.3]), 1.1, ROJO),
    canal(8.5, UN_PISO),
  ],
});

const enLaDelCanalVerde = alSur(0, 11);
const casaDelCanalVerde: Receta = casona(UN_PISO, COLORES, {
  norte: [
    ...conCopete(enLaDelCanalVerde([2, 9.5])),
    puertas(enLaDelCanalVerde([4.5]), 1.3, NEGRO),
    puertas(enLaDelCanalVerde([7.1]), 1.5, NEGRO),
    faroles(enLaDelCanalVerde([3.3]), 2.6, 0.75),
    canal(11, UN_PISO, 0x2f5f43),
  ],
});

const enLaDeLa9 = alSur(0, 18);
/** La carrera 9, contada desde la calle 7, que queda a la derecha. */
const enLaCarrera9 = alSur(0, 20);
/**
 * La esquina de la carrera 9. En 2020 los camiones tapaban la mitad: las puertas de la mitad son estimadas. Lo de la
 * carrera se vio en 2017.
 */
const esquinaDelCanalSalmon: Receta = casona(UN_PISO, COLORES, {
  norte: [
    puertas(enLaDeLa9([1.1, 3]), 0.9, NEGRO),
    ...conCopete(enLaDeLa9([5.6]), 1.1),
    puertas(enLaDeLa9([8.6, 11.4]), 1.3, NEGRO),
    faroles(enLaDeLa9([14.1]), 2.5, 0.75),
    puertas(enLaDeLa9([16.2]), 1.9, PERSIANA),
    canal(18, UN_PISO, 0xa9634a),
  ],
  oriente: [
    puertas(enLaCarrera9([1]), 0.9, NEGRO),
    ...ventanasDeReja(enLaCarrera9([3.1, 12, 14.3]), 1.1, undefined, 0.9, 2.2),
    puertas(enLaCarrera9([5.4]), 1.6, PERSIANA),
    ...conCopete(enLaCarrera9([7.7]), 1.1),
    faroles(enLaCarrera9([9.9]), 2.5, 0.75),
    ...conHoja('dos-hojas', [puertas(enLaCarrera9([17]), 1.5, CAFE)]),
    canal(20, UN_PISO, 0xa9634a),
  ],
});

// --- Acera norte. Quien la mira tiene la carrera 10 a la izquierda ---

const CREMA = 0xd8c48f;
const DE_MADERA = { piso: PISO, ancho: 1.5, barrotes: 6, color: CAFE } as const;
const LARGO_DE_LA_CREMA = 13.7;
const enLaCrema = alNorte(0, LARGO_DE_LA_CREMA);
/** La carrera 10, contada desde la calle 7, que queda a la derecha. */
const porLaCarrera10 = alSur(0, 16.8);
/** La esquina de la carrera 10. Por la carrera solo se ve el primer balcón, con una puerta debajo; lo demás va liso. */
const esquinaDelZocaloCrema: Receta = casona(
  DOS_PISOS,
  { ...COLORES, hierro: 0x33241d },
  {
    sur: [
      zocalo(CREMA, 1.2),
      ...balcones(enLaCrema([4.1, 7.8, 12.3]), DE_MADERA),
      puertas(enLaCrema([1.4, 7, 11.9]), 1.2, NEGRO),
      ...ventanasDeReja(enLaCrema([4]), 1.3, undefined, 1.2, 2),
      faroles(enLaCrema([10.2]), 2.6, 0.75),
      canal(LARGO_DE_LA_CREMA, DOS_PISOS),
    ],
    occidente: [
      zocalo(CREMA, 1.2),
      ...balcones(porLaCarrera10([4]), DE_MADERA),
      puertas(porLaCarrera10([4]), 1.3, NEGRO),
    ],
  },
);

const enLaBaja = alNorte(0, 4.9);
const casaBaja: Receta = casona(
  3.6,
  { ...COLORES, muro: VIEJO, techo: TEJA_VIEJA },
  {
    sur: [
      zocalo(0x9a9a80, 0.9),
      ...ventanasDeReja(enLaBaja([1.3]), 1.1, undefined, 0.95, 1.9),
      puertas(enLaBaja([3.8]), 0.95, NEGRO),
    ],
  },
);

const DEL_ALERO_DE_MADERA = { muro: VIEJO, techo: TEJA_VIEJA, hierro: 0x33241d } as const;
const ALTO_DEL_ALERO = 5;
const ZOCALO_GRIS = zocalo(0xa39e92, 1.2);
const enLaDeDosRejas = alNorte(0, 9);
const casaDeDosRejas: Receta = casona(ALTO_DEL_ALERO, DEL_ALERO_DE_MADERA, {
  sur: [
    ZOCALO_GRIS,
    ...ventanasDeReja(enLaDeDosRejas([1.7, 5.2]), 1.15, undefined, 1.3, 2.3),
    puertas(enLaDeDosRejas([7]), 0.8, GRIS),
    puertas(enLaDeDosRejas([8.2]), 0.8, NEGRO),
  ],
});

/** Ventanita de arco, pintada. */
const ARQUITO: Trazo = [
  [-0.16, 0],
  ...arcoDe(0.16, 4, 0.2).map(([x, y]) => [x, y + 0.45] as const),
  [0.16, 0],
];
const enLaDeArquitos = alNorte(0, 7.3);
const casaDeArquitos: Receta = casona(ALTO_DEL_ALERO, DEL_ALERO_DE_MADERA, {
  sur: [
    ZOCALO_GRIS,
    plano(enLaDeArquitos([1.1, 1.8, 4, 4.8]), 3.6, 0.02, ARQUITO, NEGRO),
    ...ventanasDeReja(enLaDeArquitos([1.4]), 1.4, undefined, 1.2, 2),
    faroles(enLaDeArquitos([3]), 2.7, 0.75),
    puertas(enLaDeArquitos([4.5]), 1.9, 0x54504b),
  ],
});

const enLaDePersiana = alNorte(0, 6.6);
const casaDePersianaOscura: Receta = casona(4.2, COLORES, {
  sur: [
    puertas(enLaDePersiana([1.2]), 1, NEGRO),
    puertas(enLaDePersiana([4.2]), 1.5, 0x54504b),
    faroles(enLaDePersiana([6.1]), 2.6, 0.75),
    canal(6.6, 4.2),
  ],
});

const VERDE = 0x3c6e3a;
/** El portón verde del parqueadero: lámina abajo y reja arriba, bajo un pedazo de tejado. */
const portonVerde: Receta = casona(
  4.2,
  { ...COLORES, hierro: VERDE },
  {
    sur: [
      puertas([0], 4.2, 0xa3ab99),
      relieve([0], 4.2, 0, 1.1, 0.03, VERDE),
      { ...barandas([0], 4.2, 1.1, 1.6, 0), cantidad: 12 },
    ],
  },
);

const enLaDeteriorada = alNorte(0, 11.6);
/**
 * En 2020 estaba acordonada, con el revoque caído y el alero roto. No se sabe cómo está hoy: va en pie y sobria, con las
 * puertas y ventanas que se ven en las fotos.
 */
const casaEnDuda: Receta = casona(
  4,
  { ...COLORES, muro: VIEJO, techo: TEJA_VIEJA },
  {
    sur: [
      ...ventanasDeReja(enLaDeteriorada([2.7]), 1, undefined, 1.8, 1.3),
      puertas(enLaDeteriorada([4.7, 10.4]), 1, CAFE),
      ...ventanasDeReja(enLaDeteriorada([8.1]), 1.1, undefined, 1, 2),
    ],
  },
);

const enLaDelCopete = alNorte(0, 5.8);
const casaDelCopete: Receta = casona(UN_PISO, COLORES, {
  sur: [
    ...conCopete(enLaDelCopete([1]), 1),
    puertas(enLaDelCopete([2.5]), 0.9, NEGRO),
    puertas(enLaDelCopete([4.6]), 1.8, NEGRO),
    canal(5.8, UN_PISO),
  ],
});

const enLaDeTresPuertas = alNorte(0, 7.9);
const casaDeTresPuertas: Receta = casona(UN_PISO, COLORES, {
  sur: [
    ...conCopete(enLaDeTresPuertas([1.9]), 1.1),
    puertas(enLaDeTresPuertas([3.7]), 1.1, NEGRO),
    puertas(enLaDeTresPuertas([5.4]), 0.8, CAFE),
    puertas(enLaDeTresPuertas([7.1]), 1, NEGRO),
    canal(7.9, UN_PISO),
  ],
});

export const calle7Carrera9: Readonly<Record<string, Receta>> = {
  'calle-7-sur-k9-1': esquinaDeBarriga,
  'calle-7-sur-k9-2': casaDelBalconCorrido,
  'calle-7-sur-k9-3': casaDeDosTonos,
  'calle-7-sur-k9-4': casaRaspada,
  'calle-7-sur-k9-5': casaDelPortonNaranja,
  'calle-7-sur-k9-6': casaDeRejaBlanca,
  'calle-7-sur-k9-7': casaDelPortonRojo,
  'calle-7-sur-k9-8': casaDelCanalVerde,
  'calle-7-sur-k9-9': esquinaDelCanalSalmon,
  'edificio-754717477': esquinaDelZocaloCrema,
  'edificio-754717479': casaBaja,
  'edificio-754717482': casaDeDosRejas,
  'edificio-754717485': casaDeArquitos,
  'edificio-754717486': casaDePersianaOscura,
  'calle-7-norte-k9-porton': portonVerde,
  'edificio-754717487': casaEnDuda,
  'edificio-754717488': casaDelCopete,
  'edificio-754717489': casaDeTresPuertas,
};
