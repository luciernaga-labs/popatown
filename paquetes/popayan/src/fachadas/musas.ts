import type { Detalle, Medida, Pieza } from '@popatown/core';

// Las ocho musas del Teatro Guillermo Valencia, de fibra de vidrio, de Marina González (hacia 1997). Falta Calíope. El
// puesto, la postura y el objeto de cada una se miraron en las fotos de Bernard Gagnon (19-01-2020) y MariacamilaT
// (30-08-2011). Van sin rasgos, con los pliegues simplificados; el alto, 1,9 m, es estimado.

const YESO = 0xe9e6de;

/** Un corte de la túnica: su centro, medio ancho y medio fondo. */
type Corte = readonly [centro: Medida, ancho: number, fondo: number];
export type Musa = readonly Pieza[];

const PUNTAS = 8;
/** Tela con pliegues: el borde entra y sale por turnos. */
const tunica = (...cortes: readonly Corte[]): Pieza => ({
  forma: 'casco',
  cortes: cortes.map(([[x, y, z], ancho, fondo]) =>
    Array.from({ length: PUNTAS }, (_, i): Medida => {
      const giro = (i / PUNTAS) * Math.PI * 2;
      const radio = i % 2 ? 0.84 : 1.08;
      return [x + Math.sin(giro) * ancho * radio, y, z + Math.cos(giro) * fondo * radio];
    }),
  ),
  color: YESO,
});
const tubo = (radios: readonly number[], ...puntos: readonly Medida[]): Pieza => ({
  forma: 'tubo',
  puntos: puntos.map((punto, i) => [punto, radios[i] ?? 0.04] as const),
  lados: 4,
  color: YESO,
});
const brazo = (...puntos: readonly Medida[]) => tubo([0.08, 0.06, 0.04], ...puntos);
const pierna = (...puntos: readonly Medida[]) => tubo([0.14, 0.09, 0.055, 0.04], ...puntos);
/** Cuello, cara y el peinado con corona, que ensancha arriba. */
const cabeza = (x: number, y: number, z = 0): Pieza => ({
  forma: 'torno',
  pie: [x, y, z],
  perfil: [
    [0.07, 0],
    [0.065, 0.11],
    [0.115, 0.18],
    [0.135, 0.29],
    [0.1, 0.38],
    [0, 0.42],
  ],
  lados: 6,
  color: YESO,
});
const melena = (...puntos: readonly Medida[]) => tubo([0.12, 0.09, 0.03], ...puntos);
const lamina = (...filas: readonly (readonly Medida[])[]): Pieza => ({
  forma: 'lamina',
  filas,
  color: YESO,
});

const dePie = (hombros = 0.27) =>
  tunica(
    [[0, 0, 0.02], 0.36, 0.3],
    [[0, 0.55, 0], 0.29, 0.23],
    [[0, 1.02, 0], 0.22, 0.17],
    [[0, 1.3, 0], hombros, 0.18],
    [[0, 1.47, 0], 0.24, 0.13],
    [[0, 1.54, 0], 0.08, 0.07],
  );
const sentada = tunica(
  [[0, 0, 0], 0.38, 0.32],
  [[0, 0.45, 0.08], 0.36, 0.36],
  [[0, 0.62, 0.06], 0.32, 0.32],
  [[0, 0.74, -0.02], 0.21, 0.17],
  [[0, 1.04, -0.02], 0.25, 0.16],
  [[0, 1.14, -0.02], 0.08, 0.07],
);
/** Máscara curva de teatro, con el borde de arriba hundido entre las dos puntas. */
const mascara = (x: number, y: number, z: number): Pieza =>
  lamina(
    [
      [x - 0.15, y + 0.2, z],
      [x, y + 0.15, z + 0.06],
      [x + 0.15, y + 0.2, z],
    ],
    [
      [x - 0.15, y - 0.1, z],
      [x, y - 0.2, z + 0.06],
      [x + 0.15, y - 0.1, z],
    ],
  );

export const MUSAS = {
  /** Los brazos abiertos hacia abajo y una hoja en la mano. */
  polimnia: [
    dePie(0.36),
    cabeza(0, 1.5),
    brazo([-0.26, 1.36, 0], [-0.45, 1.12, 0.05], [-0.72, 0.98, 0.12]),
    brazo([0.26, 1.36, 0], [0.45, 1.1, 0.08], [0.66, 0.92, 0.16]),
    lamina(
      [
        [0.6, 0.98, 0.12],
        [0.72, 1.1, 0.18],
      ],
      [
        [0.92, 0.8, 0.16],
        [1.02, 0.92, 0.22],
      ],
    ),
  ],
  /** Sentada, con una pierna estirada y la flauta en alto. */
  euterpe: [
    sentada,
    cabeza(0.04, 1.1),
    pierna([0.1, 0.6, 0.12], [0.45, 0.6, 0.32], [0.86, 0.32, 0.38], [1, 0.24, 0.42]),
    brazo([-0.22, 1.02, 0], [-0.32, 0.74, 0.08], [-0.26, 0.5, 0.2]),
    brazo([0.22, 1.02, 0], [0.44, 0.86, 0.1], [0.56, 1.2, 0.12]),
    tubo([0.03, 0.06], [0.57, 1.18, 0.12], [0.48, 1.46, 0.14]),
  ],
  /** Sentada, con un brazo en alto y el libro abierto. */
  clio: [
    sentada,
    cabeza(0.04, 1.1),
    pierna([-0.1, 0.6, 0.12], [-0.42, 0.66, 0.32], [-0.38, 0.32, 0.4], [-0.5, 0.24, 0.48]),
    brazo([-0.2, 1.04, 0], [-0.36, 1.3, 0.04], [-0.28, 1.68, 0.04]),
    brazo([0.22, 1.02, 0], [0.36, 0.76, 0.08], [0.45, 0.66, 0.32]),
    melena([0, 1.36, -0.08], [-0.16, 1.08, 0.08], [-0.18, 0.86, 0.12]),
    lamina(
      [
        [0.2, 0.66, 0.4],
        [0.2, 1.02, 0.36],
      ],
      [
        [0.45, 0.68, 0.32],
        [0.45, 1.04, 0.28],
      ],
      [
        [0.7, 0.7, 0.4],
        [0.7, 1.06, 0.36],
      ],
    ),
  ],
  /** Baila en un pie, con túnica corta, los dos brazos en alto y el pelo al viento. */
  terpsicore: [
    tunica(
      [[-0.06, 0.52, 0], 0.32, 0.26],
      [[0, 0.96, 0], 0.2, 0.16],
      [[0.03, 1.3, 0], 0.24, 0.16],
      [[0.03, 1.46, 0], 0.22, 0.12],
      [[0.03, 1.53, 0], 0.08, 0.07],
    ),
    cabeza(0.05, 1.49),
    tubo([0.12, 0.08, 0.06], [0.1, 0.6, 0], [0.13, 0.32, 0.02], [0.1, 0, 0]),
    tubo([0.12, 0.08, 0.05], [-0.14, 0.62, -0.02], [-0.45, 0.42, -0.08], [-0.82, 0.18, -0.1]),
    tubo([0.1, 0.13, 0.17], [-0.12, 0.62, -0.1], [-0.1, 0.3, -0.12], [-0.12, 0, -0.1]),
    brazo([-0.18, 1.4, 0], [-0.46, 1.3, 0.05], [-0.8, 1.62, 0.06]),
    brazo([0.24, 1.4, 0], [0.48, 1.36, 0.05], [0.46, 1.84, 0.05]),
    melena([0, 1.78, -0.06], [-0.24, 1.66, -0.12], [-0.42, 1.8, -0.14]),
  ],
  /** Muestra la máscara de la tragedia; en la otra mano, abajo, lleva otra. */
  melpomene: [
    dePie(),
    cabeza(0, 1.5),
    brazo([-0.24, 1.38, 0], [-0.36, 1.08, 0.06], [-0.26, 0.82, 0.24]),
    mascara(-0.24, 0.74, 0.28),
    brazo([0.24, 1.38, 0], [0.46, 1.16, 0.16], [0.54, 1.52, 0.38]),
    mascara(0.54, 1.68, 0.4),
  ],
  /** Coronada, con una mano en la frente y la otra adelante. Es Talía o Erato: las fotos no lo dicen. */
  coronada: [
    dePie(),
    cabeza(0, 1.5),
    melena([0, 1.76, -0.1], [0, 1.5, -0.18], [0, 1.2, -0.2]),
    brazo([0.24, 1.38, 0], [0.4, 1.42, 0.26], [0.14, 1.74, 0.2]),
    brazo([-0.24, 1.38, 0], [-0.32, 1.1, 0.18], [-0.06, 1.24, 0.38]),
  ],
  /** Levanta la luna por encima de la cabeza. */
  urania: [
    dePie(),
    cabeza(0, 1.5),
    melena([0, 1.76, -0.1], [0, 1.5, -0.18], [0, 1.1, -0.2]),
    brazo([-0.24, 1.38, 0], [-0.46, 1.66, 0.02], [-0.22, 1.96, 0.02]),
    brazo([0.24, 1.38, 0], [0.46, 1.66, 0.02], [0.22, 1.96, 0.02]),
    lamina(
      ...Array.from({ length: 7 }, (_, i): readonly Medida[] => {
        const giro = Math.PI * (1.02 + (i / 6) * 0.96);
        const grueso = 0.02 + 0.13 * Math.sin((i / 6) * Math.PI);
        return [0.36, 0.36 - grueso].map(
          (radio) => [Math.cos(giro) * radio, 2.3 + Math.sin(giro) * radio, 0.02] as const,
        );
      }),
    ),
  ],
  /** La otra de las dos, junto al Panteón: un brazo adelante y el otro doblado junto a la cara. */
  delSur: [
    dePie(0.32),
    cabeza(0, 1.5),
    melena([0, 1.76, -0.1], [0.04, 1.5, -0.16], [0.08, 1.2, -0.18]),
    brazo([-0.24, 1.38, 0], [-0.46, 1.52, 0.08], [-0.18, 1.84, 0.18]),
    brazo([0.24, 1.38, 0], [0.42, 1.16, 0.2], [0.54, 1.34, 0.48]),
  ],
} as const satisfies Record<string, Musa>;

/** Una musa en su base, con el nombre sin escribir: desde la calle casi no se lee. */
export const musa = (en: number, base: number, separacion: number, cual: Musa): Detalle => ({
  tipo: 'adorno',
  en: [en],
  base: base + 0.3,
  separacion,
  piezas: [
    { forma: 'caja', centro: [0, -0.15, 0], medidas: [0.72, 0.3, 0.56], color: YESO },
    ...cual,
  ],
});
