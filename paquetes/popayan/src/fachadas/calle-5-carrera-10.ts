import type { Detalle } from '@popatown/core';
import { banderas, COLOMBIA, desagues, faroles } from './adornos.ts';
import { ASTA_CORTA, conReja, deJaula, desdeLaDerecha } from './calle-5-carrera-9.ts';
import { barandas, casona, desdeLaIzquierda, puertas, rejas, ventanas } from './casona.ts';
import { HIERRO, TEJA } from './colores.ts';
import { conHoja } from './hojas.ts';
import { ESQUINA_DE_LA_CARRERA_10 } from './lotes-de-la-calle-5.ts';
import {
  canal,
  conMarco,
  deRejaSalida,
  LADRILLO,
  MADERA,
  PIEDRA_CAFE,
  piedrasDeEsquina,
  pintada,
  plano,
  relieve,
  tabla,
  zocalo,
} from './piezas.ts';
import type { Receta } from './receta.ts';

// Calle 5, de la carrera 10 a la 11. Los puestos salen de la misma serie de Mapillary de kaxtillo (29-07-2016) que la
// cuadra de arriba: ±1 m, y ±2 m cerca de la carrera 11, donde la calle dobla. Las alturas (±0,5 m), los vuelos y los
// fondos son estimados. Los letreros de esas fotos no van: nadie ha confirmado que esos locales sigan.
// Los puestos se cuentan en metros desde la punta oriental de cada casa, la de arriba.

const BLANCO = 0xf3f1ea;
const YESO = 0xfaf9f5;
const OSCURA = 0x2b2522;
const CAFE = 0x4f3226;
const GRANATE = 0x7a3429;
const VERDE = 0x3f4a39;
const AZUL = 0x2f4f86;
const OCRE = 0xb5803a;
const GRIS = 0x8f8c80;
const UN_PISO = 4.6;
const COLORES = { muro: BLANCO, techo: TEJA, hierro: HIERRO } as const;

/** Puerta de dos hojas con marco liso. */
const puertaDe = (
  en: readonly number[],
  piedra: number,
  { ancho = 1.1, marco = 0.18, alto = 2.6, hoja = OSCURA } = {},
): readonly Detalle[] =>
  conHoja('dos-hojas', [conMarco(en, { ancho, base: 0, alto, marco, piedra, hoja })]);

// --- Acera norte ---

const LARGO_DEL_BALCON = 19;
const enLaDelBalcon = (puestos: readonly number[]) => desdeLaDerecha(LARGO_DEL_BALCON, puestos);
const AZUL_OSCURO = 0x2c3a52;
const ALTO_DEL_BALCON = 5.3;
const [ORILLA_DE_LA_10 = 0] = enLaDelBalcon([0]);
/** La esquina de la carrera 10: puerta de ladrillo, piedras al pie y un balcón ancho sobre dos locales. */
const casaDelBalcon: Receta = {
  ...ESQUINA_DE_LA_CARRERA_10,
  ...casona(ALTO_DEL_BALCON, COLORES, {
    sur: [
      ...piedrasDeEsquina(ORILLA_DE_LA_10, -1, [
        [0.55, 0.45],
        [0.9, 0.4],
        [0.5, 0.4],
      ]),
      conMarco(enLaDelBalcon([3.5]), {
        ancho: 1.4,
        base: 0,
        alto: 2.9,
        marco: 0.24,
        piedra: LADRILLO,
        hoja: HIERRO,
        forma: 'rebajado',
      }),
      relieve(enLaDelBalcon([3.5]), 2.2, 3.35, 0.14, 0.14, LADRILLO),
      faroles(enLaDelBalcon([5.3]), 2.5, 0.7),
      ...conReja(enLaDelBalcon([7.6])),
      relieve(enLaDelBalcon([7.6]), 1.3, 3.2, 0.14, 0.1, YESO),
      ...conHoja('dos-hojas', [puertas(enLaDelBalcon([10, 17.5]), 1, CAFE)]),
      ventanas(enLaDelBalcon([12.5, 15.2]), 0, 2.3, 1.9, OSCURA),
      ventanas(enLaDelBalcon([12.8, 14.9]), 2.8, 1.9, 1.1, MADERA),
      { ...barandas(enLaDelBalcon([13.85]), 4.8, 2.75, 0.95, 0.55), cantidad: 12 },
      relieve(enLaDelBalcon([17.5]), 1.5, 2.8, 0.14, 0.1, YESO),
      canal(LARGO_DEL_BALCON, ALTO_DEL_BALCON, AZUL_OSCURO),
    ],
  }),
};

const LARGO_DE_LOS_ARCOS = 26.15;
const enLosArcos = (puestos: readonly number[]) => desdeLaDerecha(LARGO_DE_LOS_ARCOS, puestos);
const arcosDe = (en: readonly number[], piedra: number) =>
  conMarco(en, { ancho: 1.1, base: 0, alto: 2.7, marco: 0.2, piedra, hoja: OSCURA, forma: 'arco' });
const [VERDE_0 = 0, VERDE_1 = 0, ROJO_1 = 0] = enLosArcos([0.2, 11, 24]);
/** Dos pares de puertas de arco, unas de marco verde y otras de marco granate, cada par con su zócalo. */
const casaDeLosArcos: Receta = casona(UN_PISO, COLORES, {
  sur: [
    ...pintada({ desde: VERDE_1, hasta: VERDE_0, alto: 0.9, vuelo: 0.03, color: VERDE }, [
      arcosDe(enLosArcos([3.8, 8.1]), VERDE),
    ]),
    ...pintada({ desde: ROJO_1, hasta: VERDE_1, alto: 0.9, vuelo: 0.03, color: GRANATE }, [
      arcosDe(enLosArcos([18.5, 22.7]), GRANATE),
      ...conHoja('porton', [puertas(enLosArcos([13]), 2.2, 0x35241f)]),
    ]),
    ...conReja(enLosArcos([1.6, 5.9])),
    ...conReja(enLosArcos([10, 16.2, 20.6])),
    faroles(enLosArcos([2.7, 14.8]), 2.4, 0.7),
    ...puertaDe(enLosArcos([25.1]), GRIS, { ancho: 1.3, marco: 0.15, hoja: CAFE }),
    canal(LARGO_DE_LOS_ARCOS, UN_PISO),
  ],
});

const enLaAngosta = (puestos: readonly number[]) => desdeLaDerecha(8.6, puestos);
const casaAngosta: Receta = casona(UN_PISO, COLORES, {
  sur: [
    ...puertaDe(enLaAngosta([1.6]), 0x8a5a30, { ancho: 1 }),
    ...deJaula(enLaAngosta([4.1])),
    ...conHoja('dos-hojas', [puertas(enLaAngosta([7]), 1.2, OSCURA)]),
    canal(8.6, UN_PISO),
  ],
});

const enLaDePortones = (puestos: readonly number[]) => desdeLaDerecha(14.6, puestos);
const [AZUL_0 = 0, AZUL_1 = 0] = enLaDePortones([5.9, 9.7]);
const casaDePortones: Receta = casona(UN_PISO, COLORES, {
  sur: [
    ventanas(enLaDePortones([1.9]), 0, 2.8, 1.7, OSCURA),
    ...conHoja('porton', [puertas(enLaDePortones([4.5]), 1.6, CAFE)]),
    ...pintada({ desde: AZUL_1, hasta: AZUL_0, alto: 0.5, color: AZUL }, [
      ventanas(enLaDePortones([8]), 0, 2.8, 1.9, OSCURA),
    ]),
    ...conHoja('dos-hojas', [puertas(enLaDePortones([11]), 1.2, OSCURA)]),
    faroles(enLaDePortones([12.1]), 2.5, 0.7),
    ...conReja(enLaDePortones([13.5]), 0.9),
    canal(14.6, UN_PISO),
  ],
});

const enLaDeDovelas = (puestos: readonly number[]) => desdeLaDerecha(20.9, puestos);
const [OCRE_0 = 0, OCRE_1 = 0] = enLaDeDovelas([4, 20.8]);
/** Dos puertas de piedra sobre un zócalo ocre apagado. La ventana de la punta occidental es estimada. */
const casaDeDovelas: Receta = casona(UN_PISO, COLORES, {
  sur: [
    ...conHoja('dos-hojas', [puertas(enLaDeDovelas([1.9]), 1, CAFE)]),
    ...pintada({ desde: OCRE_1, hasta: OCRE_0, alto: 0.9, vuelo: 0.03, color: 0x857a5c }, [
      ...puertaDe(enLaDeDovelas([6.2]), PIEDRA_CAFE, { ancho: 1, marco: 0.22 }),
      ...puertaDe(enLaDeDovelas([10.2]), PIEDRA_CAFE, { ancho: 1.7, marco: 0.3, alto: 2.7 }),
      ...conHoja('dos-hojas', [puertas(enLaDeDovelas([15.9]), 1.1, OSCURA)]),
    ]),
    faroles(enLaDeDovelas([13.3]), 2.5, 0.7),
    ...conReja(enLaDeDovelas([18.6])),
    canal(20.9, UN_PISO),
  ],
});

const LARGO_DEL_HOTEL = 24.4;
const enElHotel = (puestos: readonly number[]) => desdeLaDerecha(LARGO_DEL_HOTEL, puestos);
const PORTADA_DEL_HOTEL = enElHotel([5]);
const [AMARILLO_0 = 0, AMARILLO_1 = 0, ZOCALO_0 = 0] = enElHotel([10.6, 15.4, 0]);
/** Portada de piedra con frontón y, más abajo, la puerta ocre. En 2016 era un hotel: va sin letrero. */
const casaDelFronton: Receta = casona(UN_PISO, COLORES, {
  sur: [
    ...pintada({ desde: AMARILLO_0, hasta: ZOCALO_0, alto: 0.9, vuelo: 0.03, color: 0x77705c }, [
      ...puertaDe(enElHotel([0.9]), PIEDRA_CAFE, { ancho: 1, marco: 0.2 }),
      ...puertaDe(PORTADA_DEL_HOTEL, PIEDRA_CAFE, { ancho: 1.7, marco: 0.4, alto: 2.6 }),
      ...puertaDe(enElHotel([9.4]), PIEDRA_CAFE, { ancho: 1.2, marco: 0.28 }),
    ]),
    relieve(PORTADA_DEL_HOTEL, 2.9, 3, 0.14, 0.25, PIEDRA_CAFE),
    plano(
      PORTADA_DEL_HOTEL,
      3.14,
      0.12,
      [
        [-1.4, 0],
        [0, 0.6],
        [1.4, 0],
      ],
      PIEDRA_CAFE,
    ),
    ...pintada({ desde: AMARILLO_1, hasta: AMARILLO_0, alto: 0.9, vuelo: 0.03, color: 0xc2a04c }, [
      ...puertaDe(enElHotel([11.6]), OCRE, { marco: 0.25 }),
    ]),
    ...conReja(enElHotel([2.5, 7.5, 13.9])),
    faroles(enElHotel([15]), 2.5, 0.7),
    ...conHoja('dos-hojas', [puertas(enElHotel([16.8, 20]), 1.1, OSCURA)]),
    ...puertaDe(enElHotel([18.4]), 0x6e7478, { ancho: 1.1, marco: 0.14 }),
    // La entrada de columnas de piedra.
    ventanas(enElHotel([22.5]), 0, 2.7, 1.7, OSCURA),
    relieve(enElHotel([21.4, 23.6]), 0.4, 0, 3, 0.25, 0xa0957c),
    canal(LARGO_DEL_HOTEL, UN_PISO),
  ],
});

/** Reja blanca de tijera sobre una ventana de marco ocre. */
const deTijera = (en: readonly number[]): readonly Detalle[] => [
  conMarco(en, { ancho: 1.1, base: 1.05, alto: 2, marco: 0.16, piedra: OCRE }),
  { ...barandas(en, 1.1, 1.05, 2, 0), material: 'rombos', cantidad: 3 },
];
const TIJERA = { muro: BLANCO, techo: TEJA, hierro: 0xd9d6cc } as const;
const enLaDeTijera = (puestos: readonly number[]) => desdeLaDerecha(10.4, puestos);
const [TIJERA_0 = 0, TIJERA_1 = 0] = enLaDeTijera([5.6, 10.35]);
/** La casa ocre sigue en el edificio de al lado: el lindero del mapa cae en la mitad. */
const casaDeTijera: Receta = casona(UN_PISO, TIJERA, {
  sur: [
    ...conHoja('dos-hojas', [puertas(enLaDeTijera([0.9]), 1, OSCURA)]),
    ...conReja(enLaDeTijera([2.9]), 1.2),
    puertas(enLaDeTijera([4.7]), 0.9, CAFE),
    ...pintada({ desde: TIJERA_1, hasta: TIJERA_0, alto: 0.9, vuelo: 0.03, color: OCRE }, [
      ...puertaDe(enLaDeTijera([6.7]), OCRE),
    ]),
    ...deTijera(enLaDeTijera([8.9])),
    canal(10.4, UN_PISO),
  ],
});

const enLaDePortadaOcre = (puestos: readonly number[]) => desdeLaDerecha(13.36, puestos);
const PORTADA_OCRE = enLaDePortadaOcre([3.5]);
const [PORTADA_0 = 0, PORTADA_1 = 0, PORTADA_2 = 0] = enLaDePortadaOcre([0.05, 4.9, 13.3]);
const casaDeLaPortadaOcre: Receta = casona(UN_PISO, COLORES, {
  sur: [
    ...pintada({ desde: PORTADA_1, hasta: PORTADA_0, alto: 0.9, vuelo: 0.03, color: OCRE }, [
      ...puertaDe(PORTADA_OCRE, OCRE, { ancho: 1.4, marco: 0.3, alto: 2.7 }),
    ]),
    relieve(PORTADA_OCRE, 2.4, 3, 0.25, 0.3, OCRE),
    ...deTijera(enLaDePortadaOcre([1.3])),
    relieve([(PORTADA_1 + PORTADA_2) / 2], PORTADA_1 - PORTADA_2, 0, 0.9, 0.03, GRIS),
    ...deJaula(enLaDePortadaOcre([6.8, 9.6, 12.2])),
    faroles(enLaDePortadaOcre([8.2]), 2.5, 0.7),
    canal(13.36, UN_PISO),
  ],
});

const LARGO_DE_LA_ESQUINA = 15.65;
const ALTO_DE_LA_ESQUINA = 4.4;
const enLaEsquina = (puestos: readonly number[]) => desdeLaDerecha(LARGO_DE_LA_ESQUINA, puestos);
/**
 * El frente de la fila de casas bajas que da la vuelta por la carrera 11: está en `carrera-11-calle-4.ts`. Aquí la
 * calle dobla y la foto solo deja ver el zócalo y una puerta; la ventana es estimada.
 */
export const frenteDeLasCasasBajas: readonly Detalle[] = [
  zocalo(GRIS, 0.8),
  ...conHoja('dos-hojas', [puertas(enLaEsquina([4]), 1, OSCURA)]),
  ...conReja(enLaEsquina([9.6])),
  canal(LARGO_DE_LA_ESQUINA, ALTO_DE_LA_ESQUINA),
];

// --- Acera sur ---

const LARGO_DEL_MUSEO = 51.22;
const enElMuseo = (puestos: readonly number[]) => desdeLaIzquierda(LARGO_DEL_MUSEO, puestos);
const VENTANAS_DEL_MUSEO = enElMuseo([2.7, 7.4, 16.8, 28.4, 34.2, 40.2, 44.1, 47.3, 49.9]);
const PORTADA_DEL_MUSEO = enElMuseo([24]);
/**
 * La Casa Museo Negret: 51 m de muro blanco de un solo piso, ventanas de madera oscura y portada blanca y lisa.
 * El sitio sale de OpenStreetMap. El pendón y la placa de la foto no van.
 */
const museoNegret: Receta = casona(4.8, COLORES, {
  norte: [
    ...deRejaSalida(VENTANAS_DEL_MUSEO),
    ...conHoja('porton', [puertas(enElMuseo([12.9]), 1.4, MADERA)]),
    ...puertaDe(PORTADA_DEL_MUSEO, YESO, { ancho: 1.4, marco: 0.3, alto: 2.7, hoja: MADERA }),
    relieve(PORTADA_DEL_MUSEO, 2.2, 3, 0.12, 0.16, YESO),
    relieve(
      PORTADA_DEL_MUSEO.flatMap((en) => [en - 0.9, en + 0.9]),
      0.45,
      0,
      0.6,
      0.18,
      YESO,
    ),
    faroles(enElMuseo([11.3, 20.9, 36.5]), 2.5, 0.7),
    desagues(enElMuseo([5, 14.9, 26.2, 38.4]), 4.8),
    canal(LARGO_DEL_MUSEO, 4.8, 0x4a2f27),
  ],
});

const LARGO_DE_LA_DE_ROMBOS = 24.83;
const enLaDeRombos = (puestos: readonly number[]) =>
  desdeLaIzquierda(LARGO_DE_LA_DE_ROMBOS, puestos);
const DE_ROMBOS = enLaDeRombos([10, 12, 14]);
const [ROMBOS_0 = 0, ROMBOS_1 = 0, ROMBOS_2 = 0, ROMBOS_3 = 0] = enLaDeRombos([0.1, 6, 9.1, 15.2]);
const PILASTRA = { ancho: 0.4, alto: 3.3, vuelo: 0.16 } as const;
const pilastras = (en: readonly number[]) =>
  relieve(en, PILASTRA.ancho, 0, PILASTRA.alto, PILASTRA.vuelo, PIEDRA_CAFE);
/** Zócalo azul, portada de piedra, rejas de rombos y las primeras pilastras del frente de piedra que sigue. */
const casaDeRombos: Receta = casona(UN_PISO, COLORES, {
  norte: [
    ...pintada({ desde: ROMBOS_0, hasta: ROMBOS_1, alto: 0.8, vuelo: 0.03, color: AZUL }, [
      ...conHoja('dos-hojas', [puertas(enLaDeRombos([0.9]), 1, CAFE)]),
      ventanas(enLaDeRombos([2.9]), 0, 2.6, 1.5, OSCURA),
    ]),
    ...conReja(enLaDeRombos([4.9]), 0.9),
    // El copete de hierro de la reja.
    plano(
      enLaDeRombos([4.9]),
      3,
      0.05,
      [
        [-0.45, 0],
        [0, 0.4],
        [0.45, 0],
      ],
      HIERRO,
    ),
    ...puertaDe(enLaDeRombos([7.5]), PIEDRA_CAFE, { ancho: 1.6, marco: 0.35, hoja: MADERA }),
    relieve([(ROMBOS_2 + ROMBOS_3) / 2], ROMBOS_3 - ROMBOS_2, 0, 0.85, 0.03, 0xa08c55),
    conMarco(DE_ROMBOS, { ancho: 1, base: 1.1, alto: 1.9, marco: 0.14, piedra: 0x6a4a38 }),
    { ...barandas(DE_ROMBOS, 1, 1.1, 1.9, 0), material: 'rombos', cantidad: 3 },
    ...puertaDe(enLaDeRombos([16.6, 19.5]), 0x98382d, { ancho: 1.2, hoja: CAFE }),
    faroles(enLaDeRombos([20.8]), 2.5, 0.7),
    ventanas(enLaDeRombos([21.9]), 1.1, 1.9, 1.1, OSCURA),
    pilastras(enLaDeRombos([22.8, 24.55])),
    ventanas(enLaDeRombos([23.7]), 0, 2.7, 1.3, OSCURA),
    canal(LARGO_DE_LA_DE_ROMBOS, UN_PISO, 0x4a2f27),
  ],
});

const enLaDePilastras = (puestos: readonly number[]) => desdeLaIzquierda(13.91, puestos);
const casaDePilastras: Receta = casona(UN_PISO, COLORES, {
  norte: [
    ventanas(enLaDePilastras([1.75]), 0, 2.8, 2.5, OSCURA),
    pilastras(enLaDePilastras([0.25, 3.25, 5.15])),
    // Las pilastras rematan en una curva de piedra hacia el vano.
    ...([1, -1] as const).map((lado) =>
      plano(
        enLaDePilastras([lado === 1 ? 0.45 : 3.05]),
        2.6,
        0.1,
        [
          [0, 0],
          [lado * 0.12, 0.35],
          [lado * 0.5, 0.7],
          [0, 0.7],
        ],
        PIEDRA_CAFE,
      ),
    ),
    ...conHoja('dos-hojas', [puertas(enLaDePilastras([4.2]), 1.2, MADERA)]),
    banderas(enLaDePilastras([1.75]), 2.8, COLOMBIA, ASTA_CORTA),
    faroles(enLaDePilastras([6.1]), 2.5, 0.7),
    ...conReja(enLaDePilastras([7.5])),
    ...puertaDe(enLaDePilastras([10]), PIEDRA_CAFE, { ancho: 1.6, marco: 0.35 }),
    relieve(enLaDePilastras([10]), 2.6, 2.95, 0.25, 0.25, PIEDRA_CAFE),
    plano(enLaDePilastras([11.75, 13.75]), 0, 0.03, tabla(0.3, 0.9), AZUL),
    ...puertaDe(enLaDePilastras([12.75]), AZUL, { marco: 0.2, hoja: 0x24365a }),
    canal(13.91, UN_PISO, 0x4a2f27),
  ],
});

const enLaOcre = (puestos: readonly number[]) => desdeLaIzquierda(12.48, puestos);
const [LADRILLO_0 = 0, LADRILLO_1 = 0] = enLaOcre([0.1, 12.4]);
const casaOcre: Receta = casona(UN_PISO, COLORES, {
  norte: [
    ...pintada({ desde: LADRILLO_0, hasta: LADRILLO_1, alto: 0.85, color: 0xc08d45 }, [
      ...puertaDe(enLaOcre([8]), OCRE, { hoja: 0x8a4f2a }),
    ]),
    conMarco(enLaOcre([5.2]), { ancho: 1.2, base: 1.1, alto: 1.9, marco: 0.18, piedra: OCRE }),
    rejas(enLaOcre([5.2]), 1.1, 1.9, 1.2),
    ...conReja(enLaOcre([10.4])),
    canal(12.48, UN_PISO, GRIS),
  ],
});

const VERDE_CLARO = 0x8ea36f;
const enLaVerde = (puestos: readonly number[]) => desdeLaIzquierda(7.3, puestos);
const casaVerde: Receta = casona(UN_PISO, COLORES, {
  norte: [
    ...pintada({ desde: -3.6, hasta: 3.6, alto: 0.6, color: VERDE_CLARO }, [
      ...puertaDe(enLaVerde([2.9]), VERDE_CLARO, { ancho: 1, hoja: 0x8a4f2a }),
    ]),
    conMarco(enLaVerde([5.7]), {
      ancho: 1.2,
      base: 1.05,
      alto: 1.9,
      marco: 0.14,
      piedra: VERDE_CLARO,
    }),
    rejas(enLaVerde([5.7]), 1.05, 1.9, 1.2),
    faroles(enLaVerde([6.9]), 2.5, 0.7),
    canal(7.3, UN_PISO),
  ],
});

const LARGO_DE_LAS_COLUMNAS = 13.69;
const enLasColumnas = (puestos: readonly number[]) =>
  desdeLaIzquierda(LARGO_DE_LAS_COLUMNAS, puestos);
const ENTRADA = enLasColumnas([5.1]);
const casaDeColumnas: Receta = casona(UN_PISO, COLORES, {
  norte: [
    zocalo(0x8a8468, 0.9),
    ventanas(enLasColumnas([1.7, 9.3]), 1.1, 1.8, 1.3, OSCURA),
    rejas(enLasColumnas([1.7, 9.3]), 1.1, 1.8, 1.3),
    ventanas(ENTRADA, 0, 2.7, 1.8, OSCURA),
    // En la foto son columnas; como pilastras pesan la octava parte.
    relieve(
      ENTRADA.flatMap((en) => [en - 1.2, en + 1.2]),
      0.36,
      0,
      2.9,
      0.28,
      0x6f6455,
    ),
    relieve(ENTRADA, 3, 2.9, 0.35, 0.3, 0x6f6455),
    banderas(enLasColumnas([3.3]), 2.7, COLOMBIA, ASTA_CORTA),
    faroles(enLasColumnas([11.5]), 2.5, 0.7),
    canal(LARGO_DE_LAS_COLUMNAS, UN_PISO, 0x4a2f27),
  ],
});

const enLaNaranja = (puestos: readonly number[]) => desdeLaIzquierda(14.23, puestos);
const casaDelCanalNaranja: Receta = casona(UN_PISO, COLORES, {
  norte: [
    ...conHoja('dos-hojas', [puertas(enLaNaranja([1.6]), 1.1, 0x6a3324)]),
    faroles(enLaNaranja([2.8]), 2.5, 0.7),
    ...conReja(enLaNaranja([4.3]), 1.4),
    ventanas(enLaNaranja([8.2]), 0, 2.7, 2.6, OSCURA),
    ...puertaDe(enLaNaranja([12.2]), VERDE, { ancho: 1.2 }),
    canal(14.23, UN_PISO, 0x9a4a2c),
  ],
});

const LARGO_DE_LOS_LOCALES = 22;
const enLosLocales = (puestos: readonly number[]) =>
  desdeLaIzquierda(LARGO_DE_LOS_LOCALES, puestos);
/** Dos postes y la gente tapan este pedazo: las puertas oscuras se ven, pero sus puestos son estimados. */
const casasDeLocales: Receta = casona(UN_PISO, COLORES, {
  norte: [
    zocalo(0x4d5f52, 0.8),
    ...conHoja('dos-hojas', [puertas(enLosLocales([1.4, 4, 11.5, 18.5]), 1.1, CAFE)]),
    ...conReja(enLosLocales([8, 15])),
    canal(LARGO_DE_LOS_LOCALES, UN_PISO),
  ],
});

export const calle5Carrera10: Readonly<Record<string, Receta>> = {
  'conjunto-10400559': casaDelBalcon,
  'calle-5-arcos-de-color': casaDeLosArcos,
  'edificio-754705578': casaAngosta,
  'edificio-754705577': casaDePortones,
  'edificio-754705566': casaDeDovelas,
  'edificio-754705567': casaDelFronton,
  'edificio-754705568': casaDeTijera,
  'edificio-754705569': casaDeLaPortadaOcre,
  'conjunto-10400735': museoNegret,
  'edificio-754717529': casaDeRombos,
  'edificio-754717520': casaDePilastras,
  'calle-5-ocre': casaOcre,
  'calle-5-verde': casaVerde,
  'calle-5-columnas': casaDeColumnas,
  'calle-5-canal-naranja': casaDelCanalNaranja,
  'calle-5-locales': casasDeLocales,
};
