import type { BufferGeometry } from 'three';
import { CUERPO, type Postura } from '../gente/andar.ts';
import type { Vector } from '../malla/malla.ts';
import { armarParte, aro, envolver, juntar, pintar, tender } from './arcilla.ts';
import { cabezaDeCerca } from './cabeza.ts';
import { CAMBIOS, troncoDeCerca } from './torso.ts';

const { muslo, pierna, tobillo, talon, punta, brazo } = CUERPO;
const BORDE_FALDA = { radio: 0.13, y: -0.225, fondo: 0.86 };

/** Cuánto se abre la falda hacia adelante y atrás para que la pierna no la atraviese. */
export function abrirFalda({ sentada, tronco, muslos }: Postura): number {
  // Sentada, la tela descansa sobre las piernas.
  if (sentada) return 0.55;
  const { radio, y, fondo } = BORDE_FALDA;
  const [x, , z] = tronco.frente;
  const inclinaciones = muslos.map(({ arriba }) => Math.abs(arriba[0] * x + arriba[2] * z));
  const pierna = Math.max(...inclinaciones) * -y + 0.055;
  return Math.min(Math.max(pierna / (radio * fondo), 1), 1.4);
}

/*
 * Todas las medidas van en partes de la altura. Cada parte se apoya en el origen de su hueso y mira hacia
 * +z; las extremidades cuelgan hacia abajo.
 */

/** Con pliegues, y más clara donde sobresalen. */
export const falda = (lados: number, plisada: boolean): BufferGeometry => {
  const altos = [
    [BORDE_FALDA.y, BORDE_FALDA.radio],
    [-0.15, 0.123],
    [-0.08, 0.1155],
    [-0.03, 0.109],
    [0.012, 0.102],
    // La pretina se cierra sobre la camisa.
    [0.03, 0.0935],
  ] as const;
  return pintar(
    tender(
      altos.map(([y, radio], fila) =>
        Array.from({ length: lados }, (_, i): Vector => {
          const angulo = (i / lados) * Math.PI * 2;
          const hondo = plisada && i % 2 === 1 ? 1 - 0.05 * Math.max(1 - fila / 4, 0) : 1;
          return [
            Math.sin(angulo) * radio * hondo,
            y,
            Math.cos(angulo) * radio * hondo * BORDE_FALDA.fondo,
          ];
        }),
      ),
      true,
    ),
    'primero',
  );
};

// Las extremidades. Las de cerca llevan ropa y piel aparte.

/** Desde esa altura hacia abajo, el brazo ya no tiene manga corta. */
const FIN_DE_MANGA = -0.098;

const brazoDeCerca = () =>
  armarParte(
    pintar(
      envolver(
        [
          aro(-0.06, 0.0312, 0.0335),
          aro(-0.025, 0.0295, 0.0345),
          aro(0, 0.0245, 0.032),
          aro(0.011, 0.016, 0.0235),
          aro(0.016, 0.006, 0.009),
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
              aro(FIN_DE_MANGA, 0.033, 0.0345),
              aro(-0.06, 0.0312, 0.0335),
            ],
            { lados: 8 },
          ),
          'primero',
        ),
        pintar(
          envolver(
            [
              aro(-brazo - 0.018, 0.01),
              aro(-brazo - 0.009, 0.0205),
              aro(-brazo + 0.006, 0.0245),
              aro(-0.12, 0.0262, 0.0272),
              aro(-0.082, 0.0275, 0.029),
            ],
            { lados: 8, cierraAbajo: true },
          ),
          'segundo',
        ),
      ),
      larga: pintar(
        envolver(
          [
            aro(-brazo - 0.02, 0.01),
            aro(-brazo - 0.01, 0.0225),
            aro(-brazo + 0.006, 0.0272, 0.0278),
            aro(-0.1, 0.0296, 0.0312),
            aro(-0.06, 0.0312, 0.0335),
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
          aro(-0.236, 0.003, 0.006, 0.005, 0.004),
          aro(-0.229, 0.0068, 0.0125, 0.011, 0.004),
          aro(-0.21, 0.0085, 0.0165, 0.0155, 0.003),
          aro(-0.19, 0.0098, 0.018, 0.018, 0.001),
          aro(-0.17, 0.0108, 0.0175, 0.0175),
          aro(-0.152, 0.0115, 0.0135),
          aro(-0.138, 0.0125, 0.0135),
        ],
        { lados: 8, cierraAbajo: true },
      ),
      'segundo',
    ),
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
            aro(-0.012, 0.0246, 0.025),
            aro(0.006, 0.023, 0.0235),
            aro(0.018, 0.012, 0.012),
          ],
          { lados: 8, cierraArriba: true },
        ),
        'primero',
      ),
      mano(),
    ),
    {
      // El puño de una manga larga, más ancho que la muñeca.
      puno: pintar(
        envolver(
          [
            aro(-0.146, 0.013, 0.015),
            aro(-0.149, 0.019, 0.0205),
            aro(-0.128, 0.0195, 0.021),
            aro(-0.06, 0.0262, 0.0268),
            aro(-0.005, 0.0272, 0.0278),
            aro(0.012, 0.0225, 0.023),
          ],
          { lados: 8 },
        ),
        'primero',
        0xf0f0f0,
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
const BAJO_LA_FALDA = -0.17;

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
            aro(-0.07, 0.0465, 0.0515),
            aro(-0.02, 0.0455, 0.053),
            aro(0.012, 0.035, 0.044),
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
