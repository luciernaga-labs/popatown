import type { Detalle } from '@popatown/core';
import { bajantes, canastas, faroles } from './adornos.ts';
import { alNorte, alSur, casona, ventanas, ventanasDeReja } from './casona.ts';
import { FLORES, TEJA } from './colores.ts';
import { canal, conMarco, deBarriga, MADERA, PIEDRA_CAFE, relieve, zocalo } from './piezas.ts';
import type { Receta } from './receta.ts';

// Calle 3, de la carrera 5 a la 4: la cuadra del Acueducto. Se miró en fotos de Mapillary (alejo1595, 12-08-2016;
// ejegg, 08-02-2020; augusto_ibarra, 07-10-2016; kaxtillo, 11-07-2015) y de Cronista (Wikimedia Commons, 2008).
// Todas son de un piso. Los puestos se calcularon por perspectiva, con ±1,5 m; las alturas son estimadas. De las
// casas de la acera norte junto a la carrera 5 solo se ven los aleros y algún vano: casi todo es estimado.

const BLANCO = 0xf6f4ef;
const AZUL = 0x1f3a68;
const ROJO = 0x6e2323;
const VINOTINTO = 0x54222a;
const NEGRA = 0x232020;

// --- El Acueducto: la casa de doña Dionisia de Mosquera, calle 3 # 4-29 ---

const LARGO = 33.82;
const POR_LA_CARRERA_4 = 44.12;
const ALTO = 4.5;
/** Metros desde la esquina de la carrera 4. */
const enLaCalle3 = (puestos: readonly number[]) => puestos.map((puesto) => puesto - LARGO / 2);
const enLaCarrera4 = (puestos: readonly number[]) =>
  puestos.map((puesto) => POR_LA_CARRERA_4 / 2 - puesto);

const ventanasAzules = (en: readonly number[]) =>
  deBarriga(en, { madera: AZUL, postigos: 0x4d2a26 });
const puertaRoja = (en: readonly number[], ancho: number): Detalle =>
  conMarco(en, { ancho, base: 0, alto: 2.8, marco: 0.2, piedra: ROJO, hoja: AZUL });

/** Las piedras de la esquina, una hilada larga y una corta. `lado` es hacia dónde queda la esquina. */
const piedrasDeLaEsquina = (orilla: number, lado: 1 | -1): readonly Detalle[] =>
  [1, 0.62, 0.9, 0.5].map((ancho, i) =>
    relieve(
      [orilla - (lado * ancho) / 2],
      ancho,
      i * 0.38,
      0.36,
      0.035,
      [0x9a8460, 0x8b7757, 0xa48d68, 0x937e5c][i],
    ),
  );

const acueducto = casona(
  ALTO,
  { muro: BLANCO, techo: TEJA, carpinteria: AZUL },
  {
    norte: [
      canal(LARGO, ALTO, VINOTINTO),
      // La puerta de la esquina: el marco llega más arriba que la hoja.
      conMarco(enLaCalle3([3]), {
        ancho: 1.3,
        base: 0,
        alto: 2.75,
        marco: 0.12,
        piedra: 0xe4e1d8,
        hoja: AZUL,
      }),
      // El buzón.
      ventanas(enLaCalle3([1.75]), 0.95, 0.4, 0.35, AZUL),
      ...ventanasAzules(enLaCalle3([7, 10.6, 14.2, 17.8, 25, 28])),
      puertaRoja(enLaCalle3([21.3]), 1.4),
      puertaRoja(enLaCalle3([31.6]), 2.6),
      faroles(enLaCalle3([1.1, 16, 29.7]), 2.6, 0.75),
      canastas(enLaCalle3([8.8, 12.4, 19.5, 23.1, 26.5]), 2.35, FLORES),
      bajantes(enLaCalle3([4.6, 19, 33.4]), ALTO, 0.2, VINOTINTO),
      ...piedrasDeLaEsquina(-LARGO / 2, -1),
    ],
    oriente: [
      canal(POR_LA_CARRERA_4, ALTO, VINOTINTO),
      ...ventanasAzules(enLaCarrera4([4.5, 9.5])),
      puertaRoja(enLaCarrera4([13.2]), 1.4),
      faroles(enLaCarrera4([7]), 2.6, 0.75),
      bajantes(enLaCarrera4([15.5, 30]), ALTO, 0.2, VINOTINTO),
      ...piedrasDeLaEsquina(POR_LA_CARRERA_4 / 2, 1),
    ],
  },
);

// --- La acera sur, hacia la carrera 5 ---

/** El corte de la calle le quita la punta a la casa de la esquina. */
const enLaEsquina = alSur(4.78, 16.8);
const enLaSegunda = alSur(16.8, 29.53);
const enLaTercera = alSur(29.53, 39.53);
const enLaCuarta = alSur(39.53, 60.16);
const puertaBlanca = (en: readonly number[]) =>
  conMarco(en, { ancho: 1.2, base: 0, alto: 2.75, marco: 0.22, piedra: 0xe9e6dd, hoja: MADERA });

const surOccidente: Readonly<Record<string, Receta>> = {
  // La de portada de piedra tallada.
  'edificio-746024507': casona(
    4.7,
    { muro: BLANCO, techo: 0x74503f, carpinteria: NEGRA },
    {
      norte: [
        canal(12.02, 4.7),
        conMarco(enLaEsquina([8]), {
          ancho: 1.4,
          base: 0,
          alto: 3,
          marco: 0.32,
          piedra: 0x6f6357,
          hoja: MADERA,
        }),
        relieve(enLaEsquina([8]), 2.5, 3.32, 0.18, 0.2, 0x6f6357),
        ...deBarriga(enLaEsquina([10.8, 14.6]), { madera: NEGRA }),
        faroles(enLaEsquina([9.5, 16.2]), 2.7, 0.7),
      ],
      // Por la carrera 5 no hay fotos: es estimado.
      occidente: ventanasDeReja([-5, 0, 5], 1.15),
    },
  ),
  'edificio-746024506': casona(
    4.6,
    { muro: BLANCO, techo: TEJA, carpinteria: NEGRA },
    {
      norte: [
        canal(12.74, 4.6),
        ...deBarriga(enLaSegunda([19]), { madera: NEGRA }),
        ...ventanasDeReja(enLaSegunda([22.6]), 1.2, undefined, 1.05, 2.2),
        puertaBlanca(enLaSegunda([25.4])),
        faroles(enLaSegunda([24]), 2.7, 0.7),
        ...deBarriga(enLaSegunda([27.8]), { madera: NEGRA }),
        bajantes(enLaSegunda([20.8]), 4.6, 0.2),
      ],
    },
  ),
  'edificio-746024505': casona(
    4.6,
    { muro: 0xf3f1ea, techo: 0x7e5a49, carpinteria: NEGRA },
    {
      norte: [
        canal(10, 4.6),
        puertaBlanca(enLaTercera([31.8])),
        faroles(enLaTercera([33.4]), 2.7, 0.7),
        ...ventanasDeReja(enLaTercera([34.8]), 1.2, undefined, 1.05, 2.2),
        ...deBarriga(enLaTercera([37.6]), { madera: AZUL }),
      ],
    },
  ),
  'edificio-746024498': casona(
    4.5,
    { muro: BLANCO, techo: TEJA, carpinteria: NEGRA },
    {
      norte: [
        canal(20.64, 4.5),
        ...deBarriga(enLaCuarta([42.5, 46.5, 57.4]), { madera: AZUL }),
        conMarco(enLaCuarta([50.5]), {
          ancho: 1.3,
          base: 0,
          alto: 2.75,
          marco: 0.18,
          piedra: ROJO,
          hoja: NEGRA,
        }),
        ...ventanasDeReja(enLaCuarta([53.8]), 1.15, undefined, 1.05, 2.2),
        faroles(enLaCuarta([48.6]), 2.6, 0.7),
        bajantes(enLaCuarta([55.6]), 4.5, 0.2),
      ],
    },
  ),
};

// --- La acera norte ---

const enLaPrimera = alNorte(0, 23.76);
const enElParqueadero = alNorte(0, 15.31);
const enElPorton = alNorte(0, 20.89);

const norte: Readonly<Record<string, Receta>> = {
  'conjunto-10302749': casona(
    4.4,
    { muro: 0xf1eee6, techo: 0x6f4e40, carpinteria: NEGRA },
    {
      sur: [
        canal(23.76, 4.4),
        conMarco(enLaPrimera([5, 16.5]), {
          ancho: 1.3,
          base: 0,
          alto: 2.7,
          marco: 0.14,
          piedra: 0xd9d4c8,
          hoja: MADERA,
        }),
        ...ventanasDeReja(enLaPrimera([2, 8.5, 12.5, 20.5]), 1.15, undefined, 1.05, 2),
        faroles(enLaPrimera([6.7, 18.4]), 2.6, 0.7),
      ],
      occidente: ventanasDeReja([-7, 0, 7], 1.1),
    },
  ),
  'edificio-746024529': casona(
    4.3,
    { muro: 0xf4f2ec, techo: TEJA, carpinteria: NEGRA },
    {
      sur: [
        canal(8.61, 4.3),
        conMarco([-2.2], {
          ancho: 1.2,
          base: 0,
          alto: 2.65,
          marco: 0.14,
          piedra: 0xd9d4c8,
          hoja: MADERA,
        }),
        ...ventanasDeReja([1.8], 1.2, undefined, 1.05, 2),
        faroles([-0.4], 2.6, 0.7),
      ],
    },
  ),
  'edificio-746024528': casona(
    4.3,
    { muro: BLANCO, techo: 0x73503f, carpinteria: NEGRA },
    {
      sur: [
        canal(13.76, 4.3),
        ventanas([-4.8, 1], 0, 2.7, 1.5, MADERA),
        ...ventanasDeReja([-1.9, 4.6], 1.15, undefined, 1.05, 2),
        faroles([2.8], 2.6, 0.7),
      ],
    },
  ),
  'estimada-calle-3-norte-k5-1': casona(
    4.4,
    { muro: 0xf1eee6, techo: 0x7e5a49, carpinteria: NEGRA },
    {
      sur: [
        canal(8.1, 4.4),
        ventanas([-2.4], 0, 2.65, 1.3, MADERA),
        ...ventanasDeReja([0.6, 3], 1.15, undefined, 1.05, 2),
      ],
    },
  ),
  // El parqueadero público: por el vano ancho del dintel de madera entran los carros.
  'edificio-746024523': casona(
    4.4,
    { muro: BLANCO, techo: TEJA, carpinteria: NEGRA },
    {
      sur: [
        canal(15.31, 4.4),
        {
          tipo: 'vano',
          en: enElParqueadero([9.5]),
          ancho: 3.4,
          base: 0,
          alto: 2.9,
          fondo: 1.6,
          color: 0x4a443c,
        },
        relieve(enElParqueadero([9.5]), 4, 2.9, 0.26, 0.05, MADERA),
        ...ventanasDeReja(enElParqueadero([2.5, 5.6]), 1.2, undefined, 1.05, 2.1),
        ventanas(enElParqueadero([13.3]), 0, 2.6, 1.1, MADERA),
        faroles(enElParqueadero([7.2]), 2.6, 0.7),
      ],
    },
  ),
  // La esquina de la carrera 4: un portón azul y otro de madera, en su recuadro.
  'conjunto-10302748': casona(
    4.8,
    { muro: BLANCO, techo: TEJA, carpinteria: NEGRA },
    {
      sur: [
        canal(20.89, 4.8),
        zocalo(0xd8d3c6, 0.5),
        conMarco(enElPorton([1.7]), {
          ancho: 1.9,
          base: 0,
          alto: 2.75,
          marco: 0.14,
          piedra: 0xe4e1d8,
          hoja: AZUL,
        }),
        {
          tipo: 'vano',
          en: enElPorton([10.3]),
          ancho: 2.1,
          base: 0,
          alto: 3.1,
          forma: 'rebajado',
          fondo: 0.35,
          marco: { ancho: 0.2, color: PIEDRA_CAFE },
          color: MADERA,
        },
        {
          tipo: 'relieve',
          en: enElPorton([10.3]),
          ancho: 3.3,
          base: 0,
          alto: 3.75,
          vuelo: 0.07,
          borde: 0.22,
          color: 0xe7e3d8,
        },
        ...deBarriga(enElPorton([5, 7.5, 13.4, 16.2, 19]), { madera: NEGRA }),
        faroles(enElPorton([3.4, 12, 17.6]), 2.7, 0.75),
      ],
      oriente: [canal(19.49, 4.8), ...ventanasDeReja([-6, -1.5, 3, 7.5], 1.15)],
    },
  ),
};

export const calle3Carrera5: Readonly<Record<string, Receta>> = {
  'conjunto-10302743': acueducto,
  ...surOccidente,
  ...norte,
};
