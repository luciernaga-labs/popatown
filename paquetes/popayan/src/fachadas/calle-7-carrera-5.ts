import type { Detalle } from '@popatown/core';
import { faroles } from './adornos.ts';
import { alNorte, alSur, balcones, barandas, casona, franja, puertas, ventanas } from './casona.ts';
import { HIERRO, TEJA } from './colores.ts';
import { conHoja } from './hojas.ts';
import { canal, pintada, relieve, zocalo } from './piezas.ts';
import type { Receta } from './receta.ts';

// Calle 7, de la carrera 6 a la 5. El orden de los vanos, los pisos y los colores se vieron en una serie de Mapillary de
// kaxtillo (21-05-2020), en marcha hacia el oriente. Los puestos son estimados sobre la perspectiva (±1,5 m) y las alturas
// también (±0,5 m). Todo se cuenta en metros desde la punta occidental de cada casa. Sin letreros ni murales.

const BLANCO = 0xf4f2ec;
const COLORES = { muro: BLANCO, techo: TEJA, hierro: HIERRO } as const;
const GRIS = 0x85837d;
const PERSIANA = 0x8d9092;
const PERSIANA_BLANCA = 0xb1b2ad;
const PERSIANA_CAFE = 0x5c5148;
const VERDE = 0x2f4238;
const AZUL = 0x2f4680;
const AZUL_CLARO = 0x5d8db0;
const NEGRO = 0x2a2725;
const VITRINA = 0x46525a;
const LADRILLO_VIEJO = 0x94705d;

const UN_PISO = 4.3;
const DOS_PISOS = 7.4;
const PISO = 4.1;

/** La medianera de ladrillo que se ve por encima de la casa vecina, más baja. */
export const medianera = (alero: number): Detalle =>
  relieve([0], 19.8, UN_PISO + 0.5, alero - UN_PISO - 0.9, 0.03, LADRILLO_VIEJO);

// --- Acera sur. Quien la mira tiene la carrera 6 a la derecha ---

const enElHotel = alSur(0, 22);
/** El frente de la carrera 6: desde la calle 7, que queda a la izquierda. */
const enLaCarrera6 = alNorte(0, 20);
const DE_HOJAS_VERDES = { piso: PISO, ancho: 1.6, color: VERDE, barrotes: 6 } as const;
/** La esquina blanca de la carrera 6, con sus balcones verdes. */
const esquinaDeLaCarrera6: Receta = casona(DOS_PISOS, COLORES, {
  norte: [
    ...conHoja('balcon', balcones(enElHotel([2.6, 7, 11.4, 15.8, 20]), DE_HOJAS_VERDES)),
    franja(3.7, 0.18),
    puertas(enElHotel([3.4]), 1.1, VERDE),
    puertas(enElHotel([7]), 1.7, VITRINA),
    puertas(enElHotel([10.6, 14.4, 18]), 1.5, AZUL_CLARO),
    faroles(enElHotel([5.2]), 2.7, 0.75),
    canal(22, DOS_PISOS),
  ],
  occidente: [
    ...conHoja('balcon', balcones(enLaCarrera6([3.5, 9, 15.5]), DE_HOJAS_VERDES)),
    franja(3.7, 0.18),
    puertas(enLaCarrera6([4, 8.6]), 1.7, VERDE),
    ...conHoja('dos-hojas', [puertas(enLaCarrera6([12.3]), 1.6, 0x3d332d)]),
    relieve(enLaCarrera6([11.3, 13.3]), 0.3, 0, 2.9, 0.12, BLANCO),
    puertas(enLaCarrera6([15.8]), 1.4, VERDE),
    faroles(enLaCarrera6([6.4, 11, 13.7]), 2.6, 0.65),
    canal(20, DOS_PISOS),
  ],
});

const enLaDeDos = alSur(0, 8);
const casaDeDosPersianas: Receta = casona(UN_PISO, COLORES, {
  norte: [puertas(enLaDeDos([2.2, 5.7]), 2.6, PERSIANA_BLANCA)],
});

const enLaDeLosa = alSur(0, 8);
/** Dos pisos con una losa que sale sobre el andén. */
const casaDeLaLosa: Receta = casona(7.8, COLORES, {
  norte: [
    ventanas(enLaDeLosa([1.4, 3.2, 5, 6.8]), 5, 1.4, 0.8, NEGRO),
    relieve([0], 7.9, 3.6, 0.35, 0.9, BLANCO),
    zocalo(GRIS),
    puertas(enLaDeLosa([1.6]), 1.7, PERSIANA_CAFE),
    puertas(enLaDeLosa([4]), 1, NEGRO),
    puertas(enLaDeLosa([6.4]), 1.9, PERSIANA),
    faroles(enLaDeLosa([5]), 2.5, 0.7),
  ],
  occidente: [medianera(7.8)],
});

const enLaDeRombos = alSur(0, 10);
const DE_ROMBOS = enLaDeRombos([1.9, 5.2, 8.4]);
/** Tres ventanas de rombos arriba y tres persianas azules abajo. */
const casaDeRombos: Receta = casona(7.6, COLORES, {
  norte: [
    ventanas(DE_ROMBOS, 4.7, 1.7, 1.1),
    {
      ...barandas(DE_ROMBOS, 1.1, 4.7, 1.7, 0),
      material: 'rombos',
      cantidad: 2,
      sinPasamanos: true,
    },
    relieve(DE_ROMBOS, 1.4, 4.55, 0.15, 0.16, BLANCO),
    franja(3.6),
    zocalo(GRIS, 0.7),
    puertas(enLaDeRombos([1.6, 8.6]), 1.7, AZUL),
    puertas(enLaDeRombos([5]), 2.7, AZUL),
    canal(10, 7.6),
  ],
});

const enLaDeLocales = alSur(0, 14);
/** Un piso de locales bajo un alero de lámina oscura. */
const casaDeLocales: Receta = casona(
  UN_PISO,
  { ...COLORES, techo: 0x55504b },
  {
    norte: [
      puertas(enLaDeLocales([2.3]), 2.6, 0x6b6a66),
      relieve(enLaDeLocales([2.3]), 2.8, 2.75, 0.35, 0.25, GRIS),
      puertas(enLaDeLocales([5.4, 7.7]), 1.8, PERSIANA_BLANCA),
      puertas(enLaDeLocales([10.1]), 1.8, PERSIANA_CAFE),
      puertas(enLaDeLocales([12.5]), 2.1, PERSIANA),
      faroles(enLaDeLocales([0.5]), 2.4, 0.75),
      canal(14, UN_PISO),
    ],
  },
);

const ALTO_DE_TRES_PISOS = 9.6;
const enLaDeTres = alSur(0, 7);
const VENTANALES = enLaDeTres([1.9, 5]);
const ventanalDeCuadros = (base: number): readonly Detalle[] => [
  ventanas(VENTANALES, base, 1.6, 1.5),
  { ...barandas(VENTANALES, 1.5, base, 1.6, 0), cantidad: 3 },
];
/** La más alta de la cuadra: angosta, con ventanales de cuadrícula. */
const casaDeTresPisos: Receta = casona(ALTO_DE_TRES_PISOS, COLORES, {
  norte: [
    ...ventanalDeCuadros(4.4),
    ...ventanalDeCuadros(7.1),
    relieve([0], 6.9, 3.3, 0.12, 0.9, 0x5b7d79),
    zocalo(0x8a3a30, 1),
    puertas(enLaDeTres([1.8]), 2, VITRINA),
    puertas(enLaDeTres([5]), 2.6, PERSIANA_BLANCA),
  ],
  occidente: [medianera(ALTO_DE_TRES_PISOS)],
});

const enLaDeMacizos = alSur(0, 19);
const MACIZOS = enLaDeMacizos([2.2, 6, 13.6, 17]);
/**
 * La esquina de la carrera 5, con balcones de antepecho macizo. En las fotos un carro tapa la mitad oriental: esos vanos de
 * abajo son estimados. Por la carrera 5 no se ve y queda con la fachada estimada.
 */
const esquinaDeBalconesMacizos: Receta = casona(DOS_PISOS, COLORES, {
  norte: [
    ventanas([...MACIZOS, ...enLaDeMacizos([9.8])], PISO + 0.2, 2.2, 1.05),
    relieve(MACIZOS, 1.9, PISO - 0.15, 1.1, 0.55, BLANCO),
    relieve(enLaDeMacizos([9.8]), 1.7, PISO, 0.25, 0.35, BLANCO),
    puertas(enLaDeMacizos([2.2, 15.2]), 1.2, NEGRO),
    puertas(enLaDeMacizos([5.4, 11.8]), 1.5, PERSIANA),
    puertas(enLaDeMacizos([8.6]), 1.1),
    faroles(enLaDeMacizos([3.8, 10.2]), 2.6, 0.75),
    canal(19, DOS_PISOS),
  ],
});

// --- Acera norte ---

const DURAZNO = 0xe2c49c;
const ROJO_OSCURO = 0x6e362c;
const enLosLocales = alNorte(0, 18);
/** Los locales de un piso del fondo de la plazoleta, bajo un voladizo. El ancho de cada uno es estimado. */
const localesDeLaPlazoleta: Receta = casona(UN_PISO, COLORES, {
  sur: [
    ...pintada({ desde: -8.95, hasta: 8.95, alto: 3.2, color: DURAZNO }, [
      puertas(enLosLocales([3, 11.4]), 2.8, 0x5f6a62),
      puertas(enLosLocales([6.6, 15]), 2.4, PERSIANA),
    ]),
    relieve(enLosLocales([0.6, 8.9, 17.2]), 0.9, 0, 3.2, 0.3, ROJO_OSCURO),
    relieve([0], 17.9, 3.2, 0.3, 1.7, BLANCO),
  ],
});

export const calle7Carrera5: Readonly<Record<string, Receta>> = {
  'calle-7-sur-k5-1': esquinaDeLaCarrera6,
  'calle-7-sur-k5-2': casaDeDosPersianas,
  'calle-7-sur-k5-3': casaDeLaLosa,
  'calle-7-sur-k5-4': casaDeRombos,
  'calle-7-sur-k5-5': casaDeLocales,
  'calle-7-sur-k5-6': casaDeTresPisos,
  'calle-7-sur-k5-7': esquinaDeBalconesMacizos,
  'calle-7-norte-k5-1': localesDeLaPlazoleta,
};
