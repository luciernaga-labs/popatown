import type { BufferGeometry } from 'three';
import type { Vector } from '../malla/malla.ts';
import {
  type Aro,
  armarParte,
  aro,
  bola,
  envolver,
  juntar,
  LADOS,
  type ParteDelCuerpo,
  pintar,
  sombrear,
  tender,
} from './arcilla.ts';

// La cabeza, desde la base del cuello.

export const CABEZA: readonly Aro[] = [
  aro(0.022, 0.015, 0.014, 0.016, 0.022),
  aro(0.027, 0.026, 0.024, 0.024, 0.02),
  aro(0.042, 0.0385, 0.038, 0.042, 0.012),
  aro(0.058, 0.0455, 0.0435, 0.052, 0.009),
  aro(0.076, 0.0495, 0.0455, 0.059, 0.007),
  aro(0.094, 0.0515, 0.045, 0.063, 0.005),
  aro(0.112, 0.0515, 0.0475, 0.063, 0.004),
  aro(0.129, 0.0475, 0.0445, 0.058, 0.003),
  aro(0.146, 0.0375, 0.0345, 0.046, 0.002),
  aro(0.158, 0.022, 0.02, 0.027, 0),
  aro(0.163, 0.006, 0.006, 0.007, -0.002),
];
const CORONILLA = 0.163;

function cabezaEn(y: number): Aro {
  const [primero] = CABEZA;
  const i = CABEZA.findIndex((uno) => uno.y >= y);
  const [antes, despues] = [CABEZA[i - 1], CABEZA[i]];
  if (!antes || !despues) return (i === 0 ? primero : CABEZA.at(-1)) ?? aro(y, 0);
  const parte = (y - antes.y) / (despues.y - antes.y);
  const mezclar = (cual: 'ancho' | 'adelante' | 'atras' | 'z') =>
    (antes[cual] ?? 0) + ((despues[cual] ?? 0) - (antes[cual] ?? 0)) * parte;
  return aro(y, mezclar('ancho'), mezclar('adelante'), mezclar('atras'), mezclar('z'));
}

/** Un punto por encima de la cabeza. El ángulo se cuenta desde la nariz. */
function sobreLaCabeza(y: number, angulo: number, afuera: number): Vector {
  const { ancho, adelante, atras = adelante, z = 0 } = cabezaEn(Math.min(y, CORONILLA));
  const [seno, coseno] = [Math.sin(angulo), Math.cos(angulo)];
  return [seno * (ancho + afuera), y, z + coseno * ((coseno > 0 ? adelante : atras) + afuera)];
}

/** Una mancha pegada a la cara: el ojo, la ceja o la boca. */
function enLaCara(
  contorno: readonly (readonly [x: number, y: number])[],
  afuera: number,
): BufferGeometry {
  const pegar = ([x, y]: readonly [number, number]): Vector => {
    const { ancho, adelante, z = 0 } = cabezaEn(y);
    return [x, y, z + adelante * Math.sqrt(Math.max(1 - (x / ancho) ** 2, 0)) + afuera];
  };
  const mitad = contorno.length / 2;
  const [abajo, arriba] = [contorno.slice(0, mitad), contorno.slice(mitad)];
  return tender([abajo.map(pegar), arriba.map(pegar)]);
}

/** Un óvalo en la cara, en dos filas: la de abajo y la de arriba. */
export function ovalo(
  [cx, cy]: readonly [number, number],
  [rx, ry]: readonly [number, number],
  afuera: number,
  puntos = 6,
): BufferGeometry {
  const fila = (lado: number) =>
    Array.from({ length: puntos }, (_, i): readonly [number, number] => {
      const angulo = Math.PI * (i / (puntos - 1));
      return [cx - Math.cos(angulo) * rx, cy + lado * Math.sin(angulo) * ry];
    });
  return enLaCara([...fila(-1), ...fila(1)], afuera);
}

/** Una tira que sigue una curva en la cara. */
const raya = (
  puntos: readonly (readonly [x: number, y: number, medio: number])[],
  afuera: number,
) =>
  enLaCara(
    [
      ...puntos.map(([x, y, medio]) => [x, y - medio] as const),
      ...puntos.map(([x, y, medio]) => [x, y + medio] as const),
    ],
    afuera,
  );

export const OJO = { x: 0.0195, y: 0.0885 };

const cara = () =>
  LADOS.flatMap((lado) => {
    const centro = [lado * OJO.x, OJO.y] as const;
    const deAdentroAfuera = (puntos: readonly (readonly [number, number, number])[]) =>
      (lado > 0 ? puntos : puntos.toReversed()).map(([x, y, m]) => [lado * x, y, m] as const);
    return [
      pintar(ovalo(centro, [0.0092, 0.0062], 0.0006), 'propio', 0xe4ded4),
      pintar(ovalo(centro, [0.0058, 0.006], 0.0012), 'propio', 0x2c1b12),
      pintar(ovalo([centro[0] + 0.0017, OJO.y + 0.0022], [0.0014, 0.0014], 0.0018, 3), 'propio'),
      // El párpado: sin él, la mirada queda asustada.
      pintar(
        raya(
          deAdentroAfuera([
            [0.0098, 0.0912, 0.0006],
            [0.0145, 0.0944, 0.0012],
            [0.0205, 0.0953, 0.0014],
            [0.0262, 0.0936, 0.0013],
            [0.0295, 0.0905, 0.0007],
          ]),
          0.0016,
        ),
        'primero',
        0x6f5c55,
      ),
      pintar(
        raya(
          deAdentroAfuera([
            [0.0095, 0.1035, 0.0016],
            [0.0165, 0.1062, 0.0022],
            [0.0245, 0.1064, 0.0018],
            [0.0305, 0.1035, 0.0008],
          ]),
          0.0016,
        ),
        'segundo',
      ),
      pintar(bola([0.005, 0.0125, 0.0085], [lado * 0.0515, 0.084, 0], 6, 4), 'primero', 0xf0e2dc),
    ];
  });

const nariz = () =>
  pintar(
    envolver(
      [
        aro(0.0675, 0.0045, 0.004, 0.006, 0.05),
        aro(0.0715, 0.0085, 0.009, 0.006, 0.0505),
        aro(0.0775, 0.006, 0.0085, 0.006, 0.0495),
        aro(0.0875, 0.0036, 0.004, 0.005, 0.0485),
        aro(0.0985, 0.003, 0.0005, 0.004, 0.0485),
      ],
      { lados: 8, cierraAbajo: true, cierraArriba: true },
    ),
    'primero',
    0xfaf0ec,
  );

const boca = () =>
  juntar(
    pintar(
      raya(
        [
          [-0.0165, 0.0565, 0.0006],
          [-0.0095, 0.0535, 0.0021],
          [0, 0.0523, 0.0027],
          [0.0095, 0.0535, 0.0021],
          [0.0165, 0.0565, 0.0006],
        ],
        0.0012,
      ),
      'primero',
      0xd08a80,
    ),
    // La línea entre los labios, un poco hacia arriba en las puntas.
    pintar(
      raya(
        [
          [-0.018, 0.0578, 0.0006],
          [-0.0095, 0.0546, 0.0007],
          [0, 0.0538, 0.0007],
          [0.0095, 0.0546, 0.0007],
          [0.018, 0.0578, 0.0006],
        ],
        0.0019,
      ),
      'primero',
      0x7a4a42,
    ),
  );

export const cuelloDe = (lados: number) =>
  sombrear(
    pintar(
      envolver(
        [aro(-0.032, 0.033, 0.022, 0.028), aro(-0.012, 0.029, 0.027), aro(0.04, 0.0275, 0.0265)],
        { lados },
      ),
      'primero',
      0xe8dcd6,
    ),
    // La cabeza le hace sombra.
    (_, y) => (y > 0 ? 0.72 : 1),
  );

/** Hasta dónde baja el pelo según el ángulo desde la nariz, de 0 a π. */
type Linea = (angulo: number) => number;
export const LINEA_CORTA: Linea = (angulo) => {
  const alto = [
    [0, 0.1365],
    [0.55, 0.132],
    [0.95, 0.117],
    [1.2, 0.085],
    [1.45, 0.09],
    [1.8, 0.07],
    [Math.PI, 0.04],
  ] as const;
  const i = alto.findIndex(([hasta]) => hasta >= angulo);
  const [antes, despues] = [alto[i - 1] ?? alto[0], alto[i] ?? alto[6]];
  const largo = despues[0] - antes[0];
  return antes[1] + (despues[1] - antes[1]) * (largo > 0 ? (angulo - antes[0]) / largo : 0);
};

/** Pelo que sale de su línea y sube hasta la coronilla. */
export function pelo(
  linea: Linea,
  grueso: (angulo: number, sube: number) => number,
  { lados, filas, tope = CORONILLA }: { lados: number; filas: number; tope?: number },
): BufferGeometry {
  const malla = tender(
    Array.from({ length: filas }, (_, fila) => {
      const sube = fila / (filas - 1);
      return Array.from({ length: lados }, (_, i): Vector => {
        const angulo = (i / lados) * Math.PI * 2;
        const [desde, abierto] = [
          linea(Math.min(angulo, Math.PI * 2 - angulo)),
          Math.sin(sube * 1.33),
        ];
        const y = desde + (Math.max(tope, desde) - desde) * abierto;
        const afuera = grueso(angulo, sube);
        const [x, , z] = sobreLaCabeza(y, angulo, afuera);
        return [x, y + afuera * 0.8 * sube ** 2, z];
      });
    }).concat([
      Array.from({ length: lados }, (): Vector => [0, tope + grueso(0, 1) + 0.0025, -0.002]),
    ]),
    true,
  );
  // Un mechón sí y otro no, y el borde en sombra: así no parece un casco.
  return sombrear(pintar(malla, 'segundo'), (x, y, z) => {
    const angulo = Math.atan2(x, z);
    const mechon = 0.5 + 0.5 * Math.cos((angulo * lados) / 2 + Math.sin(angulo * 3));
    return 1 - 0.34 * mechon * Math.min((tope - y) / 0.03, 1);
  });
}

/** En el borde nace pegado a la piel. */
export const parejo =
  (ancho: number): ((angulo: number, sube: number) => number) =>
  (_, sube) =>
    sube === 0 ? 0.0012 : ancho;

/** Una cortina de pelo por detrás y a los lados, desde la cabeza hasta `abajo`. */
export function melena(
  abajo: number,
  abierta: number,
  columnas: number,
  filas: number,
): BufferGeometry {
  const arriba = 0.125;
  return pintar(
    tender(
      Array.from({ length: filas }, (_, fila) => {
        const sube = fila / (filas - 1);
        const y = abajo + (arriba - abajo) * sube;
        return Array.from({ length: columnas }, (_, i): Vector => {
          const vuelta = i / (columnas - 1);
          const angulo = 1.28 + vuelta * (Math.PI * 2 - 2.56);
          const [x, , z] = sobreLaCabeza(Math.max(y, 0.088), angulo, 0.0085);
          // Abajo se recoge hacia la espalda y no se mete en los hombros.
          const suelta = Math.max((0.07 - y) / 0.12, 0);
          return [
            x * (1 - suelta * 0.1 * (1 - abierta)),
            y,
            z * (1 + suelta * 0.12) - suelta * 0.012,
          ];
        });
      }),
    ),
    'segundo',
    0xeeeeee,
  );
}

const trenza = (lado: number) =>
  pintar(
    envolver(
      [
        aro(-0.062, 0.004, 0.004, 0.004, 0.014, lado * 0.058),
        aro(-0.048, 0.0115, 0.011, 0.011, 0.012, lado * 0.058),
        aro(-0.03, 0.0085, 0.008, 0.008, 0.008, lado * 0.058),
        aro(-0.01, 0.013, 0.012, 0.012, 0.002, lado * 0.059),
        aro(0.012, 0.0095, 0.009, 0.009, -0.004, lado * 0.06),
        aro(0.034, 0.0135, 0.0125, 0.0125, -0.008, lado * 0.058),
        aro(0.062, 0.01, 0.01, 0.01, -0.01, lado * 0.05),
      ],
      { lados: 6, cierraAbajo: true },
    ),
    'segundo',
  );

export const COLA: readonly Aro[] = [
  aro(-0.03, 0.004, 0.004, 0.004, -0.09),
  aro(-0.01, 0.015, 0.013, 0.013, -0.092),
  aro(0.03, 0.0215, 0.018, 0.018, -0.093),
  aro(0.075, 0.021, 0.017, 0.017, -0.088),
  aro(0.105, 0.013, 0.011, 0.011, -0.073),
  aro(0.118, 0.008, 0.008, 0.008, -0.056),
];

const gafas = () =>
  juntar(
    ...LADOS.flatMap((lado) => {
      const marco = Array.from({ length: 10 }, (_, i) => {
        const angulo = (i / 10) * Math.PI * 2;
        return [Math.cos(angulo), Math.sin(angulo)] as const;
      });
      const aroDe = (radio: number) =>
        marco.map(
          ([a, b]): Vector => [
            lado * 0.0205 + a * 0.0145 * radio,
            0.0875 + b * 0.0115 * radio,
            0.056 - Math.abs(lado * 0.0205 + a * 0.0145) * 0.12,
          ],
        );
      return [
        pintar(tender([aroDe(0.84), aroDe(1)], true), 'propio', 0x1d1b1c),
        pintar(
          tender([
            [
              [lado * 0.0345, 0.0885, 0.0518],
              [lado * 0.0545, 0.0885, 0.004],
            ],
            [
              [lado * 0.0345, 0.0915, 0.0518],
              [lado * 0.0545, 0.0915, 0.004],
            ],
          ]),
          'propio',
          0x1d1b1c,
        ),
      ];
    }),
    pintar(
      tender([
        [
          [-0.0065, 0.0885, 0.0565],
          [0.0065, 0.0885, 0.0565],
        ],
        [
          [-0.0065, 0.0908, 0.0565],
          [0.0065, 0.0908, 0.0565],
        ],
      ]),
      'propio',
      0x1d1b1c,
    ),
  );

const bigote = () =>
  pintar(
    raya(
      [
        [-0.0165, 0.0585, 0.0008],
        [-0.0095, 0.0622, 0.0024],
        [0, 0.0635, 0.0024],
        [0.0095, 0.0622, 0.0024],
        [0.0165, 0.0585, 0.0008],
      ],
      0.0028,
    ),
    'segundo',
  );

/** Pegada a la mandíbula, de una patilla a la otra. */
const barba = () => {
  const columnas = 13;
  const fila = (alto: (lejos: number) => number, afuera: number) =>
    Array.from({ length: columnas }, (_, i): Vector => {
      const angulo = (i / (columnas - 1) - 0.5) * 2.7;
      return sobreLaCabeza(alto(Math.abs(angulo) / 1.35), angulo, afuera);
    });
  return pintar(
    tender([
      fila(() => 0.0235, 0.0005),
      fila((lejos) => 0.03 + lejos * 0.008, 0.003),
      fila((lejos) => 0.043 + lejos ** 2 * 0.045, 0.0008),
    ]),
    'segundo',
  );
};

export const gorra = (lados: number, filas: number) =>
  juntar(
    pintar(
      pelo(
        (angulo) => 0.121 - angulo * 0.0035,
        (_, sube) => 0.015 + 0.001 * Math.sin(sube * Math.PI),
        { lados, filas, tope: 0.161 },
      ),
      'tercero',
    ),
    pintar(
      tender(
        [0, 1].map((afuera) =>
          Array.from({ length: filas * 2 - 1 }, (_, i): Vector => {
            const angulo = (i / (filas * 2 - 2) - 0.5) * 2.1;
            const [x, , z] = sobreLaCabeza(0.121, angulo, 0.014);
            const baja = 0.006 + 0.012 * Math.abs(angulo);
            return [
              x * (1 + afuera * 0.02),
              0.123 - afuera * baja,
              z + afuera * 0.05 * Math.cos(angulo) ** 0.6,
            ];
          }),
        ),
      ),
      'tercero',
      0xd2d2d2,
    ),
  );

export const COPA: readonly Aro[] = [
  aro(0.122, 0.064, 0.063, 0.073),
  aro(0.166, 0.054, 0.052, 0.063),
  aro(0.176, 0.044, 0.042, 0.053),
];
export const ALA: readonly Aro[] = [
  aro(0.124, 0.115, 0.112, 0.118),
  aro(0.119, 0.09, 0.09, 0.098),
  aro(0.124, 0.062, 0.061, 0.071),
];
const sombrero = (lados: number) =>
  juntar(
    pintar(envolver(COPA, { lados, cierraArriba: true }), 'tercero'),
    pintar(
      envolver([aro(0.127, 0.0655, 0.0645, 0.0745), aro(0.138, 0.0625, 0.0615, 0.0715)], { lados }),
      'propio',
      0x3b2d24,
    ),
    pintar(envolver(ALA, { lados }), 'tercero', 0xe6e6e6),
  );

export function cabezaDeCerca(): ParteDelCuerpo {
  const fino = { lados: 20, filas: 5 };
  const corto = () =>
    pelo(
      LINEA_CORTA,
      // Peinado hacia un lado, con más volumen arriba de la frente.
      (angulo, sube) =>
        sube === 0
          ? 0.0012
          : 0.0075 + 0.005 * Math.sin(sube * Math.PI) * Math.max(Math.cos(angulo - 0.6), 0),
      fino,
    );
  return armarParte(
    juntar(
      pintar(envolver(CABEZA, { lados: 18, cierraAbajo: true, cierraArriba: true }), 'primero'),
      cuelloDe(12),
      nariz(),
      boca(),
      ...cara(),
    ),
    {
      corto: corto(),
      crespo: pelo(
        (angulo) => LINEA_CORTA(angulo) - 0.002,
        // Con bultos, para que no parezca un casco.
        (angulo, sube) =>
          sube === 0
            ? 0.003
            : 0.021 + 0.0035 * Math.sin(angulo * 7 + sube * 9) * Math.cos(sube * 11),
        fino,
      ),
      // Corto a los lados y con volumen al frente.
      copete: pelo(
        LINEA_CORTA,
        (angulo, sube) =>
          sube === 0
            ? 0.0012
            : 0.005 + 0.016 * Math.sin(sube * Math.PI) * Math.max(Math.cos(angulo), 0),
        fino,
      ),
      largo: melena(-0.05, 1, 13, 6),
      medio: melena(0.012, 0, 13, 5),
      cola: juntar(
        pintar(envolver(COLA, { lados: 8, cierraAbajo: true }), 'segundo'),
        pintar(bola([0.0115, 0.008, 0.0115], [0, 0.112, -0.064], 8, 4), 'propio', 0x8f3d4a),
      ),
      mono: pintar(bola([0.026, 0.024, 0.024], [0, 0.146, -0.062], 9, 5), 'segundo'),
      trenzas: juntar(trenza(-1), trenza(1)),
      // Solo a los lados y por detrás.
      calvo: pelo(
        (angulo) => (angulo < 1.05 ? 0.1 : LINEA_CORTA(angulo)),
        (angulo, sube) => {
          const lejos = Math.min(angulo, Math.PI * 2 - angulo);
          return lejos < 1.1 || sube > 0.95 ? -0.004 : 0.0025 + 0.003 * Math.min(lejos - 1.1, 1);
        },
        { ...fino, filas: 4, tope: 0.112 },
      ),
      gafas: gafas(),
      bigote: bigote(),
      barba: barba(),
      gorra: gorra(20, 5),
      sombrero: sombrero(16),
    },
  );
}
