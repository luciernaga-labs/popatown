import type { Detalle } from '@popatown/core';
import { bajantes, banderas, CAUCA, COLOMBIA, faroles, matas, materas } from './adornos.ts';
import { balconEsquinero } from './balcon-esquinero.ts';
import {
  balcones,
  barandas,
  casona,
  desdeLaIzquierda,
  entre,
  franja,
  orejas,
  PIEDRA,
  parejos,
  portada,
  puertas,
  ventanas,
} from './casona.ts';
import { letreroDelBancoDeBogota } from './letreros.ts';
import type { Receta } from './receta.ts';

// Costado norte, de la ficha 07: fotos de DavidSMSilva (18-01-2022), Bernard Gagnon
// (carrera 7, 19-01-2020), kaxtillo (2015) y alejo1595 (2016).
// Los puestos salen del ritmo parejo que se ve en ellas.

const MIEL = 0xb59a7e;
const VINO = 0x5f3a38;
const HOJA = { piso: 4.6, color: MIEL } as const;

const EJES = parejos(45.1, 11);
const [PORTADA_OCCIDENTAL = 0, PORTADA_ORIENTAL = 0] = [EJES[3], EJES[7]];
const CON_VENTANA = EJES.filter((_, i) => i !== 3 && i !== 7);
/** Los puestos y la cantidad de este costado son estimados: solo se ve que la fila es larga. */
const EJES_CARRERA_7 = parejos(38.5, 8);
/** En la foto la puerta está en el extremo norte. Que ocupe el primer eje, y su medida, es estimado. */
const [PUERTA_CARRERA_7 = 0, ...VENTANAS_CARRERA_7] = EJES_CARRERA_7;

/** Zócalo alto con remate, que se corta en las portadas. Un poco más oscuro, o a la sombra no se leería. */
const ZOCALO: readonly Detalle[] = [
  { tipo: 'relieve', base: 0, alto: 1.25, vuelo: 0.1, color: 0xdedacf },
  { tipo: 'relieve', base: 1.25, alto: 0.12, vuelo: 0.17, color: 0xcdc8bc },
];

/** Postigos color miel, con la reja metida en el hueco y pegada a la hoja. */
function ventanasConRombos(en: readonly number[]): Detalle {
  return {
    tipo: 'vano',
    en,
    ancho: 1,
    base: 1.6,
    alto: 2.1,
    fondo: 0.3,
    marco: { ancho: 0.2 },
    color: MIEL,
    dentro: [{ ...barandas([0], 1, 1.6, 2.1, 0), material: 'rombos' }],
  };
}

/** Gobernación. OpenStreetMap dice 5 pisos, pero en la foto este frente tiene 2 y once ejes. */
export const gobernacion: Receta = {
  ...casona(
    9.2,
    { muro: 0xedebe4, techo: 0x7a5545 },
    {
      sur: [
        ...ZOCALO,
        ventanasConRombos(CON_VENTANA),
        orejas(CON_VENTANA, 3.7, 1, 0.2),
        // Las gradas del suelo suben 0,3 m frente a la primera portada y 0,15 m frente a la segunda.
        ...portada(PORTADA_OCCIDENTAL, 0.3),
        ...portada(PORTADA_ORIENTAL, 0.15),
        faroles(
          [PORTADA_OCCIDENTAL, PORTADA_ORIENTAL].flatMap((eje) => [eje - 2.05, eje + 2.05]),
          2.8,
          0.7,
        ),
        franja(4.2, 0.35, 0.2),
        ...balcones(EJES, { ...HOJA, ancho: 1.9, marco: 0.2 }),
        materas(EJES, 5.6, 0xa8434a),
        // Las dos salen del balcón de la portada oriental, una de cada punta.
        banderas([PORTADA_ORIENTAL - 0.8], 4.6, COLOMBIA),
        banderas([PORTADA_ORIENTAL + 0.75], 4.6, CAUCA),
        bajantes(entre(EJES, [0, 2, 4, 6, 8]), 9.2, 4.55),
      ],
      occidente: [
        ...ZOCALO,
        ventanasConRombos(VENTANAS_CARRERA_7),
        orejas(VENTANAS_CARRERA_7, 3.7, 1, 0.2),
        {
          tipo: 'vano',
          en: [PUERTA_CARRERA_7],
          ancho: 1.3,
          base: 0,
          alto: 2.7,
          fondo: 0.3,
          marco: { ancho: 0.2 },
        },
        franja(4.2, 0.35, 0.2),
        ...balcones(EJES_CARRERA_7, { ...HOJA, ancho: 1.9, mensula: false, barrotes: 6 }),
      ],
    },
  ),
  // Sin el Banco de Bogotá, que OpenStreetMap dibuja adentro. Así el frente mide 45,1 m.
  contorno: [
    [-76.6061345, 2.4423593],
    [-76.6065209, 2.4424823],
    [-76.6064156, 2.442814],
    [-76.6063943, 2.4428072],
    [-76.6061251, 2.442722],
    [-76.6060658, 2.4427032],
    [-76.6058936, 2.4426487],
    [-76.6058722, 2.4427164],
    [-76.6055962, 2.4426289],
    [-76.6056493, 2.4424615],
    [-76.6059198, 2.4425471],
    [-76.6059245, 2.4425323],
    [-76.6060599, 2.4425778],
  ],
};

const EJES_DEL_BANCO = parejos(16.7, 4);
/** Banco de Bogotá: cuatro balcones y la portada más trabajada, con remate curvo. */
export const bancoDeBogota: Receta = casona(
  8.5,
  { muro: 0xf3f2ed, techo: 0x74503f },
  {
    sur: [
      franja(),
      ...balcones(EJES_DEL_BANCO),
      bajantes(entre(EJES_DEL_BANCO, [0, 2]), 8.5),
      puertas(desdeLaIzquierda(16.7, [2.1]), 0.9),
      ...portada(0),
      {
        tipo: 'silueta',
        en: [0],
        base: 3.6,
        puntos: [
          [-1.4, 0],
          [-1.35, 0.22],
          [-1, 0.34],
          [-0.7, 0.22],
          [-0.5, 0.42],
          [0, 0.62],
          [0.5, 0.42],
          [0.7, 0.22],
          [1, 0.34],
          [1.35, 0.22],
          [1.4, 0],
        ],
        vuelo: 0.25,
        fondo: 0,
        color: PIEDRA,
      },
      faroles(desdeLaIzquierda(16.7, [3.2]), 2.7),
      faroles([-2, 2], 2.7, 0.75),
      letreroDelBancoDeBogota(-3.6),
      // Tablero oscuro sobre el muro.
      {
        tipo: 'relieve',
        en: desdeLaIzquierda(16.7, [11.4]),
        ancho: 1,
        base: 0.7,
        alto: 2,
        vuelo: 0.06,
        color: 0x3a3a3a,
      },
      ventanas(desdeLaIzquierda(16.7, [14.6]), 0.5, 2.1),
    ],
  },
);

const EJES_DE_LA_SECRETARIA = parejos(31.3, 8);
const conMata = (indices: readonly number[]) =>
  EJES_DE_LA_SECRETARIA.filter((_, i) => indices.includes(i)).map((eje) => eje - 0.5);
/** La más sobria: ventanas altas sin marco, sin portada y sin zócalo. El octavo eje es estimado. */
export const secretaria: Receta = casona(
  8.5,
  { muro: 0xeeece6, techo: 0x6f4c3e, carpinteria: 0x17171a },
  {
    sur: [
      franja(4.05, 0.16, 0.06),
      ...balcones(EJES_DE_LA_SECRETARIA, { ancho: 1.9, marco: 0.14 }),
      ventanas(EJES_DE_LA_SECRETARIA.slice(0, 7), 0.35, 2.3, 1.1),
      ventanas(EJES_DE_LA_SECRETARIA.slice(7), 0.6, 1.6, 0.9),
      faroles([(EJES_DE_LA_SECRETARIA[2] ?? 0) + 1], 2.8),
      matas(conMata([0, 2, 3, 5, 6]), 5.4, { ancho: 0.7, caida: 0.18 }),
      bajantes(entre(EJES_DE_LA_SECRETARIA, [0, 2, 4, 6]), 8.5, 4.21),
    ],
  },
);

/** Losas de los balcones de los pisos 2 y 3, medidas a ojo contra la casa de enfrente. */
const PISOS_NOROCCIDENTAL = [4.3, 7.7] as const;
const alSur = parejos(14.8, 4);
const alOriente = (puestos: readonly number[]) => desdeLaIzquierda(13.1, puestos);
/**
 * El edificio alto de la esquina: cuatro pisos, vino tinto y balcones que doblan. Lo que se ve son la
 * esquina, los balcones y el portal; la cantidad de ejes y la altura son estimadas.
 */
export const esquinaNoroccidental: Receta = casona(
  14,
  { muro: 0xf6f5f2, techo: 0x8a5a45, carpinteria: VINO },
  {
    sur: [
      franja(11.1, 0.18, 0.08),
      ...PISOS_NOROCCIDENTAL.map((piso) => ventanas(alSur, piso, 2.4, 1.1)),
      ventanas(alSur, 12, 1.1, 1),
      puertas(alSur.slice(0, 3), 1.6),
      ...PISOS_NOROCCIDENTAL.map((piso) =>
        balconEsquinero({
          en: 7.38,
          piso,
          frente: 3.4,
          lado: 4.6,
          vuelo: 0.9,
          losa: 0xf6f5f2,
          baranda: { color: 0x1e1c1c, grosor: 0.04, cada: 0.3 },
        }),
      ),
    ],
    oriente: [
      franja(11.1, 0.18, 0.08),
      ...PISOS_NOROCCIDENTAL.map((piso) => ventanas(alOriente([2.5, 6.6, 10.7]), piso, 2.4, 1.1)),
      ventanas(alOriente([2.5, 6.6, 10.7]), 12, 1.1, 1),
      {
        tipo: 'vano',
        en: alOriente([1.95]),
        ancho: 1.6,
        base: 0,
        alto: 3.2,
        forma: 'arco',
        fondo: 0.4,
        marco: { ancho: 0.5, color: 0x8a857c },
      },
      puertas(alOriente([6.6, 10.7]), 1.6),
    ],
  },
);
