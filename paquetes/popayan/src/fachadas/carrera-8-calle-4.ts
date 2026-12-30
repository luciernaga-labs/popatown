import type { Detalle } from '@popatown/core';
import { bajantes, desagues, faroles } from './adornos.ts';
import { casaBajaDeRejas, frenteDeLasAltas } from './calle-3-carrera-8.ts';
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
} from './casona.ts';
import { HIERRO, TEJA } from './colores.ts';
import { ESQUINA_DE_LA_CALLE_4 } from './lotes-del-molino.ts';
import { canal, conMarco, deBarriga, deRejaSalida, MADERA, relieve, zocalo } from './piezas.ts';
import type { Receta } from './receta.ts';

// Carrera 8, de la calle 4 a la 3. Se miró en una serie de kaxtillo en Mapillary (05-08-2016), tomada en marcha y de
// frente a la calle: el orden de casas y balcones es visto; los puestos (±2 m), las alturas y lo que tapaban los
// carros son estimados. Cada frente se mide en metros desde su punta sur.

const BLANCO = 0xf4f2ec;
const LADRILLO = 0x7a4f40;
const DOS_PISOS = 7.6;
const UN_PISO = 4.5;
const COLORES = { muro: BLANCO, techo: TEJA, hierro: HIERRO } as const;

// --- Acera oriental. Quien la mira tiene el norte a la izquierda ---

const enLaEsquina = alSur(0, 33.8);
const DE_LA_ESQUINA = enLaEsquina([3, 6.6, 10.2, 13.8, 17.4]);
const DEL_FONDO = enLaEsquina([22.6, 26.4, 30.2]);
/** El costado de la casa blanca de la calle 4: su receta está en `calle-4-carrera-7.ts`. */
export const costadoNorteDeLaCarrera8: readonly Detalle[] = [
  ...balcones(DE_LA_ESQUINA, { ancho: 1.7, ovalos: true }),
  ...balcones(DEL_FONDO, { ancho: 1.5, barrotes: 6 }),
  puertas(enLaEsquina([4.8, 12, 16.4, 24.6]), 1.2, MADERA),
  ventanas(enLaEsquina([8.4, 20.2, 28.4]), 1.2, 1.3, 0.8),
  faroles(enLaEsquina([6.6, 21.4]), 2.6, 0.75),
  canal(33.8, DOS_PISOS),
  desagues(enLaEsquina([1.4, 19.6, 32.2]), DOS_PISOS),
];

const enLaBaja = alSur(0, 9.6);
const casaBaja: Receta = casona(UN_PISO, COLORES, {
  occidente: [
    puertas(enLaBaja([2, 7.6]), 1.2, MADERA),
    ventanas(enLaBaja([4.8]), 1, 2, 1.1),
    rejas(enLaBaja([4.8]), 1, 2, 1.1),
    canal(9.6, UN_PISO),
  ],
});

const enLaParda = alSur(0, 11);
const DE_LA_PARDA = enLaParda([2.4, 5.5, 8.6]);
const casaParda: Receta = casona(
  DOS_PISOS,
  { ...COLORES, muro: 0xb9a68c },
  {
    occidente: [
      // El ladrillo a la vista del segundo piso.
      relieve([0], 10.96, 4.2, DOS_PISOS - 4.4, 0.05, 0x946450),
      ...balcones(DE_LA_PARDA, { ancho: 1.5, barrotes: 6 }),
      puertas(enLaParda([2.4, 8.6]), 2.1, MADERA),
      puertas(enLaParda([5.5]), 1.1, MADERA),
      canal(11, DOS_PISOS),
    ],
  },
);

const enLaLarga = alSur(0, 37.2);
const casaLarga: Receta = casona(UN_PISO, COLORES, {
  occidente: [
    ...deRejaSalida(enLaLarga([3.4, 7.6, 15.6, 19.8, 27.6, 32])),
    puertas(enLaLarga([11.4, 23.6, 35]), 1.3, MADERA),
    faroles(enLaLarga([13.2, 30]), 2.4),
    canal(37.2, UN_PISO),
    desagues(enLaLarga([1.2, 17.6, 36]), UN_PISO),
  ],
});

// --- Acera occidental. Quien la mira tiene el norte a la derecha ---

/** Las jambas de ladrillo dejado a la vista a los lados de cada puerta. */
const balconesDeLadrillo = (en: readonly number[]): readonly Detalle[] => [
  conMarco(en, { ancho: 1.05, base: 4.4, alto: 2.4, marco: 0.32, piedra: LADRILLO }),
  { ...barandas(en, 1.9, 4.4, 1, 0.5), mensula: true, cantidad: 8 },
];

const enLaDeLadrillo = alNorte(0, 25.4);
const casaDeLadrillo: Receta = {
  ...casona(DOS_PISOS, COLORES, {
    oriente: [
      ...balconesDeLadrillo(enLaDeLadrillo([3.4, 7.6, 11.8])),
      ...balcones(enLaDeLadrillo([16.4, 20, 23.6]), { ancho: 1.6, barrotes: 7 }),
      // Piedra hasta donde termina la casa de la esquina.
      relieve(enLaDeLadrillo([6.8]), 13.4, 0, 1.15, 0.08, 0x8a7a63),
      conMarco(enLaDeLadrillo([4.6, 8.4]), {
        ancho: 1.1,
        base: 1.15,
        alto: 2,
        marco: 0.06,
        piedra: 0x3a2c25,
      }),
      relieve(enLaDeLadrillo([4.6, 8.4]), 1.7, 3.15, 0.22, 0.12, 0x5d4a3d),
      puertas(enLaDeLadrillo([12.4]), 1.1, MADERA),
      faroles(enLaDeLadrillo([10.8, 18.2]), 2.7, 0.75),
      puertas(enLaDeLadrillo([16, 19.8, 23.8]), 1.2, MADERA),
      canal(25.4, DOS_PISOS),
      bajantes(enLaDeLadrillo([13.6]), DOS_PISOS),
    ],
  }),
  contorno: ESQUINA_DE_LA_CALLE_4,
};

const enLaDeTres = alNorte(0, 9.8);
const casaDeTresBalcones: Receta = casona(DOS_PISOS, COLORES, {
  oriente: [
    franja(),
    ...balcones(enLaDeTres([1.8, 4.9, 8]), { ancho: 1.5, barrotes: 6 }),
    puertas(enLaDeTres([1.8, 8]), 1.2, MADERA),
    ventanas(enLaDeTres([4.9]), 1, 2, 1.1),
    rejas(enLaDeTres([4.9]), 1, 2, 1.1),
    canal(9.8, DOS_PISOS),
  ],
});

const enLaDeDos = alNorte(0, 8.3);
const casaDeDosBalcones: Receta = casona(DOS_PISOS - 0.3, COLORES, {
  oriente: [
    ...balcones(enLaDeDos([2.3, 6]), { ancho: 1.6, barrotes: 7 }),
    puertas(enLaDeDos([2.3]), 2, MADERA),
    puertas(enLaDeDos([6]), 1.2, MADERA),
    faroles(enLaDeDos([4.2]), 2.6, 0.7),
    canal(8.3, DOS_PISOS - 0.3),
  ],
});

const enLaRojiza = alNorte(0, 11.4);
const casaDeMarcosRojizos: Receta = casona(DOS_PISOS, COLORES, {
  oriente: [
    zocalo(0x9a5f49, 0.8),
    ...[2.2, 5.7, 9.2].map((puesto, i) =>
      conMarco(enLaRojiza([puesto]), {
        ancho: i === 1 ? 1.3 : 1.1,
        base: i === 1 ? 0 : 1.1,
        alto: i === 1 ? 2.7 : 1.7,
        marco: 0.2,
        piedra: 0x9a5f49,
      }),
    ),
    ...balcones(enLaRojiza([2.2, 5.7, 9.2]), { ancho: 1.5, barrotes: 6 }),
    canal(11.4, DOS_PISOS),
    bajantes(enLaRojiza([11]), DOS_PISOS),
  ],
});

const enLaBlanca = alNorte(0, 14.1);
const casaBlanca: Receta = casona(DOS_PISOS, COLORES, {
  oriente: [
    franja(),
    ...balcones(enLaBlanca([2.4, 7, 11.6]), { ancho: 1.7, barrotes: 7 }),
    puertas(enLaBlanca([2.4, 11.6]), 1.4, MADERA),
    ventanas(enLaBlanca([5.4, 8.6]), 1.1, 1.8, 1),
    rejas(enLaBlanca([5.4, 8.6]), 1.1, 1.8, 1),
    canal(14.1, DOS_PISOS),
    desagues(enLaBlanca([0.8, 9.4]), DOS_PISOS),
  ],
});

const enLaDeLaCalle3 = alNorte(0, 24.9);
const deLaCalle3: Receta = casona(DOS_PISOS, COLORES, {
  oriente: [
    franja(4.1, 0.16, 0.08),
    ...balcones(enLaDeLaCalle3([3, 7.2, 11.4]), { ancho: 1.8, barrotes: 9 }),
    // La reja alta de la punta norte y la de barriga que tiene al lado, abajo.
    ventanas(enLaDeLaCalle3([18.4]), 4.7, 2.1, 1.2),
    rejas(enLaDeLaCalle3([18.4]), 4.7, 2.1, 1.2),
    ...deBarriga(enLaDeLaCalle3([13.2]), { madera: BLANCO }),
    ...deBarriga(enLaDeLaCalle3([5.2]), { madera: BLANCO }),
    puertas(enLaDeLaCalle3([2, 9.6]), 1.4, MADERA),
    puertas(enLaDeLaCalle3([18.6, 20.8]), 1, 0xb8b2a6),
    faroles(enLaDeLaCalle3([23]), 2.7, 0.8),
    canal(24.9, DOS_PISOS),
    bajantes(enLaDeLaCalle3([15.4]), DOS_PISOS),
  ],
  norte: frenteDeLasAltas,
});
/** El mapa junta tres casas; la del occidente es de un piso. */
const casaDeLaCalle3: Receta = {
  ...deLaCalle3,
  fachada: { ...deLaCalle3.fachada, cuerpos: [casaBajaDeRejas] },
};

export const carrera8Calle4: Readonly<Record<string, Receta>> = {
  'conjunto-9900476': casaBaja,
  'edificio-712154942': casaParda,
  'conjunto-9900477': casaLarga,
  'conjunto-9900479': casaDeLadrillo,
  'edificio-712154957': casaDeTresBalcones,
  'edificio-712154945': casaDeDosBalcones,
  'edificio-712154958': casaDeMarcosRojizos,
  'conjunto-9900480': casaBlanca,
  'conjunto-9900481': casaDeLaCalle3,
};
