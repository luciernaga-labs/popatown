import type { Medida, Pieza } from '@popatown/core';
import { calco, casco } from './formas.ts';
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

/** En qué parte del alto de los vidrios se quiebra la cabina. */
export const quiebreDe = ({ niveles: [base, medio, techo] }: Cabina) =>
  (medio.y - base.y) / (techo.y - base.y);

/** Las filas de un vidrio: sus dos bordes, y el quiebre de la cabina si queda entre ellos. */
const filasDe = (cabina: Cabina, [abajo, arriba]: Par, fino: boolean) => {
  const quiebre = quiebreDe(cabina);
  return fino && quiebre > abajo && quiebre < arriba ? [abajo, quiebre, arriba] : [abajo, arriba];
};

/** En qué `z` queda el parabrisas a `x` metros del centro y a esa altura. */
export function parabrisasEn(cabina: Cabina, x: number, y: number): number {
  const [base, , techo] = cabina.niveles;
  const nivel = nivelEn(cabina, true, (y - base.y) / (techo.y - base.y));
  const orilla = planta(nivel, cabina, true)
    .filter(([, , z]) => z > (nivel.atras + nivel.adelante) / 2)
    .map(([lado, , z]): Par => [lado, z])
    .toSorted((a, b) => a[0] - b[0]);
  return leer(orilla, Math.abs(x));
}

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
  return calco(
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

/** Una figura de cuatro puntas sobre el parabrisas (`1`) o el vidrio de atrás (`-1`), a los dos lados. */
export const siluetasAlFrente = (
  cabina: Cabina,
  hacia: 1 | -1,
  { centro, medio, alto: [abajo, arriba], color, capa }: Silueta,
): Pieza[] =>
  [-1, 1].map((lado) => {
    const en = (parte: number, x: number): Medida => {
      const nivel = nivelEn(cabina, true, parte);
      const orilla = planta(nivel, cabina, true)
        .filter(([, , z]) => (z - (nivel.atras + nivel.adelante) / 2) * hacia > 0)
        .map(([suya, , z]): Par => [suya, z])
        .toSorted((a, b) => a[0] - b[0]);
      const salida = SALIDA.fino * capa;
      return [lado * x, nivel.y + salida * 0.6, leer(orilla, x) + hacia * salida];
    };
    return calco(
      [
        [en(abajo, centro - medio), en(abajo, centro + medio)],
        [en(arriba, centro - medio * 0.8), en(arriba, centro + medio * 0.8)],
      ],
      color,
    );
  });

/** Lo mismo sobre las ventanas. `centro` es su `z`. */
export const siluetasAlLado = (
  cabina: Cabina,
  margen: Par,
  { centro, medio, alto: [abajo, arriba], color, capa }: Silueta,
): Pieza[] =>
  [-1, 1].map((lado) => {
    const en = (querido: number, z: number): Medida => {
      // Ninguna sube más que el vidrio.
      const vidrio = Math.min(
        leer(paralDe(cabina, 'atras', margen[0]), z),
        leer(paralDe(cabina, 'adelante', -margen[1]), z),
      );
      const parte = Math.max(abajo, Math.min(querido, vidrio - 0.06));
      const nivel = nivelEn(cabina, true, parte);
      const orilla = planta(nivel, cabina, true).map(([x, , suya]): Par => [suya, x]);
      return [lado * (leer(orilla, z) + SALIDA.fino * capa), nivel.y, z];
    };
    // Echadas hacia atrás, como un espaldar.
    return calco(
      [
        [en(abajo, centro - medio), en(abajo, centro + medio)],
        [en(arriba, centro - medio - 0.05), en(arriba, centro + medio * 0.5 - 0.05)],
      ],
      color,
    );
  });

export interface Silueta {
  /** Metros: a cada lado del centro si va al frente, o su `z` si va en una ventana. */
  readonly centro: number;
  readonly medio: number;
  /** En partes del alto de los vidrios. */
  readonly alto: Par;
  readonly color: number;
  readonly capa: number;
}

/** De qué `z` a qué `z` va una ventana. Infinito es hasta el paral de la punta, con su inclinación. */
export type Tramo = Par;

/** Cuánto se redondean las esquinas de arriba, en partes del alto. */
const ESQUINA = 0.28;
const menorSuave = (a: number, b: number) =>
  Math.min(a, b) - Math.max(ESQUINA - Math.abs(a - b), 0) ** 2 / (4 * ESQUINA);

/** El paral de una punta de la cabina, como pares de `z` y parte del alto, por el borde del vidrio. */
function paralDe(cabina: Cabina, campo: 'atras' | 'adelante', margen: number): Par[] {
  const [base, , techo] = cabina.niveles;
  const puntos = cabina.niveles
    .slice(0, 3)
    .map((nivel): Par => [nivel[campo] + margen, (nivel.y - base.y) / (techo.y - base.y)]);
  const [, medio = [0, 0], arriba = [0, 0]] = puntos;
  // Sigue derecho por encima del techo: así la esquina se redondea parejo por los dos lados.
  puntos.push([arriba[0] * 2 - medio[0], arriba[1] * 2 - medio[1]]);
  return puntos.toSorted((a, b) => a[0] - b[0]);
}

/**
 * Una ventana a los dos lados. `margen` es la lámina que queda hasta el paral de cada punta, y `tope`
 * hasta dónde sube la ventana entera, si esto es solo una tajada: de ahí salen las esquinas redondas.
 */
export const ventana = (
  cabina: Cabina,
  [desde, hasta]: Tramo,
  [abajo, arriba]: Par,
  margen: Par,
  fino: boolean,
  color: number,
  capa = 1,
  tope = arriba,
): Pieza[] => {
  const parales = [
    paralDe(cabina, 'atras', margen[0]),
    paralDe(cabina, 'adelante', -margen[1]),
  ] as const;
  const zetaDe = (i: 0 | 1, parte: number) =>
    leer(
      parales[i].map(([z, suya]): Par => [suya, z]).toSorted((a, b) => a[0] - b[0]),
      parte,
    );
  const [atras, adelante] = [Math.max(desde, zetaDe(0, abajo)), Math.min(hasta, zetaDe(1, abajo))];
  const altoEn = (z: number) =>
    Math.max(
      abajo,
      Math.min(
        arriba,
        menorSuave(leer(parales[0], z), Math.min(tope, menorSuave(leer(parales[1], z), tope))),
      ),
    );
  const esquinas = ([0, 1] as const).flatMap((i) => {
    const [quiebre, punta] = [zetaDe(i, arriba), zetaDe(i, tope)];
    const lejos = Math.abs(zetaDe(i, tope + ESQUINA / 2) - punta) * 2;
    return arriba < tope ? [quiebre] : [-1, -0.5, 0, 0.5, 1].map((parte) => punta + parte * lejos);
  });
  const zetas = [atras, ...(fino ? esquinas : []), adelante]
    .filter((z) => z >= atras && z <= adelante)
    .toSorted((a, b) => a - b)
    .filter((z, i, todas) => i === 0 || z - (todas[i - 1] ?? z) > 0.004);
  const enLaCabina = (lado: number, z: number, parte: number): Medida => {
    const nivel = nivelEn(cabina, fino, parte);
    const orilla = planta(nivel, cabina, fino).map(([x, , suya]): Par => [suya, x]);
    return [lado * (leer(orilla, z) + SALIDA[cual(fino)] * capa), nivel.y, z];
  };
  // De lejos basta un cuadro, con la inclinación de cada paral.
  const deLejos = (parte: number) => [
    Math.max(desde, zetaDe(0, parte)),
    Math.min(hasta, zetaDe(1, parte)),
  ];
  return [-1, 1].map((lado) =>
    calco(
      fino
        ? [
            zetas.map((z) => enLaCabina(lado, z, abajo)),
            zetas.map((z) => enLaCabina(lado, z, altoEn(z))),
          ]
        : [abajo, arriba].map((parte) => deLejos(parte).map((z) => enLaCabina(lado, z, parte))),
      color,
    ),
  );
};
