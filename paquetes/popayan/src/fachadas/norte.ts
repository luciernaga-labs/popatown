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

// Costado norte, de la ficha 07: fotos de DavidSMSilva (18-01-2022), Alejandro (tres del 29-12-2026), Bernard Gagnon
// (carrera 7, 19-01-2020), kaxtillo (2015) y alejo1595 (2016).
// Los puestos salen del ritmo parejo que se ve en ellas.

const MIEL = 0xad8f6a;
/** Las bajas están a oscuras detrás de la reja. */
const POSTIGO = 0x3d2a20;
const VINO = 0x5f3a38;
const HOJA = { piso: 4.6, color: MIEL } as const;

const EJES = parejos(45.1, 11);
const [PORTADA_OCCIDENTAL = 0, PORTADA_ORIENTAL = 0] = [EJES[3], EJES[7]];
const CON_VENTANA = EJES.filter((_, i) => i !== 3 && i !== 7);
/** Los ocho ejes se cuentan en la foto de la esquina. */
const EJES_CARRERA_7 = parejos(38.5, 8);
/**
 * La puerta está en el extremo norte, bajo la última ventana: la calle baja y el zócalo crece. Aquí el suelo
 * es plano y no caben las dos, así que la puerta ocupa el puesto de la ventana.
 */
const [PUERTA_CARRERA_7 = 0, ...VENTANAS_CARRERA_7] = EJES_CARRERA_7;

/** Zócalo alto con remate, que se corta en las portadas. Apenas más oscuro, o a la sombra no se leería. */
const ZOCALO: readonly Detalle[] = [
  { tipo: 'relieve', base: 0, alto: 1.25, vuelo: 0.1, color: 0xe7e4db },
  { tipo: 'relieve', base: 1.25, alto: 0.12, vuelo: 0.17, color: 0xdcd8cd },
];

/** Postigos oscuros, con la reja metida en el hueco y pegada a la hoja. */
function ventanasConRombos(en: readonly number[]): Detalle {
  return {
    tipo: 'vano',
    en,
    ancho: 1,
    base: 1.6,
    alto: 2.1,
    fondo: 0.3,
    marco: { ancho: 0.2 },
    color: POSTIGO,
    dentro: [{ ...barandas([0], 1, 1.6, 2.1, 0), material: 'rombos' }],
  };
}

/** Más delgada y menos salida que las ménsulas, para que se quiebre debajo de cada balcón. */
const CORNISA = franja(4.24, 0.31, 0.12);

/** Medida en la foto de Alejandro (29-12-2026) contra la franja, con ±0,2 m. */
const PORTADA = { alto: 2.5, dintel: 0.7, piedra: 0x8a7d72, hoja: 0x553a2f } as const;

/** El pie de las pilastras, más salido, y la moldura donde arranca el dintel. */
const pedestales = (en: number, piso: number): readonly Detalle[] => [
  {
    tipo: 'relieve',
    en: [en - 1.21, en + 1.21],
    ancho: 0.68,
    base: 0,
    alto: piso + 0.95,
    vuelo: 0.25,
    color: PORTADA.piedra,
  },
  {
    tipo: 'relieve',
    en: [en],
    ancho: 3.15,
    base: piso + PORTADA.alto + 0.1,
    alto: 0.12,
    vuelo: 0.28,
    color: PORTADA.piedra,
  },
];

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
        ...portada(PORTADA_OCCIDENTAL, { ...PORTADA, piso: 0.3 }),
        ...pedestales(PORTADA_OCCIDENTAL, 0.3),
        ...portada(PORTADA_ORIENTAL, { ...PORTADA, piso: 0.15 }),
        ...pedestales(PORTADA_ORIENTAL, 0.15),
        faroles(
          [PORTADA_OCCIDENTAL, PORTADA_ORIENTAL].flatMap((eje) => [eje - 2.05, eje + 2.05]),
          2.8,
          0.7,
        ),
        CORNISA,
        ...balcones(EJES, { ...HOJA, ancho: 1.9, marco: 0.2 }),
        // Solo se ven hacia el oriente.
        materas(EJES.slice(8), 5.6, 0xa8434a),
        // Las dos salen del balcón de la portada oriental, una de cada punta.
        banderas([PORTADA_ORIENTAL - 0.8], 4.6, COLOMBIA),
        banderas([PORTADA_ORIENTAL + 0.75], 4.6, CAUCA),
        // Pegadas al balcón de su izquierda. La primera y la última son estimadas.
        bajantes(
          [0, 2, 3, 6, 8].map((i) => (EJES[i] ?? 0) + 1.08),
          9.2,
          4.55,
          0x4f3a31,
        ),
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
        CORNISA,
        ...balcones(EJES_CARRERA_7, { ...HOJA, ancho: 1.9, barrotes: 6 }),
        bajantes(entre(EJES_CARRERA_7, [1, 3, 5, 6]), 9.2, 4.55, 0x4f3a31),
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
/** La más sobria: ventanas altas sin marco, sin portada y sin zócalo. */
export const secretaria: Receta = casona(
  8.5,
  { muro: 0xeeece6, techo: 0x6f4c3e, carpinteria: 0x17171a },
  {
    sur: [
      franja(4.05, 0.16, 0.06),
      ...balcones(EJES_DE_LA_SECRETARIA, { ancho: 1.9, marco: 0.14 }),
      ventanas(EJES_DE_LA_SECRETARIA.slice(0, 7), 0.35, 2.3, 1.1),
      ventanas(EJES_DE_LA_SECRETARIA.slice(7), 0.6, 1.6, 0.9),
      faroles(
        [2, 7].map((i) => (EJES_DE_LA_SECRETARIA[i] ?? 0) + 1),
        2.8,
      ),
      matas(conMata([0, 2, 3, 5, 6]), 5.4, { ancho: 0.7, caida: 0.18 }),
      bajantes(entre(EJES_DE_LA_SECRETARIA, [0, 2, 4, 6]), 8.5, 4.21),
    ],
  },
);

/** Losas de los balcones de los pisos 2 y 3, medidas a ojo contra la casa de enfrente. */
const PISOS_NOROCCIDENTAL = [4.3, 7.7] as const;
const alSur = parejos(14.8, 4);
const alOriente = (puestos: readonly number[]) => desdeLaIzquierda(13.1, puestos);

/** Moldura corta y suelta, un poco arriba de cada puerta de balcón. */
const cornisas = (en: readonly number[], piso: number): Detalle => ({
  tipo: 'relieve',
  en,
  ancho: 1.4,
  base: piso + 2.6,
  alto: 0.16,
  vuelo: 0.12,
});

/** Las pilastras y el friso que encierran el arco; el primer balcón se apoya encima. Medidas estimadas. */
const portal = (en: number): readonly Detalle[] => [
  // La piedra que queda entre el arco y las pilastras.
  ...([-1, 1] as const).map(
    (lado): Detalle => ({
      tipo: 'silueta',
      en: [en],
      base: 1.9,
      puntos: [
        [lado * 1.25, 0],
        [lado * 1.25, 1.4],
        [0, 1.4],
      ],
      vuelo: 0.09,
      fondo: 0,
      color: PORTADA.piedra,
    }),
  ),
  {
    tipo: 'relieve',
    en: [en - 1.45, en + 1.45],
    ancho: 0.5,
    base: 0,
    alto: 3.3,
    vuelo: 0.25,
    color: PORTADA.piedra,
  },
  {
    tipo: 'relieve',
    en: [en],
    ancho: 3.4,
    base: 3.3,
    alto: 0.6,
    vuelo: 0.3,
    color: PORTADA.piedra,
  },
];
/**
 * El edificio alto de la esquina: cuatro pisos, vino tinto y balcones que doblan. Lo que se ve son la
 * esquina, los balcones y el portal; la cantidad de ejes y la altura son estimadas. El cuarto piso se
 * reconoce por una ventana sobre la moldura del tercero, en la foto de la esquina (29-12-2026).
 */
export const esquinaNoroccidental: Receta = casona(
  14,
  { muro: 0xf6f5f2, techo: 0x8a5a45, carpinteria: VINO },
  {
    sur: [
      franja(11.1, 0.18, 0.08),
      ...PISOS_NOROCCIDENTAL.map((piso) => ventanas(alSur, piso, 2.4, 1.1)),
      ...PISOS_NOROCCIDENTAL.map((piso) => cornisas(alSur, piso)),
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
          grueso: 0.4,
          baranda: { color: 0x1e1c1c, grosor: 0.04, cada: 0.6 },
          // En la foto las equis miden unos 0,15 m y los barrotes van más juntos: así cabe en su tope.
          equis: 0.4,
        }),
      ),
    ],
    oriente: [
      franja(11.1, 0.18, 0.08),
      ...PISOS_NOROCCIDENTAL.map((piso) => ventanas(alOriente([2.5, 6.6, 10.7]), piso, 2.4, 1.1)),
      ...PISOS_NOROCCIDENTAL.map((piso) => cornisas(alOriente([2.5, 6.6, 10.7]), piso)),
      ventanas(alOriente([2.5, 6.6, 10.7]), 12, 1.1, 1),
      {
        tipo: 'vano',
        en: alOriente([1.95]),
        ancho: 1.6,
        base: 0,
        alto: 2.85,
        forma: 'arco',
        fondo: 0.4,
        marco: { ancho: 0.45, color: PORTADA.piedra },
      },
      ...portal(alOriente([1.95])[0] ?? 0),
      faroles(alOriente([4.2]), 2.6, 0.7),
      puertas(alOriente([6.6, 10.7]), 1.6),
    ],
  },
);
