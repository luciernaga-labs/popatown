import type { Suelo } from '@popatown/core';
import { type Calle, type EnLaCalle, figuras } from './pintura.ts';

/** Un trazo en un cuadro de uno por uno: hacia la derecha y hacia arriba. */
type Trazo = readonly (readonly [x: number, y: number])[];

const caja = (x0: number, y0: number, x1: number, y1: number): Trazo => [
  [x0, y0],
  [x0, y1],
  [x1, y1],
  [x1, y0],
];
const G = { x: 0.26, y: 0.13 };
const IZQUIERDA = caja(0, 0, G.x, 1);
const DERECHA = caja(1 - G.x, 0, 1, 1);
const ARRIBA = caja(0, 1 - G.y, 1, 1);
const MEDIO = caja(0, 0.46, 1, 0.46 + G.y);
const ABAJO = caja(0, 0, 1, G.y);
const PANZA = caja(1 - G.x, 0.46, 1, 1);
const LETRAS = {
  A: [IZQUIERDA, ARRIBA, MEDIO, DERECHA],
  B: [
    IZQUIERDA,
    caja(0, 1 - G.y, 0.86, 1),
    caja(0, 0.46, 0.86, 0.46 + G.y),
    caja(0, 0, 0.86, G.y),
    caja(1 - G.x, 0.07, 1, 0.46),
    caja(1 - G.x, 0.59, 1, 0.93),
  ],
  C: [IZQUIERDA, ARRIBA, ABAJO],
  E: [IZQUIERDA, ARRIBA, caja(0, 0.46, 0.8, 0.46 + G.y), ABAJO],
  L: [IZQUIERDA, ABAJO],
  N: [
    IZQUIERDA,
    DERECHA,
    [
      [0, 1],
      [0.3, 1],
      [1, 0],
      [0.7, 0],
    ],
  ],
  O: [IZQUIERDA, ARRIBA, ABAJO, DERECHA],
  P: [IZQUIERDA, ARRIBA, MEDIO, PANZA],
  R: [IZQUIERDA, ARRIBA, MEDIO, PANZA, caja(0.56, 0, 0.56 + G.x, 0.5)],
  S: [ARRIBA, MEDIO, ABAJO, caja(0, 0.46, G.x, 1), caja(1 - G.x, 0, 1, 0.59)],
  U: [IZQUIERDA, ABAJO, DERECHA],
  Z: [
    ARRIBA,
    ABAJO,
    [
      [0, G.y],
      [0.7, 1 - G.y],
      [1, 1 - G.y],
      [0.3, G.y],
    ],
  ],
} as const satisfies Record<string, readonly Trazo[]>;

export type Letra = keyof typeof LETRAS;

interface Palabra {
  readonly letras: readonly Letra[];
  /** Metros del comienzo de la calle al pie de las letras. */
  readonly avance: number;
  /** Metros del eje de la calle al centro de la palabra: positivo a la derecha. */
  readonly lado?: number;
  /** Metros de cada letra, a lo largo de la calle y a lo ancho. */
  readonly alto: number;
  readonly ancho: number;
  readonly entre: number;
}

/** Una palabra estirada a lo largo de la calle, para que se lea desde el carro. */
export function palabra(
  id: string,
  calle: Calle,
  { letras, avance, lado = 0, alto, ancho, entre }: Palabra,
): Suelo[] {
  const total = letras.length * ancho + (letras.length - 1) * entre;
  const trazos = letras.flatMap((letra, i) =>
    LETRAS[letra].map((trazo: Trazo) =>
      trazo.map(
        ([x, y]): EnLaCalle => [
          avance + y * alto,
          lado + i * (ancho + entre) - total / 2 + x * ancho,
        ],
      ),
    ),
  );
  return figuras(id, calle, trazos, [avance, avance + alto]);
}

/** El círculo de «prohibido parquear»: una P tachada. */
export function prohibidoParquear(
  id: string,
  calle: Calle,
  [avance, lado]: EnLaCalle,
  radio: number,
): Suelo[] {
  const punta = (angulo: number, r: number): EnLaCalle => [
    avance + Math.sin(angulo) * r,
    lado + Math.cos(angulo) * r,
  ];
  // En dos mitades: una zona pintada con hueco quedaría llena.
  const mitades = [0, Math.PI].map((desde) => {
    const angulos = Array.from({ length: 9 }, (_, i) => desde + (i / 8) * Math.PI);
    return [
      ...angulos.map((angulo) => punta(angulo, radio)),
      ...angulos.toReversed().map((angulo) => punta(angulo, radio - 0.12)),
    ];
  });
  const [alto, ancho] = [radio * 1.15, radio * 0.75];
  const p = LETRAS.P.map((trazo: Trazo) =>
    trazo.map(([x, y]): EnLaCalle => [avance + (y - 0.5) * alto, lado + (x - 0.5) * ancho]),
  );
  const [r, medio] = [radio - 0.06, 0.09];
  const raya = [
    punta(Math.PI * 0.75 - medio, r),
    punta(Math.PI * 0.75 + medio, r),
    punta(-Math.PI * 0.25 - medio, r),
    punta(-Math.PI * 0.25 + medio, r),
  ];
  return figuras(id, calle, [...mitades, ...p, raya], [avance - radio, avance + radio]);
}
