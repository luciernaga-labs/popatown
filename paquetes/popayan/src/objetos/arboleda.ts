import {
  crearAzar,
  crearProyeccion,
  type Medida,
  type Modelo,
  type Objeto,
  type Pieza,
} from '@popatown/core';
import { ORIGEN } from '../origen.ts';

// La masa de árboles que cierra la plaza del Humilladero por el norte y el occidente, vista en fotos propias del
// proyecto. Van como objetos y no como árboles sueltos porque así todos juntos salen casi gratis: un árbol suelto es
// una llamada de dibujo. Cuántos son y dónde queda cada uno es estimado.

const { aCoordenada } = crearProyeccion(ORIGEN);
const HOJAS = [0x4c5838, 0x5b6642, 0x6b754d, 0x414c30] as const;
const ADENTRO = 0x39432b;
const TRONCO = 0x6d6252;

export interface Copa {
  readonly alto: number;
  /** Las bolas de follaje: su centro y su radio, en partes del alto. */
  readonly bolas: readonly (readonly [x: number, y: number, z: number, radio: number])[];
}

const tronco = (alto: number, lados: number): Pieza => ({
  forma: 'tubo',
  puntos: [
    [[0, -0.6, 0], alto * 0.02],
    [[alto * 0.015, alto * 0.35, 0], alto * 0.014],
    [[0, alto * 0.7, alto * 0.01], alto * 0.008],
  ],
  lados,
  color: TRONCO,
});

/** Lo oscuro de adentro, para que no se vea el cielo entre las hojas. */
export const relleno = ({ alto, bolas }: Copa, lados: number, color = ADENTRO): Pieza[] =>
  bolas.map(([x, y, z, radio]): Pieza => {
    const r = radio * alto * 0.6;
    return {
      forma: 'torno',
      pie: [x * alto, y * alto, z * alto],
      perfil: [
        [0, -r * 0.85],
        [r * 0.7, -r * 0.6],
        [r, 0],
        [r * 0.72, r * 0.65],
        [0, r],
      ],
      lados,
      color,
    };
  });

/** Ramilletes en rombo, repartidos sobre las bolas. */
export const follaje = (
  { alto, bolas }: Copa,
  porBola: number,
  tamano: number,
  colores: readonly number[] = HOJAS,
): Pieza[] =>
  bolas.flatMap(([bx, by, bz, radio], bola) => {
    const azar = crearAzar(1, 'arboleda', `${alto}-${bola}`);
    return Array.from({ length: porBola }, (_, i): Pieza => {
      // Repartidos parejo sobre la bola, con un poco de desorden.
      const arriba = 1 - ((i + 0.5) / porBola) * 1.75;
      const vuelta = i * 2.4 + azar() * 0.7;
      const plano = Math.sqrt(Math.max(1 - arriba * arriba, 0));
      const lejos = radio * alto * (0.82 + azar() * 0.28);
      const centro: Medida = [
        bx * alto + Math.cos(vuelta) * plano * lejos,
        by * alto + arriba * lejos * 0.9,
        bz * alto + Math.sin(vuelta) * plano * lejos,
      ];
      const punta = (largo: number): Medida => {
        const [x, y, z] = centro;
        const [a, b] = [azar() * Math.PI * 2, (azar() - 0.5) * 1.6];
        const l = largo * tamano * (0.7 + azar() * 0.6);
        return [
          x + Math.cos(a) * Math.cos(b) * l,
          y + Math.sin(b) * l,
          z + Math.sin(a) * Math.cos(b) * l,
        ];
      };
      const [uno, dos] = [punta(1.5), punta(1.05)];
      const enfrente = ([x, y, z]: Medida): Medida => [
        centro[0] * 2 - x,
        centro[1] * 2 - y,
        centro[2] * 2 - z,
      ];
      return {
        forma: 'lamina',
        filas: [
          [uno, dos],
          [enfrente(dos), enfrente(uno)],
        ],
        color: colores[Math.floor(azar() * colores.length)] ?? HOJAS[0],
      };
    });
  });

export const arbol = (copa: Copa, conTronco = true): Modelo => {
  const armar = (lados: number, hojas: number, tamano: number) => [
    ...(conTronco ? [tronco(copa.alto, lados)] : []),
    ...relleno(copa, lados + 1),
    ...follaje(copa, hojas, tamano),
  ];
  return {
    piezas: armar(7, 110, 0.5),
    lejos: [
      { desde: 30, piezas: armar(5, 44, 0.8) },
      { desde: 75, piezas: armar(4, 18, 1.25) },
    ],
    solidos: [{ en: [0, 0], radio: conTronco ? 0.35 : 0.9 }],
  };
};

export const modelosDeLaArboleda: Readonly<Record<string, Modelo>> = {
  // Las matas redondas de las jardineras del puente y de la orilla.
  arbusto: {
    ...arbol(
      {
        alto: 1.5,
        bolas: [
          [0, 0.42, 0, 0.42],
          [0.42, 0.3, 0.1, 0.32],
          [-0.4, 0.32, -0.12, 0.34],
        ],
      },
      false,
    ),
    solidos: [{ en: [0, 0], radio: 0.5 }],
  },
  'arbol-alto': arbol({
    alto: 21,
    bolas: [
      [0, 0.86, 0, 0.17],
      [0.12, 0.66, 0.05, 0.2],
      [-0.13, 0.6, -0.05, 0.2],
      [0.03, 0.44, -0.1, 0.16],
      [-0.03, 0.42, 0.14, 0.14],
    ],
  }),
  'arbol-ancho': arbol({
    alto: 15,
    bolas: [
      [0.03, 0.8, 0, 0.22],
      [0.24, 0.6, 0.08, 0.22],
      [-0.21, 0.56, 0.12, 0.23],
      [-0.02, 0.5, -0.22, 0.22],
    ],
  }),
  // Lo bajo y tupido del fondo, que tapa el otro lado del río.
  'monte-bajo': arbol(
    {
      alto: 6,
      bolas: [
        [0, 0.55, 0, 0.45],
        [0.6, 0.35, 0.1, 0.36],
        [-0.6, 0.4, -0.1, 0.4],
      ],
    },
    false,
  ),
};

// Al oriente de x = 107 no hay en la otra orilla: taparían el puente a quien llega por la carrera 6.
type Sitio = readonly [x: number, z: number];
const ALTOS: readonly Sitio[] = [
  [92.5, -290],
  [108, -299],
  [120, -291.5],
  [78, -292],
  [58.5, -291],
  [101, -290],
  [111, -288.5],
  [120, -285],
  [126.5, -291],
  [113, -298],
  [104, -297.5],
  [90, -297],
  [81, -289],
  [80, -298],
  [66, -298],
  [62, -286],
  [100, -311],
  [86, -312],
  [70, -313],
  [73, -262],
  [58, -272],
];
const ANCHOS: readonly Sitio[] = [
  [95.5, -293],
  [106, -286.8],
  [115.5, -290.5],
  [122, -297],
  [87, -287],
  [74, -287],
  [73, -294],
  [62, -297],
  [93, -315],
  [106, -309.5],
  [78, -317],
  [66, -311.5],
  [66, -273],
  [75, -272],
];
const BAJOS: readonly Sitio[] = [
  [107, -297],
  [114, -294],
  [67, -316.5],
  [71, -316.5],
  [79, -313],
  [86, -316],
  [93, -311],
  [100, -316],
  [63.5, -300.5],
  [65, -293],
  [92, -300],
  [100, -299.5],
];

export const arboleda: readonly Objeto[] = [
  ...ALTOS.map((en) => ['arbol-alto', en] as const),
  ...ANCHOS.map((en) => ['arbol-ancho', en] as const),
  ...BAJOS.map((en) => ['monte-bajo', en] as const),
].map(
  ([modelo, [x, z]], i): Objeto => ({
    id: `arboleda-${i + 1}`,
    modelo,
    en: aCoordenada({ x, z }),
    giro: (i * 137) % 360,
  }),
);
