import type { Detalle, Medida, Pieza } from '@popatown/core';
import { HIERRO } from './colores.ts';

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
 * Figura barbada de túnica y manto, de 2,4 m con su base, y un brazo en alto hacia `lado`: 1 es la derecha de
 * quien mira. La postura es la de las dos de la Catedral; el rostro y los pliegues son genéricos, porque
 * ninguna fuente abierta dice qué santos son.
 */
export function estatua(en: number, base: number, separacion: number, lado: 1 | -1): Detalle {
  const p = (x: number, y: number, z: number): Medida => [x * lado, y, z];
  const corte = (x: number, y: number, ancho: number, fondo: number) =>
    Array.from({ length: 6 }, (_, i) => {
      const angulo = (i / 6) * Math.PI * 2;
      return p(x + Math.cos(angulo) * ancho, y, Math.sin(angulo) * fondo);
    });
  return {
    tipo: 'adorno',
    en: [en],
    base,
    separacion,
    piezas: [
      { forma: 'caja', centro: [0, 0.1, 0], medidas: [0.85, 0.2, 0.7], color: BLANCO },
      {
        forma: 'casco',
        cortes: [
          corte(0.02, 0.2, 0.33, 0.28),
          corte(-0.05, 0.85, 0.27, 0.23),
          corte(-0.03, 1.3, 0.25, 0.2),
          corte(0.02, 1.66, 0.34, 0.17),
          corte(0.02, 1.84, 0.09, 0.09),
        ],
        color: BLANCO,
      },
      {
        forma: 'torno',
        pie: p(0.02, 1.78, 0.04),
        perfil: [
          [0.06, 0],
          [0.14, 0.18],
          [0.15, 0.34],
          [0, 0.5],
        ],
        lados: 6,
        color: BLANCO,
      },
      {
        forma: 'tubo',
        puntos: [
          [p(0.3, 1.62, 0), 0.1],
          [p(0.56, 1.5, 0.12), 0.1],
          [p(0.55, 1.98, 0.2), 0.05],
        ],
        lados: 4,
        color: BLANCO,
      },
      {
        forma: 'tubo',
        puntos: [
          [p(-0.28, 1.6, 0), 0.1],
          [p(-0.38, 1.2, 0.08), 0.1],
          [p(-0.02, 1.32, 0.27), 0.06],
        ],
        lados: 4,
        color: BLANCO,
      },
      // El manto cruza el pecho y cae hasta la rodilla.
      {
        forma: 'lamina',
        filas: [
          [p(0.3, 1.66, 0.14), p(-0.05, 1.42, 0.25), p(-0.36, 1.12, 0.18)],
          [p(0.4, 1.25, 0.2), p(0.05, 0.95, 0.33), p(-0.4, 0.6, 0.26)],
        ],
        color: BLANCO,
      },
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
  vuelo = 0.12,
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
    vuelo,
    fondo: 0,
    color,
  };
}

/** Las tablas de una puerta de dos hojas: la del medio y las que separan sus tableros. */
export function tableros(base: number, ancho: number, alto: number, color: number): Detalle {
  const tabla = (
    [x0, x1]: readonly [number, number],
    [y0, y1]: readonly [number, number],
  ): Pieza => ({
    forma: 'lamina',
    filas: [y0, y1].map((y) => [
      [x0, y, 0],
      [x1, y, 0],
    ]),
    color,
  });
  return {
    tipo: 'adorno',
    en: [0],
    base,
    separacion: 0.03,
    piezas: [
      tabla([-0.05, 0.05], [0, alto]),
      ...[0.42, 0.66, 0.84].map((parte) =>
        tabla([-ancho / 2, ancho / 2], [alto * parte - 0.04, alto * parte + 0.04]),
      ),
    ],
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

/** Matera pequeña colgada en la baranda, con una mata baja y pocas flores. `separacion` va del muro a su centro. */
export function materas(
  en: readonly number[],
  pasamanos: number,
  flores: number,
  separacion = 0.62,
): Detalle {
  return {
    tipo: 'adorno',
    en,
    base: pasamanos,
    separacion,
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

/** Canasta con flores que cuelga de un gancho en el muro. `base` es la de la canasta. */
export function canastas(en: readonly number[], base: number, flores: number): Detalle {
  return {
    tipo: 'adorno',
    en,
    base,
    separacion: 0.34,
    piezas: [
      {
        forma: 'torno',
        pie: [0, 0, 0],
        perfil: [
          [0.08, 0],
          [0.2, 0.2],
        ],
        lados: 5,
        color: 0x5a3b28,
      },
      {
        forma: 'torno',
        pie: [0, 0.2, 0],
        perfil: [
          [0.27, 0],
          [0.24, 0.1],
        ],
        lados: 5,
        color: HOJAS,
      },
      // De lejos solo se ven las flores: van juntas en un montón.
      {
        forma: 'torno',
        pie: [0, 0.3, 0],
        perfil: [
          [0.26, 0],
          [0.17, 0.15],
          [0, 0.2],
        ],
        lados: 5,
        color: flores,
      },
    ],
  };
}

/** Macetero de barro en el piso del balcón, detrás de la reja, con una mata baja y pocas flores. */
export function maceteros(en: readonly number[], piso: number, flores: number): Detalle {
  return {
    tipo: 'adorno',
    en,
    base: piso,
    separacion: 0.3,
    piezas: [
      // Solo la tapa y el frente, que es lo que se ve entre la reja.
      {
        forma: 'lamina',
        filas: [
          [
            [-0.38, 0.22, -0.1],
            [0.38, 0.22, -0.1],
          ],
          [
            [-0.38, 0.22, 0.1],
            [0.38, 0.22, 0.1],
          ],
          [
            [-0.34, 0.02, 0.08],
            [0.34, 0.02, 0.08],
          ],
        ],
        color: 0x8f4f3a,
      },
      {
        forma: 'lamina',
        filas: [
          [
            [-0.4, 0.2, 0.08],
            [0.4, 0.2, 0.08],
          ],
          [
            [-0.32, 0.42, 0],
            [0.36, 0.36, 0],
          ],
        ],
        color: HOJAS,
      },
      flor(-0.2, 0.4, 0.12, flores),
      flor(0.22, 0.37, 0.12, flores),
    ],
  };
}

/** Desagüe corto: sale del canal, cruza bajo el alero y se mete en el muro. */
export function desagues(en: readonly number[], alero: number): Detalle {
  return {
    tipo: 'adorno',
    en,
    base: alero - 0.75,
    piezas: [
      {
        forma: 'tubo',
        puntos: [
          [[0, 0, 0], 0.06],
          [[0, 0.1, 0.7], 0.06],
          [[0, 0.35, 0.8], 0.06],
        ],
        lados: 3,
        color: HIERRO,
      },
    ],
  };
}

/** Bajante del canal: cruza bajo el alero, llega al muro y baja hasta la franja. */
export function bajantes(
  en: readonly number[],
  alero: number,
  hasta = 4.3,
  color = HIERRO,
): Detalle {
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
        color,
      },
    ],
  };
}

interface Bandera {
  /** De arriba abajo. */
  readonly franjas: readonly [number, number, number];
  /** Dónde cambia el color, de 0 en la punta a 1 en el final: junto al asta y en la orilla suelta. A ojo, ±0,1. */
  readonly cortes: readonly [Corte, Corte];
}
type Corte = readonly [asta: number, suelta: number];

export const COLOMBIA: Bandera = {
  franjas: [0xe8c034, 0x2f4a8c, 0xb9343a],
  cortes: [
    [0.85, 0.45],
    [0.95, 0.7],
  ],
};
export const CAUCA: Bandera = {
  franjas: [0x2f6e4a, 0xdcbb3a, 0x2f6e4a],
  cortes: [
    [0.3, 0.22],
    [0.58, 0.4],
  ],
};

interface Asta {
  /** Metros que sube la punta sobre el piso del balcón y que se inclina hacia la calle. */
  readonly alto: number;
  readonly sale: number;
  /** Metros del pie del asta al muro: positivos hacia la calle. */
  readonly pie?: number;
  /** Radio del asta. */
  readonly grueso?: number;
  readonly color?: number;
  /** Ancho y largo de la tela, ya caída. Con el ancho negativo cae hacia el otro lado del asta. */
  readonly tela: readonly [ancho: number, largo: number];
  /** Qué parte del largo va cosida al asta. Si falta, todo. */
  readonly cosido?: number;
}

/** De la orilla del asta a la suelta: parte del ancho y metros que sale el pliegue. */
const PLIEGUES = [
  [0, 0],
  [0.2, 0.1],
  [0.36, 0.14],
  [0.66, 0],
  [0.83, 0.06],
  [1, 0.12],
] as const;

/** Bandera caída, sin viento, en un asta que nace en el balcón o detrás del antepecho. */
export function banderas(
  en: readonly number[],
  piso: number,
  { franjas, cortes }: Bandera,
  {
    alto,
    sale,
    pie = 0.35,
    grueso = 0.025,
    color: delAsta = 0x2b2624,
    tela: [ancho, largo],
    cosido = 1,
  }: Asta = { alto: 3.1, sale: 1, tela: [0.5, 1.95] },
): Detalle {
  /** `baja` va de 0, la punta del asta, a 1, el final de la tela. */
  const punto = (lado: number, baja: number, pliegue: number): Medida => {
    const y = alto - 0.1 - baja * largo;
    const asta = pie + (y / alto) * (sale - pie);
    // El borde cosido sigue el asta; lo demás cae a plomo desde la punta, por fuera de la baranda.
    const suelta = Math.min(1, lado / 0.4);
    const ancha = ancho * (0.25 + 0.75 * Math.min(1, baja * 1.6));
    return [lado * ancha, y, asta + (sale - asta) * suelta + 0.05 + pliegue];
  };
  // Sin viento la tela cuelga del asta con pliegues, y los cambios de color la cruzan en diagonal.
  const orillas = ([[0, 0], ...cortes, [cosido, 1]] as const).map(([asta, suelta]) =>
    PLIEGUES.map(([lado, pliegue]) => {
      const baja = asta + (suelta - asta) * lado;
      return punto(lado, baja, pliegue * baja);
    }),
  );
  return {
    tipo: 'adorno',
    en,
    base: piso,
    piezas: [
      {
        forma: 'tubo',
        puntos: [
          [[0, 0, pie], grueso],
          [[0, alto, sale], grueso * 0.8],
        ],
        lados: 3,
        color: delAsta,
      },
      ...franjas.map(
        (color, i): Pieza => ({
          forma: 'lamina',
          filas: orillas.slice(i, i + 2),
          alViento: true,
          color,
        }),
      ),
    ],
  };
}
