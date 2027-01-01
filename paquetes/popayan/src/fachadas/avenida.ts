import type { Coordenada, Detalle, Edificio, Frente, Medida, Pieza } from '@popatown/core';
import { coordenada } from '../suelo/humilladero.ts';
import { casa, deHojas } from './calle-1.ts';
import { alSur, barandas } from './casona.ts';
import { HIERRO } from './colores.ts';
import { pintada, plano, relieve, sobreLaCalle, tabla } from './piezas.ts';
import type { Receta } from './receta.ts';

// Calle 1, acera sur, de la carrera 9 a la gasolinera. OpenStreetMap no trae estas casas: se ven seguidas, sin huecos,
// en un video de Alejandro (1-1-2027), desde un carro y con lluvia. Vistos: el orden, cuántos pisos, los colores, los
// techos, la esquina curva y los balcones. Estimados: dónde empieza cada una (±3 m), el fondo, las alturas (±0,7 m) y los
// puestos de puertas y ventanas. Los avisos no van.
// Se mide desde el eje de la calzada que va al oriente: metros hacia el oriente y metros hacia el sur.

const enLaAvenida = sobreLaCalle(coordenada([-107.7, -462.5]), coordenada([30.3, -442.6]));
/** Dónde va el muro, dejando un andén de 3,3 m, y hasta dónde llegan los lotes. */
const MURO = 7;
const FONDO = 24;

type Puesto = readonly [alOriente: number, alSur: number];
const contornoDe = (puntos: readonly Puesto[]): Coordenada[] =>
  puntos.map(([alOriente, hondo]) => enLaAvenida(alOriente, hondo));
const lote = (desde: number, hasta: number): Coordenada[] =>
  contornoDe([
    [desde, MURO],
    [hasta, MURO],
    [hasta, FONDO],
    [desde, FONDO],
  ]);

/** Dónde acaba cada casa. */
const ESQUINA = 27.5;
const AMARILLA = 36;
const VERDE = 48.5;
const NEGRA = 54;
const DE_TEJA = 62;
const ROJA = 78.5;

const CREMA = 0xe6d6ae;
const CEMENTO = 0xa5a29c;
const VIDRIO = 0x3f474d;
const OSCURO = 0x2c2826;
const BLANCO = 0xe9e7e0;
const LADOS = ['occidente', 'oriente', 'sur'] as const;

/** Cortina metálica o portón cerrado. Va como vano para que la casa se pare a la altura de sus puertas. */
const cortina = (en: readonly number[], ancho: number, color: number, alto = 2.5): Detalle => ({
  tipo: 'vano',
  en,
  ancho,
  base: 0,
  alto,
  fondo: 0.15,
  color,
});

// --- La esquina curva ---

const PARTES_DE_LA_CURVA = 4;
/** El borde de la esquina, de la carrera 9 a la avenida, corrido unos metros hacia afuera. */
function curva(sale = 0): Puesto[] {
  const [desde, punta, hasta] = [
    [13.1 - sale, 15],
    [14.5 - sale, MURO - sale],
    [22.5, MURO - sale],
  ] as const;
  return Array.from({ length: PARTES_DE_LA_CURVA + 1 }, (_, i): Puesto => {
    const t = i / PARTES_DE_LA_CURVA;
    const pesos = [(1 - t) ** 2, 2 * t * (1 - t), t ** 2] as const;
    const en = (eje: 0 | 1) =>
      desde[eje] * pesos[0] + punta[eje] * pesos[1] + hasta[eje] * pesos[2];
    return [en(0), en(1)];
  });
}
const VUELO = 1;
const planta = (sale = 0): Coordenada[] =>
  contornoDe([[11.6 - sale, FONDO], ...curva(sale), [ESQUINA, MURO - sale], [ESQUINA, FONDO]]);

/** Los muros de la esquina que miran a cada lado, de derecha a izquierda de quien los mira. */
const enLaCurva = (detallesDe: (ancho: number) => readonly Detalle[]): readonly Frente[] => [
  { mira: 'norte', muro: 0, pisos: [], detalles: detallesDe(3.1) },
  { mira: 'norte', muro: 1, pisos: [], detalles: detallesDe(3.1) },
  { mira: 'norte', muro: 2, pisos: [], detalles: detallesDe(3.6) },
  { mira: 'occidente', muro: 1, pisos: [], detalles: detallesDe(3.6) },
];

const PISO_DEL_BALCON = 3.3;
/** Baranda blanca que sigue la curva. Va en una pieza, desde el muro recto de la avenida. */
function barandaCurva(): Detalle {
  const medio = (22.5 + ESQUINA) / 2;
  const orilla: readonly Puesto[] = [
    [11.9 - VUELO, 22],
    ...curva(VUELO - 0.08),
    [ESQUINA - 0.1, MURO - VUELO + 0.08],
  ];
  const punto = ([alOriente, hondo]: Puesto, y: number): Medida => [
    medio - alOriente,
    y,
    MURO - hondo,
  ];
  const postes = orilla.slice(1).flatMap((b, i) => {
    const a = orilla[i] ?? b;
    const cuantos = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.9));
    return Array.from({ length: cuantos }, (_, j): Pieza => {
      const t = j / cuantos;
      const pie: Puesto = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
      return {
        forma: 'tubo',
        puntos: [
          [punto(pie, 0), 0.05],
          [punto(pie, 0.95), 0.05],
        ],
        lados: 3,
        color: BLANCO,
      };
    });
  });
  return {
    tipo: 'adorno',
    en: [0],
    base: PISO_DEL_BALCON + 0.25,
    piezas: [
      ...[0.35, 0.95].map(
        (y): Pieza => ({
          forma: 'tubo',
          puntos: orilla.map((puesto) => [punto(puesto, y), 0.06] as const),
          lados: 4,
          color: BLANCO,
        }),
      ),
      ...postes,
    ],
  };
}

/** La carrera baja casi un metro hasta el fondo: desde su andén, estas puertas se ven más altas. */
const ALTO_BAJO_EL_BALCON = 2.3;
const bajoElBalcon = (ancho: number): readonly Detalle[] => [
  relieve([0], ancho, 0, 0.5, 0.03, OSCURO),
  cortina([0], ancho - 1.2, OSCURO, ALTO_BAJO_EL_BALCON),
  plano([0], 4.3, 0.05, tabla(ancho - 0.9, 1.5), VIDRIO),
];
const CREMA_OSCURO = 0xdcc692;
/** Muro de la carrera 9, desde la curva hasta el fondo. */
const LARGO_DEL_COSTADO = 9.1;
const esquina: Receta = {
  altura: 6.2,
  fachada: {
    techo: 'plano',
    colores: { muro: CREMA, techo: CEMENTO, carpinteria: OSCURO, hierro: HIERRO },
    ciegos: ['oriente', 'sur'],
    cuerpos: [
      // La losa del balcón, el antepecho crema y, retirado, el tercer piso.
      {
        contorno: planta(VUELO),
        desde: PISO_DEL_BALCON,
        altura: PISO_DEL_BALCON + 0.25,
        techo: 'plano',
        colores: { muro: BLANCO, techo: CEMENTO },
        frentes: [],
      },
      {
        contorno: planta(VUELO),
        desde: 6,
        altura: 7.5,
        techo: 'plano',
        colores: { muro: CREMA_OSCURO, techo: CEMENTO },
        frentes: [],
      },
      {
        contorno: planta(-0.5),
        desde: 7.5,
        altura: 9.7,
        techo: 'teja',
        colores: { muro: 0xbccdd6, techo: 0x5b6166 },
        frentes: enLaCurva(() => [plano([0], 8.1, 0.05, tabla(1.3, 1.1), VIDRIO)]),
      },
    ],
    frentes: [
      ...enLaCurva(bajoElBalcon),
      {
        mira: 'norte',
        muro: 3,
        pisos: [],
        detalles: [
          cortina([0], 3.6, OSCURO, ALTO_BAJO_EL_BALCON),
          plano([0], 4.3, 0.05, tabla(4.2, 1.5), VIDRIO),
          barandaCurva(),
        ],
      },
      {
        mira: 'occidente',
        muro: 0,
        pisos: [],
        detalles: [
          relieve([0], LARGO_DEL_COSTADO, 0, 0.5, 0.03, OSCURO),
          plano([-2.9, 0, 2.9], 0, 0.05, tabla(2.2, 1.9), 0xcfc9ba),
          plano([-2.9, 0, 2.9], 4.3, 0.05, tabla(2, 1.5), VIDRIO),
        ],
      },
    ],
  },
};

// --- De la esquina a la gasolinera ---

/** Balcón hundido en el muro, con su puerta al fondo. */
const galeria = (
  en: readonly number[],
  base: number,
  ancho: number,
  color: number,
): readonly Detalle[] => [
  {
    tipo: 'vano',
    en,
    ancho,
    base,
    alto: 2.1,
    fondo: 0.9,
    color,
    dentro: [plano([0], 0, 0.05, tabla(1, 2), OSCURO)],
  },
  { ...barandas(en, ancho, base, 0.95, 0), cantidad: Math.round(ancho * 3) },
];

const enLaAmarilla = alSur(ESQUINA, AMARILLA);
const amarilla = casa({
  altura: 6.5,
  muro: CREMA,
  ciegos: LADOS,
  norte: [
    cortina(enLaAmarilla([29.3, 34.6]), 1.9, 0x9cbdc7),
    cortina(enLaAmarilla([32]), 2, 0xcfc9ba),
    relieve([0], 8.3, 2.75, 0.55, 0.5, 0xb8655a),
    ...pintada({ desde: -4.25, hasta: 4.25, base: 3.3, alto: 3.2, color: 0xdfc08a }, [
      ...galeria(enLaAmarilla([33.6]), 3.6, 3.4, 0xcaa876),
      ...deHojas(enLaAmarilla([29.6]), 4.2, 1.7, 1.3, 2),
    ]),
  ],
});

const VERDE_ALTO = 0xa8c09f;
const MITAD_VERDE = 43;
const enLaVerdeAlta = alSur(AMARILLA, MITAD_VERDE);
const enLaVerdeBaja = alSur(MITAD_VERDE, VERDE);
const ROJO = 0xb4564b;
const HOJA_VERDE = 0x7c8f5e;
/** El antepecho verde vivo del segundo piso, las ventanas y las cortinas de colores del primero. */
const delVerde = (puestos: readonly number[], cortinas: readonly number[]): readonly Detalle[] => [
  ...puestos.flatMap((eje, i): Detalle[] => [
    cortina([eje], 2.5, cortinas[i] ?? ROJO),
    plano([eje], 4.55, 0.05, tabla(2, 1.3), VIDRIO),
    plano([eje], 7.2, 0.05, tabla(1.5, 1.2), VIDRIO),
  ]),
  relieve([0], 5.4, 2.75, 0.12, 0.9, 0xc8c5b4),
  relieve([0], 5.4, 3.3, 1, 0.35, 0xb2c684),
];
const verdeAlta = casa({
  altura: 9.5,
  muro: VERDE_ALTO,
  tejado: 0x7a5a50,
  ciegos: LADOS,
  norte: [
    ...delVerde(enLaVerdeAlta([37.8, 41.1]), [ROJO, ROJO]),
    relieve(enLaVerdeAlta([42.2]), 1.6, 3.3, 1, 0.35, 0xb2c684),
  ],
});
const verdeBaja = casa({
  altura: 8.7,
  muro: VERDE_ALTO,
  tejado: 0x7a5a50,
  ciegos: LADOS,
  norte: delVerde(enLaVerdeBaja([44.4, 47.1]), [HOJA_VERDE, 0x45474a]),
});

const negra = casa({
  altura: 6.2,
  muro: BLANCO,
  techo: 'plano',
  ciegos: LADOS,
  norte: [
    ...pintada({ desde: -2.75, hasta: 2.75, alto: 3, color: 0x4f4f50 }, [
      cortina([-1.3, 1.3], 2, 0x2f2e2d),
    ]),
    relieve([0], 5.4, 2.75, 0.12, 1, 0xc8c5b4),
    plano([-1.3, 1.3], 4, 0.05, tabla(1.5, 1.3), VIDRIO),
  ],
});

const enLaDeTeja = alSur(NEGRA, DE_TEJA);
const deTeja = casa({
  altura: 6.5,
  muro: CREMA,
  tejado: 0x6e564c,
  ciegos: LADOS,
  norte: [
    cortina(enLaDeTeja([55.9]), 2.6, 0x919a64),
    cortina(enLaDeTeja([59.6]), 3, 0x85504a),
    relieve([0], 7.9, 3, 0.25, 0.25, CREMA),
    plano(enLaDeTeja([56.1, 59.8]), 4, 0.05, tabla(1.7, 1.5), OSCURO),
  ],
});

/**
 * Cuatro partes, cada una con su techo más bajo que el de la anterior. Van como casas separadas porque la calle sube
 * hacia la gasolinera y cada una tiene su piso.
 */
const PARTES_DE_LA_ROJA = [0, 1, 2, 3];
const ANCHO_DE_PARTE = (ROJA - DE_TEJA) / PARTES_DE_LA_ROJA.length;
const VINO = 0xa85850;
const parteDeLaRoja = (i: number) =>
  casa({
    altura: 9.6 - 0.5 * i,
    muro: CREMA,
    tejado: 0x6e564c,
    ciegos: LADOS,
    norte: [
      // La última trae un portón gris; las demás no abren a la calle.
      ...(i === PARTES_DE_LA_ROJA.length - 1
        ? [cortina([0.3], 2.8, 0x8f9391), relieve([0], 4, 3, 0.9, 0.5, VINO)]
        : [relieve([0], ANCHO_DE_PARTE, 0, 1.15, 0.04, 0x934b46)]),
      // Los antepechos rojos y las ventanas de dos pisos, entre pilares crema.
      relieve([-0.6], 2.4, 3.4, 8.1 - 3.4 - 0.5 * i, 0.1, VINO),
      plano([-0.6], 4.2, 0.12, tabla(2, 1.3), VIDRIO),
      plano([-0.6], 6.4 - 0.25 * i, 0.12, tabla(2, 1.3), VIDRIO),
    ],
  });

const casas: Readonly<Record<string, readonly [contorno: readonly Coordenada[], Receta]>> = {
  'calle-1-esquina-curva': [planta(), esquina],
  'calle-1-amarilla': [lote(ESQUINA, AMARILLA), amarilla],
  'calle-1-verde-1': [lote(AMARILLA, MITAD_VERDE), verdeAlta],
  'calle-1-verde-2': [lote(MITAD_VERDE, VERDE), verdeBaja],
  'calle-1-negra': [lote(VERDE, NEGRA), negra],
  'calle-1-de-teja': [lote(NEGRA, DE_TEJA), deTeja],
  ...Object.fromEntries(
    PARTES_DE_LA_ROJA.map((i) => {
      const desde = DE_TEJA + ANCHO_DE_PARTE * i;
      return [`calle-1-roja-${i + 1}`, [lote(desde, desde + ANCHO_DE_PARTE), parteDeLaRoja(i)]];
    }),
  ),
};

export const lotesDeLaAvenida: readonly Edificio[] = Object.entries(casas).map(
  ([id, [contorno]]) => ({ id, contorno }),
);
export const avenida: Readonly<Record<string, Receta>> = Object.fromEntries(
  Object.entries(casas).map(([id, [, receta]]) => [id, receta]),
);
