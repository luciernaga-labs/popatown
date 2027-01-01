import type { Detalle } from '@popatown/core';
import { faroles } from './adornos.ts';
import { alPie, casaDeFila, puertasPlanas, rejas, salida } from './calle-3-carrera-2.ts';
import { barandas, casona, desdeLaIzquierda, puertas } from './casona.ts';
import { conMarco, LADRILLO, MADERA, plano, relieve, tabla } from './piezas.ts';
import type { Receta } from './receta.ts';

// Carrera 2, de la calle 3 a la calle 1, con el Museo de Historia Natural. Las casas se miraron en la serie de kaxtillo en
// Mapillary (17-10-2015), y el museo en la de augusto_ibarra (7-10-2016), que pasa por la calle 1A, y en una foto de
// Sahaquiel9102 en Wikimedia Commons (25-11-2016). Qué tiene cada casa es visto; sus puestos tienen ±3 m y las alturas son
// estimadas. No van los avisos ni lo pintado en los muros.

const NEGRA = 0x232020;
const ROJA = 0x7a2f28;
const GRIS = 0x6a6863;
const AZUL = 0x2b3a5c;
const CREMA = 0xe6dcc6;
const BLANCA = 0xefece4;

const farol = (en: readonly number[]) => faroles(en, 2.5, 0.7);

type Casa = Parameters<typeof casaDeFila>[3];
const fila =
  (nombre: string, acera: Parameters<typeof casaDeFila>[1]) => (numero: number, casa: Casa) =>
    casaDeFila(nombre, acera, numero, casa);

// --- De la calle 2 a la 3, contando metros desde la calle 2 ---

const occidente = fila('carrera-2-occidente-c2', 'occidente');
const deLaDosALaTres = {
  ...occidente(1, {
    altura: 4.5,
    detalles: (en) => [
      ...rejas(en(6.9, 9.9, 14.6), 1.25),
      farol(en(8.4)),
      puertas(en(12.4), 0.95, NEGRA),
    ],
    esquina: { norte: [...rejas([-7.5, 0.5, 7], 1.5)] },
  }),
  ...occidente(2, {
    muro: CREMA,
    canal: 'blanco',
    detalles: (en) => [
      alPie(LADRILLO, 0.9),
      puertasPlanas(en(18.2), 2, NEGRA),
      puertasPlanas(en(20.8, 25.6), 1, NEGRA),
      farol(en(22)),
      ...rejas(en(23.4), 1.2, 1, 2.2),
    ],
  }),
  ...occidente(3, {
    canal: 'blanco',
    detalles: (en) => [alPie(GRIS, 1), ...rejas(en(28.6, 33.8)), puertas(en(31), 1, NEGRA)],
  }),
  // Los marcos pintados de rojo oscuro.
  ...occidente(4, {
    detalles: (en) => [
      conMarco(en(36.5), { ancho: 1, base: 0, alto: 2.6, marco: 0.22, piedra: ROJA, hoja: NEGRA }),
      conMarco(en(39), { ancho: 1.3, base: 1, alto: 2, marco: 0.22, piedra: ROJA, hoja: NEGRA }),
    ],
  }),
  ...occidente(5, {
    altura: 4.2,
    detalles: (en) => [
      alPie(0x8d9195, 0.9),
      puertas(en(42.2), 0.95, MADERA),
      ...rejas(en(44.4), 1.3),
    ],
  }),
  ...occidente(6, {
    altura: 4.1,
    detalles: (en) => [puertasPlanas(en(47.2), 1, NEGRA), ...rejas(en(49.8), 1.3)],
  }),
  ...occidente(7, {
    muro: CREMA,
    detalles: (en) => [
      alPie(ROJA, 1),
      puertasPlanas(en(53), 1.2, NEGRA),
      farol(en(54.4)),
      ...rejas(en(55.7, 57.6)),
      puertasPlanas(en(60.6), 1, MADERA),
    ],
  }),
  // La baja, de muro descascarado y carpintería azul.
  ...occidente(8, {
    altura: 3.6,
    muro: 0xe8e3d8,
    detalles: (en) => [
      puertasPlanas(en(64), 2, 0x3d2a20),
      ...salida(en(67), AZUL),
      puertasPlanas(en(69.7), 1.1, AZUL),
    ],
  }),
};

const oriente = fila('carrera-2-oriente-c2', 'oriente');
const frentesALaDos = {
  // La panadería de la esquina, sin su aviso.
  ...oriente(1, {
    detalles: (en) => [
      alPie(GRIS, 0.9),
      farol(en(6.4)),
      ...rejas(en(8, 10.4, 12.6), 1),
      puertasPlanas(en(16), 1.1, ROJA),
    ],
    esquina: {
      norte: [puertasPlanas([6.2], 3, 0x2e2a26), ...rejas([-2, -7])],
    },
  }),
  ...oriente(2, {
    detalles: (en) => [...rejas(en(20.6, 26, 29)), puertasPlanas(en(23.4), 1, 0xd9d6cf)],
  }),
  ...oriente(3, {
    detalles: (en) => [
      alPie(0x7c3f34, 0.8),
      ...rejas(en(33, 36.2, 42.6), 1.25),
      puertas(en(39), 1.1, NEGRA),
    ],
  }),
  // El garaje con marco de ladrillo.
  ...oriente(4, {
    detalles: (en) => [
      conMarco(en(48), {
        ancho: 2.2,
        base: 0,
        alto: 2.5,
        marco: 0.4,
        piedra: 0x8a6a4c,
        hoja: 0x3a2f28,
      }),
      ...rejas(en(51.2, 53.2, 55.8), 1),
    ],
  }),
  ...oriente(5, {
    canal: 'blanco',
    detalles: (en) => [
      ...rejas(en(58.8, 63.4, 68.4)),
      farol(en(60)),
      puertasPlanas(en(61.2), 1, 0x6b3a28),
      puertasPlanas(en(66), 1.5, 0x5a3b2a),
    ],
  }),
  ...oriente(6, {
    detalles: (en) => [
      alPie(0xa3907a, 0.6),
      puertasPlanas(en(73, 80.4), 2.2, 0x3f332b),
      ...rejas(en(76), 1),
      farol(en(77.6)),
    ],
  }),
  // La puerta de cornisa blanca. Por la calle 3 no hay foto: es estimado.
  ...oriente(7, {
    altura: 4.5,
    detalles: (en) => [
      conMarco(en(85.6), {
        ancho: 1.3,
        base: 0,
        alto: 2.5,
        marco: 0.18,
        piedra: BLANCA,
        hoja: NEGRA,
      }),
      relieve(en(85.6), 2.1, 2.72, 0.16, 0.22, BLANCA),
      ...rejas(en(88.4, 92.6), 1),
    ],
    esquina: { sur: [...rejas([-8, -2, 7]), puertasPlanas([3], 1.1, MADERA)] },
  }),
  ...fila('calle-2-sur-k2', 'sur')(1, {
    altura: 4.8,
    detalles: (en) => [
      puertasPlanas(en(33), 2.6, 0x3a332e),
      { tipo: 'vano', en: en(36.5, 38.4, 41.5), ancho: 0.7, base: 2.6, alto: 0.7, soloCara: true },
    ],
  }),
};

// --- De la calle 1 a la 2, contando metros desde la calle 1. La acera oriental es la cerca del museo ---

const alNorte = fila('carrera-2-occidente-c1', 'occidente');
/** Puerta-balcón de baranda angosta, sin ménsula. */
const balcon = (en: readonly number[]): readonly Detalle[] => [
  puertaAlta(en),
  { ...barandas(en, 1.5, 3.7, 1, 0.4), cantidad: 4 },
];
const puertaAlta = (en: readonly number[]): Detalle => ({
  tipo: 'vano',
  en,
  ancho: 1,
  base: 3.7,
  alto: 2.3,
  soloCara: true,
  color: NEGRA,
});
const deLaUnaALaDos = {
  ...alNorte(1, {
    altura: 4.2,
    detalles: (en) => [
      alPie(ROJA, 1),
      ...rejas(en(9, 13.4), 1.25),
      relieve(en(9, 13.4), 1.5, 0.95, 0.12, 0.1, ROJA),
    ],
    esquina: {
      norte: [
        alPie(ROJA, 1),
        conMarco([5], { ancho: 2.4, base: 1.2, alto: 1.5, marco: 0.25, piedra: ROJA, hoja: NEGRA }),
        puertasPlanas([-2.5], 1.1, NEGRA),
        ...rejas([-7]),
      ],
    },
  }),
  ...alNorte(2, {
    altura: 6.9,
    detalles: (en) => [
      alPie(GRIS, 0.9),
      puertasPlanas(en(18, 31.5), 1.1, MADERA),
      puertasPlanas(en(25), 1.8, 0x4d4a47),
      ...rejas(en(21.4, 28.4)),
      ...balcon(en(18, 22.4, 27, 31.6, 34.8)),
    ],
  }),
  ...alNorte(3, {
    altura: 6.9,
    detalles: (en) => [
      alPie(0x4b3532, 0.9),
      puertasPlanas(en(37.6, 43.6, 46.2), 1.1, 0x5b2c24),
      ...rejas(en(40.6, 48.4)),
      ...balcon(en(38, 41.4, 44.8, 48.2)),
    ],
  }),
  // La crema, con la portada blanca y el portón de dos hojas.
  ...alNorte(4, {
    altura: 4.5,
    muro: CREMA,
    detalles: (en) => [
      conMarco(en(52.6), {
        ancho: 2,
        base: 0,
        alto: 2.7,
        marco: 0.25,
        piedra: BLANCA,
        hoja: 0x3a2a22,
      }),
      conMarco(en(56.6), {
        ancho: 1.1,
        base: 0,
        alto: 2.7,
        marco: 0.3,
        piedra: BLANCA,
        hoja: NEGRA,
      }),
      relieve(en(56.6), 2.1, 3, 0.22, 0.2, BLANCA),
      ...rejas(en(60.4, 63.8), 1.1, 1, 2.2),
    ],
  }),
  ...alNorte(5, {
    detalles: (en) => [...rejas(en(68.6, 72.4, 78)), puertasPlanas(en(75.4), 1.1, NEGRA)],
  }),
  ...alNorte(6, {
    altura: 4.5,
    muro: CREMA,
    detalles: (en) => [puertasPlanas(en(82.2), 1.2, NEGRA), ...rejas(en(86), 1.2)],
  }),
  ...alNorte(7, {
    altura: 4.1,
    detalles: (en) => [...rejas(en(93.6), 1.2)],
    esquina: { sur: [...rejas([-6, 1, 6.5])] },
  }),
};

// --- El museo y su barrio ---

const AMARILLO = 0xe2d2a6;
const FRANJA = 0xa08868;
const VIDRIO = 0x3a3c3e;
const PORTICO = 0xcdb488;

/** Una franja café que remata en arco, con una ventana angosta por piso. */
const franjas = (en: readonly number[]): readonly Detalle[] => [
  {
    tipo: 'vano',
    en,
    ancho: 0.95,
    base: 0.5,
    alto: 8.3,
    forma: 'arco',
    soloCara: true,
    color: FRANJA,
  },
  ...[
    [0.9, 1.7],
    [3.7, 1.9],
    [6.5, 1.8],
  ].map(([base = 0, alto = 0]) => plano(en, base, 0.1, tabla(0.6, alto), VIDRIO)),
];
const pares = (centros: readonly number[]) => centros.flatMap((x) => [x - 0.85, x + 0.85]);

const LARGO = 85.7;
/** El centro del pórtico, desde la punta oriental, que es la izquierda de quien lo mira. */
const EN_EL_PORTICO = 45;
const delMuseo = (puestos: readonly number[]) => desdeLaIzquierda(LARGO, puestos);

const museo: Receta = {
  ...casona(
    9.8,
    { muro: AMARILLO, techo: 0x6d5548, carpinteria: VIDRIO },
    {
      norte: [
        ...franjas(delMuseo(pares([3.4, 8.4, 13.4, 18.4, 23.4, 28.4, 33.4, 62, 67, 72, 77, 82]))),
        // Las de la escalera, sueltas y a distinta altura.
        ...[
          [54.6, 3.2],
          [54.6, 6.6],
          [57.6, 5],
        ].map(
          ([en = 0, base = 0]): Detalle => ({
            tipo: 'vano',
            en: delMuseo([en]),
            ancho: 1,
            base,
            alto: 1.6,
            soloCara: true,
            color: VIDRIO,
          }),
        ),
        // El pórtico: una losa con alero de teja sobre cinco columnas.
        relieve(delMuseo([EN_EL_PORTICO]), 14.6, 3.7, 0.75, 3.6, PORTICO),
        relieve(delMuseo([EN_EL_PORTICO]), 15, 4.45, 0.16, 3.85, 0x6d5548),
        {
          tipo: 'adorno',
          en: delMuseo([-6.8, -3.4, 0, 3.4, 6.8].map((lado) => EN_EL_PORTICO + lado)),
          base: 0,
          separacion: 3.2,
          piezas: [
            {
              forma: 'torno',
              pie: [0, 0, 0],
              perfil: [
                [0.28, 0],
                [0.28, 3.7],
              ],
              lados: 8,
              color: PORTICO,
            },
          ],
        },
        puertas(delMuseo([EN_EL_PORTICO]), 2.6, 0x4a3326),
        ...[-5, 5].map(
          (lado): Detalle => ({
            tipo: 'vano',
            en: delMuseo([EN_EL_PORTICO + lado]),
            ancho: 1.3,
            base: 0.9,
            alto: 1.9,
            soloCara: true,
            color: VIDRIO,
          }),
        ),
        {
          tipo: 'vano',
          en: delMuseo([-4, 0, 4].map((lado) => EN_EL_PORTICO + lado)),
          ancho: 1,
          base: 6.2,
          alto: 2.1,
          soloCara: true,
          color: VIDRIO,
        },
      ],
      occidente: franjas(pares([-4, 4])),
    },
  ),
};

const planas = (en: readonly number[], base: number, ancho: number, alto: number): Detalle => ({
  tipo: 'vano',
  en,
  ancho,
  base,
  alto,
  soloCara: true,
  color: 0x33302d,
});

/** La casa blanca de dos pisos que queda detrás de la cerca. Por la calle 2 no hay foto: es estimado. */
const casaDelMuseo = casona(
  6.2,
  { muro: 0xf2f1ec, techo: 0x574a42 },
  {
    occidente: [planas([-3.6, 0, 3.6], 3.9, 1.5, 1.2), planas([-3.6, 3.6], 1, 1.5, 1.3)],
    sur: [
      planas([-18, -12, -6, 0, 6, 12, 18], 3.9, 1.4, 1.2),
      planas([-18, -12, -6, 6, 12], 1, 1.4, 1.3),
      puertas([0], 1.2, 0x4a3326),
    ],
  },
);

/** Las casas iguales de dos pisos, entre la calle 1A y la calle 1. De unas solo se ve el costado. */
const delBarrio = (
  frente: 'oriente' | 'occidente',
  { balcon: suBalcon = BLANCA, costado }: { balcon?: number; costado?: 'norte' | 'sur' } = {},
): Receta =>
  casona(
    5.8,
    { muro: 0xe8dcc0, techo: 0x5d4a41 },
    {
      [frente]: [
        alPie(0x9a7f4a, 0.8),
        planas([-2.6], 0, 2.4, 2.3),
        planas([1.4], 0, 1, 2.3),
        planas([-2.4, 2.4], 3.5, 1.6, 1.4),
        relieve([-2.4], 3, 2.9, 0.75, 0.7, suBalcon),
      ],
      ...(costado && { [costado]: [planas([-3, 3], 3.6, 1, 1.3), planas([3], 1.1, 1, 1.2)] }),
    },
  );
const ROJIZO = 0x8a3f36;

/** La cerca blanca de listones: lo oscuro son los espacios que quedan entre ellos. */
const LARGO_DE_LA_CERCA = 39;
const cerca: Receta = {
  altura: 1.9,
  fachada: {
    techo: 'plano',
    colores: { muro: 0xf0efea, techo: 0xf0efea },
    frentes: (['occidente'] as const).map((mira) => ({
      mira,
      pisos: [],
      detalles: [
        planas(
          Array.from({ length: 70 }, (_, i) => (i - 34.5) * ((LARGO_DE_LA_CERCA - 0.5) / 70)),
          0.25,
          0.18,
          1.4,
        ),
      ],
    })),
  },
};

export const carrera2Norte: Readonly<Record<string, Receta>> = {
  ...deLaDosALaTres,
  ...frentesALaDos,
  ...deLaUnaALaDos,
  'estimada-carrera-2-oriente-c1-1': cerca,
  'edificio-558013790': museo,
  'edificio-754759981': casaDelMuseo,
  'edificio-1413102313': delBarrio('occidente', { costado: 'norte' }),
  'edificio-1413102314': delBarrio('occidente', { balcon: ROJIZO }),
  'edificio-1413102315': delBarrio('occidente', { costado: 'sur' }),
  'edificio-1413102316': delBarrio('oriente', { balcon: ROJIZO, costado: 'sur' }),
  'edificio-1413102317': delBarrio('oriente'),
  'edificio-1413102318': delBarrio('oriente', { costado: 'norte' }),
  'edificio-1413102322': delBarrio('occidente', { costado: 'norte' }),
  'edificio-1413102323': delBarrio('occidente'),
  'edificio-1413102324': delBarrio('occidente', { balcon: ROJIZO, costado: 'sur' }),
};
