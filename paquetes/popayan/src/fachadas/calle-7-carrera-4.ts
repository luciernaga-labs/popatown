import type { Cuerpo } from '@popatown/core';
import { faroles } from './adornos.ts';
import { medianera } from './calle-7-carrera-5.ts';
import { alNorte, alSur, balcones, casona, franja, puertas, ventanas } from './casona.ts';
import { HIERRO, TEJA } from './colores.ts';
import { conHoja } from './hojas.ts';
import { enElMapa } from './lotes-del-molino.ts';
import { type Bajada, conLaCalle } from './pendiente.ts';
import { asomar, canal, conMarco, relieve } from './piezas.ts';
import type { Receta } from './receta.ts';

// Calle 7, de la carrera 5 a la 4. Misma serie de kaxtillo que la cuadra anterior (21-05-2020) y mismo error: puestos
// ±1,5 m, alturas ±0,5 m. Todo se cuenta en metros desde la punta occidental de cada casa. Sin letreros.

const BLANCO = 0xf4f2ec;
const VIEJO = 0xe6e1d4;
const COLORES = { muro: BLANCO, techo: TEJA, hierro: HIERRO } as const;
const PERSIANA = 0x8d9092;
const PERSIANA_BLANCA = 0xb1b2ad;
const PERSIANA_OSCURA = 0x4a4744;
const PERSIANA_CAFE = 0x5f4a3b;
const NEGRO = 0x2a2725;
const AZUL = 0x3c6a86;
const VERDE = 0x2c5a3d;
const FRANJA_AZUL = 0x2b3a4f;

const UN_PISO = 4.3;
const DOS_PISOS = 7.4;
const PISO = 4.1;

// --- Acera sur. Quien la mira tiene la carrera 5 a la derecha ---

const enLaVerde = alSur(0, 13);
/** El frente de la carrera 5: desde la calle 7, que queda a la izquierda. */
const enLaCarrera5 = alNorte(0, 20);
/** La esquina de la franja azul. Por la carrera 5 se ven dos balcones y dos persianas; lo que sigue es estimado. */
const esquinaDeLaFranjaAzul: Receta = casona(DOS_PISOS, COLORES, {
  norte: [
    ...balcones(enLaVerde([2.8, 7.4]), { piso: PISO, mensula: false, barrotes: 6, color: NEGRO }),
    relieve(enLaVerde([2.8, 7.4]), 1.8, 3.7, 0.3, 0.45, FRANJA_AZUL),
    puertas(enLaVerde([2]), 1.3, VERDE),
    ventanas(enLaVerde([7.4]), 0.8, 2.1, 1.3, VERDE),
    faroles(enLaVerde([0.7]), 2.7, 0.75),
    canal(13, DOS_PISOS),
  ],
  occidente: [
    ...balcones(enLaCarrera5([3.2, 8, 14.5]), {
      piso: PISO,
      mensula: false,
      barrotes: 6,
      color: NEGRO,
    }),
    { tipo: 'relieve', base: 3.7, alto: 0.3, vuelo: 0.14, color: FRANJA_AZUL },
    puertas(enLaCarrera5([3.2, 8, 14.5]), 2.2, VERDE),
    canal(20, DOS_PISOS),
  ],
});

const enLaDelgada = alSur(0, 11);
/** Balcones blancos delgados y tres persianas blancas. */
const casaDeBalconesBlancos: Receta = casona(
  DOS_PISOS,
  { ...COLORES, hierro: 0xe4e4df },
  {
    norte: [
      ...balcones(enLaDelgada([1.9, 5.5, 9.1]), {
        piso: PISO,
        ancho: 1.4,
        mensula: false,
        barrotes: 6,
        color: PERSIANA,
      }),
      puertas(enLaDelgada([1.9]), 2.6, PERSIANA_BLANCA),
      puertas(enLaDelgada([5.5, 9]), 2.2, PERSIANA_BLANCA),
      faroles(enLaDelgada([3.8]), 2.9, 0.7),
      canal(11, DOS_PISOS),
    ],
  },
);

const enLaVieja = alSur(0, 15);
/** Un piso de blanco envejecido, con puertas altas y persianas negras. */
const casaDePuertasNegras: Receta = casona(
  UN_PISO,
  { ...COLORES, muro: VIEJO },
  {
    norte: [
      puertas(enLaVieja([1.6, 4.8, 7.8]), 1.15, NEGRO),
      puertas(enLaVieja([10.3]), 1.4, PERSIANA_OSCURA),
      puertas(enLaVieja([13]), 2.3, PERSIANA_OSCURA),
      faroles(enLaVieja([3.2]), 2.5, 0.75),
      canal(15, UN_PISO),
    ],
  },
);

const enLaGris = alSur(0, 19);
/** La de revoque gris café, con balcones de hierro sobre repisa. Es la que más se distingue de la cuadra. */
const casaGrisCafe: Receta = casona(
  DOS_PISOS,
  { ...COLORES, muro: 0x8e816e },
  {
    norte: [
      ...balcones(enLaGris([2, 5.8, 9.6, 13.4, 17]), {
        piso: PISO,
        ancho: 1.6,
        barrotes: 6,
        color: 0x4b3a2c,
      }),
      ...conHoja('dos-hojas', [
        conMarco(enLaGris([1.4]), {
          ancho: 1.4,
          base: 0,
          alto: 2.8,
          marco: 0.14,
          piedra: 0x7a6f60,
          hoja: 0x45484a,
        }),
      ]),
      puertas(enLaGris([4.5, 7.9]), 2.6, PERSIANA_OSCURA),
      puertas(enLaGris([10.9, 13.3]), 1.7, PERSIANA_OSCURA),
      ...conHoja('porton', [puertas(enLaGris([17]), 2.1, 0x6b3428)]),
      faroles(enLaGris([2.8, 15]), 2.8, 0.75),
      canal(19, DOS_PISOS),
    ],
  },
);

const enLaAngosta = alSur(0, 6);
/** Angosta, de dos pisos, con balcón negro y puerta de hierro. */
const casaAngosta: Receta = casona(DOS_PISOS, COLORES, {
  norte: [
    ...balcones(enLaAngosta([3]), { piso: PISO, ancho: 2.4, mensula: false, barrotes: 8 }),
    ...conHoja('metalica', [puertas(enLaAngosta([1.5]), 1.3, NEGRO)]),
    puertas(enLaAngosta([4.2]), 1.3, PERSIANA),
  ],
  oriente: [medianera(DOS_PISOS)],
});

const enLaDelFarol = alSur(0, 10);
const casaDeLaPersianaCafe: Receta = casona(UN_PISO, COLORES, {
  norte: [
    puertas(enLaDelFarol([1.4]), 1.2, NEGRO),
    puertas(enLaDelFarol([5.4]), 1.9, PERSIANA_CAFE),
    puertas(enLaDelFarol([8.5]), 2, 0x5d7468),
    faroles(enLaDelFarol([3.2]), 2.5, 0.75),
  ],
});

const enLaRoja = alSur(0, 11);
const casaDeLaPersianaRoja: Receta = casona(4.5, COLORES, {
  norte: [
    puertas(enLaRoja([1.5]), 1.3, PERSIANA_OSCURA),
    puertas(enLaRoja([4]), 1.9, PERSIANA_BLANCA),
    puertas(enLaRoja([6.5]), 1, PERSIANA_OSCURA),
    puertas(enLaRoja([9.3]), 1.8, 0x7c3a30),
    canal(11, 4.5, 0x8d8d88),
  ],
});

const enLaDeLa4 = alSur(0, 11);
/** La esquina de la carrera 4. Por la carrera solo se ve la primera persiana. */
const esquinaDeLaCarrera4: Receta = casona(UN_PISO, COLORES, {
  norte: [
    puertas(enLaDeLa4([3.3]), 1.8, PERSIANA_CAFE),
    puertas(enLaDeLa4([6, 9.9]), 1.1, PERSIANA_CAFE),
    puertas(enLaDeLa4([8.2]), 1, NEGRO),
    faroles(enLaDeLa4([1.4, 7.1]), 2.5, 0.75),
    canal(11, UN_PISO),
  ],
  // La calle 7 queda a la derecha.
  oriente: [puertas([7], 2.2, PERSIANA_CAFE)],
});

// --- Acera norte. Quien la mira tiene la carrera 5 a la izquierda ---

const enLaDeSeis = alNorte(0, 27.03);
const BAJA_LA_DE_SEIS: Bajada = [
  [-13.5, 0.25],
  [13.5, 0.47],
];
const BALCONES_DE_LA_ESQUINA = { piso: PISO, ancho: 1.5, barrotes: 6, color: NEGRO } as const;
/** Por la carrera 5, desde la calle 7, que queda a la derecha. */
const porLaCarrera5 = (puestos: readonly number[]) => puestos.map((puesto) => 8.6 - puesto);
/** La esquina blanca de la carrera 5, con seis balcones por la calle y tres por la carrera. */
const esquinaDeSeisBalcones: Receta = casona(DOS_PISOS, COLORES, {
  sur: [
    ...balcones(enLaDeSeis([2.6, 7, 11.4, 15.8, 20.2, 24.6]), BALCONES_DE_LA_ESQUINA),
    franja(3.7, 0.18),
    ...conLaCalle(
      [
        puertas(enLaDeSeis([2.6, 10.6, 13.6, 20, 23]), 1.1, PERSIANA_BLANCA),
        puertas(enLaDeSeis([16.8, 25.6]), 1.6, PERSIANA_OSCURA),
      ],
      BAJA_LA_DE_SEIS,
    ),
    ventanas(enLaDeSeis([6.4]), 0.6, 2, 1.1, PERSIANA),
    faroles(enLaDeSeis([4.6, 15.2]), 2.7, 0.75),
    canal(27, DOS_PISOS),
  ],
  occidente: [
    ...balcones(porLaCarrera5([2.5, 6.4, 13]), BALCONES_DE_LA_ESQUINA),
    franja(3.7, 0.18),
    puertas(porLaCarrera5([2.7, 6.4]), 2.4, PERSIANA_BLANCA),
    puertas(porLaCarrera5([10]), 1.8, PERSIANA_BLANCA),
    puertas(porLaCarrera5([13.4]), 1.3, NEGRO),
    faroles(porLaCarrera5([4.5]), 2.8, 0.75),
    canal(17, DOS_PISOS),
  ],
});

const LARGO_DEL_TRAMO_BAJO = 8;
const LARGO_DEL_TRAMO_ALTO = 13.98;
const enElTramoBajo = alNorte(0, LARGO_DEL_TRAMO_BAJO);
const enElTramoAlto = alNorte(0, LARGO_DEL_TRAMO_ALTO);
/** El mapa junta una casa baja y una de dos pisos. El lindero entre las dos es estimado. */
const tramoAlto: Cuerpo = {
  ...casona(DOS_PISOS, COLORES, {
    sur: [
      ...balcones(enElTramoAlto([1.5, 4.3, 7, 9.7, 12.5]), {
        piso: PISO,
        ancho: 1.5,
        barrotes: 6,
      }),
      franja(3.7, 0.18),
      puertas(enElTramoAlto([1.8, 12.3]), 1.3, NEGRO),
      puertas(enElTramoAlto([5, 8.6]), 1.5, PERSIANA),
      faroles(enElTramoAlto([3.3]), 2.7, 0.75),
      canal(LARGO_DEL_TRAMO_ALTO, DOS_PISOS),
    ],
  }).fachada,
  altura: DOS_PISOS,
  contorno: asomar(
    enElMapa([
      [99.07, 280.89],
      [112.23, 285.62],
      [107.84, 297.81],
      [94.68, 293.08],
    ]),
  ),
};
const casaDeDosAlturas: Receta = {
  altura: UN_PISO,
  fachada: {
    ...casona(
      UN_PISO,
      { ...COLORES, techo: 0x5c4a40 },
      {
        sur: [
          puertas(enElTramoBajo([1.5, 6.6]), 1.2, PERSIANA_CAFE),
          puertas(enElTramoBajo([4]), 2.2, PERSIANA_OSCURA),
          canal(LARGO_DEL_TRAMO_BAJO, UN_PISO),
        ],
      },
    ).fachada,
    cuerpos: [tramoAlto],
  },
};

/** El supermercado: un volumen blanco y ciego sobre dos persianas. Solo este frente se vio. */
const mercado: Receta = {
  // Con puertas nace en la calle 7, un metro más abajo que antes: el techo se queda donde estaba.
  altura: 8.2,
  fachada: {
    techo: 'teja',
    frentes: [
      {
        mira: 'sur',
        muro: 1,
        pisos: [],
        detalles: [
          relieve([0], 9.5, 3, 4.9, 0.6, BLANCO),
          ventanas([-2.2, 2.2], 0, 2.7, 2.9, PERSIANA),
        ],
      },
    ],
  },
};

const casaDelPortonBlanco: Receta = casona(UN_PISO, COLORES, {
  sur: [puertas([0.6], 3.6, PERSIANA_BLANCA)],
});

const enLaAzul = alNorte(0, 10.97);
const casaDePuertasAzules: Receta = casona(UN_PISO, COLORES, {
  sur: [
    puertas(enLaAzul([2.4]), 1.5, AZUL),
    puertas(enLaAzul([7.6]), 2.4, AZUL),
    canal(10.97, UN_PISO, 0xd6d6d0),
  ],
});

const enLaDelAleroBajo = alNorte(0, 14.9);
/** La esquina de la carrera 4. Por la carrera no se ve y queda con la fachada estimada. */
const esquinaDelAleroBajo: Receta = casona(4, COLORES, {
  sur: [
    puertas(enLaDelAleroBajo([3.2]), 1.6, PERSIANA_BLANCA),
    puertas(enLaDelAleroBajo([6.6]), 1.2, 0x4c6473),
    puertas(enLaDelAleroBajo([12.7]), 1.1, PERSIANA_CAFE),
    faroles(enLaDelAleroBajo([10.6]), 2.4, 0.75),
    canal(14.9, 4, 0xd6d6d0),
  ],
});

export const calle7Carrera4: Readonly<Record<string, Receta>> = {
  'calle-7-sur-k4-1': esquinaDeLaFranjaAzul,
  'calle-7-sur-k4-2': casaDeBalconesBlancos,
  'calle-7-sur-k4-3': casaDePuertasNegras,
  'calle-7-sur-k4-4': casaGrisCafe,
  'calle-7-sur-k4-5': casaAngosta,
  'calle-7-sur-k4-6': casaDeLaPersianaCafe,
  'calle-7-sur-k4-7': casaDeLaPersianaRoja,
  'calle-7-sur-k4-8': esquinaDeLaCarrera4,
  'edificio-746033639': esquinaDeSeisBalcones,
  'edificio-746033638': casaDeDosAlturas,
  'edificio-558082363': mercado,
  'edificio-746033637': casaDelPortonBlanco,
  'edificio-746033635': casaDePuertasAzules,
  'edificio-746033634': esquinaDelAleroBajo,
};
