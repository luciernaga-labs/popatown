import type { Detalle, Pieza } from '@popatown/core';
import { bajantes, desagues, faroles } from './adornos.ts';
import { alaDeLosArcos, costadoDeLosArcos } from './calle-3-carrera-8.ts';
import { alNorte, alSur, balcones, barandas, casona, puertas, rejas, ventanas } from './casona.ts';
import { HIERRO, TEJA } from './colores.ts';
import { canal, conMarco, MADERA, relieve, zocalo } from './piezas.ts';
import type { Receta } from './receta.ts';

// Carrera 8, de la calle 3 a la 2, la cuadra más inclinada. Se miró en dos series de kaxtillo en Mapillary
// (05-08-2016 y 06-02-2017). Las formas y el orden de las casas son vistos; los puestos y las alturas, estimados.
// Cada frente se mide en metros desde su punta sur, que es la alta.

const BLANCO = 0xf4f2ec;
const DOS_PISOS = 7.2;
const COLORES = { muro: BLANCO, techo: TEJA, hierro: HIERRO } as const;

// --- Acera occidental: el edificio de los arcos ---

const CREMA = 0xe9e2cd;
const ALTO_DE_LOS_ARCOS = 10.4;
const LARGO = 51.1;
const enLosArcos = alNorte(0, LARGO);
const cada = (desde: number, paso: number, cuantos: number) =>
  Array.from({ length: cuantos }, (_, i) => desde + paso * i);
const PASO = 3.45;
const PISO_DEL_PORTAL = 0.45;
const ARCOS = enLosArcos(cada(2.6, PASO, 13));
const VENTANAS = enLosArcos(cada(8, PASO / 1.25, 16));
const PISOS = [4.9, 7.6];

/** El mirador cuadrado que sobresale junto a la esquina. */
const mirador: readonly Detalle[] = [
  relieve(enLosArcos([5]), 2.6, 4.2, ALTO_DE_LOS_ARCOS - 4.6, 0.45, CREMA),
  {
    tipo: 'adorno',
    en: enLosArcos([5]),
    base: 0,
    separacion: 0.47,
    piezas: PISOS.map(
      (piso): Pieza => ({
        forma: 'caja',
        centro: [0, piso + 0.85, 0],
        medidas: [1.7, 1.6, 0.05],
        color: 0x3b3a38,
      }),
    ),
  },
];

/**
 * El piso del portal es parejo y la calle baja: por eso el zócalo empieza en nada y termina más alto que una puerta.
 */
const deLosArcos: Receta = casona(
  ALTO_DE_LOS_ARCOS,
  // Las barandas del portal son de madera oscura.
  { ...COLORES, muro: CREMA, hierro: 0x3f2c22 },
  {
    oriente: [
      {
        tipo: 'vano',
        en: ARCOS,
        ancho: 2.75,
        base: PISO_DEL_PORTAL,
        alto: 3.2 - PISO_DEL_PORTAL,
        forma: 'rebajado',
        fondo: 1.6,
        color: 0xd8d0ba,
        dentro: [ventanas([0], 0.9, 1.5, 1.2, 0x4a3a30)],
      },
      { ...barandas(ARCOS, 2.7, PISO_DEL_PORTAL, 1, 0), cantidad: 12 },
      zocalo(0x8d8b86, PISO_DEL_PORTAL),
      // La franja gris que recorre el frente por encima de los arcos.
      relieve(enLosArcos([27.4]), LARGO - 7.4, 3.65, 0.5, 0.45, 0x6d6c68),
      ...mirador,
      ...PISOS.map((piso) =>
        conMarco(VENTANAS, { ancho: 0.95, base: piso, alto: 1.6, marco: 0.1, piedra: 0xf3eee0 }),
      ),
      faroles(enLosArcos([14.7, 32, 45.8]), 2.5, 0.75),
      canal(LARGO, ALTO_DE_LOS_ARCOS),
    ],
    sur: costadoDeLosArcos,
  },
);
const edificioDeLosArcos: Receta = {
  ...deLosArcos,
  fachada: { ...deLosArcos.fachada, cuerpos: [alaDeLosArcos] },
};

const enLaAngosta = alNorte(0, 4.8);
const casaAngosta: Receta = casona(DOS_PISOS, COLORES, {
  oriente: [
    ...balcones(enLaAngosta([2.4]), { piso: 4.1, ancho: 3.2, barrotes: 14 }),
    puertas(enLaAngosta([1.4]), 1.7, 0x3a3733),
    puertas(enLaAngosta([3.6]), 1, MADERA),
    canal(4.8, DOS_PISOS),
  ],
});

const enLaDelTejadillo = alNorte(0, 4);
const casaDelTejadillo: Receta = casona(4.6, COLORES, {
  oriente: [
    zocalo(0x8a7a68, 0.9),
    ventanas(enLaDelTejadillo([1, 3.1]), 1, 1.9, 0.7),
    rejas(enLaDelTejadillo([1, 3.1]), 1, 1.9, 0.7),
    puertas(enLaDelTejadillo([2]), 0.8, MADERA),
    relieve([0], 3.9, 3.1, 0.14, 0.75, 0x8a4f3a),
  ],
});

// --- Acera oriental ---

const enLaAlta = alSur(0, 21.2);
/** Ventanas de arco casi hasta el piso, con su reja. */
const deArco = (en: readonly number[]): readonly Detalle[] => [
  { tipo: 'vano', en, ancho: 1.2, base: 0.95, alto: 2.7, forma: 'arco', fondo: 0.3 },
  rejas(en, 0.95, 2.3, 1.2),
];
const ALTO_DE_LA_ESQUINA = 5.2;
/** Lo que el andén ya ha bajado frente a la puerta del fondo, que llega hasta él. */
const BAJA_LA_PUERTA = 1.26;
const casaDeLosArcos: Receta = casona(ALTO_DE_LA_ESQUINA, COLORES, {
  occidente: [
    ...deArco(enLaAlta([3, 6.6, 10.2, 13.8])),
    ventanas(enLaAlta([16.8]), 2, 1, 0.6),
    ventanas(enLaAlta([19]), 0, 2.7 - BAJA_LA_PUERTA, 1.3, MADERA),
    faroles(enLaAlta([8.4]), 2.6, 0.8),
    canal(21.2, ALTO_DE_LA_ESQUINA),
    desagues(enLaAlta([1, 12, 20.4]), ALTO_DE_LA_ESQUINA),
  ],
  sur: [
    ...deArco([-8, -4, 4, 8]),
    puertas([0], 1.5, MADERA),
    // Las gradas de la entrada.
    relieve([0], 2.2, 0, 0.16, 0.35, 0x8b857c),
  ],
});

const enLaDelBalcon = alSur(0, 6.3);
const casaDelBalconBlanco: Receta = casona(DOS_PISOS, COLORES, {
  occidente: [
    ventanas(enLaDelBalcon([1.5, 3.5]), 4.2, 2.3, 1),
    { ...barandas(enLaDelBalcon([2.5]), 3.8, 4.2, 0.95, 0.7), material: 'balaustres' },
    ventanas(enLaDelBalcon([5.5]), 4.6, 1.6, 0.9),
    puertas(enLaDelBalcon([1.2, 5.3]), 1.2, MADERA),
    ventanas(enLaDelBalcon([3.2]), 1, 1.8, 1),
    rejas(enLaDelBalcon([3.2]), 1, 1.8, 1),
    faroles(enLaDelBalcon([4.4]), 2.5, 0.7),
    canal(6.3, DOS_PISOS),
  ],
});

const enLaDeRejas = alSur(0, 10.3);
const casaDeRejas: Receta = casona(DOS_PISOS, COLORES, {
  occidente: [
    ventanas(enLaDeRejas([1.8, 5.1, 8.4]), 4.6, 1.8, 1),
    rejas(enLaDeRejas([1.8, 5.1, 8.4]), 4.6, 1.8, 1),
    puertas(enLaDeRejas([1.8]), 1.3, MADERA),
    ventanas(enLaDeRejas([5.1, 8.4]), 1, 1.9, 1),
    rejas(enLaDeRejas([5.1, 8.4]), 1, 1.9, 1),
    canal(10.3, DOS_PISOS),
    bajantes(enLaDeRejas([10]), DOS_PISOS),
  ],
});

const enLaBaja = alSur(0, 10);
const casaBaja: Receta = casona(4.4, COLORES, {
  occidente: [
    puertas(enLaBaja([1.8]), 1.4, MADERA),
    ventanas(enLaBaja([4.6, 7.4]), 0.9, 2, 1.1),
    rejas(enLaBaja([4.6, 7.4]), 0.9, 2, 1.1),
    canal(10, 4.4),
    desagues(enLaBaja([0.8, 9]), 4.4),
  ],
});

const AMARILLENTO = 0xcbbd98;
const enLaUltima = alSur(0, 11.4);
/** Con las ventanas de marco amarillento, también por el costado que da al parqueadero. */
const conSusMarcos = (altas: readonly number[], bajas: readonly number[]): readonly Detalle[] => [
  conMarco(altas, { ancho: 0.8, base: 4.3, alto: 2, marco: 0.14, piedra: AMARILLENTO }),
  conMarco(bajas, { ancho: 0.8, base: 1, alto: 1.9, marco: 0.14, piedra: AMARILLENTO }),
];
const casaDeMarcos: Receta = casona(DOS_PISOS, COLORES, {
  occidente: [
    ...conSusMarcos(enLaUltima([1.6, 4.4, 7.2, 10]), enLaUltima([4.4, 7.2, 10])),
    puertas(enLaUltima([1.6]), 1.4, MADERA),
    faroles(enLaUltima([8.6]), 2.6, 0.8),
    canal(11.4, DOS_PISOS),
  ],
  norte: [
    ...conSusMarcos([-12, -8, -4, 0, 4, 8, 12], [-12, -8, -4, 0, 4, 8, 12]),
    faroles([-14, 6], 2.6, 0.7),
  ],
});

export const carrera8Calle3: Readonly<Record<string, Receta>> = {
  'edificio-745996527': edificioDeLosArcos,
  'carrera-8-angosta': casaAngosta,
  'carrera-8-del-tejadillo': casaDelTejadillo,
  'edificio-745996497': casaDeLosArcos,
  'edificio-745996498': casaDelBalconBlanco,
  'edificio-745996499': casaDeRejas,
  'conjunto-10302442': casaBaja,
  'edificio-556832999': casaDeMarcos,
};
