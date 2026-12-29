import type { Detalle, Medida, Pieza } from '@popatown/core';

const NEGRO = 0x1d1d1f;
/** De día el vidrio se ve casi tan oscuro como el marco. */
const VIDRIO = 0x55544d;
const BLANCO = 0xf2f1f0;

/** Farol negro de caja sobre un brazo corto. `base` es la de la caja. Medidas estimadas. */
export function faroles(en: readonly number[], base: number, alto = 0.6): Detalle {
  const torno = (perfil: readonly (readonly [number, number])[], color: number): Pieza => ({
    forma: 'torno',
    pie: [0, 0, 0],
    perfil: perfil.map(([radio, y]) => [radio * alto, y * alto] as const),
    lados: 4,
    color,
  });
  return {
    tipo: 'adorno',
    en,
    base,
    separacion: alto * 0.45,
    piezas: [
      torno(
        [
          [0, 0],
          [0.22, 0.08],
        ],
        NEGRO,
      ),
      torno(
        [
          [0.22, 0.08],
          [0.34, 0.65],
        ],
        VIDRIO,
      ),
      torno(
        [
          [0.42, 0.65],
          [0.08, 0.92],
          [0, 1],
        ],
        NEGRO,
      ),
      {
        forma: 'tubo',
        puntos: [
          [[0, alto * 0.95, alto * -0.45], 0.03],
          [[0, alto * 0.95, 0], 0.03],
        ],
        lados: 3,
        color: NEGRO,
      },
    ],
  };
}

/**
 * Figura de túnica con los brazos recogidos, de 2,4 m. En la foto no se distingue qué santos son:
 * la forma es genérica y estimada.
 */
export function estatuas(en: readonly number[], base: number, separacion: number): Detalle {
  const brazo = (lado: 1 | -1): Pieza => ({
    forma: 'tubo',
    puntos: [
      [[lado * 0.27, 1.85, 0], 0.11],
      [[lado * 0.36, 1.45, 0.08], 0.11],
      [[lado * 0.08, 1.45, 0.3], 0.07],
    ] satisfies (readonly [Medida, number])[],
    lados: 4,
    color: BLANCO,
  });
  return {
    tipo: 'adorno',
    en,
    base,
    separacion,
    piezas: [
      { forma: 'caja', centro: [0, 0.1, 0], medidas: [0.8, 0.2, 0.7], color: BLANCO },
      {
        forma: 'torno',
        pie: [0, 0.2, 0],
        perfil: [
          [0.36, 0],
          [0.27, 0.9],
          [0.32, 1.55],
          [0.09, 1.72],
          [0.09, 1.8],
          [0.14, 1.95],
          [0.11, 2.12],
          [0, 2.2],
        ],
        lados: 8,
        color: BLANCO,
      },
      brazo(1),
      brazo(-1),
    ],
  };
}

/** Escudo en relieve sobre el muro, sin talla. `ancho` y `alto` son los de afuera. */
export function escudos(
  en: readonly number[],
  base: number,
  ancho: number,
  alto: number,
  color: number,
): Detalle {
  const mitad = ancho / 2;
  return {
    tipo: 'silueta',
    en,
    base,
    puntos: [
      [0, 0],
      [-mitad * 0.7, alto * 0.2],
      [-mitad, alto * 0.5],
      [-mitad, alto],
      [mitad, alto],
      [mitad, alto * 0.5],
      [mitad * 0.7, alto * 0.2],
    ],
    vuelo: 0.12,
    fondo: 0,
    color,
  };
}

const HOJAS = 0x66704f;

interface Mata {
  readonly ancho: number;
  /** Metros que cuelga por fuera de la baranda. */
  readonly caida: number;
  readonly flores?: number;
}

/** Mata echada sobre el pasamanos: una lámina quebrada, más ancha que alta, que cae hacia la calle. */
export function matas(
  en: readonly number[],
  pasamanos: number,
  { ancho, caida, flores }: Mata,
): Detalle {
  // Para que la orilla no quede pareja: cuánto sube, sale y cae en cada punto, de izquierda a derecha.
  const puntas = [
    [0.02, 0.02, 0.35],
    [0.16, 0.1, 1],
    [0.1, 0.17, 0.55],
    [0.2, 0.12, 0.85],
    [0.12, 0.18, 0.45],
    [0.03, 0.03, 0.7],
  ] as const;
  const fila = (punto: (sube: number, sale: number, cae: number) => readonly [number, number]) =>
    puntas.map(([sube, sale, cae], i): Medida => {
      const [y, z] = punto(sube, sale, cae);
      return [(i / (puntas.length - 1) - 0.5) * ancho, y, z];
    });
  const piezas: Pieza[] = [
    {
      forma: 'lamina',
      filas: [
        fila(() => [0, -0.12]),
        fila((sube) => [sube, 0]),
        fila((_, sale, cae) => [-cae * caida, sale]),
      ],
      color: HOJAS,
    },
  ];
  if (flores !== undefined) {
    const sitios = [
      [-0.4, 0.06],
      [-0.22, -0.16],
      [-0.04, 0.1],
      [0.16, -0.12],
      [0.36, 0.03],
    ] as const;
    piezas.push(...sitios.map(([x, y]) => flor(x * ancho, y, 0.21, flores)));
  }
  return { tipo: 'adorno', en, base: pasamanos, separacion: 0.5, piezas };
}

/** Matera pequeña colgada en la baranda, con una mata baja y pocas flores. */
export function materas(en: readonly number[], pasamanos: number, flores: number): Detalle {
  return {
    tipo: 'adorno',
    en,
    base: pasamanos,
    separacion: 0.62,
    piezas: [
      { forma: 'caja', centro: [0, -0.1, 0], medidas: [0.25, 0.2, 0.2], color: 0x2b2624 },
      {
        forma: 'torno',
        pie: [0, 0, 0],
        perfil: [
          [0.21, 0],
          [0, 0.2],
        ],
        lados: 4,
        color: HOJAS,
      },
      flor(-0.09, 0.09, 0.13, flores),
      flor(0.08, 0.13, 0.1, flores),
    ],
  };
}

function flor(x: number, y: number, z: number, color: number): Pieza {
  const r = 0.055;
  return {
    forma: 'lamina',
    filas: [
      [
        [x - r, y - r * 0.6, z],
        [x + r * 0.6, y - r, z],
      ],
      [
        [x - r * 0.6, y + r, z - 0.03],
        [x + r, y + r * 0.6, z - 0.03],
      ],
    ],
    color,
  };
}

/** Bajante negra del canal: cruza bajo el alero, llega al muro y baja hasta la franja. */
export function bajantes(en: readonly number[], alero: number, hasta = 4.3): Detalle {
  const alto = alero - hasta;
  const radio = 0.05;
  return {
    tipo: 'adorno',
    en,
    base: hasta,
    piezas: [
      {
        forma: 'tubo',
        puntos: [
          [[0, 0, 0.06], radio],
          [[0, alto - 0.8, 0.06], radio],
          [[0, alto - 0.5, 0.75], radio],
        ],
        lados: 3,
        color: 0x1e1c1c,
      },
    ],
  };
}
