import type { Detalle, Fachada } from '@popatown/core';
import { frenteDe } from '../oriente.ts';
import { faroles } from './adornos.ts';
import { alNorte, alSur, casona, desdeLaIzquierda, puertas } from './casona.ts';
import { HIERRO, TEJA } from './colores.ts';
import { canal, conMarco, MADERA, PIEDRA_CAFE, plano, relieve, tabla } from './piezas.ts';
import type { Receta } from './receta.ts';

// Calle 3, de la carrera 3 a la 2. La acera sur se miró en la serie de ejegg en Mapillary (8-02-2020) y la norte en la de
// augusto_ibarra (7-10-2016), que salió movida. Qué tiene cada casa es visto; sus puestos tienen ±2 m al sur y ±4 m al
// norte, y las alturas son estimadas. No van los avisos ni lo pintado en los muros.

type Mira = Fachada['frentes'][number]['mira'];
type Aceras = 'norte' | 'sur' | 'oriente' | 'occidente';
/** Hacia dónde mira una casa según su acera, y cómo se cuentan sus puestos. */
const DE_LA_ACERA = {
  norte: { mira: 'sur', pasar: alNorte },
  sur: { mira: 'norte', pasar: alSur },
  // De norte a sur, en la acera oriental el sur queda a la derecha, y en la occidental a la izquierda.
  oriente: { mira: 'occidente', pasar: alNorte },
  occidente: { mira: 'oriente', pasar: alSur },
} as const satisfies Record<Aceras, { mira: Mira; pasar: typeof alSur }>;

interface Casa {
  readonly altura?: number;
  readonly muro?: number;
  readonly techo?: number;
  /** Sin él no se dibuja: los blancos no se distinguen del alero. */
  readonly canal?: number | 'blanco';
  /** Con los puestos en metros desde la primera esquina de la fila. */
  readonly detalles: (en: (...puestos: readonly number[]) => number[]) => readonly Detalle[];
  /** Lo que da a la otra calle, si es de esquina. */
  readonly esquina?: Readonly<Partial<Record<Mira, readonly Detalle[]>>>;
}

/** Una casa contada de una fila de `oriente.ts`. */
export function casaDeFila(
  fila: string,
  acera: Aceras,
  numero: number,
  { altura = 4.4, muro = 0xf4f2ec, techo = TEJA, canal: suCanal = HIERRO, ...casa }: Casa,
): Readonly<Record<string, Receta>> {
  const [desde, hasta] = frenteDe(fila, numero);
  const { mira, pasar } = DE_LA_ACERA[acera];
  return {
    [`estimada-${fila}-${numero}`]: casona(
      altura,
      { muro, techo },
      {
        [mira]: [
          ...(suCanal === 'blanco' ? [] : [canal(hasta - desde, altura, suCanal)]),
          ...casa.detalles((...puestos) => pasar(desde, hasta)(puestos)),
        ],
        ...casa.esquina,
      },
    ),
  };
}

const VERDE = 0x24342b;
const NEGRA = 0x232020;
const CAOBA = 0x5f3020;
const CLARA = 0x84583f;
const BLANCA = 0xefece4;
const LAMINADA = 0x9a8a72;
const SILLAR = 0xa88a52;
const GRIS = 0x6f6b64;

/** Ventana a ras del muro con la reja por delante: cuesta la mitad que una hundida, y a pie casi no se nota. */
export const rejas = (
  en: readonly number[],
  ancho = 1.15,
  base = 1.05,
  alto = 1.95,
): readonly Detalle[] => [
  { tipo: 'vano', en, ancho, base, alto, soloCara: true, color: 0x5b463a },
  ...[-0.5, -0.25, 0, 0.25, 0.5].map((x) =>
    plano(en, base, 0.11, tabla(0.04, alto, x * ancho), HIERRO),
  ),
  ...[0.1, 0.9].map((y) => plano(en, base, 0.11, tabla(ancho, 0.05, 0, y * alto), HIERRO)),
];
/** Zócalo más metido que las puertas planas, para que no las tape. */
export const alPie = (color: number, alto: number): Detalle => ({
  tipo: 'relieve',
  base: 0,
  alto,
  vuelo: 0.03,
  color,
});
/** Puerta o portón a ras del muro. Las hundidas quedan para la entrada principal de cada casa. */
export const puertasPlanas = (en: readonly number[], ancho: number, color: number): Detalle => ({
  tipo: 'vano',
  en,
  ancho,
  base: 0,
  alto: ancho > 1.6 ? 2.5 : 2.6,
  soloCara: true,
  color,
});
/** La de barriga, más sencilla: reja con repisa y cornisa de madera. */
export const salida = (en: readonly number[], madera: number): readonly Detalle[] => [
  ...rejas(en, 1.2, 1, 2.1),
  relieve(en, 1.5, 0.85, 0.15, 0.3, madera),
  relieve(en, 1.5, 3.1, 0.15, 0.3, madera),
];
const farol = (en: readonly number[]) => faroles(en, 2.5, 0.7);

const sur = (numero: number, casa: Casa) => casaDeFila('calle-3-sur-k3', 'sur', numero, casa);
const norte = (numero: number, casa: Casa) => casaDeFila('calle-3-norte-k3', 'norte', numero, casa);

const aceraSur = {
  // La esquina de la carrera 3, de madera verde muy oscura.
  ...sur(1, {
    altura: 4.6,
    canal: VERDE,
    detalles: (en) => [...salida(en(7.2), VERDE), ...rejas(en(10, 12.4)), farol(en(11.2))],
    esquina: {
      occidente: [
        ...salida([6], VERDE),
        puertasPlanas([2.5], 1, VERDE),
        ...rejas([-1.5]),
        farol([4.2]),
      ],
    },
  }),
  ...sur(2, {
    detalles: (en) => [
      puertas(en(15.8), 1.1, 0x4f4234),
      ...rejas(en(17.4), 1),
      puertasPlanas(en(19), 0.9, MADERA),
      farol(en(20)),
    ],
  }),
  ...sur(3, {
    detalles: (en) => [
      alPie(0xa3907a, 0.8),
      // La 2-79, entre pilastras blancas con cornisa.
      conMarco(en(22), { ancho: 1, base: 0, alto: 2.6, marco: 0.3, piedra: BLANCA, hoja: NEGRA }),
      relieve(en(22), 2, 2.95, 0.16, 0.2, BLANCA),
      puertas(en(24.8), 1.2, CAOBA),
      ...rejas(en(27.8), 1.3),
    ],
  }),
  ...sur(4, {
    altura: 4.3,
    detalles: (en) => [
      alPie(LAMINADA, 1),
      farol(en(31.2)),
      puertas(en(34.6), 1.2, MADERA),
      ...rejas(en(32.6, 37.4)),
    ],
  }),
  ...sur(5, {
    detalles: (en) => [
      alPie(LAMINADA, 0.7),
      conMarco(en(43), { ancho: 2.5, base: 0, alto: 2.5, marco: 0.2, piedra: BLANCA, hoja: CAOBA }),
      ...rejas(en(46.8), 1.8),
    ],
  }),
  // Marcos y zócalo de sillares ocres.
  ...sur(6, {
    detalles: (en) => [
      alPie(SILLAR, 0.6),
      conMarco(en(51.4), {
        ancho: 1.2,
        base: 0,
        alto: 2.7,
        marco: 0.28,
        piedra: SILLAR,
        hoja: MADERA,
      }),
      conMarco(en(54.6), { ancho: 1.1, base: 1, alto: 2, marco: 0.28, piedra: SILLAR }),
    ],
  }),
  ...sur(7, {
    altura: 4.6,
    canal: 0x6a3a30,
    detalles: (en) => [
      alPie(0x55524d, 0.9),
      farol(en(66.9)),
      ...rejas(en(59.3, 61.7, 65.6)),
      conMarco(en(63.6), {
        ancho: 1.1,
        base: 0,
        alto: 2.7,
        marco: 0.2,
        piedra: BLANCA,
        hoja: CLARA,
      }),
      puertasPlanas(en(67.8), 1, CLARA),
    ],
  }),
  ...sur(8, {
    altura: 4.3,
    detalles: (en) => [
      alPie(GRIS, 0.8),
      ...salida(en(70), MADERA),
      conMarco(en(72.4), {
        ancho: 1.1,
        base: 0,
        alto: 2.6,
        marco: 0.15,
        piedra: GRIS,
        hoja: MADERA,
      }),
      puertasPlanas(en(76), 2.6, MADERA),
    ],
  }),
  // La esquina de la carrera 2, de canal azul y carpintería negra.
  ...sur(9, {
    altura: 4.6,
    canal: 0x2f4468,
    detalles: (en) => [
      ...rejas(en(81, 84.4, 89.6, 94.4)),
      farol(en(91.2)),
      puertas(en(87), 1, NEGRA),
    ],
  }),
};

const aceraNorte = {
  ...norte(1, {
    detalles: (en) => [
      ...rejas(en(6.8, 11.8), 1),
      puertas(en(9.2), 1.2, NEGRA),
      // La portada de piedra clara, con su dintel moldurado.
      conMarco(en(15.2), {
        ancho: 1.3,
        base: 0,
        alto: 2.6,
        marco: 0.3,
        piedra: 0xb0977a,
        hoja: MADERA,
      }),
      relieve(en(15.2), 2.3, 2.9, 0.45, 0.2, 0xb0977a),
      farol(en(17.6)),
      puertasPlanas(en(19), 1.1, NEGRA),
    ],
  }),
  ...norte(2, {
    altura: 4.2,
    detalles: (en) => [
      ...rejas(en(22.6, 27, 28.9), 0.95),
      puertasPlanas(en(24.8), 0.9, NEGRA),
      puertasPlanas(en(31.4), 1.5, MADERA),
    ],
  }),
  ...norte(3, {
    detalles: (en) => [
      farol(en(40.8)),
      puertasPlanas(en(35.6), 1, 0x252a33),
      ...rejas(en(38, 43.6), 1),
      puertasPlanas(en(41.9), 0.95, NEGRA),
    ],
  }),
  ...norte(4, {
    altura: 4.2,
    detalles: (en) => [
      alPie(0x5f5a53, 0.9),
      puertas(en(46.6), 1.1, MADERA),
      ...rejas(en(49.2, 52)),
    ],
  }),
  ...norte(5, {
    altura: 4.6,
    detalles: (en) => [
      alPie(0xa3907a, 0.9),
      farol(en(55)),
      ...salida(en(57), VERDE),
      ...rejas(en(60, 66.6)),
      conMarco(en(63.2), {
        ancho: 1.3,
        base: 0,
        alto: 2.7,
        marco: 0.28,
        piedra: 0x85817a,
        hoja: MADERA,
      }),
      relieve(en(63.2), 2.2, 3, 0.3, 0.16, 0x85817a),
    ],
  }),
  // La casa blanca de la esquina, pareja por las dos calles.
  ...norte(7, {
    altura: 4.3,
    detalles: (en) => [
      alPie(PIEDRA_CAFE, 0.5),
      farol(en(92.8)),
      ...rejas(en(82.2, 87.2, 89.4, 91.5), 1.05),
      puertas(en(84.5), 1, CAOBA),
      puertasPlanas(en(94.6), 1.6, NEGRA),
    ],
    esquina: {
      oriente: [
        alPie(PIEDRA_CAFE, 0.5),
        ...rejas(desdeLaIzquierda(24.3, [3.2, 14.6, 22.2])),
        farol(desdeLaIzquierda(24.3, [6])),
        puertasPlanas(desdeLaIzquierda(24.3, [17.5, 19.2]), 1, MADERA),
        puertasPlanas(desdeLaIzquierda(24.3, [10.4]), 2.3, 0x3a3632),
      ],
    },
  }),
};

/** No es una casa: la tapia del parqueadero, con su entrada de tubo amarillo. */
const [desde, hasta] = frenteDe('calle-3-norte-k3', 6);
const entrada = alNorte(desde, hasta)([77.6]);
const tapia: Receta = {
  altura: 2.7,
  fachada: {
    techo: 'plano',
    colores: { muro: 0xf4f2ec },
    frentes: [
      {
        mira: 'sur',
        pisos: [],
        detalles: [
          {
            tipo: 'vano',
            en: entrada,
            ancho: 3,
            base: 0,
            alto: 2.3,
            soloCara: true,
            color: 0x4a4842,
          },
          ...[0.1, 1.2, 2.2].map((base) => relieve(entrada, 3, base, 0.1, 0.06, 0xd9a521)),
        ],
      },
    ],
  },
};

export const calle3Carrera2: Readonly<Record<string, Receta>> = {
  ...aceraSur,
  ...aceraNorte,
  'estimada-calle-3-norte-k3-6': tapia,
};
