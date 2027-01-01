import type { Cuerpo } from '@popatown/core';
import { faroles } from './adornos.ts';
import {
  alNorte,
  alSur,
  balcones,
  casona,
  franja,
  puertas,
  puertasEnBajada,
  rejas,
  ventanas,
  ventanasDeReja,
} from './casona.ts';
import { HIERRO, TEJA } from './colores.ts';
import { CASA_DE_LAS_DOS_PERSIANAS } from './lotes-de-la-calle-7.ts';
import { enElMapa } from './lotes-del-molino.ts';
import {
  asomar,
  canal,
  circulo,
  conMarco,
  deBarriga,
  plano,
  portadaDeArco,
  relieve,
  zocalo,
} from './piezas.ts';
import type { Receta } from './receta.ts';

// Calle 7, de la carrera 7 a la 8. El orden de los vanos se vio en una serie de Mapillary de kaxtillo (21-05-2020), en
// marcha hacia el oriente. Los puestos son estimados sobre la perspectiva (±1,5 m), y las alturas también (±0,5 m). Los
// letreros de esas fotos no van, porque nadie ha confirmado que esos locales sigan. Todo se cuenta en metros desde la
// carrera 7 hacia el occidente, que es para donde baja la calle.

const BLANCO = 0xf4f2ec;
const COLORES = { muro: BLANCO, techo: TEJA, hierro: HIERRO } as const;
const ROJO_LADRILLO = 0x92584c;
const GRIS = 0x77746e;
const PIZARRA = 0x4b4842;
const PERSIANA = 0x55504a;
const NEGRO = 0x2a2725;
const MADERA_ROJA = 0x6e3322;
const YESO = 0xfaf9f5;

const DOS_PISOS = 7.4;
const PISO = 4;
/** Lo que baja la calle en cada metro. */
const CAIDA = 0.0113;

// --- Acera norte. Quien la mira tiene la carrera 7 a la derecha ---

const enLaEsquina = alSur(0, 9.6);
const casaDeLaEsquina: Receta = casona(DOS_PISOS, COLORES, {
  sur: [
    ...balcones(enLaEsquina([1.8, 4.7, 7.6]), { piso: PISO, ancho: 1.5, barrotes: 6 }),
    ...ventanasDeReja(enLaEsquina([1.6]), 1.2, undefined, 1, 2),
    puertas(enLaEsquina([4.2]), 1.6, 0x2f4f42),
    puertas(enLaEsquina([6.3]), 1, PERSIANA),
    puertas(enLaEsquina([8.3]), 1.1, GRIS),
    faroles(enLaEsquina([2.9]), 2.6, 0.7),
    canal(9.6, DOS_PISOS),
  ],
});

const enLaDeMarcos = alSur(0, 8.6);
const DE_MARCO = { marco: 0.16, piedra: PIZARRA } as const;
/** Ventanas altas de marco oscuro y una puerta roja. */
const casaDeMarcosOscuros: Receta = casona(8, COLORES, {
  sur: [
    conMarco(enLaDeMarcos([1.8, 4.2, 6.7]), { ancho: 0.85, base: 4.4, alto: 2.3, ...DE_MARCO }),
    conMarco(enLaDeMarcos([4.6, 7.1]), { ancho: 0.85, base: 0.9, alto: 2.1, ...DE_MARCO }),
    conMarco(enLaDeMarcos([2.6]), {
      ancho: 1.1,
      base: 0,
      alto: 2.5,
      ...DE_MARCO,
      hoja: MADERA_ROJA,
    }),
    faroles(enLaDeMarcos([3.5, 6]), 2.9, 0.7),
    canal(8.6, 8),
  ],
});

// El colegio Rafael Pombo: un piso desde la portada hacia el oriente, y dos hacia el occidente.
const LARGO_DEL_COLEGIO = 41.58;
const DONDE_SUBE = 25;
const ALTO_DEL_COLEGIO = 4.5;
const ALTO_DEL_ALA = 7.6;
const enElColegio = alSur(0, DONDE_SUBE);
const enElAla = alSur(DONDE_SUBE, LARGO_DEL_COLEGIO);
const REJAS_DEL_ALA = enElAla([27.5, 31.5, 35.5, 39.5]);
const ZOCALO_DEL_COLEGIO = zocalo(ROJO_LADRILLO, 1.1);
const alaDelColegio: Cuerpo = {
  ...casona(ALTO_DEL_ALA, COLORES, {
    sur: [
      ZOCALO_DEL_COLEGIO,
      ventanas(REJAS_DEL_ALA, 4.6, 1.9, 0.85, NEGRO),
      ventanas(REJAS_DEL_ALA, 1.3, 1.9, 0.85, NEGRO),
      relieve([0], LARGO_DEL_COLEGIO - DONDE_SUBE - 0.1, ALTO_DEL_ALA - 0.3, 0.2, 0.3, 0x8a5a44),
      canal(LARGO_DEL_COLEGIO - DONDE_SUBE, ALTO_DEL_ALA),
    ],
  }).fachada,
  altura: ALTO_DEL_ALA,
  contorno: asomar(
    enElMapa([
      [-201.86, 182.51],
      [-186.33, 188.33],
      [-183.5, 180.55],
      [-199.15, 174.86],
    ]),
  ),
};
const [PORTADA_DEL_COLEGIO = 0] = enElColegio([21]);
const frenteDelColegio = casona(ALTO_DEL_COLEGIO, COLORES, {
  sur: [
    ZOCALO_DEL_COLEGIO,
    ...ventanasDeReja(enElColegio([3, 7.5, 12, 16.5]), 1.15, undefined, 1.3, 2.1),
    ...portadaDeArco(PORTADA_DEL_COLEGIO, { alto: 2.9, piedra: ROJO_LADRILLO, hoja: NEGRO }),
    faroles(enElColegio([1, 18.6]), 2.6, 0.75),
    canal(DONDE_SUBE, ALTO_DEL_COLEGIO),
  ],
});
const colegio: Receta = {
  ...frenteDelColegio,
  fachada: { ...frenteDelColegio.fachada, cuerpos: [alaDelColegio] },
};

const enLaDeBalconesRojos = alSur(0, 12.4);
const casaDeBalconesRojos: Receta = casona(DOS_PISOS, COLORES, {
  sur: [
    zocalo(ROJO_LADRILLO, 0.9),
    ...balcones(enLaDeBalconesRojos([2.3, 6.2, 10.1]), {
      piso: PISO,
      ancho: 1.6,
      barrotes: 7,
      color: MADERA_ROJA,
    }),
    puertas(enLaDeBalconesRojos([2.4, 10.2]), 1.3, MADERA_ROJA),
    ...ventanasDeReja(enLaDeBalconesRojos([6.2]), 1.3, undefined, 1.1, 2),
    canal(12.4, DOS_PISOS),
  ],
});

const enLaLisa = alSur(0, 13.2);
const frenteDeLaLisa = casona(4.4, COLORES, {
  sur: [
    ...ventanasDeReja(enLaLisa([2.2, 5.4]), 1.15, undefined, 1.1, 2),
    // La puerta no se alcanza a ver: es estimada.
    puertas(enLaLisa([8.6]), 1.1, NEGRO),
    canal(13.2, 4.4),
  ],
});
/** La esquina de la carrera 8. Por la carrera se ve un muro sin ventanas. */
const casaLisa: Receta = {
  ...frenteDeLaLisa,
  fachada: {
    ...frenteDeLaLisa.fachada,
    ciegos: ['occidente'],
    frentes: frenteDeLaLisa.fachada.frentes.map((frente) => ({ ...frente, muro: 1 })),
  },
};

// --- Acera sur. Quien la mira tiene la carrera 7 a la izquierda ---

const OVALO = circulo(0.3, 10).map(([x, y]) => [x * 0.8, y * 1.2] as const);

const enLaDelZocaloGris = alNorte(0, 9.5);
const casaDelZocaloGris: Receta = casona(DOS_PISOS, COLORES, {
  norte: [
    zocalo(GRIS, 0.9),
    ...balcones(enLaDelZocaloGris([2.4, 7]), { piso: PISO, ancho: 1.8, barrotes: 9 }),
    puertas(enLaDelZocaloGris([2]), 1.3, PERSIANA),
    puertas(enLaDelZocaloGris([4.6]), 1.1, NEGRO),
    puertas(enLaDelZocaloGris([7.7]), 1.5, PERSIANA),
    faroles(enLaDelZocaloGris([3.3]), 2.5, 0.7),
    canal(9.5, DOS_PISOS),
  ],
});

const enLaDeOvalos = alNorte(0, 19.9);
const casaDeOvalos: Receta = casona(DOS_PISOS, COLORES, {
  norte: [
    franja(PISO - 0.35, 0.16, 0.08),
    ...balcones(enLaDeOvalos([2.2, 6.4, 10.6, 15.4]), { piso: PISO, ancho: 1.5, barrotes: 6 }),
    plano(enLaDeOvalos([13, 17.8]), 5.8, 0.03, OVALO, PIZARRA),
    puertas(enLaDeOvalos([2, 5]), 1.1, NEGRO),
    puertas(enLaDeOvalos([8]), 1.4, PERSIANA),
    plano(enLaDeOvalos([10.2]), 2.5, 0.03, OVALO, PIZARRA),
    faroles(enLaDeOvalos([11.3]), 2.3, 0.75),
    puertas(enLaDeOvalos([12.3]), 0.9, GRIS),
    conMarco(enLaDeOvalos([14.9]), {
      ancho: 2.4,
      base: 0,
      alto: 2.8,
      marco: 0.15,
      piedra: 0xa9b0b3,
      hoja: PERSIANA,
    }),
    puertas(enLaDeOvalos([18.4]), 1.7, 0x4a332a),
    canal(19.9, DOS_PISOS),
  ],
});

const UN_PISO = 4.5;
const enLaDePersianas = alNorte(0, 14.2);
const casaDePersianas: Receta = {
  ...casona(UN_PISO, COLORES, {
    norte: [
      puertas(enLaDePersianas([1.2, 2.9]), 1.3, PERSIANA),
      ...ventanasDeReja(enLaDePersianas([4.9, 6.6]), 0.75, undefined, 0.8, 2.3),
      puertas(enLaDePersianas([8.7]), 1.1, NEGRO),
      ventanas(enLaDePersianas([10.9]), 0.9, 2, 1.2, 0x9b9a94),
      conMarco(enLaDePersianas([13]), {
        ancho: 1.7,
        base: 0,
        alto: 3,
        marco: 0.16,
        piedra: 0x9aa0a3,
        hoja: 0x4d4b44,
      }),
      canal(14.2, UN_PISO),
    ],
  }),
  contorno: CASA_DE_LAS_DOS_PERSIANAS,
};

const MARCO_NARANJA = 0xa3654c;
const enLaDelMarco = alNorte(0, 24.7);
const BAJA_LA_DEL_MARCO = { alta: -12, caida: CAIDA } as const;
const casaDelMarcoNaranja: Receta = casona(UN_PISO, COLORES, {
  norte: [
    ...puertasEnBajada(BAJA_LA_DEL_MARCO, enLaDelMarco([1.5, 5.4]), 1.1, NEGRO),
    ...ventanasDeReja(enLaDelMarco([3.4]), 1.1, undefined, 1, 2),
    conMarco(enLaDelMarco([7.6]), {
      ancho: 1.1,
      base: 1,
      alto: 1.9,
      marco: 0.14,
      piedra: MARCO_NARANJA,
    }),
    relieve(enLaDelMarco([7.6]), 1.6, 0.78, 0.1, 0.18, MARCO_NARANJA),
    ...puertasEnBajada(BAJA_LA_DEL_MARCO, enLaDelMarco([10.4, 13.1]), 1.7, HIERRO),
    faroles(enLaDelMarco([14.8]), 2.5, 0.75),
    ...puertasEnBajada(BAJA_LA_DEL_MARCO, enLaDelMarco([16.3]), 1.1, 0x6d7376),
    ...puertasEnBajada(BAJA_LA_DEL_MARCO, enLaDelMarco([20.9]), 2.8, PERSIANA),
    rejas(enLaDelMarco([20.9]), 0, 2.5, 2.8),
    canal(24.7, UN_PISO),
  ],
});

// Hasta donde empieza el chaflán de la carrera 8.
const enLaDelChaflan = alNorte(0, 22);
const BAJA_AL_CHAFLAN = { alta: -10.5, caida: CAIDA } as const;
const frenteDelChaflan = casona(
  4.2,
  { ...COLORES, techo: 0x94563f },
  {
    norte: [
      conMarco(enLaDelChaflan([1.6]), {
        ancho: 1.1,
        base: 0,
        alto: 2.6,
        marco: 0.14,
        piedra: GRIS,
        hoja: NEGRO,
      }),
      faroles(enLaDelChaflan([3.5]), 2.3, 0.75),
      ventanas(enLaDelChaflan([5]), 2.1, 0.7, 0.6, NEGRO),
      ...puertasEnBajada(BAJA_AL_CHAFLAN, enLaDelChaflan([7.2, 9.3]), 1, NEGRO),
      ...puertasEnBajada(BAJA_AL_CHAFLAN, enLaDelChaflan([12.2]), 1.9, 0xc9c7c0),
      ...puertasEnBajada(BAJA_AL_CHAFLAN, enLaDelChaflan([15]), 0.8, PERSIANA),
      ...deBarriga(enLaDelChaflan([18.4]), { madera: 0x3a2a22, alto: 2 }),
      relieve(enLaDelChaflan([18.4]), 1.7, 3.1, 0.12, 0.14, YESO),
      canal(22, 4.2),
    ],
  },
);

const casaDelChaflan: Receta = {
  ...frenteDelChaflan,
  fachada: {
    ...frenteDelChaflan.fachada,
    frentes: [
      ...frenteDelChaflan.fachada.frentes.map((frente) => ({ ...frente, muro: 1 })),
      // El chaflán, con su persiana negra.
      { mira: 'norte', pisos: [], muro: 0, detalles: [puertas([0], 1.9, NEGRO)] },
    ],
  },
};

export const calle7Carrera7: Readonly<Record<string, Receta>> = {
  'edificio-750591204': casaDeLaEsquina,
  'edificio-750591203': casaDeMarcosOscuros,
  'edificio-750591200': colegio,
  'edificio-750591196': casaDeBalconesRojos,
  'edificio-750591195': casaLisa,
  'calle-7-sur-1': casaDelZocaloGris,
  'calle-7-sur-2': casaDeOvalos,
  'edificio-1017195589': casaDePersianas,
  'calle-7-sur-3': casaDelMarcoNaranja,
  'calle-7-sur-4': casaDelChaflan,
};
