import type { Cuerpo, Detalle, Frente, Pieza } from '@popatown/core';
import { alNorte, desdeLaIzquierda } from './casona.ts';
import { enElMapa } from './lotes-del-molino.ts';
import {
  BASE,
  CONTORNO,
  CONTORNO_BAJO,
  CONTORNO_DE_LA_BASE,
  ESCULTURA,
  enElNegret,
  FIN_DE_LO_BAJO,
  FONDO,
  LARGO,
  TORRE,
} from './negret-planta.ts';
import { asomar, plano, relieve, tabla } from './piezas.ts';
import type { Receta } from './receta.ts';

// Edificio Edgar Negret, carrera 7 # 1N-28, al lado de la Lotería. Lleva el nombre del escultor; ninguna fuente dice
// quién lo diseñó. El sur y el ala oriental se midieron en la foto de DavidSMSilva (30-05-2022) y las ventanas, en la de
// MariacamilaT (3-07-2011), las dos de Wikimedia Commons; el norte y el occidente, en fotos de Mapillary de kaxtillo (26
// y 29-07-2016). El costado oriental de la torre no se ve en ninguna, y del ala solo se ven cinco ventanas de ese lado:
// el resto es estimado.

/** Enchape de piedra clara. Al sol se ve blanco. */
const PIEDRA = 0xe9e3d6;
const VIDRIO = 0x3b444b;
const PERFIL = 0xa9aca9;
const CORTINA = 0xb9bbb5;
/** El dintel cae hacia el vidrio y queda a la sombra. */
const DINTEL = 0xcfc8ba;
const HUECO = 0x33363a;

/** Lo que se hunde el vidrio. */
export const HONDO = 0.45;
export const ANCHO = 1.27;
export const PASO = 1.88;
const PISO = 2.88;
export const ALTO = 1.75;
export const ALTAS = Array.from({ length: 5 }, (_, i) => BASE + 0.15 + i * PISO);
export const DE_LA_BASE = [2.25, 6.15] as const;

interface Rejilla {
  /** Metros del centro del frente a la primera ventana de la izquierda. */
  readonly desde: number;
  readonly cuantas: number;
  readonly paso?: number;
  readonly ancho?: number;
  readonly alto?: number;
  /** Las alturas de cada fila, de abajo hacia arriba. */
  readonly filas: readonly number[];
  /** Vidrios de arriba abajo en cada ventana. */
  readonly vidrios?: number;
  readonly cortinas?: boolean;
}

/**
 * Todas las ventanas de un muro en un solo hueco hondo, con los machones y las fajas por dentro, a ras de la fachada. Se
 * ve igual que un hueco por ventana y pesa la cuarta parte.
 */
function rejilla({
  desde,
  cuantas,
  paso = PASO,
  ancho = ANCHO,
  alto = ALTO,
  filas,
  vidrios = 2,
  cortinas = true,
}: Rejilla): Detalle {
  const [abajo = 0, arriba = abajo] = [filas[0], filas.at(-1)];
  const total = (cuantas - 1) * paso + ancho;
  const altoTotal = arriba + alto - abajo;
  const ejes = desdeLaIzquierda(
    total,
    Array.from({ length: cuantas }, (_, i) => ancho / 2 + i * paso),
  );
  const cae = (y: number): Pieza => ({
    forma: 'lamina',
    filas: [
      [y - 0.3, 0.03],
      [y, HONDO - 0.01],
    ].map(([altura = 0, sale = 0]) => [
      [-total / 2, altura, sale],
      [total / 2, altura, sale],
    ]),
    color: DINTEL,
  });
  const tapadas = filas.flatMap((y, fila) => {
    const con = ejes.filter((_, i) => cortinas && (i * 5 + fila * 7 + ((i * fila) % 3)) % 4 === 0);
    return con.length > 0 ? [plano(con, y, 0.015, tabla(ancho, alto - 0.2), CORTINA)] : [];
  });
  return {
    tipo: 'vano',
    en: [desde + total / 2 - ancho / 2],
    ancho: total,
    base: abajo,
    alto: altoTotal,
    fondo: HONDO,
    color: VIDRIO,
    dentro: [
      ...(cuantas > 1
        ? [
            relieve(
              ejes.slice(1).map((eje) => eje - paso / 2),
              paso - ancho,
              abajo,
              altoTotal,
              HONDO,
            ),
          ]
        : []),
      ...filas
        .slice(1)
        .map((y, i) =>
          relieve([0], total, (filas[i] ?? y) + alto, y - (filas[i] ?? y) - alto, HONDO),
        ),
      ...tapadas,
      plano(ejes, abajo, 0.035, tabla(0.06, altoTotal), PERFIL),
      ...filas.flatMap((y) =>
        Array.from({ length: vidrios - 1 }, (_, i) =>
          plano(
            [0],
            y + ((i + 1) * (alto - 0.25)) / vidrios - 0.03,
            0.03,
            tabla(total, 0.06),
            PERFIL,
          ),
        ),
      ),
      { tipo: 'adorno', en: [0], base: 0, piezas: filas.map((y) => cae(y + alto)) },
    ],
  };
}

const frente = (mira: Frente['mira'], detalles: readonly Detalle[], muro?: number): Frente => ({
  mira,
  pisos: [],
  detalles,
  ...(muro !== undefined && { muro }),
});
const PIEDRA_Y_TECHO = { techo: 'plano', colores: { muro: PIEDRA, techo: PIEDRA } } as const;

// --- La torre ---

const alSurDeLaTorre = alNorte(0, LARGO);
/** El primero de una fila, contado desde la izquierda de quien mira. */
const primera = (largo: number, puesto: number) => puesto - largo / 2;

/** La tira de celosía que baja por el sur, junto a la esquina. */
const celosia: Detalle = {
  tipo: 'vano',
  en: alSurDeLaTorre([1.75]),
  ancho: 0.55,
  base: BASE + 0.15,
  alto: 4 * PISO + ALTO,
  fondo: 0.2,
  color: HUECO,
  dentro: Array.from({ length: 22 }, (_, i) =>
    plano([0], BASE + 0.35 + i * 0.6, 0.12, tabla(0.55, 0.3), DINTEL),
  ),
};

const COLUMNAS_DEL_COSTADO = { desde: primera(FONDO, 1.75), cuantas: 10, paso: 1.775 } as const;

// --- La escultura ---
// «Homenaje a Juan Tama: Tierradentro Doble Soporte», de Edgar Negret. Se miró en la foto de DavidSMSilva y en una de
// José Dueñas (Periódico Virtual, 15-04-2025). Es una versión sencilla: dos columnas giradas, cuatro hileras de placas
// que se abren hacia abajo y un pedestal redondo. El pedestal real lleva el título inciso; aquí va liso.

const ACERO = 0x59606b;
const PLACA = 0x7d776c;
const LISTON = 0xcfcbbf;
const ROJO = 0x74443b;
const PEDESTAL = 1.7;
const LISO = 3.3;
const HILERA = 0.9;
const LADO = 1.35;
/** Lo que se abre cada placa por abajo. */
const VUELO = 0.34;
const PUNTA_DE_ABAJO = 0.12;

/** Lleva un punto de una cara al soporte: a lo ancho, alto y hacia afuera. */
const enLaCara = (x: number, cara: number) => {
  const giro = Math.PI / 4 + (cara * Math.PI) / 2;
  const [c, s] = [Math.cos(giro), Math.sin(giro)];
  return (ancho: number, y: number, fuera: number) => {
    const sale = LADO / 2 + fuera;
    return [x + c * sale - s * ancho, y, s * sale + c * ancho] as const;
  };
};

function placa(x: number, cara: number, y: number): readonly Pieza[] {
  const puesto = enLaCara(x, cara);
  /** `lado` y `alto` van de -1 a 1 y de 0 a 1 sobre la placa inclinada. */
  const en = (lado: number, alto: number, fuera = 0) =>
    puesto(
      lado * (LADO / 2 + VUELO * (1 - alto)),
      y + alto * HILERA - PUNTA_DE_ABAJO * (1 - alto) * Math.abs(lado),
      VUELO * (1 - alto) + 0.02 + fuera,
    );
  const liston = (lado: 1 | -1): Pieza => ({
    forma: 'lamina',
    filas: [
      [en(-lado, 0.02, 0.03), en(-lado * 0.8, 0, 0.03)],
      [en(lado * 0.8, 0.97, 0.03), en(lado, 0.95, 0.03)],
    ],
    color: LISTON,
  });
  return [
    {
      forma: 'lamina',
      filas: [
        [en(-1, 0), en(1, 0)],
        [en(-1, 1), en(1, 1)],
      ],
      color: PLACA,
    },
    // En el centro no se cierran del todo: sin alto, la lámina no sabría hacia dónde mira y saldría negra.
    {
      forma: 'lamina',
      filas: [
        [en(-1, 0.12, 0.02), en(0, 0.48, 0.02), en(1, 0.12, 0.02)],
        [en(-1, 0.88, 0.02), en(0, 0.52, 0.02), en(1, 0.88, 0.02)],
      ],
      color: ROJO,
    },
    liston(1),
    liston(-1),
  ];
}

function soporte(x: number): readonly Pieza[] {
  const punta = LADO / Math.SQRT2;
  const corte = (y: number) =>
    [
      [x + punta, y, 0],
      [x, y, punta],
      [x - punta, y, 0],
      [x, y, -punta],
    ] as const;
  const tope = PEDESTAL + LISO + 4 * HILERA + 0.4;
  return [
    { forma: 'casco', cortes: [corte(PEDESTAL), corte(tope)], color: ACERO },
    ...[0, 1, 2, 3].flatMap((hilera) =>
      [0, 1, 2, 3].flatMap((cara) => placa(x, cara, PEDESTAL + LISO + hilera * HILERA)),
    ),
  ];
}

const escultura: Detalle = {
  tipo: 'adorno',
  en: alSurDeLaTorre([ESCULTURA.alOriente]),
  base: 0,
  separacion: ESCULTURA.alSur,
  piezas: [
    {
      forma: 'torno',
      pie: [0, 0, 0],
      perfil: [
        [3.75, 0],
        [3.75, PEDESTAL - 0.12],
        [3.9, PEDESTAL - 0.12],
        [3.9, PEDESTAL],
        [0, PEDESTAL],
      ],
      lados: 20,
      color: 0xcdc3ac,
    },
    ...soporte(-1.8),
    ...soporte(1.8),
  ],
};

const torre: Cuerpo = {
  ...PIEDRA_Y_TECHO,
  contorno: [
    enElNegret(0, 0),
    enElNegret(LARGO, 0),
    enElNegret(LARGO, FONDO),
    enElNegret(0, FONDO),
  ],
  desde: BASE,
  altura: TORRE - 0.6,
  antepecho: 0.6,
  frentes: [
    frente('sur', [
      rejilla({ desde: primera(LARGO, 3.48), cuantas: 21, filas: ALTAS }),
      celosia,
      escultura,
    ]),
    // Quien mira el norte tiene el oriente a la izquierda.
    frente('norte', [
      plano(desdeLaIzquierda(LARGO, [1.2]), BASE, 0.03, tabla(0.5, TORRE - BASE), DINTEL),
      rejilla({ desde: primera(LARGO, 3.2), cuantas: 2, filas: ALTAS }),
      rejilla({ desde: primera(LARGO, 8.4), cuantas: 19, filas: ALTAS }),
    ]),
    frente('occidente', [rejilla({ ...COLUMNAS_DEL_COSTADO, filas: ALTAS })]),
    frente('oriente', [rejilla({ ...COLUMNAS_DEL_COSTADO, filas: ALTAS })]),
  ],
};

// --- El remate ---

const antena = (x: number, z: number, alto: number): Pieza => ({
  forma: 'tubo',
  puntos: [
    [[x, 0, z], 0.05],
    [[x, alto, z], 0.03],
  ],
  lados: 3,
  color: 0x8b8f92,
});
/** Casi a ras del frente sur. Los puestos de las antenas son estimados. */
const caja: Cuerpo = {
  ...PIEDRA_Y_TECHO,
  contorno: [enElNegret(32, 0.5), enElNegret(41, 0.5), enElNegret(41, 13), enElNegret(32, 13)],
  desde: TORRE - 0.6,
  altura: TORRE + 3,
  frentes: [
    frente('sur', [
      {
        tipo: 'adorno',
        en: [0],
        base: TORRE + 3,
        piezas: [
          antena(-3.6, -1, 2.6),
          antena(-2.9, -2.5, 1.3),
          antena(1.2, -1.5, 2.4),
          antena(2.6, -1, 1.8),
          antena(3.4, -2, 1.9),
          // Las de atrás se ven desde la glorieta en un video propio (1-ene-2027).
          antena(1.8, -10, 8),
          antena(3.4, -11, 3.2),
          antena(0.4, -10.6, 3.6),
          antena(-1, -11, 4.6),
        ],
      },
    ]),
  ],
};

// --- La base ---

const [SUR, ALA, ORIENTE, NORTE] = [LARGO - 5.53 - 3, 17.66, 18.16, 31.83];
/** De metros sobre el frente de la torre a metros del centro del muro de abajo, que empieza en la ochava. */
const alSurDeLaBase = (puesto: number) => puesto - 3 - SUR / 2;

const zocalo = (desde: number, hasta: number, largo: number): readonly Detalle[] => {
  const [en, ancho] = [[(desde + hasta) / 2 - largo / 2], hasta - desde];
  return [
    relieve(en, ancho, 0, 1.5, 0.5),
    // La rejilla de aire, que corre al pie.
    plano(en, 0.12, 0.52, tabla(ancho, 0.3), HUECO),
  ];
};

const base: Cuerpo = {
  ...PIEDRA_Y_TECHO,
  contorno: asomar(enElMapa(CONTORNO_DE_LA_BASE)),
  // Va montada, y no desde el piso, porque su muro norte se ve por encima de los cuerpos bajos y lleva ventanas.
  desde: 0.02,
  altura: BASE,
  frentes: [
    frente(
      'sur',
      [
        rejilla({ desde: alSurDeLaBase(4.6), cuantas: 2, filas: DE_LA_BASE }),
        // Seis ventanales de dos pisos.
        rejilla({
          desde: alSurDeLaBase(13.4),
          cuantas: 6,
          paso: 2.13,
          ancho: 1.4,
          alto: DE_LA_BASE[1] - DE_LA_BASE[0] + ALTO,
          filas: [DE_LA_BASE[0]],
          vidrios: 9,
          cortinas: false,
        }),
        rejilla({ desde: alSurDeLaBase(26.2), cuantas: 7, paso: 1.87, filas: DE_LA_BASE }),
        ...zocalo(9, SUR - 0.6, SUR),
      ],
      1,
    ),
    frente(
      'sur',
      [
        rejilla({ desde: primera(ALA, 5.1), cuantas: 6, paso: 1.77, filas: DE_LA_BASE }),
        ...zocalo(0.6, ALA - 0.5, ALA),
      ],
      0,
    ),
    frente('oriente', [
      rejilla({ desde: primera(ORIENTE, 3), cuantas: 7, paso: 2, filas: DE_LA_BASE }),
    ]),
    frente('norte', [
      rejilla({ desde: primera(NORTE, 3), cuantas: 14, paso: 2, filas: DE_LA_BASE }),
    ]),
    // La fila que se asoma por encima de los cuerpos bajos, debajo de las de la torre.
    frente(
      'norte',
      [rejilla({ desde: primera(FIN_DE_LO_BAJO, 2.12), cuantas: 15, filas: [DE_LA_BASE[1]] })],
      0,
    ),
    // Los de la torre, pero sin las dos que caerían sobre la ochava.
    frente('occidente', [
      rejilla({
        desde: primera(FONDO - 2.2, 1.75),
        cuantas: 8,
        paso: 1.775,
        filas: DE_LA_BASE,
      }),
    ]),
    // El paño que asoma entre la Lotería y la torre.
    frente(
      'occidente',
      [rejilla({ desde: primera(9, 1.7), cuantas: 4, filas: [DE_LA_BASE[1]] })],
      1,
    ),
  ],
};

/** Un piso, delante de la torre por el norte. Su alto es estimado. */
const bajo: Cuerpo = {
  ...PIEDRA_Y_TECHO,
  contorno: enElMapa(CONTORNO_BAJO),
  desde: 1.9,
  altura: 5,
  frentes: [],
};

const edificio: Receta = {
  contorno: enElMapa(CONTORNO),
  // Lo más bajo es el anexo de la portería: un piso sobre la carrera 7, que va 1,5 m por debajo de la terraza.
  altura: 1.9,
  fachada: {
    ...PIEDRA_Y_TECHO,
    ciegos: ['norte', 'sur', 'oriente', 'occidente'],
    cuerpos: [base, bajo, torre, caja],
    frentes: [],
    // El enchape de piedra no se mancha al pie como un muro encalado, y sigue hacia abajo en el basamento.
    desgaste: 0,
  },
};

export const edificioNegret: Readonly<Record<string, Receta>> = { 'edificio-556832998': edificio };
