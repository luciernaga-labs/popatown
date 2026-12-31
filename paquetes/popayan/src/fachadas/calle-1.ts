import type { Cuerpo, Detalle, Fachada, Pieza, Rumbo } from '@popatown/core';
import { alSur, barandas, desdeLaIzquierda, rejas, ventanas } from './casona.ts';
import { HIERRO, TEJA } from './colores.ts';
import { enElMapa } from './lotes-del-molino.ts';
import { asomar, conMarco, LADRILLO, MADERA, plano, relieve, tabla } from './piezas.ts';
import type { Receta } from './receta.ts';

// Calle 1, acera sur, de la carrera 11 a la 9. Entre la 11 y la 10 se miró una serie de Mapillary de kaxtillo
// (1-12-2016), y entre la 10 y la 9, una a pie de alejo1595 (2016). Vistos: cuántos pisos tiene cada casa, sus colores,
// el orden de los vanos y los techos. Los puestos son estimados sobre la perspectiva y los linderos del mapa (±1,5 m) y
// las alturas también (±0,5 m). Son talleres y almacenes: los avisos de esas fotos no van.
// Todo se cuenta en metros desde la punta occidental de cada frente, que a quien mira le queda a la derecha.

const CREMA = 0xe9dfc4;
const BLANCO = 0xefede6;
const CEMENTO = 0xa5a29c;
const VIDRIO = 0x3f474d;
const CORTINA = 0x8c8f90;
const OSCURO = 0x2c2826;
const OCRE = 0xc58f3a;
const LATA = 0xb4b1a8;

/** Un local con la cortina metálica arriba o con el fondo a oscuras. */
const local = (en: readonly number[], ancho: number, alto = 2.6, color = OSCURO): Detalle => ({
  tipo: 'vano',
  en,
  ancho,
  base: 0,
  alto,
  fondo: 0.35,
  color,
});
/** Ventana metálica de varias hojas, sin hundir. */
const deHojas = (
  en: readonly number[],
  base: number,
  ancho: number,
  alto: number,
  hojas: number,
): readonly Detalle[] => [
  plano(en, base, 0.05, tabla(ancho, alto), VIDRIO),
  ...Array.from({ length: hojas - 1 }, (_, i) =>
    plano(en, base, 0.08, tabla(0.07, alto, (-0.5 + (i + 1) / hojas) * ancho), OSCURO),
  ),
];
/** Alero de lata sobre la puerta de los locales. */
const alero = (en: readonly number[], ancho: number, base = 2.85, vuelo = 1.3, color = LATA) =>
  relieve(en, ancho, base, 0.1, vuelo, color);

interface Casa {
  readonly altura: number;
  readonly muro: number;
  readonly techo?: Fachada['techo'];
  readonly tejado?: number;
  readonly ciegos?: readonly Rumbo[];
  readonly norte: readonly Detalle[];
  readonly oriente?: readonly Detalle[];
  readonly cuerpos?: readonly Cuerpo[];
}
const casa = ({
  altura,
  muro,
  techo = 'teja',
  tejado = techo === 'teja' ? TEJA : CEMENTO,
  ciegos = [],
  norte,
  oriente,
  cuerpos,
}: Casa): Receta => ({
  altura,
  fachada: {
    techo,
    colores: { muro, techo: tejado, carpinteria: OSCURO, hierro: HIERRO },
    ciegos,
    ...(cuerpos && { cuerpos }),
    frentes: [
      { mira: 'norte', pisos: [], detalles: norte },
      ...(oriente ? [{ mira: 'oriente' as const, pisos: [], detalles: oriente }] : []),
    ],
  },
});

// --- De la carrera 11 a la 10 ---

const enLaOcre = alSur(0, 7.73);
/** En las fotos solo asoma una orilla: el color y los dos pisos son vistos; los vanos, estimados. */
const ocre = casa({
  altura: 6.2,
  muro: 0xb58d3f,
  norte: [
    local(enLaOcre([2.2, 5.6]), 2.4, 2.6, CORTINA),
    ventanas(enLaOcre([2.2, 5.6]), 3.9, 1.3, 1.4),
  ],
});

const enLaDelBalcon = alSur(0, 10.72);
const delBalconDeMadera = casa({
  altura: 6.3,
  muro: 0x8d7f6c,
  norte: [
    local(enLaDelBalcon([2, 5.3, 8.6]), 2.6),
    // El segundo piso es una galería hundida.
    {
      tipo: 'vano',
      en: [0],
      ancho: 9.6,
      base: 3.4,
      alto: 2.3,
      fondo: 1.1,
      color: 0x6a5a4a,
      dentro: [plano(desdeLaIzquierda(9.6, [1.6, 4.8, 8]), 0, 0.05, tabla(1.1, 2.1), MADERA)],
    },
    { ...barandas([0], 9.6, 3.4, 0.95, 0), cantidad: 20 },
    alero([0], 10.2, 2.9, 1),
  ],
});

const enLaBlanca = alSur(0, 7.04);
const blancaDeDosPisos = casa({
  altura: 6.7,
  muro: BLANCO,
  techo: 'plano',
  norte: [
    local(enLaBlanca([2, 5.1]), 2.6, 2.7),
    ...deHojas(enLaBlanca([2.3]), 4, 1.9, 1.4, 3),
    ...deHojas(enLaBlanca([5.6]), 4.4, 0.7, 0.9, 1),
    relieve([0], 6.9, 6.35, 0.18, 0.2, BLANCO),
  ],
});

/** Donde la casa del balcón le da paso a la alta, que le recorta el frente. */
const DONDE_ES_ALTA = 6.95;
const enLaCrema = alSur(0, DONDE_ES_ALTA);
const enLaAlta = alSur(DONDE_ES_ALTA, 11.32);
const alta: Cuerpo = {
  contorno: asomar(
    enElMapa([
      [-245.72, -473.34],
      [-241.4, -473],
      [-242.4, -458.9],
      [-246.7, -459.2],
    ]),
  ),
  altura: 9.4,
  techo: 'plano',
  // Por el costado del occidente se ve el ladrillo.
  colores: { muro: LADRILLO, techo: 0x6c6259 },
  frentes: [
    {
      mira: 'norte',
      pisos: [],
      detalles: [
        relieve([0], 4.3, 0, 9.3, 0.06, BLANCO),
        plano(enLaAlta([9.2]), 0, 0.1, tabla(2.6, 2.6), CORTINA),
        ...[3.7, 6.7].flatMap((base) =>
          enLaAlta([8.3, 10.1]).map((eje) => plano([eje], base, 0.1, tabla(0.95, 1.7), VIDRIO)),
        ),
        relieve([0], 4.3, 5.95, 0.35, 0.6, 0x3f5f8c),
      ],
    },
  ],
};
const cremaDelBalcon = casa({
  altura: 6.1,
  muro: CREMA,
  cuerpos: [alta],
  norte: [
    local(enLaCrema([1.6, 4.6]), 2.4),
    ...deHojas(enLaCrema([1.7]), 3.9, 1.6, 1.4, 3),
    {
      tipo: 'vano',
      en: enLaCrema([4.9]),
      ancho: 3.6,
      base: 3.3,
      alto: 2.3,
      fondo: 1,
      color: 0xd8ccb0,
      dentro: [plano([-0.7, 0.8], 0, 0.05, tabla(0.9, 2.05), MADERA)],
    },
    { ...barandas(enLaCrema([4.9]), 3.6, 3.3, 0.95, 0), cantidad: 12 },
    alero([0], 6.7, 2.8, 2),
  ],
});

const enLaDeTeja = alSur(0, 11.2);
/** En la punta oriental, el segundo piso es una terraza abierta. */
const deLaTerraza = casa({
  altura: 6.2,
  muro: CREMA,
  norte: [
    local(enLaDeTeja([1.9, 5.2, 8.9]), 2.7, 2.7),
    ventanas(enLaDeTeja([3.3, 6.4]), 4.1, 1.35, 1.25, 0x3a3029),
    {
      tipo: 'vano',
      en: enLaDeTeja([9.4]),
      ancho: 2.9,
      base: 3.6,
      alto: 1.9,
      fondo: 2.5,
      color: 0xb9ae96,
    },
    { ...barandas(enLaDeTeja([9.4]), 2.9, 3.6, 0.9, 0), cantidad: 9 },
    relieve([0], 11, 2.95, 0.6, 0.12, 0x4a3430),
  ],
});

const enLaBaja = alSur(0, 11.43);
const bajaDeLaEsquina = casa({
  altura: 3.4,
  muro: 0xe6d9b2,
  norte: [
    ventanas(enLaBaja([2.2, 9.6]), 1.1, 1.3, 1.2, 0x3a3029),
    ventanas(enLaBaja([4.7, 7.3]), 0, 2.3, 1.1, MADERA),
    { tipo: 'relieve', base: 0, alto: 0.7, vuelo: 0.05, color: 0x6e4a38 },
  ],
  oriente: [
    ventanas(desdeLaIzquierda(21.49, [5, 16]), 1.1, 1.3, 1.2, 0x3a3029),
    ventanas(desdeLaIzquierda(21.49, [10.5]), 0, 2.3, 1.1, MADERA),
    { tipo: 'relieve', base: 0, alto: 0.7, vuelo: 0.05, color: 0x6e4a38 },
  ],
});

// --- De la carrera 10 a la 9 ---

const enLaDeCemento = alSur(0, 7.26);
/** Tres pisos de cemento con un balcón angosto en medio, y atrás uno más alto. */
const deCemento = casa({
  altura: 9.3,
  muro: CEMENTO,
  techo: 'plano',
  ciegos: ['occidente', 'oriente', 'sur'],
  cuerpos: [
    {
      contorno: enElMapa([
        [-203.7, -462],
        [-196.9, -459.35],
        [-200, -451.65],
        [-206.8, -454.3],
      ]),
      desde: 9.3,
      altura: 11.6,
      techo: 'plano',
      colores: { muro: CEMENTO, techo: 0x8b8781 },
      frentes: [],
    },
  ],
  norte: [
    local(enLaDeCemento([2.1]), 3.2, 2.8),
    local(enLaDeCemento([5.5]), 2.4, 2.8, 0xa8873a),
    alero([0], 7, 2.95, 1.5),
    ...[3.9, 6.8].flatMap((base): readonly Detalle[] => [
      ...deHojas(enLaDeCemento([1.8]), base, 2.6, 1.8, 4),
      ...deHojas(enLaDeCemento([6]), base, 1.9, 1.8, 3),
      plano(enLaDeCemento([4.1]), base - 0.5, 0.05, tabla(1.1, 2.4), 0x40302c),
      { ...barandas(enLaDeCemento([4.1]), 1.3, base - 0.5, 0.9, 0.5), cantidad: 6 },
    ]),
  ],
});

const enElHostal = alSur(0, 8.2);
const localBajo = casa({
  altura: 3.7,
  muro: 0xb8a68a,
  techo: 'plano',
  ciegos: ['occidente', 'oriente', 'sur'],
  norte: [local(enElHostal([2, 5.9]), 2.9), relieve([0], 8, 2.85, 0.6, 0.15, 0x54604f)],
});

const enLaDeLadrillo = alSur(0, 5.58);
const deLadrillo = casa({
  altura: 6.9,
  muro: LADRILLO,
  techo: 'plano',
  ciegos: ['occidente', 'oriente', 'sur'],
  norte: [
    local(enLaDeLadrillo([2.8]), 3.6, 2.6),
    relieve([0], 5.4, 3.1, 0.7, 0.05, 0xa8563a),
    ...deHojas([0], 3.9, 3.2, 1, 3),
    relieve([0], 5.4, 5, 0.65, 0.05, 0xa8563a),
    ...deHojas([0], 5.65, 3.2, 0.9, 3),
  ],
});

const bajaDelAlero = (largo: number, puestos: readonly number[]) =>
  casa({
    altura: 3.4,
    muro: CREMA,
    tejado: 0x8d8a84,
    ciegos: ['occidente', 'oriente', 'sur'],
    norte: [local(alSur(0, largo)(puestos), 2.6), alero([0], largo - 0.4, 2.7, 1.8)],
  });

const enLaNaranja = alSur(0, 8.92);
const NARANJA = 0xd08430;
/** El frente es naranja y negro; los costados son de ladrillo, sin ventanas. */
const naranja = casa({
  altura: 9.2,
  muro: LADRILLO,
  techo: 'plano',
  ciegos: ['occidente', 'oriente', 'sur'],
  norte: [
    relieve([0], 8.8, 2.9, 6.3, 0.06, NARANJA),
    ...[4, 6.8].flatMap((base) => [
      plano([0], base, 0.09, tabla(8, 1.35), VIDRIO),
      ...[-3, -1.5, 0, 1.5, 3].map((x) => plano([x], base, 0.12, tabla(0.08, 1.35), OSCURO)),
    ]),
    plano([0], 5.55, 0.09, tabla(8, 0.85), 0x33363a),
    local(enLaNaranja([2, 4.6]), 2.2, 2.5),
    plano(enLaNaranja([7.4]), 0, 0.05, tabla(2.4, 2.8), NARANJA),
    plano(enLaNaranja([7.4]), 0, 0.08, tabla(1.1, 2.2), MADERA),
    alero([0], 8.6, 2.75, 0.9, 0x3a3d40),
  ],
});

const enLaAzul = alSur(0, 9.77);
/** La franja azul gris entre los dos pisos llevaba el aviso de una imprenta, que aquí no va. */
const deLaFranjaAzul = casa({
  altura: 6.7,
  muro: BLANCO,
  norte: [
    ...[1.6, 3.9].map((x) => plano(enLaAzul([x]), 0.75, 0.05, tabla(1.8, 2.05), 0x8c867a)),
    relieve(enLaAzul([0.4, 2.75, 5.1]), 0.28, 0, 2.95, 0.12, BLANCO),
    relieve(enLaAzul([2.75]), 4.9, 0, 0.7, 0.08, 0x3a4048),
    local(enLaAzul([7.2]), 3, 2.7, 0xb98a35),
    relieve([0], 9.6, 2.95, 0.85, 0.35, 0x62708a),
    {
      tipo: 'vano',
      en: enLaAzul([3]),
      ancho: 4.4,
      base: 3.85,
      alto: 2.2,
      fondo: 0.9,
      color: 0xd9d6cc,
      dentro: [plano([-1, 1], 0, 0.05, tabla(1, 2), OSCURO)],
    },
    { ...barandas(enLaAzul([3]), 4.4, 3.85, 0.95, 0), cantidad: 14 },
    ...deHojas(enLaAzul([7.6]), 3.95, 2.4, 2, 3),
    // El muro negro de delante.
    {
      tipo: 'adorno',
      en: enLaAzul([2.9]),
      base: 0,
      piezas: [{ forma: 'caja', centro: [0, 0.4, 2.6], medidas: [4.6, 0.8, 0.2], color: OSCURO }],
    },
  ],
});

/** Toldo claro sobre parales, que tapa el antejardín. */
const toldo = (en: number, ancho: number, sale: number): Detalle => ({
  tipo: 'adorno',
  en: [en],
  base: 0,
  piezas: [
    {
      forma: 'lamina',
      filas: [
        [
          [-ancho / 2, 3.35, 0.05],
          [ancho / 2, 3.35, 0.05],
        ],
        [
          [-ancho / 2, 2.65, sale],
          [ancho / 2, 2.65, sale],
        ],
      ],
      color: 0xd9ceb6,
    },
    ...[-0.5, 0, 0.5].map(
      (parte): Pieza => ({
        forma: 'tubo',
        puntos: [
          [[parte * (ancho - 0.2), 0, sale - 0.1], 0.05],
          [[parte * (ancho - 0.2), 2.68, sale - 0.1], 0.05],
        ],
        lados: 3,
        color: 0x55524c,
      }),
    ),
  ],
});

const DURAZNO = 0xd9bfa2;
/** El mapa quiebra su frente en dos: el del occidente es el de los marcos ocres. */
const [MITAD_OCRE, MITAD_BLANCA] = [7.97, 7.34];
const enLosOcres = alSur(0, MITAD_OCRE);
const enLaMitadBlanca = alSur(0, MITAD_BLANCA);
const deMarcosOcres: Receta = {
  altura: 6.6,
  fachada: {
    techo: 'teja',
    colores: { muro: DURAZNO, techo: TEJA, carpinteria: 0x3b2a22, hierro: HIERRO },
    ciegos: ['occidente'],
    frentes: [
      {
        mira: 'norte',
        // Los muros se cuentan desde la derecha.
        muro: 0,
        pisos: [],
        detalles: [
          conMarco(enLosOcres([1.8]), {
            ancho: 1.7,
            base: 0,
            alto: 2.4,
            marco: 0.18,
            piedra: OCRE,
            hoja: 0x6b4a37,
          }),
          ...enLosOcres([4, 6.3]).flatMap((eje) => [
            conMarco([eje], { ancho: 1, base: 0.95, alto: 1.6, marco: 0.18, piedra: OCRE }),
            rejas([eje], 0.95, 1.6),
          ]),
          ventanas(enLosOcres([2, 5.8]), 3.9, 1.6, 1.3),
          rejas(enLosOcres([2, 5.8]), 3.9, 1.6, 1.3),
          toldo(0, 7.4, 3),
          {
            tipo: 'adorno',
            en: enLosOcres([4.9]),
            base: 0,
            piezas: [
              { forma: 'caja', centro: [0, 0.35, 3], medidas: [5.4, 0.7, 0.2], color: 0x9a968c },
            ],
          },
        ],
      },
      {
        mira: 'norte',
        muro: 1,
        pisos: [],
        detalles: [
          relieve([0], 7.2, 0, 3.2, 0.05, BLANCO),
          plano(enLaMitadBlanca([1.5]), 0, 0.08, tabla(1, 2.3), 0xdedbd2),
          plano(enLaMitadBlanca([3.7, 5.9]), 0, 0.08, tabla(1.6, 2.4), 0xc4c2ba),
          ventanas(enLaMitadBlanca([1.9, 5.4]), 3.9, 1.6, 1.3),
          toldo(0, 7, 3),
        ],
      },
    ],
  },
};

const enLaEsquina = alSur(0, 8.09);
const LARGO_DE_LA_CARRERA_9 = 16.28;
/** En la acera occidental de la carrera 9, la calle 1 queda a la derecha de quien mira. */
const enLaCarrera9 = (puestos: readonly number[]) =>
  puestos.map((puesto) => LARGO_DE_LA_CARRERA_9 / 2 - puesto);
const VOLADO = 0xe7dcc0;
/** Sale 0,9 m sobre las dos calles y llega a los 9 m de la carrera 9. */
const volado: Cuerpo = {
  contorno: enElMapa([
    [-120.5, -453.58],
    [-128.7, -457.2],
    [-132.2, -448],
    [-124.24, -444.42],
  ]),
  desde: 3.25,
  altura: 6.9,
  techo: 'plano',
  colores: { muro: VOLADO, techo: CEMENTO },
  frentes: [
    {
      mira: 'norte',
      pisos: [],
      detalles: [plano([-1.9, 1.9], 4.3, 0.05, tabla(1.7, 1.3), VIDRIO)],
    },
    {
      mira: 'oriente',
      pisos: [],
      detalles: [plano([-2.7, 0, 2.7], 4.3, 0.05, tabla(1.7, 1.3), VIDRIO)],
    },
  ],
};
/** El segundo piso vuela sobre el andén. Desde la calle 1: la esquina, un portal naranja y dos locales claros. */
const esquinaDelVolado = casa({
  altura: 6.7,
  muro: VOLADO,
  techo: 'plano',
  ciegos: ['occidente'],
  cuerpos: [volado],
  norte: [local(enLaEsquina([2.4, 5.8]), 2.7, 2.6), toldo(0, 7.8, 3.4)],
  oriente: [
    local(enLaCarrera9([1.9]), 2.6, 2.6),
    relieve(enLaCarrera9([5.2]), 3, 0, 2.9, 0.08, 0xd0662c),
    plano(enLaCarrera9([5.2]), 0, 0.12, tabla(2.3, 2.5), OSCURO),
    plano(enLaCarrera9([7.7]), 0, 0.05, tabla(1.1, 2.4), OSCURO),
    local(enLaCarrera9([10.6]), 3, 2.7),
    local(enLaCarrera9([13.6, 15.2]), 1, 2.5),
    // La franja azul de encima del local grande.
    relieve(enLaCarrera9([10.8]), 3.2, 3, 1.3, 0.12, 0x2f4a80),
    ventanas(enLaCarrera9([13.6, 15.2]), 4, 1.1, 0.7),
  ],
});

export const calle1: Readonly<Record<string, Receta>> = {
  'edificio-754728416': ocre,
  'edificio-754728415': delBalconDeMadera,
  'edificio-754728410': blancaDeDosPisos,
  'edificio-754728408': cremaDelBalcon,
  'edificio-754728407': deLaTerraza,
  'edificio-754728406': bajaDeLaEsquina,
  'edificio-754728383': deCemento,
  'edificio-754728384': localBajo,
  'edificio-754728385': deLadrillo,
  'edificio-754728386': bajaDelAlero(5.36, [2.7]),
  'edificio-754728387': bajaDelAlero(11.9, [2.2, 5.9, 9.6]),
  'edificio-754728388': naranja,
  'edificio-754728391': deLaFranjaAzul,
  'edificio-754728392': deMarcosOcres,
  'edificio-754728393': esquinaDelVolado,
};
