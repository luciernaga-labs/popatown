import type { Detalle } from '@popatown/core';
import { bajantes, banderas, COLOMBIA, desagues, faroles } from './adornos.ts';
import {
  balcones,
  barandas,
  casona,
  desdeLaIzquierda,
  franja,
  portada,
  puertas,
  rejas,
  ventanas,
} from './casona.ts';
import { HIERRO, TEJA } from './colores.ts';
import { conHoja } from './hojas.ts';
import { ESQUINA_SUR_DE_LA_CARRERA_9 } from './lotes-de-la-calle-5.ts';
import {
  canal,
  conMarco,
  deRejaSalida,
  LADRILLO,
  MADERA,
  PIEDRA_CAFE,
  relieve,
  zocalo,
} from './piezas.ts';
import type { Receta } from './receta.ts';

// Calle 5, de la carrera 9 a la 10. Los puestos salen de una serie de Mapillary de kaxtillo (29-07-2016), en carro
// hacia el oriente, ajustada con los linderos del mapa: ±1 m. Las alturas (±0,5 m), los vuelos y los fondos son
// estimados. Los letreros de esas fotos no van: nadie ha confirmado que esos locales sigan.
// Los puestos se cuentan en metros desde la punta oriental de cada casa, la de arriba.

/** En la acera norte el oriente queda a la derecha de quien mira. En la sur, a la izquierda: `desdeLaIzquierda`. */
export const desdeLaDerecha = (largo: number, puestos: readonly number[]) =>
  puestos.map((puesto) => largo / 2 - puesto);

const BLANCO = 0xf4f2ec;
const YESO = 0xfaf9f5;
const OSCURA = 0x2b2522;
const GRANATE = 0x5c2a26;
const CAFE = 0x4a2f27;
const VERDE_OSCURO = 0x2c3a30;
const COLORES = { muro: BLANCO, techo: TEJA, hierro: HIERRO } as const;
const PISO = 4.1;
const DOS_PISOS = 7.6;
const UN_PISO = 4.7;

/** Ventana de reja a ras del muro. */
export const conReja = (en: readonly number[], ancho = 1.1, base = 1.1, alto = 1.9) => [
  ventanas(en, base, alto, ancho),
  rejas(en, base, alto, ancho),
];

/** Ventana de reja salida, con cornisa de madera. Cuesta menos de la mitad que `deBarriga`. */
export const deJaula = (en: readonly number[]): readonly Detalle[] => [
  ventanas(en, 1, 2.1, 1.15),
  { ...barandas(en, 1.25, 0.95, 2.2, 0.26), cantidad: 4 },
  relieve(en, 1.5, 3.15, 0.14, 0.34, 0x2e2621),
];

/** Asta corta, sujeta a un muro de un solo piso. */
export const ASTA_CORTA = { alto: 1.3, sale: 0.7, tela: [0.4, 1] } as const;

// --- Acera norte ---

const LARGO_DE_LA_BLANCA = 25.7;
const enLaBlanca = (puestos: readonly number[]) => desdeLaDerecha(LARGO_DE_LA_BLANCA, puestos);
const [PORTADA_ROJA = 0] = enLaBlanca([11]);
const DE_LA_BLANCA = enLaBlanca([3.7, 8, 15.1, 18.5, 23.6]);
/** El costado de la casa de siete rejas, que está en `carrera-9-calle-4.ts`: seis balcones y portada de puerta roja. */
export const frenteDeLaPuertaRoja: readonly Detalle[] = [
  franja(PISO - 0.3, 0.25, 0.14),
  ...balcones(enLaBlanca([2.6, 6.9, 11, 14.5, 17.9, 22.9]), {
    piso: PISO,
    ancho: 1.7,
    barrotes: 7,
  }),
  ...portada(PORTADA_ROJA, { alto: 2.8, dintel: 0.35, piedra: PIEDRA_CAFE, hoja: 0x8c2a26 }),
  ventanas(DE_LA_BLANCA, 0.9, 2.2, 1.2),
  rejas(DE_LA_BLANCA, 0.85, 2.35, 1.3),
  faroles(enLaBlanca([25.1]), 2.6, 0.7),
  bajantes(enLaBlanca([16.2]), DOS_PISOS, PISO, GRANATE),
  canal(LARGO_DE_LA_BLANCA, DOS_PISOS, GRANATE),
];

const LARGO_DE_LA_REPUBLICANA = 19;
const enLaRepublicana = (puestos: readonly number[]) =>
  desdeLaDerecha(LARGO_DE_LA_REPUBLICANA, puestos);
const EJES = enLaRepublicana([2.5, 5.5, 8.8, 12.9, 16.4]);
const VENTANAS_DE_ABAJO = enLaRepublicana([2.5, 5.5, 12.9, 16.4]);
const ALTO_REPUBLICANO = 8.3;
const PISO_REPUBLICANO = 4.4;
/** Yeso a la vista: juntas de bloque, balaustres bajo cada ventana y un remate encima. */
const casaRepublicana: Receta = casona(ALTO_REPUBLICANO, COLORES, {
  sur: [
    zocalo(YESO, 1),
    relieve([0], LARGO_DE_LA_REPUBLICANA, PISO_REPUBLICANO - 0.5, 0.16, 0.12, YESO),
    relieve([0], LARGO_DE_LA_REPUBLICANA, PISO_REPUBLICANO - 0.3, 0.16, 0.22, YESO),
    ...[
      { en: VENTANAS_DE_ABAJO, base: 1.1 },
      { en: EJES, base: PISO_REPUBLICANO + 0.1 },
    ].flatMap(({ en, base }) => [
      conMarco(en, { ancho: 0.95, base, alto: 2.3, marco: 0.16, piedra: YESO, hoja: CAFE }),
      relieve(en, 1.6, base + 2.5, 0.14, 0.18, YESO),
    ]),
    // Arriba el antepecho va liso: a esa altura los balaustres no se distinguen.
    { ...barandas(VENTANAS_DE_ABAJO, 0.95, 1.1, 0.7, 0), material: 'balaustres', cantidad: 3 },
    relieve(EJES, 0.95, PISO_REPUBLICANO + 0.1, 0.7, 0.03, YESO),
    ...conHoja('dos-hojas', [
      conMarco(enLaRepublicana([8.8]), {
        ancho: 1.3,
        base: 0,
        alto: 3,
        marco: 0.2,
        piedra: YESO,
        hoja: CAFE,
      }),
    ]),
    // Las juntas de los bloques, solo entre los ejes de abajo.
    ...[1.9, 2.7].map((base) =>
      relieve(enLaRepublicana([0.7, 10.85, 14.65, 18.3]), 1, base, 0.5, 0.04, YESO),
    ),
    // La sombra de los canes, que en la foto se ven bajo el alero.
    relieve([0], LARGO_DE_LA_REPUBLICANA, ALTO_REPUBLICANO - 0.55, 0.14, 0.5, CAFE),
  ],
});

const LARGO_DE_LA_BAJA = 9.8;
const enLaBaja = (puestos: readonly number[]) => desdeLaDerecha(LARGO_DE_LA_BAJA, puestos);
const casaDelCanalCafe: Receta = casona(UN_PISO, COLORES, {
  sur: [
    faroles(enLaBaja([0.7]), 2.5, 0.7),
    ventanas(enLaBaja([3.2, 8.5]), 1.1, 2, 1, CAFE),
    barandas(enLaBaja([3.2]), 1.2, 1.1, 0.5, 0.25),
    ...conHoja('dos-hojas', [puertas(enLaBaja([6]), 1.3, MADERA)]),
    canal(LARGO_DE_LA_BAJA, UN_PISO, CAFE),
  ],
});

const LARGO_DEL_MUSEO = 38.77;
const enElMuseo = (puestos: readonly number[]) => desdeLaDerecha(LARGO_DEL_MUSEO, puestos);
const PORTADA_DEL_MUSEO = enElMuseo([26.3]);
/**
 * La Casa Museo Guillermo León Valencia, hasta la carrera 10: un solo piso, portada de ladrillo y ventanas de
 * barriga. El sitio sale de OpenStreetMap; en la foto de 2016 todavía tenía el aviso de una oficina, que no va.
 */
const museoGuillermoLeonValencia: Receta = casona(4.9, COLORES, {
  sur: [
    ...conHoja('dos-hojas', [puertas(enElMuseo([3.1]), 1.1, OSCURA)]),
    ...deJaula(enElMuseo([6.6, 11.3, 16.1, 23.1, 31.7])),
    conMarco(PORTADA_DEL_MUSEO, {
      ancho: 1.7,
      base: 0,
      alto: 2.6,
      marco: 0.35,
      piedra: LADRILLO,
      hoja: OSCURA,
    }),
    relieve(PORTADA_DEL_MUSEO, 2.6, 2.95, 0.22, 0.14, MADERA),
    banderas(enElMuseo([24.6]), 2.6, COLOMBIA, ASTA_CORTA),
    faroles(enElMuseo([12.9, 33]), 2.5, 0.7),
    desagues(enElMuseo([9, 18.8, 28.8]), 4.9),
    canal(LARGO_DEL_MUSEO, 4.9, VERDE_OSCURO),
  ],
});

// --- Acera sur ---

const LARGO_DE_LOS_BALCONES = 28.5;
const enLosBalcones = (puestos: readonly number[]) =>
  desdeLaIzquierda(LARGO_DE_LOS_BALCONES, puestos);
const DE_PILASTRAS = enLosBalcones([7.3, 10.2]);
/**
 * Dos pisos y balcones de hierro. Después del cuarto balcón un camión tapa el primer piso: esas dos puertas son
 * estimadas. En la foto el techo termina en culata; aquí baja a cuatro aguas.
 */
const casaDeLaEsquina: Receta = {
  ...ESQUINA_SUR_DE_LA_CARRERA_9,
  ...casona(DOS_PISOS, COLORES, {
    norte: [
      ...balcones(enLosBalcones([4.3, 7.5, 13.9]), { piso: PISO, ancho: 1.5, barrotes: 6 }),
      ...balcones(enLosBalcones([10.6]), { piso: PISO, ancho: 2.4, barrotes: 9 }),
      ventanas(enLosBalcones([18, 22, 26]), PISO + 0.7, 1.7, 0.9, OSCURA),
      ...conHoja('dos-hojas', [
        conMarco(DE_PILASTRAS, {
          ancho: 1.2,
          base: 0,
          alto: 2.7,
          marco: 0.25,
          piedra: YESO,
          hoja: OSCURA,
        }),
        puertas(enLosBalcones([17, 23]), 1.2, OSCURA),
      ]),
      relieve(DE_PILASTRAS, 2, 2.95, 0.16, 0.2, YESO),
      faroles(enLosBalcones([5.7]), 2.6, 0.7),
      bajantes(enLosBalcones([20]), DOS_PISOS, PISO),
      canal(LARGO_DE_LOS_BALCONES, DOS_PISOS),
    ],
  }),
};

const LARGO_DE_LA_PORTADA = 19.2;
const enLaDePortada = (puestos: readonly number[]) =>
  desdeLaIzquierda(LARGO_DE_LA_PORTADA, puestos);
const casaDeLaPortadaDePiedra: Receta = casona(UN_PISO, COLORES, {
  norte: [
    ...deRejaSalida(enLaDePortada([3.4])),
    ...conHoja('dos-hojas', [
      puertas(enLaDePortada([6.7, 13.9]), 1.2, CAFE),
      conMarco(enLaDePortada([9.4]), {
        ancho: 1.6,
        base: 0,
        alto: 2.7,
        marco: 0.35,
        piedra: PIEDRA_CAFE,
        hoja: MADERA,
      }),
    ]),
    relieve(enLaDePortada([9.4]), 2.5, 2.95, 0.2, 0.14, MADERA),
    faroles(enLaDePortada([12]), 2.4, 0.7),
    ventanas(enLaDePortada([16.6]), 0.9, 2.4, 1.5, OSCURA),
    rejas(enLaDePortada([16.6]), 0.9, 2.4, 1.5),
    canal(LARGO_DE_LA_PORTADA, UN_PISO, VERDE_OSCURO),
  ],
});

const ZOCALO = zocalo(0xa39471, 0.85);
const enLaDeZocalo = (puestos: readonly number[]) => desdeLaIzquierda(10.39, puestos);
const casaDelZocaloOcre: Receta = casona(UN_PISO, COLORES, {
  norte: [
    ZOCALO,
    ...conHoja('dos-hojas', [puertas(enLaDeZocalo([0.9, 7.1]), 1.1, CAFE)]),
    ...deRejaSalida(enLaDeZocalo([4, 9.2])),
    canal(10.39, UN_PISO, VERDE_OSCURO),
  ],
});

const enLaDeDosPuertas = (puestos: readonly number[]) => desdeLaIzquierda(9.76, puestos);
const casaDeDosPuertas: Receta = casona(UN_PISO, COLORES, {
  norte: [
    ZOCALO,
    conMarco(enLaDeDosPuertas([3.5, 6]), {
      ancho: 1.05,
      base: 0,
      alto: 2.6,
      marco: 0.16,
      piedra: CAFE,
      hoja: MADERA,
    }),
    faroles(enLaDeDosPuertas([4.75]), 2.5, 0.7),
    ...deRejaSalida(enLaDeDosPuertas([8.3])),
    canal(9.76, UN_PISO, VERDE_OSCURO),
  ],
});

const enLaDePiedra = (puestos: readonly number[]) => desdeLaIzquierda(11.35, puestos);
const casaDeDosVentanasOscuras: Receta = casona(UN_PISO, COLORES, {
  norte: [
    ...conReja(enLaDePiedra([1.4, 6.1])),
    puertas(enLaDePiedra([3.9]), 1.1, 0x34424d),
    conMarco(enLaDePiedra([9.7]), {
      ancho: 1.7,
      base: 0,
      alto: 2.8,
      marco: 0.35,
      piedra: PIEDRA_CAFE,
      hoja: OSCURA,
    }),
    canal(11.35, UN_PISO),
  ],
});

const enLaDeLaDiez = (puestos: readonly number[]) => desdeLaIzquierda(16.15, puestos);
const PORTADAS_BLANCAS = enLaDeLaDiez([2.4, 9.6]);
/** La esquina de la carrera 10: canal granate, zócalo gris y dos portadas blancas con entablamento. */
const esquinaDeDosPortadas: Receta = casona(UN_PISO, COLORES, {
  norte: [
    zocalo(0x8b877c, 0.9),
    ...PORTADAS_BLANCAS.flatMap((en) =>
      conHoja('dos-hojas', portada(en, { alto: 2.6, dintel: 0.3, piedra: YESO, hoja: OSCURA })),
    ),
    ...conReja(enLaDeLaDiez([5.2, 7, 12.2, 14])),
    faroles(enLaDeLaDiez([15.5]), 2.5, 0.7),
    canal(16.15, UN_PISO, GRANATE),
  ],
});

export const calle5Carrera9: Readonly<Record<string, Receta>> = {
  'calle-5-republicana': casaRepublicana,
  'calle-5-canal-cafe': casaDelCanalCafe,
  'calle-5-museo-valencia': museoGuillermoLeonValencia,
  'conjunto-10400739': casaDeLaEsquina,
  'calle-5-portada-de-piedra': casaDeLaPortadaDePiedra,
  'edificio-754717592': casaDelZocaloOcre,
  'edificio-754717591': casaDeDosPuertas,
  'edificio-754717590': casaDeDosVentanasOscuras,
  'edificio-754717589': esquinaDeDosPortadas,
};
