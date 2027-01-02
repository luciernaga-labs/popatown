import type { BufferGeometry } from 'three';
import type { Vector } from '../malla/malla.ts';
import {
  type Aro,
  armarParte,
  aro,
  envolver,
  juntar,
  LADOS,
  type ParteDelCuerpo,
  pintar,
  sombrear,
  tender,
} from './arcilla.ts';

// El tronco, desde la cadera.

/** Una camisa por fuera, que en los hombros baja como una espalda y no como un cajón. */
export const TRONCO: readonly Aro[] = [
  aro(-0.023, 0.1, 0.0815, 0.081),
  aro(0.02, 0.096, 0.0725, 0.0755),
  aro(0.06, 0.0895, 0.0645, 0.066),
  aro(0.105, 0.085, 0.061, 0.0575),
  aro(0.16, 0.0885, 0.064, 0.06),
  aro(0.215, 0.098, 0.0685, 0.0655),
  aro(0.256, 0.107, 0.0635, 0.066),
  aro(0.284, 0.1175, 0.0555, 0.061),
  aro(0.305, 0.1165, 0.047, 0.0535),
  aro(0.321, 0.094, 0.0415, 0.0475),
  aro(0.333, 0.058, 0.037, 0.0415),
  aro(0.34, 0.0365, 0.034, 0.0365),
];
/** Lo que baja la camisa. */
const RUEDO = -0.023;

/**
 * Las arrugas: nacen en la axila, se recogen en la cintura y se abren en el ruedo. Bajo los brazos llega menos luz. Son
 * solo sombra, y no cuestan triángulos.
 */
const arrugas = (x: number, y: number, z: number): number => {
  const angulo = Math.atan2(x, z);
  const cerca = (alto: number, tanto: number) => Math.exp(-(((y - alto) / tanto) ** 2));
  const costado = Math.abs(Math.sin(angulo)) ** 4;
  const pliegue = 0.5 + 0.5 * Math.sin(angulo * 5 + y * 42 + Math.sin(angulo * 3) * 1.5);
  return (
    1 -
    0.16 * costado * cerca(0.2, 0.09) -
    pliegue * (0.13 * cerca(0.09, 0.05) + 0.1 * cerca(RUEDO, 0.05)) -
    0.07 * cerca(RUEDO, 0.012)
  );
};
const ABERTURA = 2.3;

/** Hasta dónde sale la barriga hacia adelante y a los lados, y a qué altura. */
const BARRIGA = { adelante: 0.052, lado: 0.026, y: 0.078 };

/** Cuánto empuja la barriga más grande a un punto del tronco, o a lo que se apoya en él. */
function correrPorBarriga(x: number, y: number, z: number): Vector {
  const radio = Math.hypot(x, z) || 1;
  // Baja despacio hacia el pecho y cae casi recta hacia el borde de la camisa.
  const altura = (y - BARRIGA.y) / (y > BARRIGA.y ? 0.1 : 0.14);
  const cuanto = Math.exp(-altura * altura);
  const adelante = Math.max(z / radio, 0) ** 0.8;
  return [(x / radio) * BARRIGA.lado * cuanto, 0, adelante * BARRIGA.adelante * cuanto];
}

/** Hombros y cintura más angostos, y cadera más ancha. */
function correrPorCurvas(x: number, y: number, z: number): Vector {
  const cerca = (alto: number, tanto: number) => Math.exp(-(((y - alto) / tanto) ** 2));
  const ancho = 0.06 * cerca(-0.02, 0.05) - 0.1 * cerca(0.11, 0.05) - 0.06 * cerca(0.28, 0.04);
  const pecho = z > 0 ? 0.011 * cerca(0.205, 0.035) * Math.max(1 - (x / 0.09) ** 2, 0) : 0;
  return [x * ancho, 0, pecho - z * 0.08 * cerca(0.11, 0.05)];
}

/** El tronco solo se corre en sus aros y va recto entre ellos: lo que se le pone encima tiene que ir igual. */
const comoLosAros =
  (correr: (x: number, y: number, z: number) => Vector) =>
  (x: number, y: number, z: number): Vector => {
    const i = TRONCO.findIndex((uno) => uno.y >= y);
    const [antes, despues] = [TRONCO[i - 1], TRONCO[i]];
    if (!antes || !despues) return correr(x, y, z);
    const parte = (y - antes.y) / (despues.y - antes.y);
    const [a, b] = [correr(x, antes.y, z), correr(x, despues.y, z)];
    return [a[0] + (b[0] - a[0]) * parte, 0, a[2] + (b[2] - a[2]) * parte];
  };

export const CAMBIOS = {
  barriga: comoLosAros(correrPorBarriga),
  curvas: comoLosAros(correrPorCurvas),
};

const troncoEn = (y: number): Aro => {
  const i = Math.max(
    TRONCO.findIndex((uno) => uno.y >= y),
    1,
  );
  const [antes, despues] = [TRONCO[i - 1], TRONCO[i]];
  if (!antes || !despues) return aro(y, 0);
  const parte = (y - antes.y) / (despues.y - antes.y);
  const mezclar = (cual: 'ancho' | 'adelante' | 'atras') =>
    (antes[cual] ?? 0) + ((despues[cual] ?? 0) - (antes[cual] ?? 0)) * parte;
  return aro(y, mezclar('ancho'), mezclar('adelante'), mezclar('atras'));
};

/** Un punto sobre la ropa, a tanta distancia de ella. */
export function sobreElTronco(x: number, y: number, afuera: number, atras = false): Vector {
  const { ancho, adelante, atras: fondo = adelante } = troncoEn(y);
  const lado = Math.min(Math.abs(x) / ancho, 0.98);
  const hondo = (1 - lado ** ABERTURA) ** (1 / ABERTURA);
  return [x, y, atras ? -(hondo * fondo + afuera) : hondo * adelante + afuera];
}

/** Una cinta sobre la ropa que pasa por esos puntos. */
export const cinta = (
  puntos: readonly Vector[],
  [dx, dy]: readonly [number, number],
): BufferGeometry =>
  tender([
    puntos.map(([x, y, z]): Vector => [x - dx, y - dy, z]),
    puntos.map(([x, y, z]): Vector => [x + dx, y + dy, z]),
  ]);

const correas = () =>
  LADOS.map((lado) =>
    pintar(
      cinta(
        [
          sobreElTronco(lado * 0.062, 0.15, 0.004),
          sobreElTronco(lado * 0.06, 0.2, 0.004),
          sobreElTronco(lado * 0.058, 0.25, 0.004),
          sobreElTronco(lado * 0.056, 0.29, 0.005),
          sobreElTronco(lado * 0.055, 0.316, 0.006),
          [lado * 0.055, 0.339, 0.012],
          [lado * 0.055, 0.339, -0.018],
          sobreElTronco(lado * 0.055, 0.316, 0.006, true),
          sobreElTronco(lado * 0.055, 0.27, 0.005, true),
        ],
        [0.0105, 0],
      ),
      'tercero',
      0xc8c8c8,
    ),
  );

/** En la espalda, con una correa en cada hombro. */
const morral = (lados: number) =>
  juntar(
    pintar(
      envolver(
        [
          aro(0.085, 0.06, 0.028, 0.034, -0.096),
          aro(0.098, 0.072, 0.034, 0.044, -0.096),
          aro(0.2, 0.074, 0.034, 0.046, -0.096),
          aro(0.268, 0.064, 0.03, 0.036, -0.092),
          aro(0.288, 0.04, 0.02, 0.02, -0.088),
        ],
        { lados, cuadrada: 3.6, cierraAbajo: true, cierraArriba: true },
      ),
      'tercero',
    ),
    pintar(
      envolver(
        [
          aro(0.105, 0.05, 0.014, 0.017, -0.142),
          aro(0.165, 0.052, 0.014, 0.018, -0.142),
          aro(0.182, 0.046, 0.01, 0.009, -0.14),
        ],
        { lados, cuadrada: 3.6, cierraAbajo: true, cierraArriba: true },
      ),
      'tercero',
      0xd6d6d6,
    ),
  );

/** Al frente de la cadera, con la correa desde el otro hombro. */
const bolso = (lados: number) =>
  juntar(
    pintar(
      envolver(
        [
          aro(-0.052, 0.04, 0.012, 0.012, 0.074, -0.072),
          aro(-0.044, 0.045, 0.017, 0.015, 0.074, -0.072),
          aro(0.012, 0.043, 0.015, 0.013, 0.074, -0.072),
          aro(0.022, 0.037, 0.006, 0.006, 0.074, -0.072),
        ],
        { lados, cuadrada: 3.6, cierraAbajo: true, cierraArriba: true },
      ),
      'tercero',
    ),
    pintar(
      cinta(
        [
          [-0.09, 0.015, 0.066],
          sobreElTronco(-0.062, 0.08, 0.005),
          sobreElTronco(-0.03, 0.15, 0.005),
          sobreElTronco(0.004, 0.22, 0.005),
          sobreElTronco(0.034, 0.275, 0.005),
          sobreElTronco(0.05, 0.314, 0.006),
          [0.057, 0.338, 0.012],
          [0.057, 0.338, -0.018],
          sobreElTronco(0.05, 0.314, 0.006, true),
          sobreElTronco(0.034, 0.275, 0.005, true),
          sobreElTronco(0.012, 0.22, 0.005, true),
          sobreElTronco(-0.03, 0.14, 0.005, true),
          sobreElTronco(-0.07, 0.05, 0.005, true),
          [-0.104, 0.012, -0.01],
        ],
        [0.0085, -0.005],
      ),
      'tercero',
      0xd0d0d0,
    ),
  );

/** Peto y falda corta, con la tira que pasa por el cuello. Más largo atravesaría las piernas al sentarse. */
const delantal = (columnas: number) => {
  const tela = (altos: readonly number[], medio: number, afuera: number) =>
    tender(
      altos.map((y) =>
        Array.from({ length: columnas }, (_, i) =>
          sobreElTronco((i / (columnas - 1) - 0.5) * 2 * medio, Math.max(y, RUEDO), afuera),
        ).map(([x, , z]): Vector => [x, y, z]),
      ),
    );
  return juntar(
    pintar(tela([-0.07, -0.042, 0.02, 0.07, 0.115], 0.078, 0.006), 'tercero'),
    pintar(tela([0.115, 0.17, 0.225, 0.262], 0.05, 0.006), 'tercero'),
    pintar(tela([0.105, 0.118], 0.08, 0.008), 'tercero', 0xc4c4c4),
    ...LADOS.map((lado) =>
      pintar(
        cinta(
          [
            sobreElTronco(lado * 0.044, 0.262, 0.006),
            sobreElTronco(lado * 0.043, 0.3, 0.007),
            [lado * 0.043, 0.337, 0.012],
            [lado * 0.036, 0.341, -0.03],
          ],
          [0.0065, 0],
        ),
        'tercero',
        0xd8d8d8,
      ),
    ),
  );
};

/** Dos puntas de cuello, la tapa de los botones y los botones. */
const camisa = () =>
  juntar(
    ...LADOS.map((lado) =>
      pintar(
        tender([
          [
            [lado * 0.002, 0.327, 0.0455],
            [lado * 0.03, 0.308, 0.0545],
          ],
          [
            [lado * 0.004, 0.336, 0.0445],
            [lado * 0.041, 0.327, 0.0425],
          ],
          [
            [lado * 0.006, 0.344, 0.0405],
            [lado * 0.041, 0.344, 0.016],
          ],
        ]),
        'primero',
        0xe2e2e2,
      ),
    ),
    pintar(
      cinta(
        [-0.022, 0.02, 0.08, 0.14, 0.2, 0.26, 0.3, 0.326].map((y) => sobreElTronco(0, y, 0.0022)),
        [0.0065, 0],
      ),
      'primero',
      0xf6f6f6,
    ),
    ...[0.01, 0.07, 0.13, 0.19, 0.25].map((y) => {
      const [x, , z] = sobreElTronco(0, y, 0.0032);
      const r = 0.0028;
      const boton = cinta(
        [
          [x, y - r, z],
          [x, y + r, z],
        ],
        [r, 0],
      );
      return pintar(boton, 'propio', 0xe9e4d8);
    }),
  );

/** Saco de capucha: la capucha caída en la espalda, el resorte de abajo y el bolsillo. */
const saco = () =>
  juntar(
    pintar(
      envolver(
        [
          aro(0.292, 0.06, 0.03, 0.07, -0.012),
          aro(0.312, 0.07, 0.036, 0.074, -0.01),
          aro(0.334, 0.063, 0.042, 0.066, -0.006),
          aro(0.346, 0.05, 0.04, 0.052, -0.002),
          aro(0.338, 0.04, 0.036, 0.04),
        ],
        { lados: 14 },
      ),
      'primero',
      0xe4e4e4,
    ),
    pintar(
      envolver([aro(-0.035, 0.093, 0.074, 0.075), aro(-0.007, 0.1005, 0.0805, 0.0815)], {
        lados: 16,
        cuadrada: ABERTURA,
      }),
      'primero',
      0xcfcfcf,
    ),
    pintar(
      tender(
        [0.005, 0.06, 0.075].map((y, i) =>
          [-1, -0.4, 0.4, 1].map((lado) =>
            sobreElTronco(lado * (i === 0 ? 0.056 : i === 1 ? 0.046 : 0.034), y, 0.0045),
          ),
        ),
      ),
      'primero',
      0xd8d8d8,
    ),
  );

/** Chaqueta abierta: por delante se ve la camiseta, y el borde de la tela queda por encima de ella. */
const chaqueta = () => {
  const altos = [-0.022, 0.02, 0.06, 0.105, 0.16, 0.215, 0.256, 0.303, 0.331];
  const abre = (y: number) => 0.034 - 0.045 * Math.max(y - 0.05, 0);
  const franja = (desde: number, hasta: number, afuera: number, lado = 1) =>
    tender(
      altos.map((y) => {
        const fila = [desde, (desde + hasta) / 2, hasta].map((parte) =>
          sobreElTronco(lado * parte * abre(y), y, afuera),
        );
        return lado > 0 ? fila : fila.toReversed();
      }),
    );
  return juntar(
    pintar(franja(-1, 1, 0.0025), 'propio', 0xe4e1d8),
    ...LADOS.map((lado) => pintar(franja(0.9, 1.35, 0.0065, lado), 'primero', 0xc4c4c4)),
  );
};

/** Dos rayas claras de lado a lado, como en una camiseta deportiva. */
const rayas = () =>
  juntar(
    ...[0.178, 0.206].map((y) =>
      pintar(
        envolver(
          [y, y + 0.016].map((alto): Aro => {
            const { ancho, adelante, atras = adelante } = troncoEn(alto);
            return aro(alto, ancho + 0.002, adelante + 0.002, atras + 0.002);
          }),
          { lados: 16, cuadrada: ABERTURA },
        ),
        'propio',
        0xe9e6df,
      ),
    ),
  );

export function troncoDeCerca(): ParteDelCuerpo {
  return armarParte(
    juntar(
      sombrear(pintar(envolver(TRONCO, { lados: 16, cuadrada: ABERTURA }), 'primero'), arrugas),
      // El cuello de la camiseta, y por dentro más oscuro.
      pintar(
        envolver(
          [
            aro(0.335, 0.0405, 0.0365, 0.039),
            aro(0.3435, 0.0355, 0.0335, 0.0355),
            aro(0.334, 0.031, 0.029, 0.031),
          ],
          { lados: 14 },
        ),
        'primero',
        0xd0d0d0,
      ),
      // La cadera, del color del pantalón. Queda por dentro de los muslos: si sale, se ve como una mancha bajo la camisa.
      pintar(
        envolver(
          [
            aro(-0.046, 0.05, 0.022, 0.026),
            aro(-0.037, 0.082, 0.036, 0.042),
            aro(-0.012, 0.09, 0.056, 0.066),
          ],
          { lados: 14, cuadrada: ABERTURA, cierraAbajo: true },
        ),
        'segundo',
      ),
    ),
    {
      morral: juntar(morral(8), ...correas()),
      bolso: bolso(8),
      delantal: delantal(7),
      camisa: camisa(),
      saco: saco(),
      rayas: rayas(),
      chaqueta: chaqueta(),
    },
    CAMBIOS,
  );
}
