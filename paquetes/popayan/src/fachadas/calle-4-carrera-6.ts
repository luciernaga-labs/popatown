import type { Acabado, Detalle } from '@popatown/core';
import { bajantes, faroles, matas, materas } from './adornos.ts';
import { alcaldia, LARGO_NORTE } from './alcaldia.ts';
import { balconEsquinero } from './balcon-esquinero.ts';
import {
  canal,
  HIERRO,
  MADERA,
  PIEDRA_CAFE,
  pinaculos,
  portadaDeArco,
  relieve,
  sobreLaCalle,
} from './calle-4.ts';
import {
  balcones,
  barandas,
  casona,
  desdeLaIzquierda,
  franja,
  orejas,
  parejos,
  portada,
  puertas,
  rejas,
  ventanas,
} from './casona.ts';
import type { Receta } from './receta.ts';

// Calle 4, de la carrera 6 a la 5, costado norte. Son cuatro casas. Los puestos salen de una serie de fotos
// de Mapillary de augusto_ibarra (06-08-2016) y de una de kaxtillo (08-08-2015), ajustadas al largo de
// OpenStreetMap: ±1 m. Alturas, vuelos y fondos son estimados. El frente de la Alcaldía va en `alcaldia.ts`.
// Los faroles van apagados: casi todos quedan fuera del mapa de luz.
// Los contornos no se corrigen aquí: `abrirCalles` los recorta al ancho de la calle.

type Recetas = Readonly<Record<string, Receta>>;

const MURO = 0xf5f3ee;
const FLORES = 0xc23a34;
const LADRILLO = 0x9a7a5c;
const CANAL_ROJO = 0x5a2522;

// --- Hotel La Casona del Virrey, en la esquina de la carrera 6 ---

const enElVirrey = (puestos: readonly number[]) => desdeLaIzquierda(26.1, puestos);
const EJES_DEL_VIRREY = enElVirrey([2.8, 9.1, 13.6, 18.3, 21.6, 24.8]);
const ALTO_DEL_VIRREY = 8.5;

const hotelDelVirrey: Receta = casona(
  ALTO_DEL_VIRREY,
  { muro: MURO, techo: 0x7a5545, hierro: HIERRO },
  {
    sur: [
      canal(26.1, ALTO_DEL_VIRREY),
      ...balcones(EJES_DEL_VIRREY, { ancho: 1.5, barrotes: 8 }),
      bajantes(enElVirrey([5.7, 11.8, 20.2]), ALTO_DEL_VIRREY, 2.9),
      puertas(enElVirrey([2.2, 5.4]), 1.2, MADERA),
      // Locales con dintel de madera.
      ventanas(enElVirrey([8, 11, 17.2, 19.7, 22]), 0, 2.4, 1.3, MADERA),
      relieve(enElVirrey([8, 11, 17.2, 19.7, 22]), 1.7, 2.4, 0.3, 0.06, 0x6b4530),
      ventanas(enElVirrey([24.7]), 0.1, 2.7, 1.9, 0x3d3a38),
      // La puerta del hotel.
      ...portada(enElVirrey([14.1])[0] ?? 0, { alto: 2.75, dintel: 0.3, piedra: 0x5c4a40 }),
      faroles(enElVirrey([12.3, 0.5]), 2.6),
    ],
    // Los seis balcones de la carrera 6 se cuentan en las fotos de alejo1595 (08-08-2016). Las puertas son estimadas.
    occidente: [
      ...balcones(desdeLaIzquierda(21.6, [1.3, 5.2, 8.5, 11.7, 15.9, 19.2]), {
        ancho: 1.5,
        barrotes: 7,
      }),
      puertas(parejos(21.6, 5), 1.2, MADERA),
      bajantes([-7.4, 3.2], ALTO_DEL_VIRREY, 2.9),
    ],
  },
);

// --- La del antiguo banco: dos ventanas, tres balcones y portada de piedra al oriente ---

const enElBanco = (puestos: readonly number[]) => desdeLaIzquierda(18.8, puestos);
const ALTO_DEL_BANCO = 8.8;
const VANOS_CON_CORNISA = enElBanco([3.4, 6.4, 9.4, 12.2]);

/** Moldura blanca de dos escalones encima de un vano. */
const cornisas = (en: readonly number[], ancho: number, base: number): readonly Detalle[] => [
  relieve(en, ancho, base, 0.16, 0.1),
  relieve(en, ancho + 0.3, base + 0.16, 0.12, 0.2),
];

const casaDelBanco: Receta = casona(
  ALTO_DEL_BANCO,
  { muro: 0xf1efe9, techo: 0x74503f, hierro: HIERRO },
  {
    sur: [
      canal(18.75, ALTO_DEL_BANCO),
      ventanas(enElBanco([3.8, 6.4]), 4.5, 2.5, 1.1),
      ...balcones(enElBanco([9.5, 12.5, 16]), { ancho: 1.6, mensula: false, barrotes: 8 }),
      matas(enElBanco([9.5, 12.5, 16]), 5.4, { ancho: 1, caida: 0.4, flores: FLORES }),
      ...cornisas(enElBanco([3.8, 6.4, 9.5, 12.5, 16]), 1.4, 7.05),
      puertas(VANOS_CON_CORNISA.slice(0, 1)),
      ventanas(VANOS_CON_CORNISA.slice(1), 0.7, 2, 1.3),
      rejas(VANOS_CON_CORNISA.slice(1), 0.7, 2, 1.3),
      ...cornisas(VANOS_CON_CORNISA, 1.7, 2.85),
      ...portada(enElBanco([16])[0] ?? 0, { alto: 3, dintel: 0.45, piedra: PIEDRA_CAFE }),
      faroles(enElBanco([1.1, 13.7]), 2.7, 0.7),
      bajantes(enElBanco([0.2]), ALTO_DEL_BANCO, 3.4),
    ],
  },
);

// --- La de la portada barroca ---

const enLaBarroca = (puestos: readonly number[]) => desdeLaIzquierda(18.5, puestos);
const ALTO_DE_LA_BARROCA = 9;
const [PORTADA_BARROCA = 0, BALCON_CORRIDO = 0, PUERTA_ANGOSTA = 0] = enLaBarroca([15.6, 8, 2.2]);
const VANO_ANCHO = { ancho: 4.2, alto: 2.75 } as const;

const casaDeLaPortada: Receta = casona(
  ALTO_DE_LA_BARROCA,
  // Las losas de sus balcones son de madera oscura.
  { muro: MURO, techo: 0x7a5545, hierro: HIERRO, piedra: 0x3a2f2a },
  {
    sur: [
      canal(18.5, ALTO_DE_LA_BARROCA),
      ...portadaDeArco(PORTADA_BARROCA, { ancho: 1.9, alto: 3.2 }),
      // Los dados claros de las enjutas y los pináculos, que pasan el piso del balcón.
      relieve(
        [-0.75, 0.75].map((x) => PORTADA_BARROCA + x),
        0.18,
        3.02,
        0.18,
        0.1,
        0xc9bba4,
      ),
      pinaculos(
        [-1.5, 1.5].map((x) => PORTADA_BARROCA + x),
        3.99,
      ),
      ...balcones([PORTADA_BARROCA], { piso: 4.55, ancho: 1.7, mensula: false, barrotes: 7 }),
      // Balcón corrido de óvalos, con tres puertas. En la foto se ve al menos una: las otras son estimadas.
      ventanas(
        [-2, 0, 2].map((x) => BALCON_CORRIDO + x),
        4.4,
        2.4,
        1.05,
      ),
      { ...barandas([BALCON_CORRIDO], 6, 4.4, 1.05, 0.75), material: 'ovalos', cantidad: 12 },
      orejas([-2, 0, 2].map((x) => BALCON_CORRIDO + x).concat(PORTADA_BARROCA), 6.95, 1.05, 0.15),
      ...balcones([PUERTA_ANGOSTA], { ancho: 1.3, mensula: false, barrotes: 6 }),
      matas([PUERTA_ANGOSTA], 5.4, { ancho: 1.1, caida: 0.5, flores: FLORES }),
      // Vano ancho de piedra con dos columnas blancas, y las materas de barro encima.
      {
        tipo: 'vano',
        en: [BALCON_CORRIDO],
        ...VANO_ANCHO,
        base: 0,
        fondo: 0.6,
        marco: { ancho: 0.28, color: 0x5d5048 },
      },
      {
        tipo: 'adorno',
        en: [-0.75, 0.75].map((x) => BALCON_CORRIDO + x),
        base: 0,
        separacion: -0.2,
        piezas: [
          {
            forma: 'caja',
            centro: [0, VANO_ANCHO.alto / 2, 0],
            medidas: [0.34, VANO_ANCHO.alto, 0.34],
            color: MURO,
          },
        ],
      },
      materasDeBarro(BALCON_CORRIDO),
      {
        tipo: 'vano',
        en: [PUERTA_ANGOSTA],
        ancho: 1.05,
        base: 0,
        alto: 2.6,
        fondo: 0.3,
        marco: { ancho: 0.25, color: PIEDRA_CAFE },
      },
      bajantes(enLaBarroca([4.1, 13]), ALTO_DE_LA_BARROCA, 3.4),
    ],
  },
);

/** Una fila de materas pequeñas sobre el dintel. En la foto se cuentan ocho. */
function materasDeBarro(centro: number): Detalle {
  return {
    tipo: 'adorno',
    en: Array.from({ length: 8 }, (_, i) => centro + (i - 3.5) * 0.52),
    base: 3.2,
    separacion: 0.14,
    piezas: [
      {
        forma: 'torno',
        pie: [0, 0, 0],
        perfil: [
          [0.07, 0],
          [0.14, 0.22],
        ],
        lados: 4,
        color: 0x8f5a42,
      },
    ],
  };
}

// --- La esquina de la carrera 5: dinteles de ladrillo y balcón que da la vuelta ---

const LARGO_DE_LA_ESQUINA = 29.87;
const enLaEsquina = (puestos: readonly number[]) => desdeLaIzquierda(LARGO_DE_LA_ESQUINA, puestos);
const ALTO_DE_LA_ESQUINA = 8.6;
const EJES_DE_LADRILLO = enLaEsquina([2.4, 6, 9.6, 13.2, 21.2]);
const EJES_DEL_ESQUINERO = enLaEsquina([25.4, 28.2]);
const [PORTADA_DE_ESQUINA = 0] = enLaEsquina([17.2]);

const casaDeLadrillo: Receta = casona(
  ALTO_DE_LA_ESQUINA,
  { muro: MURO, techo: 0x7a5545, hierro: HIERRO },
  {
    sur: [
      canal(LARGO_DE_LA_ESQUINA + 1.8, ALTO_DE_LA_ESQUINA, CANAL_ROJO),
      ...balcones(EJES_DE_LADRILLO, { ancho: 1.6, mensula: false, barrotes: 7 }),
      relieve(EJES_DE_LADRILLO, 1.5, 4.02, 0.2, 0.4, LADRILLO),
      relieve(EJES_DE_LADRILLO, 1.2, 3.84, 0.18, 0.22, LADRILLO),
      ...portadaDeArco(PORTADA_DE_ESQUINA),
      ...balcones([PORTADA_DE_ESQUINA], { ancho: 2.4, mensula: false, barrotes: 9 }),
      ventanas(EJES_DEL_ESQUINERO, 4.4, 2.4, 1.05),
      relieve(
        [...EJES_DE_LADRILLO, PORTADA_DE_ESQUINA, ...EJES_DEL_ESQUINERO],
        1.6,
        7,
        0.45,
        0.12,
        LADRILLO,
      ),
      balconEsquinero({
        en: LARGO_DE_LA_ESQUINA / 2,
        piso: 4.4,
        frente: 5.6,
        lado: 4.6,
        vuelo: 0.9,
        losa: MURO,
        grueso: 0.35,
        baranda: { color: HIERRO, grosor: 0.035, cada: 0.42 },
      }),
      materas(enLaEsquina([24, 26.8]), 5.45, FLORES),
      puertas(enLaEsquina([2.4, 6, 9.6, 13.2, 22.6, 26.9])),
      ventanas(enLaEsquina([20.4]), 0, 2.6, 1),
      ventanas(enLaEsquina([24.8]), 0.7, 2),
      faroles(enLaEsquina([19.4]), 2.6),
      bajantes(enLaEsquina([4.2, 11.4, 23.3]), ALTO_DE_LA_ESQUINA, 3.4, CANAL_ROJO),
    ],
    // De la carrera 5 se ve la punta del balcón y una puerta. Lo demás es estimado.
    oriente: [
      ventanas([-12.5], 4.4, 2.4, 1.05, 0xd8d4cb),
      ...balcones(desdeLaIzquierda(28.7, [8.4, 13.2, 18, 22.8, 26.6]), {
        ancho: 1.6,
        barrotes: 7,
      }),
      puertas(desdeLaIzquierda(28.7, [3.4, 8.4, 18, 26.6])),
      ventanas(desdeLaIzquierda(28.7, [13.2, 22.8]), 0.7, 2),
    ],
  },
);

// --- La casa larga que sigue a la Alcaldía, hasta la carrera 5 ---

const LARGO_DE_LA_CASA = 61;
const enLaCasa = (puestos: readonly number[]) => desdeLaIzquierda(LARGO_DE_LA_CASA, puestos);
/** Desde la carrera 5. En el metro 36 la franja baja un escalón: puede que ahí empiece otra casa. */
const ESCALON = 36;
const ALTAS = enLaCasa([2.6, 7, 11.4, 15.8, 20.2, 24.6, 29, 33.4]);
const ALTAS_DEL_FONDO = enLaCasa([38.3, 42.4, 46.5, 50.6, 54.7, 58.8]);
const REJA_BAJA = { base: 0.95, alto: 2.05, ancho: 1.2 } as const;
const ALTO_DE_LA_CASA = 8.4;

/** Ventana de reja con marco blanco ancho y repisa. */
const deReja = (en: readonly number[]): readonly Detalle[] => [
  { tipo: 'vano', en, ...REJA_BAJA, fondo: 0.25, marco: { ancho: 0.25, color: MURO } },
  rejas(en, REJA_BAJA.base, REJA_BAJA.alto, REJA_BAJA.ancho),
  relieve(en, 2, 0.6, 0.1, 0.14),
];

const casaDeLaCarrera5: Acabado = {
  techo: 'teja',
  colores: {
    muro: 0xf6f5f1,
    piedra: MURO,
    techo: 0x7a5545,
    carpinteria: 0x2b211c,
    hierro: 0x1e1c1c,
  },
  frentes: [
    {
      mira: 'norte',
      pisos: [],
      detalles: [
        relieve(enLaCasa([ESCALON / 2]), ESCALON, 3.85, 0.45, 0.16),
        relieve(
          enLaCasa([(ESCALON + LARGO_DE_LA_CASA) / 2]),
          LARGO_DE_LA_CASA - ESCALON,
          3.65,
          0.45,
          0.16,
        ),
        canal(LARGO_DE_LA_CASA, ALTO_DE_LA_CASA),
        ventanas(ALTAS, 4.5, 2.5, 1.05),
        barandas(ALTAS, 1.05, 4.5, 0.9, 0),
        materas(ALTAS, 4.65, 0xc23a34),
        ventanas(ALTAS_DEL_FONDO, 4.3, 2.5, 1.05),
        { ...barandas(ALTAS_DEL_FONDO, 1.3, 4.3, 0.9, 0.3), cantidad: 6 },
        ...deReja(ALTAS.slice(0, 6)),
        // Dos puertas seguidas, con cornisa y un farol en medio.
        puertas(enLaCasa([28.4, 31.6])),
        relieve(enLaCasa([28.4, 31.6]), 1.7, 2.8, 0.14, 0.14),
        faroles(enLaCasa([9.2, 30, 47]), 2.75),
        ventanas(ALTAS_DEL_FONDO.slice(0, 5), 0.8, 1.9, 0.95),
        puertas(ALTAS_DEL_FONDO.slice(5)),
        bajantes(enLaCasa([13.6, 35.8]), ALTO_DE_LA_CASA, 4.3),
      ],
    },
    // La carrera 5 no se ve en las fotos: sigue el mismo ritmo. Estimado.
    {
      mira: 'oriente',
      pisos: [],
      detalles: [
        franja(3.85, 0.45, 0.16),
        ventanas(parejos(47.28, 11), 4.5, 2.5, 1.05),
        ventanas(parejos(47.28, 11), REJA_BAJA.base, REJA_BAJA.alto),
      ],
    },
  ],
};

const casasDelNorte: Recetas = {
  'conjunto-9900467': hotelDelVirrey,
  'conjunto-9900466': casaDelBanco,
  'conjunto-9900465': casaDeLaPortada,
  'conjunto-9900464': casaDeLadrillo,
};

/** Metros de la calle hacia adentro. Es estimado: así quedan libres los patios de la manzana. */
const FONDO_DE_LA_ALCALDIA = 8.7;
/** Lo que mide de ancho el lado del parque. */
const ANCHO_DEL_FRENTE = 10.5;
const NOROCCIDENTE = [-76.6056909, 2.4421445] as const;
const enCalle4 = sobreLaCalle(NOROCCIDENTE, [-76.6048823, 2.4418639]);

/**
 * La Alcaldía y la casa larga comparten contorno. La casa es la base, que es la que puede tener patios, y
 * la Alcaldía, un cuerpo en escuadra.
 */
export function conCalle4Carrera6(recetas: Recetas): Recetas {
  const { contorno, altura = 0, fachada } = recetas['conjunto-7969079'] ?? alcaldia;
  return {
    ...recetas,
    ...casasDelNorte,
    'conjunto-7969079': {
      ...(contorno && { contorno }),
      altura: ALTO_DE_LA_CASA,
      fachada: {
        ...casaDeLaCarrera5,
        ...(fachada.desgaste !== undefined && { desgaste: fachada.desgaste }),
        cuerpos: [
          {
            ...fachada,
            altura,
            contorno: [
              NOROCCIDENTE,
              enCalle4(LARGO_NORTE, 0),
              enCalle4(LARGO_NORTE, FONDO_DE_LA_ALCALDIA),
              enCalle4(ANCHO_DEL_FRENTE, FONDO_DE_LA_ALCALDIA),
              // Sobre el muro de atrás del contorno, desde aquí hasta el parque.
              [-76.6056864, 2.4417993],
              [-76.6057411, 2.4418175],
              [-76.6057728, 2.441828],
              [-76.6057936, 2.4418364],
            ],
          },
        ],
      },
    },
  };
}
