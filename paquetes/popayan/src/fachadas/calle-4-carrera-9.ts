import type { Cuerpo, Detalle } from '@popatown/core';
import { desagues, faroles } from './adornos.ts';
import {
  alSur,
  balcones,
  barandas,
  casona,
  desdeLaIzquierda,
  peldanos,
  portada,
  puertas,
  rejas,
  ventanas,
  ventanasDeReja,
} from './casona.ts';
import { TEJA } from './colores.ts';
import { enElMapa } from './lotes-del-molino.ts';
import { canal, conMarco, PIEDRA_CAFE, pintada, relieve } from './piezas.ts';
import type { Receta } from './receta.ts';

// Calle 4, de la carrera 11 a la 9: la acera sur, frente a San Francisco. Los puestos salen de un video de
// Alejandro del 31-12-2026, a pie por la acera de la iglesia, ajustados con los linderos de OpenStreetMap: ±0,7 m
// frente a la iglesia y ±1,5 m al occidente de la carrera 10. Alturas, vuelos y fondos son estimados. La calle
// real baja hacia la carrera 10 y aquí es plana: a la casa de la esquina se le dio una altura intermedia. Los
// letreros y pendones no van.
// Se cuenta en metros por la calle, desde la esquina suroriental de la iglesia: el occidente es negativo.

const BLANCO = 0xf4f3ef;
const CAFE = 0x4b281d;
const POSTIGO = 0x3a2620;
const NEGRA = 0x1d1f20;
const ROJA = 0x6e1f1c;

/** Un punto de esta acera: metros por la calle y metros hacia el sur desde el muro de la iglesia. */
const enLaAcera = (puntos: readonly (readonly [porLaCalle: number, alSur: number])[]) =>
  enElMapa(
    puntos.map(([largo, fondo]) => [
      -255.08 + 0.9469 * largo - 0.3216 * fondo,
      -147.74 + 0.3216 * largo + 0.9469 * fondo,
    ]),
  );

interface Retirado {
  readonly desde: number;
  readonly hasta: number;
  /** Cuánto se retira el frente y hasta dónde llega, contado desde el muro de la iglesia. */
  readonly fondo: readonly [number, number];
  readonly altura: number;
  readonly muro: number;
  readonly ventanas: readonly number[];
}

/** El segundo piso que asoma detrás del alero. Se ve solo de lejos: su tamaño es estimado. */
const pisoRetirado = ({ desde, hasta, fondo, altura, muro, ventanas: en }: Retirado): Cuerpo => ({
  contorno: enLaAcera([
    [desde, fondo[0]],
    [hasta, fondo[0]],
    [hasta, fondo[1]],
    [desde, fondo[1]],
  ]),
  desde: 3.9,
  altura,
  techo: 'teja',
  colores: { muro, techo: TEJA },
  frentes:
    en.length === 0
      ? []
      : [
          {
            mira: 'norte',
            pisos: [],
            detalles: [ventanas(alSur(desde, hasta)(en), altura - 1.25, 0.65, 1.3, NEGRA)],
          },
        ],
});

const conPisoRetirado = (receta: Receta, cuerpo: Cuerpo): Receta => ({
  ...receta,
  fachada: { ...receta.fachada, cuerpos: [cuerpo] },
});

// --- De la carrera 11 a la 10 ---

const enLaDeGarajes = alSur(-122.9, -94.1);
const ALTO_DE_GARAJES = 5.9;
/** Dos pisos bajos. El video solo muestra los 10 m del oriente: de ahí al occidente es estimada. */
const casaDeGarajes: Receta = casona(
  ALTO_DE_GARAJES,
  { muro: 0xf0eee7, techo: TEJA },
  {
    norte: [
      ventanas(enLaDeGarajes([-96.4]), 0, 2.5, 3, 0x5a2a24),
      ventanas(enLaDeGarajes([-99.3]), 0, 2.4, 1, 0x2a1c1a),
      ventanas(enLaDeGarajes([-101.1]), 0, 2.5, 1.3, 0x6a2f28),
      ventanas(enLaDeGarajes([-103.5]), 0, 2.5, 1.2, ROJA),
      ventanas(enLaDeGarajes([-96.8]), 2.85, 2.2, 2.4, CAFE),
      barandas(enLaDeGarajes([-96.8]), 2.6, 2.85, 0.95, 0.3),
      ventanas(enLaDeGarajes([-99.7]), 3.5, 1.4, 0.8, POSTIGO),
      ventanas(enLaDeGarajes([-101.4]), 2.95, 2.1, 1, POSTIGO),
      // Estimado.
      puertas(enLaDeGarajes([-108.5, -117.6]), 1.2, CAFE),
      ventanas(enLaDeGarajes([-106.1, -111.7, -114.7, -120.7]), 0.95, 1.6, 1, POSTIGO),
      ventanas(enLaDeGarajes([-105.2, -108.5, -111.7, -114.7, -117.6, -120.7]), 3.4, 1.6, 1, CAFE),
      canal(28.84, ALTO_DE_GARAJES),
    ],
  },
);

const enLaDeCuatroBalcones = alSur(-94.1, -71.7);
const ALTO_DE_BALCONES = 7.2;
const casaDeCuatroBalcones: Receta = casona(
  ALTO_DE_BALCONES,
  { muro: BLANCO, techo: TEJA },
  {
    norte: [
      ...balcones(enLaDeCuatroBalcones([-92, -87.7, -83.4, -74]), {
        piso: 4.2,
        ancho: 1.25,
        barrotes: 5,
        color: 0x5a1f1e,
      }),
      ventanas(enLaDeCuatroBalcones([-87.4, -83.4, -74]), 0.95, 2.1, 1, POSTIGO),
      puertas(enLaDeCuatroBalcones([-78.3]), 1.3, ROJA),
      faroles(enLaDeCuatroBalcones([-89.9, -76.3]), 2.7, 0.7),
      canal(22.35, ALTO_DE_BALCONES),
      desagues(enLaDeCuatroBalcones([-90.5, -85.5, -80, -75]), ALTO_DE_BALCONES),
    ],
  },
);

// --- De la carrera 10 a la 9 ---

const enLaVerde = alSur(-63.7, -31.5);
const ALTO_DE_LA_VERDE = 4.9;
const VERDE = 0x1c4636;
const ROJO = 0x8a1c17;
/** Pasa una punta y otra de la calle a los lados de un paño, que se cuentan al revés. */
const pano = (occidente: number, oriente: number) => {
  const [hasta = 0, desde = 0] = enLaVerde([occidente, oriente]);
  return { desde, hasta };
};
const PUERTA_ROJA: readonly Detalle[] = [
  conMarco(enLaVerde([-37.75]), {
    ancho: 1.05,
    base: 0.1,
    alto: 2.5,
    marco: 0.16,
    piedra: ROJO,
    hoja: 0x16352f,
  }),
];
const VENTANA_ROJA: readonly Detalle[] = [
  conMarco(enLaVerde([-40.9]), {
    ancho: 1.6,
    base: 1.45,
    alto: 1.95,
    marco: 0.12,
    piedra: ROJO,
    hoja: NEGRA,
  }),
];

/** Lo que la canal verde se alarga en la esquina, para dar la vuelta con el alero. */
const PUNTA = 0.99;

const porLaCarrera = (puestos: readonly number[]) => desdeLaIzquierda(18.37, puestos);
/** La esquina de alero verde. En el mapa es una sola casa, con un paño amarillo y dos puertas blancas al oriente. */
const esquinaDelAleroVerde = conPisoRetirado(
  casona(
    ALTO_DE_LA_VERDE,
    { muro: BLANCO, techo: TEJA },
    {
      norte: [
        // Ancha y a media altura. Un pendón le tapaba lo de abajo: ahí es estimada.
        ventanas(enLaVerde([-60.6]), 2.2, 2, 3.8, 0x3a1714),
        { ...barandas(enLaVerde([-60.6]), 3.8, 2.2, 2, 0), cantidad: 7 },
        relieve(enLaVerde([-60.6]), 4.2, 2.05, 0.13, 0.16),
        ventanas(enLaVerde([-58.9]), 1.25, 0.55, 1, NEGRA),
        faroles(enLaVerde([-56.6, -36.4]), 2.4, 0.65),
        ventanas(enLaVerde([-55]), 0, 2.5, 1.1, ROJA),
        ventanas(enLaVerde([-51.7]), 1.45, 2.2, 1.5, POSTIGO),
        rejas(enLaVerde([-51.7]), 1.45, 2.2, 1.5),
        ventanas(enLaVerde([-46.2]), 1.45, 1.95, 1.2, POSTIGO),
        rejas(enLaVerde([-46.2]), 1.45, 1.95, 1.2),
        ...pintada({ ...pano(-44, -37), base: 1, alto: 3.52, color: 0xeee0b0 }, [
          ...PUERTA_ROJA,
          ...VENTANA_ROJA,
        ]),
        relieve(enLaVerde([-41.2]), 5.6, 0, 1, 0.05, ROJO),
        rejas(enLaVerde([-40.9]), 1.45, 1.95, 1.6),
        ventanas(enLaVerde([-35.2]), 0, 2.45, 1.05, NEGRA),
        rejas(enLaVerde([-35.2]), 0, 2.45, 1.05),
        ventanas(enLaVerde([-32.3]), 0, 2.35, 0.95, 0x3d2420),
        canal(32.19 + PUNTA, ALTO_DE_LA_VERDE, VERDE, PUNTA / 2),
        desagues(enLaVerde([-63, -57.6, -50, -42]), ALTO_DE_LA_VERDE),
      ],
      occidente: [
        faroles(porLaCarrera([1.7, 17.4]), 2.5, 0.65),
        // Una ventana de reja montada sobre la puerta.
        ventanas(porLaCarrera([3.5]), 0, 2.05, 1.05, 0x2a1a17),
        ventanas(porLaCarrera([3.5]), 2.25, 2.05, 1.35, POSTIGO),
        rejas(porLaCarrera([3.5]), 2.25, 2.05, 1.35),
        relieve(porLaCarrera([3.5]), 1.6, 2.1, 0.1, 0.1),
        ventanas(porLaCarrera([10.2]), 2, 2, 1.2, POSTIGO),
        rejas(porLaCarrera([10.2]), 2, 2, 1.2),
        ventanas(porLaCarrera([10.2]), 0.95, 0.65, 0.95, NEGRA),
        ventanas(porLaCarrera([14]), 0, 2.1, 2.7, 0x4a2a22),
        ventanas(porLaCarrera([14.3]), 2.65, 1.5, 1.2, POSTIGO),
        rejas(porLaCarrera([14.3]), 2.65, 1.5, 1.2),
        canal(18.37 + PUNTA, ALTO_DE_LA_VERDE, VERDE, -PUNTA / 2),
        desagues(porLaCarrera([5.4, 9]), ALTO_DE_LA_VERDE),
      ],
    },
  ),
  pisoRetirado({
    desde: -41,
    hasta: -34.5,
    fondo: [12, 17],
    altura: 7.2,
    muro: 0xe6c9ab,
    ventanas: [-39.6, -36.4],
  }),
);

const enLaDePortada = (puestos: readonly number[]) => desdeLaIzquierda(16.99, puestos);
/** Por la carrera 10, a continuación de la esquina. Se vio de lado y de lejos: ±1,5 m. */
const casaDePortadaOscura: Receta = casona(
  ALTO_DE_LA_VERDE,
  { muro: 0xf1ecdd, techo: TEJA },
  {
    occidente: [
      ...enLaDePortada([7.6]).flatMap((en) => portada(en, { piedra: 0x5d5347, hoja: CAFE })),
      conMarco(enLaDePortada([2.6, 12.4]), {
        ancho: 1.05,
        base: 0.9,
        alto: 2.2,
        marco: 0.16,
        piedra: 0x6f675c,
        hoja: POSTIGO,
      }),
      puertas(enLaDePortada([15.4]), 0.9, NEGRA),
      canal(16.99, ALTO_DE_LA_VERDE, VERDE),
    ],
  },
);

const enLaVieja = alSur(-31.5, -18);
/** La más baja, con el dintel de madera a la vista. Al oriente, el hueco oscuro de un garaje. */
const casaDelDintel = conPisoRetirado(
  casona(
    3.9,
    { muro: 0xeae9e4, techo: TEJA },
    {
      norte: [
        ventanas(enLaVieja([-28.7]), 1.25, 1.75, 1.3, 0x3b423c),
        rejas(enLaVieja([-28.7]), 1.25, 1.75, 1.3),
        ventanas(enLaVieja([-24.9]), 0.15, 2.2, 0.95, NEGRA),
        peldanos(enLaVieja([-24.9]), 1.3),
        relieve(enLaVieja([-24.9]), 1.9, 2.38, 0.3, 0.1, 0x3a322c),
        faroles(enLaVieja([-22.3]), 2.2, 0.6),
        ventanas(enLaVieja([-19.6]), 0, 2.9, 2.6, 0x2b2826),
      ],
    },
  ),
  pisoRetirado({
    desde: -30.5,
    hasta: -20,
    fondo: [12, 18],
    altura: 6.4,
    muro: 0xc79a7c,
    ventanas: [-28, -24.5],
  }),
);

const ALTO_DE_LA_LARGA = 4.4;
/** El dintel de madera con su cornisa de barro. */
const tejadillo = (en: readonly number[]): readonly Detalle[] => [
  relieve(en, 2.15, 2.75, 0.2, 0.1, CAFE),
  relieve(en, 2.35, 2.95, 0.16, 0.2, 0xa98f78),
];
const deMadera = (en: readonly number[], ancho: number): readonly Detalle[] => [
  conMarco(en, { ancho, base: 1.05, alto: 2.1, marco: 0.08, piedra: CAFE, hoja: 0x4f382e }),
  rejas(en, 1.05, 2.1, ancho),
];

const enLaLarga = alSur(-18, -0.4);
/** Con la que sigue forma una sola casa larga: el mismo alero de punta a punta. */
const casaLarga = conPisoRetirado(
  casona(
    ALTO_DE_LA_LARGA,
    { muro: BLANCO, techo: TEJA },
    {
      norte: [
        ...deMadera(enLaLarga([-15.5]), 1.5),
        ...deMadera(enLaLarga([-6.3, -3.3]), 1.2),
        faroles(enLaLarga([-13.9]), 2.4, 0.65),
        ventanas(enLaLarga([-12.2, -9.5]), 0, 2.7, 1.6, CAFE),
        ...tejadillo(enLaLarga([-12.2, -9.5])),
        canal(17.63, ALTO_DE_LA_LARGA),
        desagues(enLaLarga([-14, -8.5, -3]), ALTO_DE_LA_LARGA),
      ],
    },
  ),
  pisoRetirado({
    desde: -17.4,
    hasta: -9,
    fondo: [12.5, 17],
    altura: 6.9,
    muro: BLANCO,
    ventanas: [],
  }),
);

const enLaDePiedra = alSur(-0.4, 15.9);
const casaDePortadaDePiedra: Receta = casona(
  ALTO_DE_LA_LARGA,
  { muro: BLANCO, techo: TEJA },
  {
    norte: [
      ...ventanasDeReja(enLaDePiedra([2.9, 6.3, 9.7]), 1.1, undefined, 1.25, 1.85),
      faroles(enLaDePiedra([1.7]), 2.4, 0.65),
      ...enLaDePiedra([13.6]).flatMap((en) =>
        portada(en, { alto: 2.8, dintel: 0.3, piedra: PIEDRA_CAFE, hoja: 0x17211f }),
      ),
      canal(16.27, ALTO_DE_LA_LARGA),
      desagues(enLaDePiedra([2.5, 7.5, 12]), ALTO_DE_LA_LARGA),
    ],
  },
);

export const calle4Carrera9: Readonly<Record<string, Receta>> = {
  'edificio-754705586': casaDeGarajes,
  'edificio-754705584': casaDeCuatroBalcones,
  'edificio-750591177': esquinaDelAleroVerde,
  'edificio-750591178': casaDePortadaOscura,
  'edificio-750591175': casaDelDintel,
  'edificio-750591174': casaLarga,
  'edificio-750591171': casaDePortadaDePiedra,
};
