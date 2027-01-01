import type { Detalle } from '@popatown/core';
import { desagues, faroles } from './adornos.ts';
import { frenteDeLasCasasBajas } from './calle-5-carrera-10.ts';
import {
  alNorte,
  alSur,
  balcones,
  barandas,
  casona,
  desdeLaIzquierda,
  franja,
  puertas,
  rejas,
  ventanas,
} from './casona.ts';
import { HIERRO, TEJA } from './colores.ts';
import { canal, conMarco, deBarriga, MADERA, pintada, relieve, zocalo } from './piezas.ts';
import type { Receta } from './receta.ts';

// Carrera 11, en la diagonal de la calle 5 a la calle 4. Se miró en una serie de Mapillary de kaxtillo (18-02-2016),
// en carro hacia el nororiente. El orden de casas, balcones y puertas es visto; los puestos (±1,5 m) y las alturas
// (±0,5 m) salen de la perspectiva. La portada del colegio se vio en dos fotos propias de diciembre de 2026. El costado de la esquina por la calle 5 es de otra serie suya (29-07-2016). Los letreros de esas fotos no van: nadie ha confirmado que esos locales sigan.
// Los puestos son metros por la calle, de la calle 5 hacia la 4, desde donde empieza cada casa.

const BLANCO = 0xf2f0ea;
const CREMA = 0xe9e0c6;
const TERRACOTA = 0x9c6248;
const OSCURA = 0x2a2320;
const VIDRIO = 0x39393a;
const UN_PISO = 4.4;
const DOS_PISOS = 7;
const PISO = 3.8;

// --- Acera del noroccidente ---

const enLaPrimera = alNorte(0, 9.4);
/** Un balcón ancho sobre un local de marco morado. */
const casaDelLocal: Receta = casona(
  DOS_PISOS,
  { muro: BLANCO, techo: TEJA, hierro: HIERRO },
  {
    sur: [
      ...balcones(enLaPrimera([3]), { piso: PISO, ancho: 2.4, barrotes: 8 }),
      conMarco(enLaPrimera([2.6]), {
        ancho: 2.8,
        base: 0,
        alto: 2.6,
        marco: 0.3,
        piedra: 0x8a3557,
        hoja: VIDRIO,
      }),
      puertas(enLaPrimera([6.2]), 1.3, OSCURA),
      faroles(enLaPrimera([7.8]), 2.5, 0.7),
      canal(9.4, DOS_PISOS),
    ],
  },
);

const enLaSegunda = alNorte(0, 9.3);
const enLaTercera = alNorte(0, 10.7);
const BALCONES = { piso: PISO, ancho: 1.7, barrotes: 7 };
const casaDeTresBalcones: Receta = casona(
  DOS_PISOS,
  { muro: BLANCO, techo: 0x8a4a3c, hierro: HIERRO },
  {
    sur: [
      ...balcones(enLaSegunda([1.7, 4.8, 7.8]), BALCONES),
      ventanas(enLaSegunda([1.7]), 0, 2.6, 1.8, 0x7c2f33),
      puertas(enLaSegunda([4.8]), 1.3, MADERA),
      ventanas(enLaSegunda([7.8]), 0, 2.7, 1.8, VIDRIO),
      canal(9.3, DOS_PISOS),
      desagues(enLaSegunda([0.4]), DOS_PISOS),
    ],
  },
);
const casaDeZocaloDeLadrillo: Receta = casona(
  DOS_PISOS,
  { muro: BLANCO, techo: TEJA, hierro: HIERRO },
  {
    sur: [
      zocalo(TERRACOTA, 1.1),
      ...balcones(enLaTercera([1.6, 4.4, 7.2, 9.6]), { ...BALCONES, ancho: 1.5 }),
      puertas(enLaTercera([1.6, 9.6]), 1.1, MADERA),
      ventanas(enLaTercera([4.4, 7.2]), 0, 2.7, 1.6, VIDRIO),
      canal(10.7, DOS_PISOS),
      desagues(enLaTercera([5.8]), DOS_PISOS),
    ],
  },
);

/** El mapa parte en dos esta casa baja: un pedazo de cuatro metros y el resto. */
const casaCremaAngosta: Receta = casona(
  UN_PISO,
  { muro: CREMA, techo: TEJA, hierro: HIERRO },
  {
    sur: [
      zocalo(TERRACOTA, 1),
      faroles(alNorte(0, 3.9)([0.9]), 2.4, 0.7),
      ...deBarriga(alNorte(0, 3.9)([2.6]), { ancho: 1.1, alto: 1.9, madera: 0x3a2a20 }),
      canal(3.9, UN_PISO),
    ],
  },
);
const enLaBaja = alNorte(0, 17.9);
const casaCremaBaja: Receta = casona(
  UN_PISO,
  { muro: CREMA, techo: TEJA, hierro: HIERRO },
  {
    sur: [
      zocalo(TERRACOTA, 1),
      puertas(enLaBaja([1.6, 8.6, 14.8]), 1.1, OSCURA),
      ...deBarriga(enLaBaja([4.2, 6.4, 12]), { ancho: 1.1, alto: 1.9, madera: 0x3a2a20 }),
      faroles(enLaBaja([10.2, 16.6]), 2.4, 0.7),
      canal(17.9, UN_PISO),
      desagues(enLaBaja([3, 13.4]), UN_PISO),
    ],
  },
);

const enLaDeTresVentanas = alNorte(0, 10.4);
const casaDeTresVentanas: Receta = casona(
  6.9,
  { muro: BLANCO, techo: TEJA, hierro: HIERRO },
  {
    sur: [
      zocalo(TERRACOTA, 1),
      conMarco(enLaDeTresVentanas([1.7, 4.3, 6.9]), {
        ancho: 1,
        base: 4.2,
        alto: 1.6,
        marco: 0.1,
        piedra: TERRACOTA,
      }),
      puertas(enLaDeTresVentanas([1.7, 6.9]), 1.1, OSCURA),
      ventanas(enLaDeTresVentanas([4.3]), 0, 2.7, 1.8, VIDRIO),
      ...balcones(enLaDeTresVentanas([9.2]), { piso: PISO, ancho: 1.8, barrotes: 7 }),
      ventanas(enLaDeTresVentanas([9.2]), 0, 2.6, 1.7, MADERA),
      canal(10.4, 6.9),
    ],
  },
);

const enLaDeTresPisos = alNorte(0, 19.7);
const VENTANAS_ALTAS = enLaDeTresPisos([1.8, 5.3, 8.8, 12.3, 15.8, 18.3]);
/** Tres pisos, los dos de arriba salidos sobre el andén. Por la calle 4 no se ve. */
const esquinaDeTresPisos: Receta = casona(
  9.6,
  { muro: 0xc9ae7a, techo: 0x7a5a49, hierro: HIERRO },
  {
    sur: [
      relieve([0], 19.6, 3.2, 0.3, 0.45, 0xb0966a),
      ...[4, 6.9].map((base) => ventanas(VENTANAS_ALTAS, base, 1.7, 1.1, VIDRIO)),
      ventanas(enLaDeTresPisos([2, 16.4]), 0, 2.6, 2.4, 0x6d5a45),
      puertas(enLaDeTresPisos([5.6, 8.2]), 1.2, 0x8c3f2c),
      ventanas(enLaDeTresPisos([10.6]), 0.9, 1.7, 1.3, VIDRIO),
      canal(19.7, 9.6),
    ],
  },
);

// --- Acera del suroriente ---

const enLasBajas = alSur(0, 38.1);
/** Desde la carrera 11, por la calle 5. */
const enLaEsquina = (puestos: readonly number[]) => desdeLaIzquierda(17.7, puestos);
const REJAS = enLasBajas([6.6, 23.4]);
const DE_BARRIGA = enLasBajas([28.8, 34.2]);
/** Una fila de casas bajas con un solo tejado, y la esquina de la calle 5. */
const casasBajas: Receta = casona(
  UN_PISO,
  { muro: BLANCO, techo: 0x9a6b4f, hierro: HIERRO },
  {
    norte: [
      puertas(enLasBajas([3.4, 16.2, 31.6]), 1.1, OSCURA),
      ventanas(REJAS, 1.1, 1.9, 1.3),
      rejas(REJAS, 1.1, 1.9, 1.3),
      ventanas(enLasBajas([11.8]), 0, 2.6, 2.6, OSCURA),
      rejas(enLasBajas([11.8]), 0, 2.6, 2.6),
      puertas(enLasBajas([19.8, 26]), 1.7, 0x33241d),
      ...deBarriga(DE_BARRIGA, { ancho: 1.2, alto: 2, madera: 0x3a2a20 }),
      // El zócalo rojo solo va en el medio.
      relieve(enLasBajas([22.2]), 3.4, 0, 0.95, 0.05, 0x6f3a30),
      faroles(enLasBajas([8.6, 36.4]), 2.4, 0.7),
      canal(38.1, UN_PISO),
      desagues(enLasBajas([14, 21.4, 30]), UN_PISO),
    ],
    sur: frenteDeLasCasasBajas,
    occidente: [
      // La reja de la esquina sale del muro. Después van una puerta, una ventana angosta y dos puertas.
      ventanas(enLaEsquina([5.2]), 0.8, 2.3, 1.7, VIDRIO),
      { ...barandas(enLaEsquina([5.2]), 1.8, 0.7, 2.5, 0.25), cantidad: 5 },
      puertas(enLaEsquina([8.4]), 1.1, OSCURA),
      ventanas(enLaEsquina([11.4]), 0.6, 2.1, 0.8, VIDRIO),
      puertas(enLaEsquina([13.6, 15.6]), 0.95, OSCURA),
      faroles(enLaEsquina([16.9]), 2.4, 0.7),
      desagues(enLaEsquina([9.8, 14.6]), UN_PISO),
      canal(17.7, UN_PISO),
    ],
  },
);

const enLaLarga = alSur(0, 17.2);
const MARCO = { base: 0, marco: 0.14, piedra: TERRACOTA, hoja: 0x35251d } as const;
/** Seis balcones negros sobre repisas blancas, portones de madera y zócalo de baldosa. */
const casaDeSeisBalcones: Receta = casona(
  DOS_PISOS,
  { muro: BLANCO, techo: TEJA, hierro: HIERRO },
  {
    norte: [
      zocalo(TERRACOTA, 1.1),
      ...balcones(enLaLarga([1.9, 5, 7.7, 10.3, 13.3, 15.6]), {
        piso: PISO,
        ancho: 1.6,
        barrotes: 7,
      }),
      conMarco(enLaLarga([1.9, 10.3]), { ...MARCO, ancho: 2.3, alto: 2.8 }),
      conMarco(enLaLarga([5, 7.7]), { ...MARCO, ancho: 1.2, alto: 2.7 }),
      puertas(enLaLarga([12.4, 15.6]), 1, 0x33241d),
      ventanas(enLaLarga([13.9]), 0.9, 1.9, 0.9),
      rejas(enLaLarga([13.9]), 0.9, 1.9, 0.9),
      faroles(enLaLarga([11.8]), 2.9, 0.75),
      canal(17.2, DOS_PISOS),
      desagues(enLaLarga([8.9]), DOS_PISOS),
    ],
  },
);

const enLaDeDos = alSur(0, 12.8);
/** El portón de tablas y, al lado, dos balcones sobre una moldura corrida. */
const casaDelPorton: Receta = casona(
  6.7,
  { muro: BLANCO, techo: TEJA, hierro: HIERRO },
  {
    norte: [
      puertas(enLaDeDos([2.2]), 2.8, 0x2f231d),
      relieve(enLaDeDos([0.4]), 0.8, 0, 0.95, 0.05, 0x6f2f2a),
      relieve(enLaDeDos([8.3]), 8.9, 3.45, 0.2, 0.14),
      ...balcones(enLaDeDos([6.4, 9.4]), { piso: 3.65, ancho: 1.5, barrotes: 7, mensula: false }),
      ...pintada({ desde: -6.35, hasta: 2.55, alto: 1.1, vuelo: 0.05, color: 0xa6704f }, [
        puertas(enLaDeDos([6.2, 11.8]), 0.95, OSCURA),
        ventanas(enLaDeDos([8.7]), 0, 2.7, 1.9, OSCURA),
      ]),
      rejas(enLaDeDos([8.7]), 0, 2.7, 1.9),
      canal(12.8, 6.7),
    ],
  },
);

const enElColegio = alSur(0, 33.3);
const cuadricula = (
  en: readonly number[],
  base: number,
  alto: number,
  ancho: number,
): Detalle[] => [ventanas(en, base, alto, ancho, VIDRIO), rejas(en, base, alto, ancho)];
const LADRILLO_DEL_COLEGIO = 0x8a4f3a;
const enLaPortada = (puestos: readonly number[]) => desdeLaIzquierda(8.86, puestos);
/** La cara que cierra la carrera 11: vanos con marco de ladrillo y la puerta roja en medio. */
const portadaDelColegio: readonly Detalle[] = [
  zocalo(LADRILLO_DEL_COLEGIO, 0.55),
  conMarco(enLaPortada([1.5, 4.4, 7.3]), {
    ancho: 1.05,
    base: 4.4,
    alto: 1.6,
    marco: 0.24,
    piedra: LADRILLO_DEL_COLEGIO,
    hoja: OSCURA,
  }),
  conMarco(enLaPortada([1.5, 7.3]), {
    ancho: 1.05,
    base: 1.1,
    alto: 1.6,
    marco: 0.24,
    piedra: LADRILLO_DEL_COLEGIO,
    hoja: OSCURA,
  }),
  conMarco(enLaPortada([4.4]), {
    ancho: 1.6,
    base: 0,
    alto: 2.6,
    marco: 0.2,
    piedra: LADRILLO_DEL_COLEGIO,
    hoja: 0x8e2326,
  }),
  canal(8.86, 7.2, 0xd9d8d2),
];

/** El costado del colegio Hogar Madre de Dios, de muro liso y ventanas altas de persiana. */
const costadoDelColegio: Receta = casona(
  7.2,
  { muro: BLANCO, techo: TEJA, hierro: HIERRO },
  {
    norte: [
      zocalo(0xa6704f, 1.2),
      ...cuadricula(enElColegio([1.8]), 4.3, 1.5, 1),
      ...cuadricula(enElColegio([7.4, 12.4, 17.6, 22.8, 28]), 4.7, 1, 1.9),
      ...cuadricula(enElColegio([4]), 2, 1, 1.5),
      ventanas(enElColegio([11, 14.4]), 1.7, 1.1, 0.8, VIDRIO),
      franja(3.7, 0.08, 0.05),
      faroles(enElColegio([1, 31.8]), 2.7, 0.75),
      canal(33.3, 7.2, 0x8a8781),
    ],
  },
);

const colegio: Receta = {
  ...costadoDelColegio,
  fachada: {
    ...costadoDelColegio.fachada,
    frentes: [
      ...costadoDelColegio.fachada.frentes,
      { mira: 'norte', muro: 1, pisos: [], detalles: portadaDelColegio },
    ],
  },
};

export const carrera11Calle4: Readonly<Record<string, Receta>> = {
  'edificio-754705548': casaDelLocal,
  'edificio-754705549': casaDeTresBalcones,
  'edificio-754705550': casaDeZocaloDeLadrillo,
  'edificio-754705551': casaCremaAngosta,
  'edificio-754705552': casaCremaBaja,
  'edificio-754705553': casaDeTresVentanas,
  'edificio-754705556': esquinaDeTresPisos,
  'conjunto-10400558': casasBajas,
  'edificio-754705573': casaDeSeisBalcones,
  'edificio-754705574': casaDelPorton,
  'edificio-681691518': colegio,
};
