import type { Medida, Pieza } from '@popatown/core';
import { casco, pegado } from './formas.ts';
import { leer, type Par } from './piel.ts';

/** Una planta de la cabina, a cierta altura. */
export interface Nivel {
  readonly y: number;
  readonly medio: number;
  readonly atras: number;
  readonly adelante: number;
}

export interface Cabina {
  /** De la base de los vidrios al techo. Los vidrios van entre los tres primeros. */
  readonly niveles: readonly [Nivel, Nivel, Nivel, ...Nivel[]];
  /** Cuánto se curvan el parabrisas y el vidrio de atrás: metros del centro a la esquina. */
  readonly curva: { readonly adelante: number; readonly atras: number };
}

/** Media planta redondeada: partes del ancho y de la curva. */
const VUELTA = {
  fino: [
    [0, 0],
    [0.45, 0.07],
    [0.78, 0.26],
    [0.93, 0.52],
    [1, 1],
  ],
  simple: [
    [0, 0],
    [0.82, 0.3],
    [1, 1],
  ],
} as const satisfies Record<string, readonly Par[]>;
const SALIDA = { fino: 0.007, simple: 0.014 };
const entre = (a: number, b: number, parte: number) => a + (b - a) * parte;
const cual = (fino: boolean) => (fino ? 'fino' : 'simple');

/** De atrás hacia adelante, por el lado derecho. */
const planta = (
  { y, medio, atras, adelante }: Nivel,
  { curva }: Cabina,
  fino: boolean,
): Medida[] => [
  ...VUELTA[cual(fino)].map(([x, z]): Medida => [x * medio, y, atras + z * curva.atras]),
  ...VUELTA[cual(fino)]
    .map(([x, z]): Medida => [x * medio, y, adelante - z * curva.adelante])
    .toReversed(),
];

/** De lejos, los costados van rectos. */
const nivelesDe = ({ niveles }: Cabina, fino: boolean) =>
  fino ? niveles : niveles.filter((_, i) => i !== 1);

export const casa = (cabina: Cabina, fino: boolean, color: number): Pieza =>
  casco(
    nivelesDe(cabina, fino).map((nivel) => {
      const derecha = planta(nivel, cabina, fino);
      const izquierda = derecha.filter(([x]) => x > 0).map(([x, y, z]): Medida => [-x, y, z]);
      return [...derecha, ...izquierda.reverse()];
    }),
    color,
  );

function nivelEn(cabina: Cabina, fino: boolean, parte: number): Nivel {
  const niveles = nivelesDe(cabina, fino);
  const [base, techo] = [cabina.niveles[0], cabina.niveles[2]];
  const y = entre(base.y, techo.y, parte);
  const de = (campo: 'medio' | 'atras' | 'adelante') =>
    leer(
      niveles.map((nivel): Par => [nivel.y, nivel[campo]]),
      y,
    );
  return { y, medio: de('medio'), atras: de('atras'), adelante: de('adelante') };
}

/** Las filas de un vidrio: sus dos bordes, y el quiebre de la cabina si queda entre ellos. */
const filasDe = (
  { niveles: [base, medio, techo] }: Cabina,
  [abajo, arriba]: Par,
  fino: boolean,
) => {
  const quiebre = (medio.y - base.y) / (techo.y - base.y);
  return fino && quiebre > abajo && quiebre < arriba ? [abajo, quiebre, arriba] : [abajo, arriba];
};

/** Un vidrio de adelante (`1`) o de atrás (`-1`). `medio` y `alto` van en partes de la cabina. */
export const parabrisas = (
  cabina: Cabina,
  hacia: 1 | -1,
  medio: number,
  alto: Par,
  fino: boolean,
  color: number,
  capa = 1,
): Pieza => {
  const mitad = [...VUELTA[cual(fino)].map(([x]) => x).filter((x) => x < medio - 0.02), medio];
  const columnas = [
    ...mitad
      .slice(1)
      .map((x) => -x)
      .reverse(),
    ...mitad,
  ];
  return pegado(
    filasDe(cabina, alto, fino).map((parte) => {
      const nivel = nivelEn(cabina, fino, parte);
      const orilla = planta(nivel, cabina, fino)
        .filter(([, , z]) => (z - (nivel.atras + nivel.adelante) / 2) * hacia > 0)
        .map(([x, , z]): Par => [x, z])
        .toSorted((a, b) => a[0] - b[0]);
      const salida = SALIDA[cual(fino)] * capa;
      return columnas.map((columna): Medida => {
        const x = columna * nivel.medio;
        return [x, nivel.y + salida * 0.6, leer(orilla, Math.abs(x)) + hacia * salida];
      });
    }),
    color,
  );
};

/** De qué `z` a qué `z` va una ventana. Infinito es hasta el paral de la punta, con su inclinación. */
export type Tramo = Par;

/** Una ventana a los dos lados. `margen` es la lámina que queda hasta la esquina de la cabina. */
export const ventana = (
  cabina: Cabina,
  [desde, hasta]: Tramo,
  alto: Par,
  margen: Par,
  fino: boolean,
  color: number,
  capa = 1,
): Pieza[] => {
  // Las esquinas de arriba van recortadas donde la ventana llega a la punta de la cabina.
  const columnas = fino ? [0, 0.16, 0.84, 1] : [0, 1];
  const filas = filasDe(cabina, alto, fino);
  return [-1, 1].map((lado) =>
    pegado(
      filas.map((parte, j) =>
        columnas.map((columna, i): Medida => {
          const enPunta =
            (i === 0 && desde === -Infinity) || (i === columnas.length - 1 && hasta === Infinity);
          const recorte = fino && enPunta && j === filas.length - 1 ? 0.12 : 0;
          const nivel = nivelEn(cabina, fino, parte - recorte);
          const [atras, adelante] = [
            Math.max(desde, nivel.atras + margen[0]),
            Math.min(hasta, nivel.adelante - margen[1]),
          ];
          const z = entre(atras, adelante, columna);
          const orilla = planta(nivel, cabina, fino).map(([x, , suya]): Par => [suya, x]);
          return [lado * (leer(orilla, z) + SALIDA[cual(fino)] * capa), nivel.y, z];
        }),
      ),
      color,
    ),
  );
};
