import type { Coordenada, Detalle, Pieza } from '@popatown/core';
import { bajantes, desagues, faroles, matas, materas } from './adornos.ts';
import {
  alNorte,
  alSur,
  balcones,
  barandas,
  casona,
  desdeLaIzquierda,
  franja,
  peldanos,
  puertas,
  puertasEnBajada,
  rejas,
  ventanas,
} from './casona.ts';
import { FLORES, HIERRO, TEJA } from './colores.ts';
import { conHoja } from './hojas.ts';
import { cosechas } from './letreros.ts';
import { canal, conMarco, relieve, sobreLaCalle, zocalo } from './piezas.ts';
import type { Receta } from './receta.ts';
import { sanJose } from './san-jose.ts';

// Carrera 8, de la calle 5 a la 4. El orden de puertas y balcones sale de una serie de fotos de kaxtillo
// (24-06-2016). Dentro de cada casa los puestos son a ojo: ±2 m. Las alturas y los fondos son estimados.

/** Metros desde la calle 5 hacia el norte, y metros hacia el oriente desde el eje de la calle. */
const alNorteDeLaCalle5 = sobreLaCalle([-76.6077864, 2.4419011], [-76.6074569, 2.4427639]);
/** Los muros del costado oriental ya estaban aquí en OpenStreetMap, con ±10 cm. */
const MURO = 3.62;
const lote = (puntos: readonly (readonly [number, number])[]): Coordenada[] =>
  puntos.map(([s, t]) => alNorteDeLaCalle5(s, t));

// Los metros crecen hacia el norte: queda a la izquierda en la acera oriental y a la derecha en la otra.
const enElOriente = alSur;
const enElOccidente = alNorte;

const BLANCO = 0xf4f2ec;
const ALERO = 7.8;

// --- Acera oriental ---

const FIN_DE_LA_ESQUINA = 18;
const LADRILLO = 0x8f7463;
const enLaDeLadrillo = enElOriente(5.4, FIN_DE_LA_ESQUINA);
const enLaCola = enElOriente(FIN_DE_LA_ESQUINA, 38.9);
const DE_LA_ESQUINA = enLaDeLadrillo([8, 12.2, 16.2]);
const PISO = 4.3;
/** Todo este costado queda más abajo que el piso de la casa, que se cuenta desde la calle 5. */
const BAJO_EL_PISO = { alta: 0, caida: 0, desde: 1.2 } as const;
/** El costado de la casa de ladrillo de la calle 5: su receta está en `calle-5-carrera-7.ts`. */
export const costadoDeLaCarrera8: readonly Detalle[] = [
  relieve(enLaDeLadrillo([11.7]), 12.5, PISO - 0.2, 0.2, 0.12, LADRILLO),
  conMarco(DE_LA_ESQUINA, { ancho: 1.05, base: PISO, alto: 2.4, marco: 0.18, piedra: LADRILLO }),
  { ...barandas(DE_LA_ESQUINA, 1.6, PISO, 1, 0.5), cantidad: 7 },
  relieve(DE_LA_ESQUINA, 1.4, PISO - 0.32, 0.14, 0.4, LADRILLO),
  ...puertasEnBajada(BAJO_EL_PISO, enLaDeLadrillo([8.4, 12.6]), 1.3),
  bajantes(enLaDeLadrillo([14.4]), 8, 6.6),
];

/** El muro de esa casa sobre la carrera, de norte a sur. */
export const muroDeLaCarrera8 = lote([
  [38.93, MURO],
  [5.41, MURO],
]);

const ALERO_DE_LA_COLA = 4.6;
/** Después de la esquina la casa baja a un piso. */
export const colaDeLaCarrera8 = {
  ...casona(
    ALERO_DE_LA_COLA,
    { muro: BLANCO, techo: TEJA, hierro: HIERRO },
    {
      occidente: [
        ...puertasEnBajada(BAJO_EL_PISO, enLaCola([20, 26.6])),
        ventanas(enLaCola([23, 29.2]), 1, 1.9, 1.2),
        rejas(enLaCola([23, 29.2]), 1, 1.9, 1.2),
        conMarco(enLaCola([32.2]), {
          ancho: 1.4,
          base: 0,
          alto: 2.7 - BAJO_EL_PISO.desde,
          marco: 0.4,
          piedra: LADRILLO,
        }),
        ...puertasEnBajada(BAJO_EL_PISO, enLaCola([34.6]), 1),
        ...puertasEnBajada(BAJO_EL_PISO, enLaCola([37.1]), 2.2, 0x77736b),
        faroles(enLaCola([24.8]), 2.4),
        canal(20.7, ALERO_DE_LA_COLA),
        desagues(enLaCola([21.5, 30.8]), ALERO_DE_LA_COLA),
      ],
    },
  ).fachada,
  altura: ALERO_DE_LA_COLA,
  contorno: lote([
    [FIN_DE_LA_ESQUINA, MURO],
    [FIN_DE_LA_ESQUINA, 10.387],
    // El lindero norte del contorno, para que no quede un filo de la casa alta por detrás.
    [38.886, 10.387],
    [38.93, MURO],
  ]),
};

const enLaCrema = enElOriente(38.8, 52);
const DE_LA_CREMA = enLaCrema([40.6, 43.9, 47.2, 50.4]);
const casaCrema: Receta = {
  ...casona(
    7.6,
    { muro: 0xebe4cf, techo: TEJA, hierro: HIERRO },
    {
      occidente: [
        franja(4, 0.16, 0.12),
        ...balcones(DE_LA_CREMA, { piso: 4.2, ancho: 1.6, color: 0x4a2f22, barrotes: 7 }),
        puertas(enLaCrema([41, 44.3]), 2.2),
        ventanas(enLaCrema([46.8]), 2.4, 0.6, 0.5),
        {
          tipo: 'vano',
          en: enLaCrema([49.3]),
          ancho: 1.7,
          base: 0,
          alto: 3,
          forma: 'rebajado',
          fondo: 0.35,
        },
        faroles(enLaCrema([42.7]), 2.5),
        canal(13.1, 7.6),
        bajantes(enLaCrema([45.6]), 7.6, 5.3),
      ],
    },
  ),
  contorno: lote([
    [38.8, MURO],
    [38.8, 10.8],
    [44.2, 10.9],
    [44.2, 8.5],
    [51.9, 8.5],
    [52, MURO],
  ]),
};

const ALERO_BAJO = 4.4;
const enLaBaja = enElOriente(52, 63.9);
const casaBaja: Receta = {
  ...casona(
    ALERO_BAJO,
    { muro: BLANCO, techo: TEJA, hierro: HIERRO },
    {
      occidente: [
        puertas(enLaBaja([54.3]), 1.7),
        ventanas(enLaBaja([58.8]), 0.9, 2, 1.7),
        rejas(enLaBaja([58.8]), 0.9, 2, 1.7),
        puertas(enLaBaja([61.6]), 1),
        canal(11.8, ALERO_BAJO),
        desagues(enLaBaja([56.6]), ALERO_BAJO),
      ],
    },
  ),
  contorno: lote([
    [52, MURO],
    [51.9, 8.5],
    [51.8, 21],
    [63.7, 21],
    [63.9, MURO],
  ]),
};

const OCRE = 0xb3a07c;
const enLaOcre = enElOriente(63.9, 76);
const DE_LA_OCRE = enLaOcre([65.6, 69.7, 73.6]);
const casaOcre: Receta = {
  ...casona(
    ALERO,
    { muro: BLANCO, techo: TEJA, hierro: HIERRO },
    {
      occidente: [
        conMarco(DE_LA_OCRE, { ancho: 1.1, base: PISO, alto: 2.4, marco: 0.2, piedra: OCRE }),
        { ...barandas(DE_LA_OCRE, 1.7, PISO, 1, 0.5), cantidad: 8 },
        relieve(DE_LA_OCRE, 1.85, PISO - 0.18, 0.18, 0.58, OCRE),
        relieve(DE_LA_OCRE, 1.5, PISO - 0.34, 0.16, 0.36, OCRE),
        conMarco(enLaOcre([65.6]), { ancho: 1.3, base: 0, alto: 2.75, marco: 0.28, piedra: OCRE }),
        relieve(enLaOcre([65.6]), 2.2, 3.03, 0.2, 0.25, OCRE),
        conMarco(enLaOcre([69.3]), {
          ancho: 1.15,
          base: 0.7,
          alto: 1.9,
          marco: 0.25,
          piedra: OCRE,
        }),
        rejas(enLaOcre([69.3]), 0.7, 1.9, 1.15),
        faroles(enLaOcre([72]), 2.5),
        puertas(enLaOcre([73.8]), 1.6),
        canal(12, ALERO),
        bajantes(enLaOcre([75.4]), ALERO),
      ],
    },
  ),
  contorno: lote([
    [63.9, MURO],
    [63.7, 21.8],
    [70.7, 21.8],
    [70.8, 16.6],
    [75.9, 16.6],
    [76, MURO],
  ]),
};

const enLaBlanca = enElOriente(76, 86.55);
const casaDeCuatroBalcones: Receta = {
  ...casona(
    ALERO,
    { muro: BLANCO, techo: TEJA, hierro: HIERRO },
    {
      occidente: [
        ...balcones(enLaBlanca([77.4, 80, 82.6, 85.2]), { ancho: 1.6, barrotes: 8 }),
        puertas(enLaBlanca([78]), 2.3),
        puertas(enLaBlanca([81.2]), 1.1),
        puertas(enLaBlanca([84.9]), 1.5),
        ...enLaBlanca([84.9]).flatMap(cosechas),
        canal(10.4, ALERO),
        bajantes(enLaBlanca([78.7]), ALERO),
      ],
    },
  ),
  contorno: lote([
    [76, MURO],
    [75.9, 16.6],
    [86.4, 16.7],
    [86.55, MURO],
  ]),
};

// --- Acera occidental ---

const ROJO = 0x5a2620;
const INICIO = 51.45;
const FIN = 97.3;
const enLaLarga = enElOccidente(INICIO, FIN);
const DE_LA_LARGA = enLaLarga([66.4, 70, 73.6, 77.2, 80.8, 84.4, 88, 91.6, 95.2]);
const enLaCalle4 = (puestos: readonly number[]) => desdeLaIzquierda(60.3, puestos);
const EN_LA_CALLE_4 = enLaCalle4([5.5, 11.6, 17.7, 23.7, 29.7, 35.6, 41.6]);
/** Puerta de madera roja con una baranda corta, casi a ras. */
const balconesRojos = (en: readonly number[]): readonly Detalle[] => [
  { tipo: 'vano', en, ancho: 1.05, base: 4.35, alto: 2.35, fondo: 0.3, color: ROJO },
  { ...barandas(en, 1.35, 4.35, 0.95, 0.22), cantidad: 6 },
];
// El piso bajo de la calle 4, según un video propio del proyecto (31-12-2026).
const ROJO_OSCURO = 0x4f1c1f;
const AZUL_GRISACEO = 0xa9b5c2;
const PUERTAS_DE_LA_CALLE_4 = enLaCalle4([4.6, 45.4, 49.4, 57.6]);
const ARCOS_DE_LA_CALLE_4 = enLaCalle4([22, 42.3]);
const REJAS_DE_LA_CALLE_4 = enLaCalle4([9.8, 16.2, 28.6, 34, 53.4]);

/** Reja de barriga en láminas: la de `piezas.ts` cuesta cinco veces más y aquí no cabe en el tope. */
function rejaDeBarriga(en: readonly number[], base: number, alto: number, ancho: number): Detalle {
  /** De abajo arriba: nace en el muro, se abomba y vuelve. */
  const perfil = [
    [0, 0.06],
    [alto * 0.14, 0.32],
    [alto, 0.1],
  ] as const;
  const barra = (x: number): Pieza => ({
    forma: 'lamina',
    filas: perfil.map(([y, z]) => [
      [x - 0.018, y, z],
      [x + 0.018, y, z],
    ]),
    color: HIERRO,
  });
  const travesano = (y: number, z: number): Pieza => ({
    forma: 'lamina',
    filas: [y, y + 0.045].map((altura) => [
      [-ancho / 2, altura, z],
      [ancho / 2, altura, z],
    ]),
    color: HIERRO,
  });
  return {
    tipo: 'adorno',
    en,
    base,
    piezas: [
      ...Array.from({ length: 5 }, (_, i) => barra((i / 4 - 0.5) * ancho)),
      travesano(alto * 0.14, 0.325),
    ],
  };
}

/**
 * Va de San José a la calle 4. En OpenStreetMap hay un vacío de 13 m junto a la iglesia que en las fotos no
 * se ve: aquí lo cierra un paño liso, por confirmar.
 */
const casaLarga: Receta = {
  ...casona(
    ALERO,
    { muro: BLANCO, techo: TEJA, hierro: HIERRO },
    {
      oriente: [
        relieve(enLaLarga([(64.1 + FIN) / 2]), FIN - 64.1 - 0.02, 4.05, 0.25, 0.12),
        // El color es el de la calle 4: de este lado no hay video.
        zocalo(AZUL_GRISACEO, 0.8),
        ...balconesRojos(DE_LA_LARGA),
        puertas(enLaLarga([65.8, 82.6]), 2.4, ROJO),
        puertas(enLaLarga([70.4, 74.6, 78.4]), 1.2, ROJO),
        faroles(enLaLarga([62.6, 85.8]), 2.6, 0.7),
        ventanas(enLaLarga([88.6]), 0.9, 2, 1.2, ROJO),
        rejas(enLaLarga([88.6]), 0.9, 2, 1.2),
        puertas(enLaLarga([93.6]), 1.7),
        canal(45.7, ALERO),
        bajantes(enLaLarga([68.4, 79, 90]), ALERO),
      ],
      norte: [
        // Desde la carrera 8, con ±2 m: series de kaxtillo (24-06-2016) y alejo1595 (12-08-2016) en Mapillary.
        zocalo(AZUL_GRISACEO, 1.2),
        franja(),
        ...conHoja('balcon', balconesRojos(EN_LA_CALLE_4)),
        // Matas echadas en unos y materas en otros: todas echadas no caben en el tope.
        matas(
          EN_LA_CALLE_4.filter((_, i) => i % 3 === 1),
          5.3,
          { ancho: 1.1, caida: 0.35, flores: FLORES },
        ),
        materas(
          EN_LA_CALLE_4.filter((_, i) => i % 3 !== 1),
          5.3,
          FLORES,
          0.3,
        ),
        ...conHoja('contraventana', [ventanas(enLaCalle4([47, 52, 57.2]), 4.6, 2, 1, ROJO)]),
        ...conHoja('dos-hojas', [puertas(PUERTAS_DE_LA_CALLE_4, 1.2, ROJO_OSCURO)]),
        {
          tipo: 'vano',
          en: ARCOS_DE_LA_CALLE_4,
          ancho: 1.5,
          base: 0,
          alto: 2.7,
          forma: 'arco',
          fondo: 0.3,
          color: ROJO_OSCURO,
          hoja: 'dos-hojas',
        },
        peldanos(PUERTAS_DE_LA_CALLE_4, 1.5),
        peldanos(ARCOS_DE_LA_CALLE_4, 1.8),
        ...conHoja('contraventana', [ventanas(REJAS_DE_LA_CALLE_4, 1.75, 2.05, 1.25, ROJO_OSCURO)]),
        rejaDeBarriga(REJAS_DE_LA_CALLE_4, 1.7, 2.15, 1.4),
        faroles(enLaCalle4([19, 32.2, 56]), 2.6, 0.7),
        canal(60.3, ALERO),
        bajantes(enLaCalle4([14.6, 26.6, 38.6, 50]), ALERO),
      ],
    },
  ),
  contorno: lote([
    [INICIO, -MURO],
    [INICIO, -9.9],
    [64.1, -10],
    [88.5, -10.1],
    [88.4, -29],
    [62.8, -29],
    [62.8, -39.5],
    [67.7, -39.5],
    [67.7, -45],
    [70.1, -45],
    [70, -60.8],
    [76.5, -60.8],
    [76.6, -39.6],
    [85.5, -39.6],
    [85.4, -63.8],
    [97.1, -63.9],
    [FIN, -MURO],
  ]),
};

export const carrera8: Readonly<Record<string, Receta>> = {
  'edificio-712154993': casaCrema,
  'edificio-712154992': casaBaja,
  'edificio-712154990': casaOcre,
  'edificio-712154989': casaDeCuatroBalcones,
  'edificio-238624950': sanJose,
  'edificio-712154973': casaLarga,
};
