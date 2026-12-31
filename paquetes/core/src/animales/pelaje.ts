import type { Medida, Pelaje, Pieza, Tonos } from '../ciudad/contrato.ts';
import { PERRO } from './perro.ts';

/** Las piezas de un perro mediano, cada una desde donde se mueve. Mira hacia +z. */
export interface PiezasDePerro {
  /** Desde el lomo, a la altura de los hombros. */
  readonly tronco: readonly Pieza[];
  /** Desde la base del cuello. */
  readonly cabeza: readonly Pieza[];
  /** Aparte, porque dormido no se ven. */
  readonly ojos: readonly Pieza[];
  readonly cola: readonly Pieza[];
  readonly muslo: readonly Pieza[];
  readonly pata: readonly Pieza[];
}

type Aro = readonly [en: Medida, radio: number];

/** Un tubo cerrado en las puntas, para que las articulaciones no muestren un hueco. */
const carne = (puntos: readonly Aro[], lados: number, color: number, tonos?: Tonos): Pieza => ({
  forma: 'tubo',
  puntos,
  lados,
  redondo: true,
  color,
  ...(tonos && { tonos }),
});
const tubo = (puntos: readonly Aro[], lados: number, color: number): Pieza => ({
  forma: 'tubo',
  puntos,
  lados,
  color,
});
const bola = (en: Medida, radio: number, color: number, tonos?: Tonos) =>
  carne(
    [
      [en, radio],
      [en, radio],
    ],
    8,
    color,
    tonos,
  );

const { brazo, pierna } = PERRO;
const LADOS = [-1, 1] as const;
const NARIZ = 0x1c1918;

/** Uno de pelo corto y un solo tono. Su color se multiplica por el del perro: el blanco lo deja igual. */
export const CRIOLLO: Pelaje = {
  talla: 1,
  pelo: 0,
  cola: 'baja',
  colores: {
    lomo: 0xd8c8b8,
    flanco: 0xffffff,
    vientre: 0xffffff,
    patas: 0xffffff,
    pies: 0xf2e6d6,
    gorro: 0xffffff,
    cara: 0xffffff,
    hocico: 0xffffff,
    orejas: 0xa08a78,
  },
};

/** Arma un perro con sus señas, del tamaño de uno mediano. */
export function vestirPerro(pelaje: Pelaje): PiezasDePerro {
  const { pelo, colores, arnes, cola } = pelaje;
  const { lomo, flanco, vientre, patas, pies } = colores;
  const tonos = { arriba: lomo, abajo: vientre };
  const grueso = 1 + pelo * 0.55;
  return {
    tronco: [
      carne(
        [
          [[0, 0.01, -0.23], 0.066 * grueso],
          [[0, 0.012, -0.16], 0.078 * grueso],
          [[0, 0.028, -0.05], 0.07 * (grueso + pelo * 0.2)],
          [[0, 0.004, 0.1], 0.098 * grueso],
          [[0, 0.015, 0.2], 0.088 * grueso],
          [[0, 0.05, 0.27], 0.062 * grueso],
        ],
        pelo > 0.5 ? 9 : 7,
        flanco,
        tonos,
      ),
      // El pecho claro que asoma por delante.
      ...(pelo > 0.5 ? [bola([0, 0, 0.25], 0.105, vientre)] : []),
      ...(arnes ? ponerArnes(arnes, grueso, pelo > 0.5) : []),
    ],
    cabeza: pelo > 0.5 ? cabezaPeluda(pelaje) : cabezaLisa(pelaje),
    ojos: ponerOjos(pelo > 0.5 ? [0.043, 0.175, 0.163] : [0.036, 0.128, 0.124]),
    cola: [
      cola === 'enroscada'
        ? carne(
            [
              [[0, 0, 0], 0.04],
              [[0, 0.09, 0.055], 0.058],
              [[0, 0.17, 0.045], 0.068],
              [[0, 0.215, -0.03], 0.066],
              [[0, 0.195, -0.11], 0.048],
              [[0, 0.13, -0.14], 0.016],
            ],
            7,
            flanco,
            tonos,
          )
        : tubo(
            [
              [[0, 0, 0], 0.028],
              [[0, 0.02, 0.12], 0.024 * grueso],
              [[0, 0.09, 0.22], 0.018 * grueso],
              [[0, 0.17, 0.25], 0.006],
            ],
            5,
            flanco,
          ),
    ],
    // Cada hueso cuelga de su origen.
    muslo: [
      carne(
        [
          [[0, 0.02, 0], 0.052 * grueso],
          [[0, -brazo * 0.55, 0], 0.04 * grueso],
          [[0, -brazo, 0], 0.026 * grueso],
        ],
        5,
        patas,
        pelo > 0.5 ? undefined : { arriba: lomo, abajo: patas },
      ),
    ],
    pata: [
      carne(
        [
          [[0, 0.01, 0], 0.027 * grueso],
          [[0, -pierna * 0.9, 0], 0.018 * (1 + pelo * 0.8)],
        ],
        5,
        patas,
        pelo > 0.5 ? undefined : { arriba: lomo, abajo: patas },
      ),
      {
        forma: 'caja',
        centro: [0, -pierna + 0.002, 0.014],
        medidas: [0.042 * (1 + pelo * 0.4), 0.034, 0.066 * (1 + pelo * 0.25)],
        color: pies,
      },
    ],
  };
}

const ponerOjos = ([x, y, z]: Medida) =>
  LADOS.map(
    (cual): Pieza => ({
      forma: 'caja',
      centro: [x * cual, y, z],
      medidas: [0.013, 0.013, 0.013],
      color: 0x241c18,
    }),
  );

/** La oreja derecha, de la raíz a la punta: medio caída, o colgando al lado de la cara. */
const DOBLADAS: readonly (readonly Medida[])[] = [
  [
    [0.022, 0.175, 0.03],
    [0.056, 0.155, 0.02],
  ],
  [
    [0.045, 0.215, 0.035],
    [0.075, 0.195, 0.03],
  ],
  [
    [0.07, 0.175, 0.075],
    [0.078, 0.172, 0.07],
  ],
];
const COLGADAS: readonly (readonly Medida[])[] = [
  [
    [0.03, 0.176, 0.05],
    [0.03, 0.172, 0.0],
  ],
  [
    [0.066, 0.168, 0.066],
    [0.066, 0.162, -0.004],
  ],
  [
    [0.079, 0.118, 0.07],
    [0.079, 0.112, 0.014],
  ],
  [
    [0.074, 0.078, 0.056],
    [0.074, 0.076, 0.036],
  ],
];

function cabezaLisa({ colores, orejas }: Pelaje): readonly Pieza[] {
  const { lomo, flanco, vientre, gorro, hocico } = colores;
  const tonos = { arriba: lomo, abajo: vientre };
  return [
    carne(
      [
        [[0, -0.03, -0.03], 0.075],
        [[0, 0.09, 0.05], 0.056],
      ],
      7,
      flanco,
      tonos,
    ),
    carne(
      [
        [[0, 0.115, -0.005], 0.03],
        [[0, 0.12, 0.03], 0.063],
        [[0, 0.115, 0.09], 0.058],
        [[0, 0.1, 0.12], 0.04],
      ],
      7,
      gorro,
      tonos,
    ),
    carne(
      [
        [[0, 0.095, 0.13], 0.034],
        [[0, 0.085, 0.2], 0.027],
      ],
      7,
      hocico,
      { arriba: lomo, abajo: hocico },
    ),
    // La nariz.
    { forma: 'caja', centro: [0, 0.092, 0.205], medidas: [0.036, 0.034, 0.02], color: 0x3a3330 },
    ...LADOS.map(
      (cual): Pieza => ({
        forma: 'lamina',
        filas: (orejas === 'colgadas' ? COLGADAS : DOBLADAS).map((fila) =>
          fila.map(([x, y, z]): Medida => [x * cual, y, z]),
        ),
        color: colores.orejas,
      }),
    ),
  ];
}

/** Melena, antifaz claro con el pico oscuro entre las cejas, orejas paradas y la boca abierta. */
function cabezaPeluda({ colores }: Pelaje): readonly Pieza[] {
  const { lomo, flanco, vientre, gorro, cara, hocico, orejas } = colores;
  return [
    // La nuca oscura y la gola clara: dos cuellos, uno detrás del otro.
    carne(
      [
        [[0, -0.05, -0.05], 0.125],
        [[0, 0.1, 0.01], 0.105],
      ],
      8,
      flanco,
      { arriba: lomo, abajo: flanco },
    ),
    carne(
      [
        [[0, -0.05, 0.03], 0.11],
        [[0, 0.085, 0.055], 0.1],
      ],
      8,
      vientre,
    ),
    bola([0, 0.165, 0.055], 0.097, gorro),
    // Los cachetes y las cejas, separados arriba para que entre ellos baje el pico del gorro.
    ...LADOS.flatMap((cual) => [
      bola([0.042 * cual, 0.125, 0.09], 0.068, cara),
      bola([0.034 * cual, 0.18, 0.125], 0.034, cara),
    ]),
    carne(
      [
        [[0, 0.137, 0.14], 0.046],
        [[0, 0.128, 0.215], 0.033],
      ],
      8,
      hocico,
    ),
    bola([0, 0.142, 0.243], 0.017, NARIZ),
    // La mandíbula, la boca y la lengua.
    carne(
      [
        [[0, 0.085, 0.14], 0.03],
        [[0, 0.077, 0.2], 0.018],
      ],
      6,
      hocico,
    ),
    { forma: 'caja', centro: [0, 0.099, 0.19], medidas: [0.05, 0.018, 0.075], color: 0x2a1a1a },
    {
      forma: 'lamina',
      filas: [
        [
          [-0.017, 0.1, 0.19],
          [0.017, 0.1, 0.19],
        ],
        [
          [-0.019, 0.096, 0.232],
          [0.019, 0.096, 0.232],
        ],
        [
          [-0.015, 0.058, 0.243],
          [0.015, 0.058, 0.243],
        ],
      ],
      color: 0xdc8590,
    },
    ...LADOS.flatMap((cual): Pieza[] => [
      tubo(
        [
          [[0.058 * cual, 0.225, 0.035], 0.036],
          [[0.068 * cual, 0.275, 0.035], 0.024],
          [[0.072 * cual, 0.32, 0.038], 0.002],
        ],
        6,
        gorro,
      ),
      // El pelo claro de adentro.
      tubo(
        [
          [[0.058 * cual, 0.225, 0.05], 0.028],
          [[0.067 * cual, 0.268, 0.047], 0.017],
          [[0.071 * cual, 0.303, 0.045], 0.002],
        ],
        6,
        orejas,
      ),
    ]),
  ];
}

/** Grados desde el frente hacia abajo por donde baja la placa. */
const PLACA = [15, -15, -45, -75].map((grados) => (grados * Math.PI) / 180);

/** Una correa detrás de las manos y otra en la base del cuello, unidas por encima y por la barriga. */
function ponerArnes(
  { color, detalle }: NonNullable<Pelaje['arnes']>,
  grueso: number,
  melena: boolean,
): readonly Pieza[] {
  const correa = (z: number, radio: number, ancho: number, tono: number) =>
    tubo(
      [
        [[0, 0.013, z - ancho / 2], radio],
        [[0, 0.013, z + ancho / 2], radio],
      ],
      9,
      tono,
    );
  const cincha = 0.098 * grueso + 0.007;
  const cuello = 0.089 * grueso + 0.009;
  const franja = (
    medio: number,
    filas: readonly (readonly [y: number, z: number])[],
    tono: number,
  ) =>
    ({
      forma: 'lamina',
      filas: filas.map(([y, z]): Medida[] => [
        [-medio, y, z],
        [medio, y, z],
      ]),
      color: tono,
    }) as const;
  return [
    correa(0.05, cincha, 0.06, color),
    correa(0.05, cincha + 0.003, 0.018, detalle),
    correa(0.19, cuello, 0.034, color),
    franja(
      0.034,
      [
        [0.008 - cuello, 0.21],
        [0.008 - cincha, 0.05],
      ],
      color,
    ),
    // La placa. La melena tapa el pecho: ahí va más abajo.
    melena
      ? franja(
          0.016,
          [
            [0.005 - cuello, 0.18],
            [0.005 - cincha, 0.07],
          ],
          detalle,
        )
      : franja(
          0.045,
          PLACA.map((angulo) => [
            0.05 + Math.sin(angulo) * (0.062 * grueso + 0.007),
            0.27 + Math.cos(angulo) * (0.062 * grueso + 0.007),
          ]),
          detalle,
        ),
    franja(
      0.026,
      [
        [0.018 + cincha, 0.03],
        [0.018 + cuello, 0.2],
      ],
      color,
    ),
  ];
}
