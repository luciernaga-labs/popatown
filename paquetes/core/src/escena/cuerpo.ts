import type { BufferGeometry } from 'three';
import { CUERPO, type Postura } from '../gente/andar.ts';
import type { Vector } from '../malla/malla.ts';
import { armarParte, aro, envolver, juntar, pintar, sombrear, tender } from './arcilla.ts';
import { cabezaDeCerca } from './cabeza.ts';
import { CAMBIOS, troncoDeCerca } from './torso.ts';

const { muslo, pierna, tobillo, talon, punta, brazo } = CUERPO;
/** Amplia abajo: así las piernas caben con el paso largo sin estirar la pretina. */
const BORDE_FALDA = { radio: 0.136, y: -0.225, fondo: 1.08 };

/** Cuánto se abre la falda hacia adelante y atrás para que la pierna no la atraviese. */
export function abrirFalda({ sentada, tronco, muslos }: Postura): number {
  // Sentada, la tela descansa sobre las piernas.
  if (sentada) return 0.5;
  const { radio, y, fondo } = BORDE_FALDA;
  const [x, , z] = tronco.frente;
  const inclinaciones = muslos.map(({ arriba }) => Math.abs(arriba[0] * x + arriba[2] * z));
  const pierna = Math.max(...inclinaciones) * -y + 0.046;
  return Math.min(Math.max(pierna / (radio * fondo), 1), 1.2);
}

/*
 * Todas las medidas van en partes de la altura. Cada parte se apoya en el origen de su hueso y mira hacia
 * +z; las extremidades cuelgan hacia abajo.
 */

/** Con pliegues, y más clara donde sobresalen. */
export const falda = (lados: number, plisada: boolean): BufferGeometry => {
  const altos = [
    [BORDE_FALDA.y, BORDE_FALDA.radio, BORDE_FALDA.fondo],
    [-0.15, 0.1255, 1.02],
    [-0.085, 0.1145, 0.96],
    [-0.03, 0.1085, 0.91],
    [0.012, 0.103, 0.88],
    // La pretina va sobre la camisa y se cierra hacia adentro.
    [0.036, 0.0975, 0.84],
    [0.037, 0.083, 0.7],
  ] as const;
  const tela = pintar(
    tender(
      altos.map(([y, radio, fondo], fila) =>
        Array.from({ length: lados }, (_, i): Vector => {
          const angulo = (i / lados) * Math.PI * 2;
          const hondo = plisada && i % 2 === 1 ? 1 - 0.05 * Math.max(1 - fila / 4, 0) : 1;
          // Abajo es más cuadrada que un óvalo: las rodillas caben en las esquinas.
          const esquina = 1 + 0.13 * Math.abs(Math.sin(angulo * 2)) * Math.max(1 - fila / 3, 0);
          const lejos = radio * hondo * esquina;
          return [Math.sin(angulo) * lejos, y, Math.cos(angulo) * lejos * fondo];
        }),
      ),
      true,
    ),
    'primero',
  );
  // El fondo de cada pliegue queda en sombra.
  return sombrear(tela, (x, y, z) => {
    const hondo = plisada ? 0.5 - 0.5 * Math.cos((Math.atan2(x, z) * lados) / 2) : 0;
    return 1 - 0.2 * hondo * Math.min((0.03 - y) / 0.1, 1);
  });
};

// Las extremidades. Las de cerca llevan ropa y piel aparte.

/** Desde esa altura hacia abajo, el brazo ya no tiene manga corta. */
const FIN_DE_MANGA = -0.106;

const brazoDeCerca = () =>
  armarParte(
    pintar(
      envolver(
        [
          aro(-0.06, 0.0295, 0.0325),
          aro(-0.034, 0.03, 0.0345),
          aro(-0.014, 0.0272, 0.0335),
          aro(-0.001, 0.0198, 0.0272),
          aro(0.006, 0.0085, 0.013),
        ],
        { lados: 8, cierraArriba: true },
      ),
      'primero',
    ),
    {
      corta: juntar(
        pintar(
          envolver(
            [
              // El ruedo, y por dentro más oscuro.
              aro(FIN_DE_MANGA + 0.012, 0.024),
              aro(FIN_DE_MANGA, 0.0306, 0.0326),
              aro(-0.06, 0.0295, 0.0325),
            ],
            { lados: 8 },
          ),
          'primero',
        ),
        sombrear(
          pintar(
            envolver(
              [
                aro(-brazo - 0.018, 0.01),
                aro(-brazo - 0.009, 0.02),
                aro(-brazo + 0.004, 0.024, 0.0247),
                aro(-0.122, 0.0258, 0.0268),
                aro(-0.1, 0.0268, 0.0284),
              ],
              { lados: 8, cierraAbajo: true },
            ),
            'segundo',
          ),
          // La sombra de la manga.
          (_, y) => 1 - 0.34 * Math.min(Math.max((y + 0.134) / 0.034, 0), 1),
        ),
      ),
      larga: pintar(
        envolver(
          [
            aro(-brazo - 0.019, 0.01),
            aro(-brazo - 0.01, 0.0215),
            aro(-brazo + 0.004, 0.0258, 0.0268),
            aro(-0.1, 0.0278, 0.0298),
            aro(-0.06, 0.0295, 0.0325),
          ],
          { lados: 8, cierraAbajo: true },
        ),
        'primero',
      ),
    },
  );

const mano = () =>
  juntar(
    pintar(
      envolver(
        [
          aro(-0.2, 0.0074, 0.0165, 0.0165),
          aro(-0.18, 0.0098, 0.0182, 0.0175),
          aro(-0.158, 0.0112, 0.0158),
          aro(-0.138, 0.0122, 0.0135),
        ],
        { lados: 8, cuadrada: 2.4, cierraAbajo: true },
      ),
      'segundo',
    ),
    // Los dedos, del índice al meñique.
    ...[0.225, 0.234, 0.231, 0.22].map((largo, i) => {
      const z = 0.0128 - i * 0.0086;
      return pintar(
        envolver(
          [
            aro(-largo, 0.0026, 0.0026, 0.0026, z * 0.9 + 0.003),
            aro(-largo + 0.008, 0.0046, 0.0044, 0.0044, z * 0.94 + 0.002),
            aro(-0.192, 0.0062, 0.0049, 0.0049, z),
          ],
          { lados: 4, cierraAbajo: true },
        ),
        'segundo',
      );
    }),
    // El pulgar, hacia adelante.
    pintar(
      envolver(
        [
          aro(-0.206, 0.0025, 0.0025, 0.0025, 0.0265),
          aro(-0.2, 0.0055, 0.0055, 0.0055, 0.0255),
          aro(-0.182, 0.0062, 0.006, 0.006, 0.0205),
          aro(-0.164, 0.006, 0.006, 0.006, 0.011),
        ],
        { lados: 6, cierraAbajo: true },
      ),
      'segundo',
    ),
  );

const antebrazoDeCerca = () =>
  armarParte(
    juntar(
      pintar(
        envolver(
          [
            aro(-0.145, 0.0125, 0.014),
            aro(-0.11, 0.0172, 0.0182),
            aro(-0.055, 0.0232, 0.0238),
            aro(-0.012, 0.0248, 0.0254),
            aro(0.008, 0.0246, 0.0252),
            aro(0.02, 0.0135, 0.0135),
          ],
          { lados: 8, cierraArriba: true },
        ),
        'primero',
      ),
      mano(),
    ),
    {
      // El puño de una manga larga, más ancho que la muñeca.
      puno: sombrear(
        pintar(
          envolver(
            [
              aro(-0.146, 0.013, 0.015),
              aro(-0.149, 0.019, 0.0205),
              aro(-0.128, 0.0198, 0.0213),
              aro(-0.06, 0.0256, 0.0264),
              aro(-0.008, 0.0264, 0.0274),
              aro(0.008, 0.0262, 0.0272),
            ],
            { lados: 8 },
          ),
          'primero',
        ),
        (_, y) => (y < -0.14 ? 0.82 : 1),
      ),
      celular: pintar(
        envolver(
          [aro(-0.25, 0.0225, 0.0035), aro(-0.165, 0.0225, 0.0035)].map((uno) => ({
            ...uno,
            z: 0.02,
            x: 0,
          })),
          {
            lados: 8,
            cuadrada: 7,
            cierraAbajo: true,
            cierraArriba: true,
          },
        ),
        'propio',
        0x1b1d22,
      ),
    },
  );

/** Con falda, de aquí para abajo se ve la piel. Lo de arriba va del color de la falda: si la roza, no se nota. */
const BAJO_LA_FALDA = -0.19;

const musloDeCerca = () =>
  armarParte(
    juntar(
      pintar(
        envolver(
          [
            aro(-muslo - 0.014, 0.034, 0.036),
            aro(-muslo + 0.02, 0.0365, 0.039),
            aro(BAJO_LA_FALDA, 0.0396, 0.0423),
          ],
          { lados: 8 },
        ),
        'segundo',
      ),
      pintar(
        envolver(
          [
            aro(BAJO_LA_FALDA, 0.0396, 0.0423),
            aro(-0.12, 0.0438, 0.0475),
            aro(-0.07, 0.045, 0.048),
            aro(-0.02, 0.0415, 0.0445),
            aro(0.008, 0.033, 0.036),
          ],
          { lados: 8, cierraArriba: true },
        ),
        'primero',
      ),
    ),
    {},
  );

/** Hasta dónde sube una media. */
const FIN_DE_MEDIA = -0.13;

const piernaDeCerca = () =>
  armarParte(
    // La rodilla cierra el hueco cuando la pierna se dobla.
    pintar(
      envolver(
        [
          aro(-0.03, 0.0305, 0.032),
          aro(0, 0.0315, 0.0345),
          aro(0.02, 0.026, 0.029),
          aro(0.033, 0.01, 0.012),
        ],
        {
          lados: 8,
          cierraArriba: true,
        },
      ),
      'primero',
    ),
    {
      pantalon: pintar(
        envolver(
          [
            aro(-pierna + 0.012, 0.022),
            aro(-pierna - 0.004, 0.0335, 0.036, 0.0345),
            aro(-pierna + 0.03, 0.0305, 0.0325, 0.032),
            aro(-0.13, 0.031, 0.032, 0.035),
            aro(-0.07, 0.034, 0.034, 0.039),
            aro(-0.02, 0.0345, 0.0365, 0.037),
            aro(0.008, 0.0335, 0.0355, 0.034),
          ],
          { lados: 8 },
        ),
        'primero',
      ),
      descubierta: juntar(
        pintar(
          envolver(
            [
              aro(FIN_DE_MEDIA - 0.004, 0.0225, 0.0225, 0.0265),
              aro(-0.1, 0.0265, 0.0245, 0.034),
              aro(-0.065, 0.0295, 0.0265, 0.0365),
              aro(-0.025, 0.0302, 0.031, 0.0325),
            ],
            { lados: 8 },
          ),
          'primero',
        ),
        pintar(
          envolver(
            [
              aro(-pierna - 0.012, 0.0185, 0.02),
              aro(-pierna + 0.02, 0.0175, 0.0185, 0.0195),
              aro(-0.165, 0.0198, 0.02, 0.0225),
              aro(FIN_DE_MEDIA, 0.0242, 0.024, 0.0285),
            ],
            { lados: 8 },
          ),
          'segundo',
        ),
      ),
    },
  );

/** El pie se apoya del talón a la punta: el centro de la suela queda adelante del tobillo. */
export const SUELA = { medio: (talon + punta) / 2, z: (punta - talon) / 2 };

const suela = (lados: number) =>
  pintar(
    envolver(
      [
        aro(-tobillo, 0.0235, SUELA.medio, SUELA.medio, SUELA.z),
        aro(-tobillo + 0.011, 0.0252, SUELA.medio - 0.001, SUELA.medio, SUELA.z),
      ],
      { lados, cuadrada: 2.6, cierraAbajo: true, cierraArriba: true },
    ),
    'segundo',
  );

const pieDeCerca = () =>
  armarParte(
    juntar(
      suela(12),
      pintar(
        envolver(
          [
            aro(-tobillo + 0.01, 0.0245, 0.069, 0.071, SUELA.z),
            aro(-0.022, 0.0238, 0.066, 0.071, SUELA.z),
            aro(-0.01, 0.0222, 0.05, 0.068, SUELA.z - 0.002),
            aro(0.002, 0.02, 0.022, 0.058, SUELA.z - 0.012),
            aro(0.012, 0.0195, 0.0105, 0.044, SUELA.z - 0.024),
          ],
          { lados: 12, cuadrada: 2.4 },
        ),
        'primero',
      ),
    ),
    {
      cordones: juntar(
        ...[0, 1, 2].map((i) => {
          const [y, z] = [-0.0115 + i * 0.0065, 0.072 - i * 0.0125];
          return pintar(
            tender([
              [
                [0.011, y - 0.002, z + 0.004],
                [0, y + 0.001, z + 0.0045],
                [-0.011, y - 0.002, z + 0.004],
              ],
              [
                [0.011, y, z],
                [0, y + 0.003, z],
                [-0.011, y, z],
              ],
            ]),
            'segundo',
          );
        }),
      ),
    },
  );

/** Las partes de quien está a pocos pasos: con cara, manos, zapatos y ropa. */
export const crearPartesDeCerca = () => ({
  tronco: troncoDeCerca(),
  cabeza: cabezaDeCerca(),
  falda: armarParte(falda(24, true), {}, CAMBIOS),
  muslo: musloDeCerca(),
  pierna: piernaDeCerca(),
  pie: pieDeCerca(),
  brazo: brazoDeCerca(),
  antebrazo: antebrazoDeCerca(),
});
