import type { Cuerpo, Detalle, Pieza } from '@popatown/core';
import { alNorte, barandas } from './casona.ts';
import { HIERRO } from './colores.ts';
import { enElMapa } from './lotes-del-molino.ts';
import { plano, relieve, tabla } from './piezas.ts';
import type { Receta } from './receta.ts';

// Edificio Lotería del Cauca, carrera 7 # 1N-66. Se miró en fotos de Mapillary de kaxtillo: desde la glorieta el
// 06-02-2017 (288204399523043 y 2168643513271654) y desde la carrera 7 el 29-07-2016. Vistos ahí: las filas del vidrio,
// las ventanitas que abren alternadas, la viga con las letras, la franja de vidrio que baja al piso, las celosías, el
// volumen retirado, la caja de remate y el muro crema del norte. Los paños se contaron sobre la perspectiva: son unos
// 29. Las alturas salen de esa misma foto (±1 m). El lado de atrás no se ve en ninguna. No se sabe quién lo diseñó.
// El vidrio es de espejo, claro y algo verdoso: se ve en un video propio con el cielo nublado (1-ene-2027).

const CREMA = 0xe9dba9;
/** La sombra bajo la viga y las juntas del muro. */
const CREMA_OSCURO = 0xc9b985;
const VIDRIO = 0xb3c1bd;
const PERFIL = 0x20262b;
const NEGRO = 0x12161a;
const CELOSIA = 0x54473d;
const GRIS_DEL_TECHO = 0x8d8a82;

const ALTO = {
  /** El borde de abajo de la viga. */
  viga: 3.4,
  basamento: 5.1,
  /** Hasta donde el muro crema tapa el vidrio por el sur. */
  muroDelSur: 6.1,
  vidrio: 11.5,
  retirado: 14.6,
  caja: 17,
} as const;
/** El frente de la glorieta, contado desde su punta sur. */
const FRENTE = 47.76;
const VIDRIO_DESDE = 9;
const LARGO_DEL_VIDRIO = FRENTE - VIDRIO_DESDE;
const PANOS = 29;
const PANO = LARGO_DEL_VIDRIO / PANOS;

/** Un punto por dentro del frente: metros desde la punta sur, y metros hacia atrás. */
export const enPlanta = (
  alNorteDelFrente: number,
  atras: number,
): readonly [x: number, z: number] => [
  79.4 + 0.3957 * alNorteDelFrente + 0.9184 * atras,
  -397.4 - 0.9184 * alNorteDelFrente + 0.3957 * atras,
];
/** El sur queda a la derecha de quien mira. */
const desdeElSur = (desde: number, hasta: number) => (puestos: readonly number[]) =>
  puestos.map((puesto) => (desde + hasta) / 2 - puesto);

type Fila = readonly [base: number, alto: number];

interface MuroDeVidrio {
  readonly largo: number;
  readonly panos: number;
  /**
   * Paños altos, de abajo hacia arriba, con lo que reflejan: arriba el cielo, abajo los árboles. De noche solo se prende
   * una fila: la ciudad enciende vanos, y no caras sueltas.
   */
  readonly filas: readonly (readonly [fila: Fila, tonos: readonly number[], prende?: true])[];
  /** Entre dos filas de paños altos va una de ventanitas. */
  readonly bandas: readonly Fila[];
  /** Cuántas de cada diez ventanitas están abiertas. */
  readonly abiertas: number;
}

/** Una ventanita entreabierta: se ve lo negro de adentro y la hoja, que sale por abajo. */
const hojaAbierta = (ancho: number, alto: number): Pieza => ({
  forma: 'lamina',
  filas: [
    [
      [-ancho / 2, alto * 0.18, 0.34],
      [ancho / 2, alto * 0.18, 0.34],
    ],
    [
      [-ancho / 2, alto, 0.06],
      [ancho / 2, alto, 0.06],
    ],
  ],
  color: 0xd0d9d6,
});

/** Un solo vidrio al fondo y, encima, los paños que reflejan otra cosa y los perfiles. */
function muroDeVidrio({ largo, panos, filas, bandas, abiertas }: MuroDeVidrio): Detalle[] {
  const ancho = largo / panos;
  const izquierda = -largo / 2;
  const deCada = (cada: (i: number) => boolean) =>
    Array.from({ length: panos }, (_, i) => i)
      .filter(cada)
      .map((i) => izquierda + (i + 0.5) * ancho);
  const [abajo, arriba] = [
    Math.min(...[...filas.map(([fila]) => fila), ...bandas].map(([base]) => base)),
    Math.max(...[...filas.map(([fila]) => fila), ...bandas].map(([base, alto]) => base + alto)),
  ];
  const alturas = [
    ...new Set([
      arriba,
      ...filas.map(([[base]]) => base),
      ...bandas.flatMap(([base, alto]) => [base, base + alto / 2]),
    ]),
  ];
  return [
    plano([0], abajo, 0.03, tabla(largo, arriba - abajo), VIDRIO),
    ...filas.flatMap(([[base, alto], tonos, prende], fila) =>
      tonos.map((color, tono): Detalle => {
        const en = deCada((i) => (i * 5 + Math.floor(i / 4) * 2 + fila * 3) % 7 === tono * 2);
        return prende
          ? { tipo: 'vano', soloCara: true, en, ancho: ancho - 0.02, base, alto, color }
          : plano(en, base, 0.05, tabla(ancho, alto), color);
      }),
    ),
    ...bandas.flatMap(([base, alto], banda) =>
      [0, 1].flatMap((hilera): Detalle[] => {
        const mitad = alto / 2;
        // Abren alternadas: una por arriba y la siguiente por abajo.
        const en = deCada((i) => i % 2 === hilera && (i * 7 + banda * 3) % 10 < abiertas);
        const pie = base + hilera * mitad;
        return [
          plano(en, pie, 0.06, tabla(ancho, mitad), NEGRO),
          { tipo: 'adorno', en, base: pie, piezas: [hojaAbierta(ancho - 0.1, mitad)] },
        ];
      }),
    ),
    ...alturas.map((y) => plano([0], Math.max(y - 0.035, abajo), 0.08, tabla(largo, 0.07), PERFIL)),
    plano(
      Array.from({ length: panos - 1 }, (_, i) => izquierda + (i + 1) * ancho),
      abajo,
      0.08,
      tabla(0.06, arriba - abajo),
      PERFIL,
    ),
  ].filter(({ en }) => en === undefined || en.length > 0);
}

/** El borde crema que cierra el vidrio por el sur. */
const aleta = (largo: number, desde: number, alto: number): Detalle =>
  relieve([largo / 2 - 0.2], 0.4, desde, alto, 0.45, CREMA);

const CIELO = [0xc9d5d1, 0xbecbc7, 0xa7b6b2] as const;
const CIELO_BAJO = [0xc2cfcb, 0xa2b1ac] as const;
/** Abajo se reflejan las palmas y los árboles de la glorieta. */
const ARBOLES = [0x75857b, 0x8d9b94] as const;

const enElVidrio = desdeElSur(VIDRIO_DESDE, FRENTE);
/** Paños de cada tramo, de norte a sur: la entrada, la franja que baja al piso y el muro crema. */
const TRAMOS = { entrada: 15, franja: 3 } as const;
const HASTA_LA_ENTRADA = FRENTE - TRAMOS.entrada * PANO;
const HASTA_LA_FRANJA = HASTA_LA_ENTRADA - TRAMOS.franja * PANO;

const deVidrio = (
  desde: number,
  altura: number,
  contorno: Cuerpo['contorno'],
  detalles: readonly Detalle[],
  frentes: Cuerpo['frentes'] = [],
): Cuerpo => ({
  contorno,
  desde,
  altura,
  techo: 'plano',
  // Solo es de vidrio hacia la glorieta: el costado norte es un muro crema.
  colores: { muro: CREMA, techo: GRIS_DEL_TECHO, carpinteria: PERFIL },
  frentes: [{ mira: 'occidente', pisos: [], detalles }, ...frentes],
});

const RETIRADO = { desde: 12.5, hasta: 46, atras: 3 } as const;
const LARGO_RETIRADO = RETIRADO.hasta - RETIRADO.desde;
const CAJA = { desde: 15, hasta: 25 } as const;
const VECINO = { desde: 1.5, hasta: 8.9 } as const;

const cuerpos: readonly Cuerpo[] = [
  deVidrio(
    ALTO.basamento,
    ALTO.vidrio,
    enElMapa([
      enPlanta(VIDRIO_DESDE, 0),
      [98.3, -441.3],
      [109.9, -436.6],
      [108.9, -433.9],
      [110.8, -432.5],
      [105.7, -422],
      [109.5, -419.4],
      [101.2, -400.05],
      enPlanta(VIDRIO_DESDE, 17),
    ]),
    [
      ...muroDeVidrio({
        largo: LARGO_DEL_VIDRIO,
        panos: PANOS,
        filas: [
          [[ALTO.basamento, 1.65], ARBOLES],
          [[6.75, 1.7], CIELO_BAJO, true],
          [[9.85, 1.65], CIELO],
        ],
        bandas: [[8.45, 1.4]],
        abiertas: 6,
      }),
      // El muro del sur sube un metro por delante del vidrio.
      relieve(
        enElVidrio([(VIDRIO_DESDE + HASTA_LA_FRANJA) / 2]),
        HASTA_LA_FRANJA - VIDRIO_DESDE,
        ALTO.basamento,
        ALTO.muroDelSur - ALTO.basamento,
        0.12,
        CREMA,
      ),
      relieve([0], LARGO_DEL_VIDRIO, ALTO.vidrio, 0.12, 0.12, PERFIL),
      aleta(LARGO_DEL_VIDRIO, ALTO.basamento, ALTO.vidrio - ALTO.basamento + 0.25),
    ],
    [
      {
        mira: 'norte',
        pisos: [],
        // La franja oscura que parte el muro crema del norte. Se ve borrosa, entre árboles.
        detalles: [
          plano([4.6], ALTO.basamento, 0.04, tabla(1.5, 5.6), VIDRIO),
          ...[6.5, 7.9, 9.3].map((y) => plano([4.6], y, 0.06, tabla(1.5, 0.07), PERFIL)),
        ],
      },
      {
        mira: 'oriente',
        pisos: [],
        // Estimadas: nadie ha fotografiado este lado.
        detalles: [6.3, 9.3].map(
          (base): Detalle => ({
            tipo: 'vano',
            en: [-7.6, -2.6, 2.6, 7.6],
            ancho: 2.4,
            base,
            alto: 1.4,
            color: VIDRIO,
          }),
        ),
      },
    ],
  ),
  deVidrio(
    ALTO.vidrio,
    ALTO.retirado,
    enElMapa([
      enPlanta(RETIRADO.desde, RETIRADO.atras),
      enPlanta(RETIRADO.hasta, RETIRADO.atras),
      enPlanta(RETIRADO.hasta, 11),
      enPlanta(RETIRADO.desde, 11),
    ]),
    [
      ...muroDeVidrio({
        largo: LARGO_RETIRADO,
        panos: 25,
        filas: [[[12.95, 1.65], CIELO]],
        bandas: [[ALTO.vidrio, 1.45]],
        abiertas: 2,
      }),
      relieve([0], LARGO_RETIRADO, ALTO.retirado, 0.12, 0.12, PERFIL),
      aleta(LARGO_RETIRADO, ALTO.vidrio, ALTO.retirado - ALTO.vidrio + 0.25),
    ],
  ),
  {
    contorno: enElMapa([
      enPlanta(CAJA.desde, 5),
      enPlanta(CAJA.hasta, 5),
      enPlanta(CAJA.hasta, 10.5),
      enPlanta(CAJA.desde, 10.5),
    ]),
    desde: ALTO.retirado,
    altura: ALTO.caja,
    techo: 'plano',
    colores: { muro: CREMA, techo: GRIS_DEL_TECHO },
    frentes: [
      {
        mira: 'occidente',
        pisos: [],
        detalles: [
          plano([0], ALTO.retirado + 0.1, 0.05, tabla(5.4, 2), CELOSIA),
          ...[0.4, 0.8, 1.2, 1.6].map((y) =>
            plano([0], ALTO.retirado + 0.1 + y, 0.08, tabla(5.4, 0.08), 0x7d6d5e),
          ),
          {
            tipo: 'adorno',
            en: [-3.8],
            base: ALTO.caja,
            separacion: -1.5,
            piezas: [
              {
                forma: 'tubo',
                puntos: [
                  [[0, 0, 0], 0.04],
                  [[0, 3.2, 0], 0.015],
                ],
                lados: 3,
                color: 0x9a9d9c,
              },
            ],
          },
        ],
      },
    ],
  },
  // El cuerpo bajo de vidrio que lo une con el edificio vecino, detrás de la terraza. Refleja sus muros cafés.
  {
    ...deVidrio(
      ALTO.basamento,
      ALTO.basamento + 4.2,
      enElMapa([
        enPlanta(VECINO.desde, 4),
        enPlanta(VECINO.hasta, 4),
        enPlanta(VECINO.hasta, 13),
        enPlanta(VECINO.desde, 11),
      ]),
      [
        plano([0], ALTO.basamento, 0.03, tabla(7.4, 4.2), 0x4a4038),
        plano([-2.96, 0, 1.48], ALTO.basamento + 1.6, 0.05, tabla(1.48, 1), 0x7d5a49),
        plano([-1.48], ALTO.basamento + 1.6, 0.05, tabla(1.48, 1), 0xb9b2a6),
        ...[1.6, 2.6, 4.14].map((y) =>
          plano([0], ALTO.basamento + y, 0.08, tabla(7.4, 0.06), PERFIL),
        ),
        plano([-2.22, -0.74, 0.74, 2.22], ALTO.basamento, 0.08, tabla(0.06, 4.2), PERFIL),
      ],
    ),
    colores: { muro: 0x4a4038, techo: GRIS_DEL_TECHO },
  },
];

const enElFrente = desdeElSur(0, FRENTE);
const ANCHO_DE_LA_ENTRADA = FRENTE - HASTA_LA_ENTRADA - 0.5;
const EN_LA_ENTRADA = enElFrente([HASTA_LA_ENTRADA + ANCHO_DE_LA_ENTRADA / 2]);
const FONDO = 4.5;
const VUELO_DE_LA_VIGA = 0.9;
const EN_LA_FRANJA = enElFrente([(HASTA_LA_ENTRADA + HASTA_LA_FRANJA) / 2]);
const ANCHO_DE_LA_FRANJA = TRAMOS.franja * PANO;

/**
 * Letras de hierro delgado. El segundo renglón va en dos pedazos y falta el tercero, que en la foto lleva la dirección:
 * más textos no caben en la imagen de los letreros.
 */
const letras = (texto: string, corrida: number, base: number, ancho: number): Detalle => ({
  tipo: 'letrero',
  texto,
  color: 0x5d5138,
  en: enElFrente([34.9 - corrida]),
  base,
  alto: 0.36,
  ancho,
  separacion: VUELO_DE_LA_VIGA,
});

/** Las dos ventanas del muro sur: tablillas oscuras en un marco de tres hojas. */
const celosias = (en: readonly number[]): readonly Detalle[] => [
  { tipo: 'vano', en, ancho: 3.2, base: 1.7, alto: 1.75, fondo: 0.18, color: 0xb8a878 },
  {
    tipo: 'adorno',
    en,
    base: 1.7,
    piezas: [
      ...Array.from({ length: 9 }, (_, i): Pieza => {
        const y = 0.06 + i * 0.196;
        return {
          forma: 'lamina',
          filas: [
            [
              [-1.6, y, 0.05],
              [1.6, y, 0.05],
            ],
            [
              [-1.6, y + 0.13, -0.02],
              [1.6, y + 0.13, -0.02],
            ],
          ],
          color: 0x3b332d,
        };
      }),
      ...[-1.56, -0.52, 0.52, 1.56].map(
        (x): Pieza => ({
          forma: 'caja',
          centro: [x, 0.875, 0.03],
          medidas: [0.09, 1.75, 0.08],
          color: 0x2c2622,
        }),
      ),
    ],
  },
];

const edificio: Receta = {
  // En la foto el muro crema sigue unos cinco metros más hacia el sur, hasta el edificio vecino.
  contorno: enElMapa([
    [98.3, -441.3],
    [109.9, -436.6],
    [108.9, -433.9],
    [110.8, -432.5],
    [105.7, -422],
    [109.5, -419.4],
    [101.2, -400],
    [88.2, -394.7],
    enPlanta(0, 0),
  ]),
  altura: ALTO.basamento,
  fachada: {
    techo: 'plano',
    colores: { muro: CREMA, techo: 0x9a958a, carpinteria: 0x22262a, piedra: CREMA, hierro: HIERRO },
    ciegos: ['norte', 'sur', 'oriente'],
    cuerpos,
    frentes: [
      {
        mira: 'occidente',
        pisos: [],
        detalles: [
          ...celosias(enElFrente([18.3, 13.2])),
          // Juntas del muro, cada tres paños del vidrio. Estimadas.
          plano(
            enElFrente([4.6, 9, 20.9]),
            0,
            0.015,
            tabla(0.03, ALTO.basamento - 0.02),
            CREMA_OSCURO,
          ),
          // El vidrio baja hasta el piso junto a la entrada.
          plano(EN_LA_FRANJA, 0, 0.04, tabla(ANCHO_DE_LA_FRANJA, ALTO.basamento), 0x65736f),
          plano(EN_LA_FRANJA, 3.4, 0.05, tabla(PANO, 1.7), ARBOLES[1]),
          plano(
            [-1.5, -0.5, 0.5, 1.5].map((i) => (EN_LA_FRANJA[0] ?? 0) + i * PANO),
            0,
            0.09,
            tabla(0.07, ALTO.basamento),
            PERFIL,
          ),
          ...[0.05, 1.7, 3.4].map((y) =>
            plano(EN_LA_FRANJA, y, 0.09, tabla(ANCHO_DE_LA_FRANJA, 0.07), PERFIL),
          ),
          {
            tipo: 'vano',
            en: EN_LA_ENTRADA,
            ancho: ANCHO_DE_LA_ENTRADA,
            base: 0,
            alto: ALTO.viga,
            fondo: FONDO,
            color: CREMA_OSCURO,
            dentro: [
              // La puerta y los vidrios del vestíbulo.
              plano([1], 0, 0.04, tabla(11, 2.9), 0x2b343a),
              plano([1], 0.05, 0.06, tabla(3, 2.4), 0x4d5a64),
              plano([-4.5, -2.5, -0.5, 1, 2.5, 4.5, 6.5], 0, 0.08, tabla(0.08, 2.9), PERFIL),
              plano([1], 2.45, 0.08, tabla(11, 0.08), PERFIL),
            ],
          },
          {
            tipo: 'columna',
            forma: 'cuadrada',
            en: enElFrente([46.6, 40.2, 33.6]),
            ancho: 0.5,
            base: 0,
            alto: ALTO.viga,
            separacion: -0.9,
          },
          relieve(
            EN_LA_ENTRADA,
            ANCHO_DE_LA_ENTRADA,
            ALTO.viga,
            ALTO.basamento - ALTO.viga,
            VUELO_DE_LA_VIGA,
            CREMA,
          ),
          letras('EDIFICIO', 0, 4.4, 1.8),
          letras('LOTERÍA', -1.2, 3.86, 1.8),
          letras('DEL CAUCA', 1.03, 3.86, 2.16),
          { ...barandas(enElFrente([4.4]), 8.6, ALTO.basamento, 1.1, 0), cantidad: 34 },
        ],
      },
      {
        mira: 'oriente',
        pisos: [],
        // Estimadas: nadie ha fotografiado este lado.
        detalles: [
          { tipo: 'vano', en: alNorte(0, 21.1)([4, 10.5, 17]), ancho: 2.6, base: 2, alto: 1.6 },
        ],
      },
    ],
  },
};

export const loteria: Readonly<Record<string, Receta>> = { 'edificio-556832996': edificio };
