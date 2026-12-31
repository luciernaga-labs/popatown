import { faroles } from './adornos.ts';
import {
  alNorte,
  alSur,
  balcones,
  casona,
  desdeLaIzquierda,
  puertas,
  rejas,
  ventanas,
  ventanasDeReja,
} from './casona.ts';
import { HIERRO, TEJA } from './colores.ts';
import { canal, conMarco, LADRILLO, relieve, zocalo } from './piezas.ts';
import type { Receta } from './receta.ts';

// Calle 6, de la carrera 11 a la 10A. Los puestos salen de una serie de Mapillary de kaxtillo (18-02-2016). El
// edificio frente a la carrera 10A se ve de frente: ±0,3 m. Los demás, de lado: ±1,5 m. Alturas y vuelos,
// estimados. Varias pueden haber cambiado desde 2016. No hay fotos por dentro de la cuadra siguiente, hasta la 10.

const BLANCO = 0xeeece6;
const OXIDO = 0x4f3a30;
const CONCRETO = 0xa9aaa8;
const NEGRA = 0x1f1e1f;

// --- Acera norte, de occidente a oriente ---

/** Esquina de la carrera 11: piedra oscura y madera roja. De sus vanos no hay foto clara: van estimados. */
const casaDePiedra: Receta = casona(
  6.4,
  { muro: 0x847b70, techo: TEJA, carpinteria: 0x5b201d, piedra: 0x6d655c },
  {},
);

const enLaDeMolduras = alNorte(17.6, 31.8);

/** Un piso, con ventanas de reja bajo un marco de moldura curva. */
const casaDeMolduras: Receta = casona(
  3.9,
  { muro: BLANCO, techo: TEJA, hierro: HIERRO },
  {
    sur: [
      conMarco(enLaDeMolduras([20.9, 23.8, 26.6, 29.4]), {
        ancho: 1.25,
        base: 1.05,
        alto: 2,
        marco: 0.2,
        piedra: 0xfaf8f2,
        forma: 'rebajado',
      }),
      rejas(enLaDeMolduras([20.9, 23.8, 26.6, 29.4]), 1.05, 1.8, 1.2),
      faroles(enLaDeMolduras([25.2]), 2.2, 0.65),
      canal(14, 3.9),
    ],
  },
);

const enLaFerreteria = alNorte(31.8, 54.6);

/** Bodega de un gran voladizo de concreto, con el muro que lo sostiene hacia la carrera 11. */
const ferreteria: Receta = {
  altura: 7.3,
  fachada: {
    techo: 'plano',
    colores: { muro: BLANCO, techo: CONCRETO, carpinteria: 0x2a2725, hierro: 0x5c5e5e },
    frentes: [
      {
        mira: 'sur',
        pisos: [],
        detalles: [
          relieve([0], 22.6, 6.2, 1.1, 1.2, CONCRETO),
          relieve(enLaFerreteria([32.3]), 0.7, 0, 6.2, 1.1, 0x7e8a92),
          puertas(enLaFerreteria([40.7]), 3.3, NEGRA),
          relieve(enLaFerreteria([37.8]), 2.4, 0, 2.9, 0.08, 0x8f9392),
          ...ventanasDeReja(enLaFerreteria([43.9, 46.5, 49.4, 52.3]), 0.85, undefined, 3.8, 1.2),
          ...ventanasDeReja(enLaFerreteria([44.4]), 1.9, undefined, 1.2, 1.5),
          puertas(enLaFerreteria([47.3]), 2.2, NEGRA),
          faroles(enLaFerreteria([43.1, 48.8]), 2.6, 0.7),
        ],
      },
    ],
  },
};

const CONCRETO_CRUDO = 0x8d8b87;
const enLaDelPorton = alNorte(62.9, 80.5);

/** Frente a la carrera 10A: portón de hierro oxidado y, arriba, una franja de concreto sin pañetar. */
const edificioDelPorton: Receta = casona(
  8.2,
  { muro: BLANCO, techo: 0x5f5c59, carpinteria: 0x2b2724 },
  {
    sur: [
      relieve(enLaDelPorton([71.7, 73.25, 74.55]), 0.6, 6.1, 1.3, 0.02, CONCRETO_CRUDO),
      relieve(enLaDelPorton([73.1]), 5.5, 7.4, 0.12, 0.02, CONCRETO_CRUDO),
      ventanas(enLaDelPorton([65.5]), 6.1, 1.3, 1.65),
      ventanas(enLaDelPorton([69.2, 70.9]), 6.1, 1.3, 0.95),
      ventanas(enLaDelPorton([72.45, 75.4]), 6.1, 1.3, 0.9),
      ventanas(enLaDelPorton([73.9]), 6.1, 1.3, 0.6),
      ventanas(enLaDelPorton([78.2]), 6.1, 1.3, 1.3),
      ventanas(enLaDelPorton([65.2]), 0, 2.7, 2.2, OXIDO),
      ventanas(enLaDelPorton([72.3]), 0, 4.2, 3.95, OXIDO),
      ventanas(enLaDelPorton([78.1]), 1.3, 1.3, 1.7, 0x4a3b2e),
    ],
  },
);

const MARCO_ROJO = 0x7d2a24;
const enElLocalRojo = alNorte(80.5, 91.5);

const casaDelLocalRojo: Receta = casona(
  3.7,
  { muro: BLANCO, techo: TEJA },
  {
    sur: [
      puertas(enElLocalRojo([81.7]), 0.9, NEGRA),
      relieve(enElLocalRojo([82.95, 85.45]), 0.3, 0, 2.6, 0.06, MARCO_ROJO),
      relieve(enElLocalRojo([84.2]), 2.8, 2.6, 0.35, 0.06, MARCO_ROJO),
      relieve(enElLocalRojo([84.2]), 2.2, 0, 0.8, 0.06, MARCO_ROJO),
      ventanas(enElLocalRojo([84.2]), 0.9, 1.6, 2.1),
      faroles(enElLocalRojo([82.4]), 2.2, 0.6),
    ],
  },
);

// --- Acera sur, de occidente a oriente ---

const NARANJA = 0xc4682f;
const enLaDelBalcon = alSur(19.6, 33.5);

/** Del frente solo se ve bien el balcón naranja, pegado a la casa siguiente. Los demás vanos son estimados. */
const casaDelBalconNaranja: Receta = casona(
  6.2,
  { muro: BLANCO, techo: TEJA },
  {
    norte: [
      puertas(enLaDelBalcon([31.6]), 1.6, NEGRA),
      ventanas(enLaDelBalcon([31.6]), 2.95, 2.3, 1.4),
      relieve(enLaDelBalcon([31.6]), 3.6, 2.8, 1, 0.8, NARANJA),
      ventanas(enLaDelBalcon([22.5, 26.8]), 3.7, 1.3, 1.3),
      puertas(enLaDelBalcon([22.5, 26.8]), 1.4),
    ],
  },
);

const enLaDeLadrillo = alSur(38.8, 49.8);

/** Dos pisos con un tejadillo a media altura y, al oriente, un pedazo de ladrillo sin revocar. */
const casaDeLadrillo: Receta = casona(
  5.6,
  { muro: BLANCO, techo: TEJA },
  {
    norte: [
      relieve(enLaDeLadrillo([47.7]), 4, 3.25, 2, 0.02, LADRILLO),
      ...ventanasDeReja(enLaDeLadrillo([43.1, 44.6]), 0.9, undefined, 3.6, 1.35),
      relieve([0], 10.9, 2.95, 0.12, 0.8, TEJA),
      puertas(enLaDeLadrillo([45.6, 48]), 1.2, NEGRA),
      ...ventanasDeReja(enLaDeLadrillo([43.2, 40.7]), 1.2, undefined, 0.9, 1.7),
      faroles(enLaDeLadrillo([44.4]), 2.1, 0.6),
    ],
  },
);

const LARGO_POR_LA_10A = 8.5;
const enLaDeBalcones = alSur(49.8, 67);

/**
 * Esquina suroccidental de la carrera 10A, con los balcones por la carrera. Por la calle 6 las fotos muestran las
 * dos ventanas altas del occidente: los demás vanos de ese frente son estimados.
 */
const casaDeLaCarrera10A: Receta = casona(
  5.8,
  { muro: BLANCO, techo: TEJA, hierro: HIERRO },
  {
    norte: [
      ...ventanasDeReja(enLaDeBalcones([51.9, 54.8, 58.6, 62.4, 65.4]), 1.1, undefined, 3.2, 1.4),
      puertas(enLaDeBalcones([53.3, 58.6, 64]), 1.3),
      faroles(enLaDeBalcones([50.6]), 2.4, 0.65),
    ],
    oriente: balcones(desdeLaIzquierda(LARGO_POR_LA_10A, [2.4, 6.2]), {
      piso: 2.9,
      ancho: 2,
      mensula: false,
      barrotes: 10,
    }).map((detalle) => (detalle.tipo === 'vano' ? { ...detalle, alto: 2.1 } : detalle)),
  },
);

/** Esquina suroriental de la carrera 10A. Por la calle 6 no se le ven puertas ni ventanas. */
const casaDelZocaloOscuro: Receta = casona(
  3.8,
  { muro: BLANCO, techo: TEJA },
  {
    norte: [zocalo(0x4c4d50, 1)],
    occidente: [
      zocalo(0x4c4d50, 1),
      puertas(desdeLaIzquierda(15.1, [3.6]), 2.4, 0x59372b),
      ...ventanasDeReja(desdeLaIzquierda(15.1, [7.3, 10.7, 13.5]), 1.3, undefined, 1.1, 1.8),
      faroles(desdeLaIzquierda(15.1, [5.6]), 2.2, 0.65),
    ],
  },
);

export const calle6Carrera10A: Readonly<Record<string, Receta>> = {
  'edificio-754717540': casaDePiedra,
  'edificio-754717542': casaDeMolduras,
  'edificio-681691517': ferreteria,
  'edificio-754717544': edificioDelPorton,
  'edificio-754717546': casaDelLocalRojo,
  'edificio-754728432': casaDelBalconNaranja,
  'edificio-754728429': casaDeLadrillo,
  'edificio-754728427': casaDeLaCarrera10A,
  'edificio-754728461': casaDelZocaloOscuro,
};
