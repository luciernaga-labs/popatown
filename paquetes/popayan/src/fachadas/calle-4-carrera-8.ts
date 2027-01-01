import type { Detalle, Medida, Pieza } from '@popatown/core';
import { bajantes, desagues, faroles, materas } from './adornos.ts';
import { costadoDeLaRegistraduria } from './carrera-9-calle-3.ts';
import { costadoDeLaCasaBaja } from './carrera-9-calle-4.ts';
import { alSur, balcones, barandas, casona, portada, puertas, rejas, ventanas } from './casona.ts';
import { FLORES, HIERRO, TEJA } from './colores.ts';
import { conHoja, MADERA_CLARA, MADERA_OSCURA } from './hojas.ts';
import { enElMapa } from './lotes-del-molino.ts';
import {
  balconesConMarco,
  balconesDeLadrillo,
  canal,
  conMarco,
  deBarriga,
  LADRILLO,
  MADERA,
  pinaculos,
  relieve,
  zocalo,
} from './piezas.ts';
import type { Receta } from './receta.ts';

// Calle 4, de la carrera 8 a la 9. Se miró en dos series de Mapillary: kaxtillo (24-06-2016), en marcha hacia San
// Francisco, y alejo1595 (12-08-2016), a pie por la acera norte. El orden de puertas, ventanas y balcones es visto;
// los puestos salen de la perspectiva, con ±1,5 m, y las alturas y los vuelos son estimados (±0,5 m). Los letreros
// de esas fotos no van: nadie ha confirmado que esos locales sigan.
// Los puestos se cuentan desde la punta oriental de cada casa, la más cercana a la carrera 8.

const BLANCO = 0xf4f2ec;
const CREMA = 0xcbb98f;
/** El de los paños grandes: al sol, el de los marcos se ve muy rojo. */
const LADRILLO_CLARO = 0x967a66;
const DOS_PISOS = 7.6;
const PISO = 4.4;

// --- Acera norte. Quien la mira tiene la carrera 8 a la derecha ---

const enLaEsquina = alSur(0, 30.4);
const DE_LA_ESQUINA = enLaEsquina([2.8, 7.8, 10.7, 13.6, 16.5, 19.5, 22.5, 25.5, 28.4]);
/** El frente de la casa de ladrillo: su receta está en `carrera-8-calle-4.ts`. Los balcones cuarto a octavo son estimados. */
export const costadoSurDeLaDeLadrillo: readonly Detalle[] = [
  ...conHoja('balcon', balconesDeLadrillo(DE_LA_ESQUINA), MADERA_CLARA),
  relieve([0], 30.36, PISO - 0.35, 0.18, 0.08, LADRILLO),
  zocalo(LADRILLO_CLARO, 1.15),
  // El ladrillo de la esquina, más angosto arriba.
  ...[1.5, 0.85].map((ancho, i) =>
    relieve(enLaEsquina([ancho / 2 + 0.02]), ancho, 0, i === 0 ? 2.3 : 3.5, 0.09, LADRILLO_CLARO),
  ),
  ...conHoja('dos-hojas', [puertas(enLaEsquina([2.8, 7.2, 17.4, 21.6]), 1.25, MADERA_CLARA)]),
  ...conHoja('porton', [puertas(enLaEsquina([27.2]), 2.2, MADERA_OSCURA)]),
  ...conHoja(
    'contraventana',
    [ventanas(enLaEsquina([5.1]), 1.15, 1.7, 1.6), ventanas(enLaEsquina([10]), 1.15, 2.1, 1.1)],
    MADERA_OSCURA,
  ),
  rejas(enLaEsquina([10]), 1.15, 2.1, 1.1),
  ...enLaEsquina([13.2]).flatMap((en) =>
    conHoja('porton', portada(en, { piedra: 0x6f5a48, hoja: MADERA_OSCURA })),
  ),
  // Los dinteles de madera a la vista.
  relieve(enLaEsquina([2.8, 5.1, 7.2]), 1.9, 2.85, 0.16, 0.08, MADERA),
  faroles(enLaEsquina([8.6, 19.4, 29.4]), 2.6, 0.75),
  canal(30.4, DOS_PISOS),
  desagues(enLaEsquina([5.4, 15, 24]), DOS_PISOS),
];

const enLaDeCrema = alSur(0, 42.3);
const CORRIDO = enLaDeCrema([6, 9, 12]);
const SUELTOS = enLaDeCrema([2.4, 16.2, 20.9, 25.5, 30.1, 34.7, 39.3]);
const SOBRE_EL_PORTAL = enLaDeCrema([9]);
const EN_CREMA = { piso: PISO, marco: 0.2, piedra: CREMA } as const;
/** Diez puertas-balcón con marco crema, tres en un balcón corrido sobre el portal de la universidad. */
const casaDeMarcosCrema: Receta = casona(
  DOS_PISOS,
  { muro: BLANCO, techo: TEJA, hierro: HIERRO, piedra: CREMA },
  {
    sur: [
      relieve([0], 42.26, PISO - 0.37, 0.2, 0.1, CREMA),
      ...conHoja(
        'balcon',
        [
          ...balconesConMarco(SUELTOS, { ...EN_CREMA, ancho: 1.8, barrotes: 9 }).map((detalle) =>
            detalle.tipo === 'baranda' ? { ...detalle, mensula: true } : detalle,
          ),
          conMarco(CORRIDO, { ancho: 1.05, base: PISO, alto: 2.4, marco: 0.2, piedra: CREMA }),
        ],
        MADERA_CLARA,
      ),
      { ...barandas(SOBRE_EL_PORTAL, 8.6, PISO, 1, 0.55), mensula: true, cantidad: 32 },
      materas(enLaDeCrema([5.2, 11.2, 16.9, 21.6, 26.2, 30.8, 35.4]), PISO + 1, FLORES),
      {
        tipo: 'vano',
        en: SOBRE_EL_PORTAL,
        ancho: 6.6,
        base: 0,
        alto: 3.15,
        fondo: 1.6,
        marco: { ancho: 0.22, color: CREMA },
        color: 0xdcd8cd,
        dentro: [
          ...conHoja('porton', [puertas([1.2], 1.9, MADERA_OSCURA)]),
          relieve([-1.7], 1.9, 1.1, 1.4, 0.05, 0xc9c4b6),
        ],
      },
      ...conHoja('contraventana', [ventanas(enLaDeCrema([1.9]), 0.95, 2.2, 1.2)], MADERA_OSCURA),
      rejas(enLaDeCrema([1.9]), 0.95, 2.2, 1.2),
      ...conHoja(
        'porton',
        [
          conMarco(enLaDeCrema([14.5]), {
            ancho: 1.9,
            base: 0,
            alto: 2.8,
            marco: 0.2,
            piedra: CREMA,
          }),
        ],
        MADERA_OSCURA,
      ),
      ...conHoja(
        'metalica',
        [
          conMarco(enLaDeCrema([20.4]), {
            ancho: 1.3,
            base: 0,
            alto: 2.75,
            marco: 0.2,
            piedra: 0xa9a294,
          }),
        ],
        0x9aa09d,
      ),
      ...conHoja(
        'dos-hojas',
        [
          conMarco(enLaDeCrema([24.5]), {
            ancho: 1.5,
            base: 0,
            alto: 2.85,
            marco: 0.3,
            piedra: 0x9a8a72,
            forma: 'arco',
          }),
        ],
        MADERA_OSCURA,
      ),
      ...conHoja(
        'contraventana',
        deBarriga(enLaDeCrema([29.1, 33.4]), { ancho: 1.3, alto: 2.2, madera: 0x2a2624 }),
        MADERA_OSCURA,
      ),
      ...conHoja(
        'dos-hojas',
        [
          conMarco(enLaDeCrema([37.4]), {
            ancho: 1.2,
            base: 0,
            alto: 2.6,
            marco: 0.28,
            piedra: LADRILLO,
            forma: 'rebajado',
          }),
        ],
        MADERA_CLARA,
      ),
      faroles(enLaDeCrema([13, 22.6, 36]), 2.55, 0.75),
      canal(42.3, DOS_PISOS),
      bajantes(enLaDeCrema([0.3]), DOS_PISOS),
      desagues(enLaDeCrema([14.6, 23.4, 32.4, 41]), DOS_PISOS),
    ],
  },
);

// La Registraduría: muro blanco sin alero, con portada y remate de líneas curvas.

const PIEDRA_GRIS = 0x716b64;
const MURO_DE_LA_PORTADA = 8.4;
const enLaPortada = alSur(0, 20.9);
const [PORTADA = 0] = enLaPortada([11]);
const VENTANAS_DE_PIEDRA = enLaPortada([6.3, 15.7]);
const COLUMNAS = [-2.55, -1.95, 1.95, 2.55].map((lado) => PORTADA + lado);
const BALCON = 5.3;

/** Balcón redondo de hierro. Lo de atrás del círculo queda dentro del muro. */
function balconRedondo(en: number, base: number, radio: number): Detalle {
  const enElBorde = (angulo: number, y: number): Medida => [
    -Math.cos(angulo) * radio,
    y,
    Math.sin(angulo) * radio * 0.72,
  ];
  const angulos = Array.from({ length: 13 }, (_, i) => (i / 12) * Math.PI);
  return {
    tipo: 'adorno',
    en: [en],
    base,
    separacion: 0,
    piezas: [
      // La losa y su moldura de abajo.
      ...[
        [-0.42, -0.2, 0.72],
        [-0.2, 0, 1.04],
      ].map(
        ([abajo = 0, arriba = 0, parte = 1]): Pieza => ({
          forma: 'casco',
          cortes: [abajo, arriba].map((y) =>
            angulos
              .filter((_, i) => i % 2 === 0)
              .map((angulo): Medida => {
                const [x, , z] = enElBorde(angulo, y);
                return [x * parte, y, z * parte];
              }),
          ),
          color: PIEDRA_GRIS,
        }),
      ),
      {
        forma: 'tubo',
        puntos: angulos.map((angulo) => [enElBorde(angulo, 1), 0.03] as const),
        lados: 3,
        color: HIERRO,
      },
      ...angulos.map(
        (angulo): Pieza => ({
          forma: 'tubo',
          puntos: [
            [enElBorde(angulo, 0), 0.014],
            [enElBorde(angulo, 1), 0.014],
          ],
          lados: 3,
          color: HIERRO,
        }),
      ),
    ],
  };
}

/**
 * Solo la fachada pasa por encima del techo: por eso va aparte, con 1,2 m de fondo. Se pasa casi 2 cm del lote por los tres lados: si
 * al recortarla quedara un hilo de casa a su lado, de ese hilo nacería un pedazo de alero suelto en la esquina.
 */
const FACHADA_DE_PIEDRA = enElMapa([
  [-197.68, -130.67],
  [-217.17, -138.18],
  [-216.74, -139.32],
  [-197.24, -131.8],
]);
const COLORES = {
  muro: BLANCO,
  techo: TEJA,
  hierro: HIERRO,
  carpinteria: 0x2a211d,
  piedra: PIEDRA_GRIS,
} as const;

const registraduria: Receta = {
  altura: DOS_PISOS,
  fachada: {
    techo: 'teja',
    // Por la carrera 9 el muro tapa el techo.
    antepecho: 0.45,
    colores: COLORES,
    frentes: [{ mira: 'occidente', pisos: [], detalles: costadoDeLaRegistraduria }],
    cuerpos: [
      {
        contorno: FACHADA_DE_PIEDRA,
        altura: MURO_DE_LA_PORTADA,
        techo: 'plano',
        antepecho: 0.5,
        colores: COLORES,
        frentes: [
          {
            mira: 'sur',
            pisos: [],
            detalles: [
              // El remate: sube en dos curvas hasta la mitad.
              {
                tipo: 'silueta',
                en: [PORTADA],
                base: MURO_DE_LA_PORTADA + 0.45,
                puntos: [
                  [-4.2, 0],
                  [-4.2, 0.35],
                  [-3.5, 0.45],
                  [-3.1, 0.95],
                  [-2.4, 1.1],
                  [-2, 1.6],
                  [-1, 2.05],
                  [1, 2.05],
                  [2, 1.6],
                  [2.4, 1.1],
                  [3.1, 0.95],
                  [3.5, 0.45],
                  [4.2, 0.35],
                  [4.2, 0],
                ],
                vuelo: 0,
                fondo: 0.3,
              },
              // La puerta, con el arco de piedra en dos anillos.
              {
                tipo: 'vano',
                en: [PORTADA],
                ancho: 2.5,
                base: 0,
                alto: 3.75,
                forma: 'arco',
                fondo: 0.45,
                marco: { ancho: 0.34, color: PIEDRA_GRIS },
                color: MADERA_OSCURA,
                hoja: 'porton',
              },
              // Lisas y del mismo gris de la portada: la columna corriente sale del color del muro.
              relieve([PORTADA - 2.25, PORTADA + 2.25], 1.35, 0, 0.9, 0.58, PIEDRA_GRIS),
              {
                tipo: 'torneado',
                en: COLUMNAS,
                base: 0.9,
                separacion: 0.3,
                perfil: [
                  [0.27, 0],
                  [0.27, 0.12],
                  [0.2, 0.2],
                  [0.22, 1.1],
                  [0.17, 2.95],
                  [0.27, 3.1],
                  [0.27, 3.4],
                ],
                color: PIEDRA_GRIS,
              },
              ...[-2.25, 2.25].flatMap((lado): readonly Detalle[] => [
                relieve([PORTADA + lado], 1.4, 4.3, 0.3, 0.6, PIEDRA_GRIS),
                relieve([PORTADA + lado], 1.7, 4.6, 0.14, 0.75, PIEDRA_GRIS),
              ]),
              pinaculos(COLUMNAS, 4.74, PIEDRA_GRIS, 0.35),
              relieve([PORTADA], 3.1, 4.3, 0.1, 0.08, PIEDRA_GRIS),
              balconRedondo(PORTADA, BALCON, 1.75),
              {
                tipo: 'vano',
                en: [PORTADA],
                ancho: 1.5,
                base: BALCON,
                alto: 2.5,
                forma: 'arco',
                fondo: 0.35,
                marco: { ancho: 0.24, color: PIEDRA_GRIS },
                color: MADERA_CLARA,
                hoja: 'balcon',
              },
              // El adorno tallado sobre la ventana, apenas en bulto.
              {
                tipo: 'silueta',
                en: [PORTADA],
                base: BALCON + 2.72,
                puntos: [
                  [-0.75, 0],
                  [-0.6, 0.3],
                  [-0.25, 0.32],
                  [0, 0.95],
                  [0.25, 0.32],
                  [0.6, 0.3],
                  [0.75, 0],
                ],
                vuelo: 0.12,
                fondo: 0,
                color: PIEDRA_GRIS,
              },
              ...conHoja(
                'contraventana',
                [
                  conMarco(VENTANAS_DE_PIEDRA, {
                    ancho: 1.15,
                    base: 5.2,
                    alto: 1.75,
                    marco: 0.18,
                    piedra: PIEDRA_GRIS,
                  }),
                ],
                MADERA_OSCURA,
              ),
              { ...barandas(VENTANAS_DE_PIEDRA, 1.15, 5.2, 1.75, 0), cantidad: 3 },
              relieve(VENTANAS_DE_PIEDRA, 1.9, 7.1, 0.14, 0.24, PIEDRA_GRIS),
              relieve(VENTANAS_DE_PIEDRA, 1.9, 4.88, 0.16, 0.22, PIEDRA_GRIS),
              relieve(VENTANAS_DE_PIEDRA, 0.6, 4.6, 0.28, 0.14, PIEDRA_GRIS),
              ...conHoja(
                'contraventana',
                deBarriga(VENTANAS_DE_PIEDRA, {
                  ancho: 1.5,
                  base: 0.8,
                  alto: 2.6,
                  madera: 0x2a2624,
                }),
                MADERA_OSCURA,
              ),
              // El paño angosto de la punta oriental: portón, ventana alta y tragaluz.
              ...conHoja('porton', [puertas(enLaPortada([1.7]), 2.1, 0x23211f)], MADERA_OSCURA),
              ...conHoja(
                'contraventana',
                [ventanas(enLaPortada([3.4]), 4.6, 2.1, 1.05)],
                MADERA_OSCURA,
              ),
              { ...barandas(enLaPortada([3.4]), 1.05, 4.6, 2.1, 0), cantidad: 3 },
              ventanas(enLaPortada([3.4]), 7.05, 0.5, 1.05),
              faroles(enLaPortada([7.8]), 2.6, 0.7),
              // El balcón de madera de la esquina con la carrera 9.
              ...conHoja(
                'balcon',
                balcones(enLaPortada([19.3]), { ancho: 1.8, barrotes: 8 }),
                MADERA_CLARA,
              ),
            ],
          },
        ],
      },
    ],
  },
};

// --- Acera sur. Quien la mira tiene la carrera 8 a la izquierda ---

const UN_PISO = 4.5;
const OCRE = 0xb79a5f;
const LARGO_DE_LA_BAJA = 32.5;
const enLaBaja = (puestos: readonly number[]) => puestos.map((p) => p - LARGO_DE_LA_BAJA / 2);
const casaBaja: Receta = casona(
  UN_PISO,
  { muro: BLANCO, techo: TEJA, hierro: HIERRO },
  {
    norte: [
      ...conHoja(
        'dos-hojas',
        [
          conMarco(enLaBaja([2.6, 6.2, 9.4, 19, 22.4, 26, 29.8]), {
            ancho: 1.2,
            base: 0,
            alto: 2.65,
            marco: 0.2,
            piedra: OCRE,
            hoja: MADERA,
          }),
        ],
        MADERA_OSCURA,
      ),
      ...conHoja(
        'contraventana',
        [
          conMarco(enLaBaja([12.6, 15.8]), {
            ancho: 1.2,
            base: 0.75,
            alto: 1.95,
            marco: 0.2,
            piedra: OCRE,
          }),
        ],
        MADERA_OSCURA,
      ),
      rejas(enLaBaja([12.6, 15.8]), 0.75, 1.95, 1.2),
      faroles(enLaBaja([8, 11.1]), 2.3, 0.7),
      canal(LARGO_DE_LA_BAJA, UN_PISO),
      desagues(enLaBaja([4.4, 14.2, 24.2]), UN_PISO),
    ],
    occidente: costadoDeLaCasaBaja,
  },
);

export const calle4Carrera8: Readonly<Record<string, Receta>> = {
  'conjunto-9900483': casaDeMarcosCrema,
  'edificio-712154964': registraduria,
  'edificio-712154974': casaBaja,
};
