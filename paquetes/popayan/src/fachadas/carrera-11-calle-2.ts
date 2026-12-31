import type { Detalle, Pieza } from '@popatown/core';
import { desagues, faroles } from './adornos.ts';
import {
  balcones,
  barandas,
  casona,
  desdeLaIzquierda,
  puertas,
  rejas,
  ventanas,
} from './casona.ts';
import { HIERRO, TEJA } from './colores.ts';
import { canal, conMarco, cuadro, MADERA, pintada, relieve } from './piezas.ts';
import type { Receta } from './receta.ts';

// Carrera 11, de la calle 3 a la calle 1 del barrio, acera occidental. Al frente están el parqueadero de la Casa de la
// Moneda y un muro. Se miró en dos series de Mapillary de kaxtillo (24-06-2016 y 06-02-2017), en carro hacia el
// norte. El orden de las casas, los colores, los balcones y los locales son vistos; los puestos (±1,5 m) y las
// alturas (±0,5 m) son estimados. En la foto hay más casas que en el mapa: varias van juntas en un mismo contorno.
// Los letreros no van: nadie ha confirmado que esos locales sigan.
// Los puestos son metros desde la izquierda, vistos desde la calle: de sur a norte.

const BLANCO = 0xf3f1ea;
const CREMA = 0xe8dcb8;
const AMARILLO = 0xd9ae45;
const AZUL = 0x27405e;
const OSCURA = 0x2a2320;
const PERSIANA = 0x55565a;
const LADRILLO_CLARO = 0x96604a;
const DOS_PISOS = 6.8;
const PISO = 3.6;
const FRANJA = 0x9a3a33;
const EN_HIERRO = { piso: PISO, barrotes: 7, mensula: false } as const;
/** Baranda de hierro labrado: la de aros es la más parecida que hay. */
const LABRADA = { piso: PISO, ovalos: true } as const;

const deReja = (
  en: readonly number[],
  base: number,
  alto: number,
  ancho: number,
  color?: number,
): Detalle[] => [ventanas(en, base, alto, ancho, color), rejas(en, base, alto, ancho)];

/** Barrotes blancos por delante del vano. Las rejas comunes toman el color del hierro de toda la casa. */
const rejaBlanca = (en: readonly number[], alto: number, ancho: number): Detalle => ({
  tipo: 'adorno',
  en,
  base: 0,
  piezas: [
    ...Array.from({ length: 7 }, (_, i) => cuadro((i / 6 - 0.5) * ancho, 0, 0.05, alto, BLANCO)),
    cuadro(0, alto / 2, ancho, 0.06, BLANCO),
  ],
});

// --- De la calle 3 a la calle 2 ---

const enLaEsquina = (puestos: readonly number[]) => desdeLaIzquierda(12.2, puestos);
/** Por la calle 3 los puestos van desde el fondo hacia la carrera. */
const porLaCalle3 = (puestos: readonly number[]) => desdeLaIzquierda(25.2, puestos);
/** Dos casas blancas: la de la esquina lleva la franja; la otra, el balcón a ras. */
const esquinaDeLaCalle3: Receta = casona(
  DOS_PISOS,
  { muro: BLANCO, techo: TEJA, hierro: HIERRO },
  {
    oriente: [
      relieve(enLaEsquina([3.15]), 6.3, 3.35, 0.16, 0.08, FRANJA),
      ventanas(enLaEsquina([1.8, 4.6]), 3.9, 2, 1, 0x4a3027),
      ventanas(enLaEsquina([3.2]), 0, 2.6, 2, OSCURA),
      ...deReja(enLaEsquina([8]), 4.1, 1.5, 1.2),
      ventanas(enLaEsquina([10.8]), PISO, 2.3, 1.1, MADERA),
      barandas(enLaEsquina([10.8]), 1.3, PISO, 1, 0.08),
      ...deReja(enLaEsquina([8]), 0.9, 1.7, 1.4),
      puertas(enLaEsquina([10.8]), 1.1, 0x6b3227),
      canal(12.2, DOS_PISOS),
      desagues(enLaEsquina([6.4]), DOS_PISOS),
    ],
    sur: [
      { tipo: 'relieve', base: 3.35, alto: 0.12, vuelo: 0.06, color: FRANJA },
      ...balcones(porLaCalle3([14.2, 21]), { ...EN_HIERRO, ancho: 1.7, color: 0x9a6b43 }),
      ventanas(porLaCalle3([21]), 0, 2.7, 2.8, OSCURA),
      puertas(porLaCalle3([16.6]), 1.2, OSCURA),
      ventanas(porLaCalle3([12.4]), 1.2, 1.3, 1.6),
      canal(25.2, DOS_PISOS),
      desagues(porLaCalle3([10]), DOS_PISOS),
    ],
  },
);

const enLaDelPortonOscuro = (puestos: readonly number[]) => desdeLaIzquierda(10.5, puestos);
/** Dos balcones labrados sobre ménsulas y una ventana ancha de reja. */
const casaDelPortonOscuro: Receta = casona(
  DOS_PISOS,
  { muro: BLANCO, techo: TEJA, hierro: HIERRO },
  {
    oriente: [
      ...balcones(enLaDelPortonOscuro([1.9, 5]), { ...LABRADA, ancho: 1.8, color: OSCURA }),
      ...deReja(enLaDelPortonOscuro([8.5]), 4.1, 1.5, 2.2),
      { tipo: 'relieve', base: 3.1, alto: 0.1, vuelo: 0.05, color: BLANCO },
      faroles(enLaDelPortonOscuro([3.45]), 3.7, 0.65),
      ventanas(enLaDelPortonOscuro([1.5]), 0, 2.5, 0.9, OSCURA),
      ventanas(enLaDelPortonOscuro([4.9]), 0, 2.6, 3, 0x3a2a24),
      puertas(enLaDelPortonOscuro([8.6]), 1.1, MADERA),
      canal(10.5, DOS_PISOS),
      desagues(enLaDelPortonOscuro([10.2]), DOS_PISOS),
    ],
  },
);

const LARGO_DE_LAS_TRES = 21.65;
const enLasTres = (puestos: readonly number[]) => desdeLaIzquierda(LARGO_DE_LAS_TRES, puestos);
/** Lo que va de una casa a la otra. */
const tramo = (desde: number, hasta: number) => ({
  desde: desde - LARGO_DE_LAS_TRES / 2,
  hasta: hasta - LARGO_DE_LAS_TRES / 2,
});

const ROSADO = 0xd98a95;
const HELADOS = [0xf3d9a4, 0xd98a95, 0x7b4a35, 0xa9cf9b, 0xf4f0e2, 0xc65a5f] as const;
const LOCAL = { ancho: 4.4, alto: 2.6, fondo: 2.4 } as const;
/** Se inclina hacia la calle en franjas blancas y rosadas. */
const toldo = (en: readonly number[]): Detalle => ({
  tipo: 'adorno',
  en,
  base: LOCAL.alto,
  piezas: Array.from({ length: 10 }, (_, i): Pieza => {
    const ancho = (LOCAL.ancho + 0.4) / 10;
    const x = (i - 5) * ancho;
    const fila = (y: number, z: number) =>
      [
        [x, y, z],
        [x + ancho, y, z],
      ] as const;
    return {
      forma: 'lamina',
      filas: [fila(-0.2, 1), fila(0, 0.98), fila(0.42, 0.02)],
      color: i % 2 === 0 ? ROSADO : 0xf7f4ec,
    };
  }),
});
/**
 * La heladería que recuerda Alejandro, al frente del parqueadero de la Casa de la Moneda. El local de boca ancha y
 * el muro amarillo son vistos en 2017, cuando era un taller; que la heladería sea justo este, el toldo y lo de
 * adentro son estimados. Sin nombre comercial: nadie lo ha dicho.
 */
const heladeria = (en: readonly number[]): readonly Detalle[] => [
  {
    tipo: 'vano',
    en,
    ancho: LOCAL.ancho,
    base: 0,
    alto: LOCAL.alto,
    fondo: LOCAL.fondo,
    color: 0xf6e7d6,
    dentro: [
      // El mostrador, la vitrina con los sabores y una repisa.
      relieve([0.5], 3, 0, 0.8, 1, 0xf4f1ea),
      relieve([0.5], 3, 0.8, 0.06, 1.06, ROSADO),
      {
        tipo: 'adorno',
        en: [0.5],
        base: 0.86,
        separacion: 0.7,
        piezas: HELADOS.map(
          (color, i): Pieza => ({
            forma: 'caja',
            centro: [(i - 2.5) * 0.46, 0.08, 0],
            medidas: [0.4, 0.16, 0.45],
            color,
          }),
        ),
      },
      relieve([0.5], 2.6, 1.7, 0.6, 0.04, 0x8fc4c0),
      ventanas([-1.65], 0, 2.1, 0.7, 0x8a5a3c),
    ],
  },
];
const EN_LA_HELADERIA = enLasTres([18.2]);

/** Tres casas en un contorno: la crema de barrotes blancos, la blanca del zócalo rojo y la heladería. */
const tresCasas: Receta = casona(
  DOS_PISOS,
  { muro: BLANCO, techo: TEJA, hierro: HIERRO },
  {
    oriente: [
      ...pintada({ ...tramo(0.02, 6.5), alto: 6.3, color: 0xd6cfb9 }, [
        ...balcones(enLasTres([1.8, 4.8]), {
          piso: PISO,
          ancho: 1.7,
          barrotes: 7,
          color: MADERA,
        }),
        ventanas(enLasTres([1.9, 4.7]), 0, 2.6, 2.4, OSCURA),
      ]),
      rejaBlanca(enLasTres([1.9, 4.7]), 2.6, 2.4),

      ...pintada({ ...tramo(6.6, 14.6), alto: 1, vuelo: 0.05, color: 0x7a2f2a }, [
        puertas(enLasTres([7.7, 9.6, 11.5, 13.4]), 1.05, OSCURA),
      ]),
      ventanas(enLasTres([8.6, 12.4]), 3.8, 2.1, 1, OSCURA),
      relieve(enLasTres([8.6, 12.4]), 1.3, 5.95, 0.14, 0.2, BLANCO),
      faroles(enLasTres([10.5]), 3, 0.65),

      ...pintada({ ...tramo(14.7, 21.63), alto: 6.3, color: AMARILLO }, [
        ...heladeria(EN_LA_HELADERIA),
        ventanas(enLasTres([16.6, 19.8]), 4.3, 1.4, 1.5, OSCURA),
      ]),
      toldo(EN_LA_HELADERIA),
      relieve(EN_LA_HELADERIA, 3.4, 3.3, 0.7, 0.06, 0xf7f4ec),
      {
        tipo: 'letrero',
        texto: 'Heladería',
        en: EN_LA_HELADERIA,
        base: 3.46,
        alto: 0.38,
        ancho: 2.9,
        color: 0xb0485a,
        separacion: 0.06,
      },

      canal(LARGO_DE_LAS_TRES, DOS_PISOS),
      desagues(enLasTres([6.55, 14.65]), DOS_PISOS),
    ],
  },
);

const DOS_BALCONES = desdeLaIzquierda(7.2, [2, 5.2]);
const casaDeLocalesAzules: Receta = casona(
  DOS_PISOS,
  { muro: BLANCO, techo: TEJA, hierro: HIERRO },
  {
    oriente: [
      ...balcones(DOS_BALCONES, { ...LABRADA, mensula: false, ancho: 1.8, color: AZUL }),
      // La losa corrida bajo los dos balcones y la cornisa. Entre las persianas queda la columna.
      relieve([0], 6.8, PISO - 0.32, 0.16, 0.55, BLANCO),
      { tipo: 'relieve', base: 6.2, alto: 0.2, vuelo: 0.25, color: BLANCO },
      ventanas(desdeLaIzquierda(7.2, [1.9, 5.3]), 0, 2.7, 2.9, 0x2f5f94),
      canal(7.2, DOS_PISOS),
    ],
  },
);

const enLaDeLadrillo = (puestos: readonly number[]) => desdeLaIzquierda(8.1, puestos);
/** El segundo piso, de ladrillo a la vista, sale sobre el primero. Por la calle 2 no se ve. */
const casaDeLadrillo: Receta = casona(
  DOS_PISOS,
  { muro: BLANCO, techo: TEJA, hierro: HIERRO },
  {
    oriente: [
      ...pintada(
        { desde: -4, hasta: 4, base: 3.1, alto: 3.3, vuelo: 0.35, color: LADRILLO_CLARO },
        [ventanas(enLaDeLadrillo([2.3, 5.8]), 4.2, 1.4, 1.5, OSCURA)],
      ),
      ventanas(enLaDeLadrillo([2.6]), 1, 1.4, 1.5, OSCURA),
      puertas(enLaDeLadrillo([6]), 1.1, MADERA),
      canal(8.1, DOS_PISOS),
    ],
  },
);

// --- De la calle 2 a la calle 1 del barrio ---

const enLaCrema = (puestos: readonly number[]) => desdeLaIzquierda(8.7, puestos);
/** Por la calle 2 los puestos van desde el fondo hacia la carrera. */
const porLaCalle2 = (puestos: readonly number[]) => desdeLaIzquierda(17.7, puestos);
const AMARILLENTO = 0xdcc07a;
/** La esquina de la calle 2: crema arriba y amarillenta abajo. */
const casaCrema: Receta = casona(
  DOS_PISOS,
  { muro: CREMA, techo: TEJA, hierro: HIERRO },
  {
    oriente: [
      ...balcones(enLaCrema([2, 6.7]), { ...EN_HIERRO, ancho: 1.4, color: OSCURA }),
      ventanas(enLaCrema([4.35]), 4.6, 0.9, 0.7, OSCURA),
      ...pintada({ desde: -4.3, hasta: 4.3, alto: 3.3, color: AMARILLENTO }, [
        ventanas(enLaCrema([2.2, 6.2]), 0, 2.6, 2.3, OSCURA),
      ]),
      canal(8.7, DOS_PISOS),
    ],
    sur: [
      conMarco(porLaCalle2([11, 14.8]), {
        ancho: 0.9,
        base: 4,
        alto: 1.8,
        marco: 0.14,
        piedra: BLANCO,
        hoja: OSCURA,
      }),
      ...pintada({ desde: -0.8, hasta: 8.8, alto: 3.3, color: AMARILLENTO }, [
        ventanas(porLaCalle2([14.6]), 0, 2.6, 2.8, OSCURA),
      ]),
      canal(17.7, DOS_PISOS),
    ],
  },
);

const casaBlancaAngosta: Receta = casona(
  DOS_PISOS,
  { muro: BLANCO, techo: TEJA, hierro: HIERRO },
  {
    oriente: [
      ventanas(desdeLaIzquierda(5.5, [3.7]), 3.8, 2.1, 1, PERSIANA),
      ventanas(desdeLaIzquierda(5.5, [1.5]), 4.6, 0.8, 0.7, OSCURA),
      puertas(desdeLaIzquierda(5.5, [1.3]), 1, MADERA),
      ...deReja(desdeLaIzquierda(5.5, [3.7]), 0.9, 1.7, 1.7),
      canal(5.5, DOS_PISOS),
    ],
  },
);

/** El local rojo: dos fajas, un toldo verde oscuro entre ellas y vidriera. */
const localRojo: Receta = casona(
  5.6,
  { muro: 0x8f2f2b, techo: 0x77706a, hierro: HIERRO },
  {
    oriente: [
      ventanas(desdeLaIzquierda(6.2, [1.8, 4.5]), 0, 2.4, 2.3, OSCURA),
      relieve([0], 6, 2.5, 0.65, 0.14, 0xa8322c),
      relieve([0], 6.1, 3.25, 0.12, 0.9, 0x2c4a3c),
      relieve([0], 6, 3.6, 1.4, 0.12, 0xa8322c),
      canal(6.2, 5.6),
    ],
  },
);

const enLaUltima = (puestos: readonly number[]) => desdeLaIzquierda(10.1, puestos);
const casaDelFinal: Receta = casona(
  DOS_PISOS,
  { muro: BLANCO, techo: TEJA, hierro: HIERRO },
  {
    oriente: [
      ventanas(enLaUltima([1.8, 5, 8.2]), 4, 1.5, 1.3, OSCURA),
      puertas(enLaUltima([2, 5.6]), 1.1, MADERA),
      ...deReja(enLaUltima([8]), 0.8, 1.8, 2),
      canal(10.1, DOS_PISOS),
      desagues(enLaUltima([3.4]), DOS_PISOS),
    ],
  },
);

export const carrera11Calle2: Readonly<Record<string, Receta>> = {
  'edificio-754705495': esquinaDeLaCalle3,
  'edificio-754705496': casaDelPortonOscuro,
  'edificio-754705497': tresCasas,
  'edificio-754705500': casaDeLocalesAzules,
  'edificio-95172963': casaDeLadrillo,
  'edificio-95177750': casaCrema,
  'edificio-754705477': casaBlancaAngosta,
  'edificio-754705476': localRojo,
  'edificio-754705456': casaDelFinal,
};
