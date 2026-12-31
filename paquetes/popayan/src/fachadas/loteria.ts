import type { Cuerpo, Detalle } from '@popatown/core';
import { alNorte, barandas, desdeLaIzquierda } from './casona.ts';
import { HIERRO } from './colores.ts';
import { enElMapa } from './lotes-del-molino.ts';
import { plano, relieve, type Trazo, tabla } from './piezas.ts';
import type { Receta } from './receta.ts';

// Edificio Lotería del Cauca, carrera 7 # 1N-66. Se miró en dos fotos de Mapillary de kaxtillo, desde la glorieta
// (26-07-2016). Vistos ahí: el basamento crema, el muro de vidrio con su cuadrícula y sus ventanitas, el segundo
// volumen retirado, la caja de remate, la franja de vidrio de la entrada y las letras. Las medidas son estimadas sobre
// la perspectiva (±1,5 m). El lado de atrás y los costados no se ven en ninguna foto. No se sabe quién lo diseñó.

const CREMA = 0xe9dba9;
const VIDRIO = 0x3d4650;
/** El vidrio refleja nubes: unos paños se ven más claros que otros. */
const REFLEJOS = [0x55616d, 0x6b7783, 0x47525d] as const;
const PERFIL = 0x20262b;
const CELOSIA = 0x54473d;

const ALTO = { basamento: 5.8, vidrio: 12, retirado: 15, caja: 17 } as const;
/** El frente de la glorieta, contado desde su punta sur. */
const FRENTE = 47.76;
const VIDRIO_DESDE = 9;
const PANO = 1.94;

/** Un punto por dentro del frente: metros desde la punta sur, y metros hacia atrás. */
const enPlanta = (alNorteDelFrente: number, atras: number): readonly [x: number, z: number] => [
  79.4 + 0.3957 * alNorteDelFrente + 0.9184 * atras,
  -397.4 - 0.9184 * alNorteDelFrente + 0.3957 * atras,
];
/** El sur queda a la derecha de quien mira. */
const desdeElSur = (desde: number, hasta: number) => (puestos: readonly number[]) =>
  puestos.map((puesto) => (desde + hasta) / 2 - puesto);

/** Cuadrícula de vidrio: cada piso lleva un paño alto y, debajo, una fila de ventanitas que abren. */
function cuadricula(largo: number, base: number, pisos: number, reflejos: boolean): Detalle[] {
  const alto = 3.1;
  const cuantos = Math.round(largo / PANO);
  const ancho = largo / cuantos;
  const izquierda = -largo / 2;
  const centro = (i: number) => izquierda + (i + 0.5) * ancho;
  const deCada = (cada: (i: number) => boolean) =>
    Array.from({ length: cuantos }, (_, i) => i)
      .filter(cada)
      .map(centro);
  return Array.from({ length: pisos }, (_, piso) => piso)
    .flatMap((piso): Detalle[] => {
      const pie = base + piso * alto;
      const pintar = (en: readonly number[], desde: number, mide: number, color: number) =>
        plano(en, pie + desde, 0.04, tabla(ancho, mide), color);
      return [
        ...(reflejos
          ? REFLEJOS.map((color, tono) =>
              pintar(
                deCada((i) => (i * 5 + Math.floor(i / 3) + piso * 2) % 7 === tono * 2),
                1,
                alto - 1,
                color,
              ),
            )
          : []),
        // Las que están entreabiertas se ven negras.
        ...(reflejos
          ? [
              pintar(
                deCada((i) => (i * 3 + piso) % 5 === 1),
                0.55,
                0.4,
                0x14181b,
              ),
            ]
          : []),
        ...[0, 0.5, 1].map((y) =>
          plano([0], pie + y - 0.03, 0.08, tabla(largo, y === 0.5 ? 0.05 : 0.08), PERFIL),
        ),
      ];
    })
    .concat(
      plano(
        Array.from({ length: cuantos - 1 }, (_, i) => izquierda + (i + 1) * ancho),
        base,
        0.08,
        tabla(0.07, pisos * alto),
        PERFIL,
      ),
    );
}

/** El borde crema que cierra el vidrio por el sur. */
const aleta = (largo: number, desde: number, alto: number): Detalle =>
  relieve([largo / 2 - 0.2], 0.4, desde, alto, 0.35, CREMA);

const deVidrio = (
  desde: number,
  altura: number,
  contorno: Cuerpo['contorno'],
  detalles: readonly Detalle[],
): Cuerpo => ({
  contorno,
  desde,
  altura,
  techo: 'plano',
  colores: { muro: VIDRIO, techo: 0x8d8a82 },
  frentes: [{ mira: 'occidente', pisos: [], detalles }],
});

const LARGO_DEL_VIDRIO = FRENTE - VIDRIO_DESDE;
const RETIRADO = { desde: 12.5, hasta: 46, atras: 3 } as const;
const LARGO_RETIRADO = RETIRADO.hasta - RETIRADO.desde;
const CAJA = { desde: 15, hasta: 25 } as const;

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
      ...cuadricula(LARGO_DEL_VIDRIO, ALTO.basamento, 2, true),
      aleta(LARGO_DEL_VIDRIO, ALTO.basamento, ALTO.vidrio - ALTO.basamento + 0.2),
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
      ...cuadricula(LARGO_RETIRADO, ALTO.vidrio - 0.1, 1, true),
      aleta(LARGO_RETIRADO, ALTO.vidrio, ALTO.retirado - ALTO.vidrio + 0.2),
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
    colores: { muro: CREMA, techo: 0x8d8a82 },
    frentes: [
      {
        mira: 'occidente',
        pisos: [],
        detalles: [plano([-1.2], ALTO.retirado, 0.05, tabla(2, 1.9), CELOSIA)],
      },
    ],
  },
  // El cuerpo bajo de vidrio que lo une con el edificio vecino, detrás de la terraza.
  deVidrio(
    ALTO.basamento,
    ALTO.basamento + 4,
    enElMapa([enPlanta(1.5, 7), enPlanta(8.9, 7), enPlanta(8.9, 13), enPlanta(1.5, 11)]),
    cuadricula(7.4, ALTO.basamento + 0.8, 1, false),
  ),
];

const enElFrente = desdeElSur(0, FRENTE);
const ENTRADA = { desde: 24, hasta: 47 } as const;
const [EN_LA_ENTRADA = 0] = enElFrente([(ENTRADA.desde + ENTRADA.hasta) / 2]);
const [EN_LAS_LETRAS = 0] = enElFrente([33]);
const lamas: Trazo = tabla(2.6, 0.09);
/** Tres renglones cortos, como en la foto: así caben con los demás en la imagen de los letreros. */
const letras = (texto: string, base: number, ancho: number): Detalle => ({
  tipo: 'letrero',
  texto,
  color: 0x6b5a3c,
  en: [EN_LAS_LETRAS],
  base,
  alto: 0.4,
  ancho,
});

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
    colores: { muro: CREMA, techo: 0x9a958a, carpinteria: 0x22262a, hierro: HIERRO },
    ciegos: ['norte', 'sur', 'oriente'],
    cuerpos,
    frentes: [
      {
        mira: 'occidente',
        pisos: [],
        detalles: [
          { tipo: 'vano', en: enElFrente([4.5, 11.5, 15.3]), ancho: 2.6, base: 0.9, alto: 2 },
          // Las dos del sur llevan celosía.
          ...[1.2, 1.55, 1.9, 2.25, 2.6].map((y) =>
            plano(enElFrente([4.5, 11.5]), y, 0.07, lamas, 0x8a7f66),
          ),
          // El vidrio baja hasta el piso junto a la entrada.
          plano(enElFrente([21.9]), 0, 0.05, tabla(3.9, ALTO.basamento), VIDRIO),
          plano(enElFrente([21.9]), 0, 0.09, tabla(0.07, ALTO.basamento), PERFIL),
          ...[1.4, 2.85, 4.3].map((y) =>
            plano(enElFrente([21.9]), y, 0.09, tabla(3.9, 0.07), PERFIL),
          ),
          {
            tipo: 'vano',
            en: [EN_LA_ENTRADA],
            ancho: ENTRADA.hasta - ENTRADA.desde,
            base: 0,
            alto: 3.4,
            fondo: 2.5,
            color: 0x2b3238,
            dentro: [
              plano(
                desdeLaIzquierda(23, [2.3, 4.6, 6.9, 9.2, 13.8, 16.1, 18.4, 20.7]),
                0,
                0.05,
                tabla(0.09, 3.4),
                PERFIL,
              ),
              plano([0], 0, 0.06, tabla(3.4, 2.6), 0x4d5a64),
            ],
          },
          letras('EDIFICIO', 5.08, 2),
          letras('LOTERÍA', 4.44, 2),
          letras('DEL CAUCA', 3.8, 2.4),
          { ...barandas(enElFrente([4.5]), 8.7, ALTO.basamento, 1, 0), cantidad: 16 },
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
