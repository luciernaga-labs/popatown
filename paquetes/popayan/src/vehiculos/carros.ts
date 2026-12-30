import type { Medida, ModeloDeVehiculo, Pieza, PiezasDeVehiculo } from '@popatown/core';
import { caja, vara } from '../objetos/formas.ts';
import {
  aLosLados,
  casco,
  cilindro,
  FRENO,
  LLANTA,
  LUZ,
  NEGRO,
  PINTADO,
  RIN,
  VIDRIO,
} from './formas.ts';

/** Un corte a lo ancho de la carrocería. Todo en metros. */
interface Corte {
  readonly z: number;
  /** Del centro al costado. */
  readonly medio: number;
  readonly abajo: number;
  readonly arriba: number;
}

interface Cabina {
  /** Altura de la base de los vidrios y del techo. */
  readonly base: number;
  readonly techo: number;
  /** De atrás hacia adelante, en la base y en el techo. */
  readonly abajo: readonly [atras: number, adelante: number];
  readonly arriba: readonly [atras: number, adelante: number];
  readonly medioAbajo: number;
  readonly medioArriba: number;
  /** Los parales que separan las ventanas de los lados, y si las de atrás son de lámina. */
  readonly parales: readonly number[];
}

interface Carro {
  /** De atrás hacia adelante. */
  readonly cortes: readonly Corte[];
  readonly cabina: Cabina;
  /** Dónde van las llantas de atrás y de adelante. */
  readonly ejes: readonly [atras: number, adelante: number];
  readonly llanta: number;
  readonly puertas: readonly number[];
  /** Color de la placa. En Colombia es amarilla la particular y blanca la de servicio público. */
  readonly placa: number;
  readonly pinturas: readonly number[];
  /** Un aviso encendido sobre el techo. */
  readonly aviso?: boolean;
}

const PLACA_PARTICULAR = 0xe6b92e;
const PLACA_DE_SERVICIO = 0xeceae4;

const contorno = ({ z, medio, abajo, arriba }: Corte, fino: boolean): Medida[] => {
  const alto = arriba - abajo;
  const derecha: Medida[] = fino
    ? [
        [medio * 0.9, abajo, z],
        [medio * 0.99, abajo + alto * 0.2, z],
        [medio, abajo + alto * 0.62, z],
        [medio * 0.95, arriba - 0.02, z],
        [medio * 0.84, arriba, z],
      ]
    : [
        [medio * 0.97, abajo, z],
        [medio, abajo + alto * 0.6, z],
        [medio * 0.88, arriba, z],
      ];
  return [...derecha, ...derecha.map(([x, y]): Medida => [-x, y, z]).reverse()];
};

const planta = (
  medio: number,
  y: number,
  [atras, adelante]: readonly [number, number],
): Medida[] => [
  [-medio, y, atras],
  [medio, y, atras],
  [medio, y, adelante],
  [-medio, y, adelante],
];

function vidrios({ base, techo, abajo, arriba, medioAbajo, medioArriba }: Cabina): Pieza {
  return casco(
    [planta(medioAbajo, base - 0.03, abajo), planta(medioArriba, techo, arriba)],
    VIDRIO,
  );
}

function techoDe({ techo, arriba: [atras, adelante], medioArriba }: Cabina): Pieza {
  return casco(
    [
      planta(medioArriba + 0.02, techo - 0.02, [atras - 0.03, adelante + 0.03]),
      planta(medioArriba + 0.01, techo + 0.025, [atras, adelante]),
      planta(medioArriba - 0.1, techo + 0.06, [atras + 0.14, adelante - 0.14]),
    ],
    PINTADO,
  );
}

function parales(cabina: Cabina): Pieza[] {
  const { base, techo, abajo, arriba, medioAbajo, medioArriba } = cabina;
  const enLado = (parte: number, y: number): readonly [number, number] => {
    const atras = abajo[0] + (arriba[0] - abajo[0]) * y;
    const adelante = abajo[1] + (arriba[1] - abajo[1]) * y;
    return [atras + (adelante - atras) * parte, medioAbajo + (medioArriba - medioAbajo) * y];
  };
  return [0, ...cabina.parales, 1].flatMap((parte) =>
    aLosLados(1, (lado) => {
      const [[z0, x0], [z1, x1]] = [enLado(parte, 0), enLado(parte, 1)];
      const grueso = parte === 0 ? 0.055 : 0.032;
      return vara(
        [
          [x0 * lado, base - 0.03, z0],
          [x1 * lado, techo, z1],
        ],
        grueso,
        PINTADO,
        4,
      );
    }),
  );
}

const anchoEn = (cortes: readonly Corte[], z: number): number => {
  const i = cortes.findIndex((corte) => corte.z >= z);
  const [a, b] = [cortes[Math.max(i - 1, 0)], cortes[Math.max(i, 0)]];
  if (!a || !b) return 0;
  const parte = b.z === a.z ? 0 : (z - a.z) / (b.z - a.z);
  return a.medio + (b.medio - a.medio) * parte;
};

const llantasDe = ({ cortes, ejes, llanta }: Carro, lados: number, fino: boolean): Pieza[] =>
  ejes.flatMap((z) => {
    const medio = anchoEn(cortes, z);
    return aLosLados(1, (lado) =>
      cilindro([lado * (medio - 0.1), llanta, z], llanta, 0.24, lados, LLANTA),
    ).concat(
      fino
        ? [
            // El hueco de la llanta, más oscuro que la carrocería.
            ...aLosLados(1, (lado) =>
              cilindro(
                [lado * (medio - 0.03), llanta + 0.07, z],
                llanta + 0.06,
                0.08,
                lados,
                NEGRO,
              ),
            ),
            ...aLosLados(1, (lado) =>
              cilindro([lado * (medio + 0.005), llanta, z], llanta * 0.62, 0.05, lados, RIN),
            ),
          ]
        : [],
    );
  });

function luces({ cortes, cabina, aviso }: Carro, fino: boolean): Pieza[] {
  const [atras, adelante] = [cortes[1], cortes.at(-2)];
  if (!atras || !adelante) return [];
  const [deAtras, deAdelante] = [cortes[0]?.z ?? 0, cortes.at(-1)?.z ?? 0];
  const alto = (corte: Corte, parte: number) => corte.abajo + (corte.arriba - corte.abajo) * parte;
  return [
    ...aLosLados(adelante.medio * 0.7, (x) =>
      caja([x, alto(adelante, 0.68), deAdelante - 0.03], [0.34, 0.13, 0.12], LUZ),
    ),
    ...aLosLados(atras.medio * 0.8, (x) =>
      caja([x, alto(atras, 0.72), deAtras + 0.03], [0.22, 0.2, 0.1], FRENO),
    ),
    ...(aviso
      ? [
          caja(
            [0, cabina.techo + 0.13, (cabina.arriba[0] + cabina.arriba[1]) / 2],
            [fino ? 0.5 : 0.55, 0.14, 0.16],
            0xffe9a8,
          ),
        ]
      : []),
  ];
}

function detalles(carro: Carro): Pieza[] {
  const { cortes, puertas, cabina, placa } = carro;
  const [primero, ultimo] = [cortes[0], cortes.at(-1)];
  if (!primero || !ultimo) return [];
  const seno = (z: number) => anchoEn(cortes, z);
  return [
    // Los bómperes y la rejilla.
    caja([0, ultimo.abajo + 0.08, ultimo.z - 0.02], [ultimo.medio * 1.7, 0.14, 0.12], NEGRO),
    caja([0, primero.abajo + 0.08, primero.z + 0.02], [primero.medio * 1.7, 0.14, 0.12], NEGRO),
    caja([0, ultimo.arriba - 0.09, ultimo.z], [ultimo.medio * 0.8, 0.09, 0.03], NEGRO),
    caja([0, ultimo.abajo + 0.1, ultimo.z + 0.045], [0.34, 0.12, 0.02], placa),
    caja([0, primero.abajo + 0.24, primero.z - 0.015], [0.34, 0.14, 0.03], placa),
    // Los filos de las puertas y sus manijas.
    ...puertas.flatMap((z) =>
      aLosLados(seno(z) - 0.005, (x) => caja([x, 0.6, z], [0.02, 0.56, 0.014], NEGRO)),
    ),
    ...puertas
      .slice(0, -1)
      .flatMap((z) =>
        aLosLados(seno(z) * 0.985, (x) => caja([x, 0.8, z + 0.12], [0.04, 0.03, 0.14], NEGRO)),
      ),
    ...aLosLados(cabina.medioAbajo + 0.09, (x) =>
      caja([x, cabina.base + 0.07, cabina.abajo[1] - 0.4], [0.24, 0.12, 0.08], NEGRO),
    ),
  ];
}

const carroceria = ({ cortes }: Carro, fino: boolean) =>
  casco(
    cortes.map((corte) => contorno(corte, fino)),
    PINTADO,
  );

const armarCarro = (carro: Carro): ModeloDeVehiculo => {
  const version = (fino: boolean): PiezasDeVehiculo => ({
    fijas: [
      vidrios(carro.cabina),
      ...llantasDe(carro, fino ? 14 : 8, fino),
      ...(fino ? detalles(carro) : []),
    ],
    pintadas: [carroceria(carro, fino), techoDe(carro.cabina), ...parales(carro.cabina)],
    luces: luces(carro, fino),
  });
  return { cerca: version(true), lejos: version(false), pinturas: carro.pinturas };
};

/** Los colores comunes en la calle: mucho blanco, gris, plata y negro. */
const PINTURAS = [
  0xe9e8e4, 0xe9e8e4, 0xb4b7ba, 0xb4b7ba, 0x6f7478, 0x2b2d31, 0x2b2d31, 0x8e1f22, 0x274468,
  0x5a4a3c,
];
const AMARILLO_DE_TAXI = 0xf2b90f;

const compacto: Carro = {
  cortes: [
    { z: -1.83, medio: 0.72, abajo: 0.34, arriba: 0.94 },
    { z: -1.74, medio: 0.78, abajo: 0.27, arriba: 1.0 },
    { z: -1.15, medio: 0.8, abajo: 0.22, arriba: 1.0 },
    { z: 0.85, medio: 0.8, abajo: 0.22, arriba: 0.99 },
    { z: 1.42, medio: 0.79, abajo: 0.24, arriba: 0.94 },
    { z: 1.77, medio: 0.75, abajo: 0.26, arriba: 0.86 },
    { z: 1.84, medio: 0.69, abajo: 0.32, arriba: 0.77 },
  ],
  cabina: {
    base: 0.99,
    techo: 1.49,
    abajo: [-1.74, 1.02],
    arriba: [-1.38, 0.22],
    medioAbajo: 0.72,
    medioArriba: 0.58,
    parales: [0.24, 0.55],
  },
  ejes: [-1.18, 1.18],
  llanta: 0.29,
  puertas: [-0.86, -0.12, 0.8],
  placa: PLACA_PARTICULAR,
  pinturas: PINTURAS,
};

const sedan: Carro = {
  cortes: [
    { z: -2.14, medio: 0.74, abajo: 0.36, arriba: 0.94 },
    { z: -2.03, medio: 0.8, abajo: 0.27, arriba: 1.01 },
    { z: -1.3, medio: 0.84, abajo: 0.22, arriba: 1.01 },
    { z: 0.95, medio: 0.84, abajo: 0.22, arriba: 0.98 },
    { z: 1.65, medio: 0.82, abajo: 0.23, arriba: 0.92 },
    { z: 2.07, medio: 0.78, abajo: 0.26, arriba: 0.83 },
    { z: 2.14, medio: 0.71, abajo: 0.32, arriba: 0.74 },
  ],
  cabina: {
    base: 0.98,
    techo: 1.46,
    abajo: [-1.52, 1.1],
    arriba: [-0.98, 0.3],
    medioAbajo: 0.75,
    medioArriba: 0.6,
    parales: [0.2, 0.55],
  },
  ejes: [-1.28, 1.36],
  llanta: 0.3,
  puertas: [-0.95, -0.12, 0.88],
  placa: PLACA_PARTICULAR,
  pinturas: PINTURAS,
};

const camioneta: Carro = {
  cortes: [
    { z: -2.1, medio: 0.76, abajo: 0.46, arriba: 1.0 },
    { z: -2.0, medio: 0.84, abajo: 0.36, arriba: 1.08 },
    { z: -1.3, medio: 0.88, abajo: 0.3, arriba: 1.08 },
    { z: 0.95, medio: 0.88, abajo: 0.3, arriba: 1.06 },
    { z: 1.65, medio: 0.86, abajo: 0.31, arriba: 0.98 },
    { z: 2.02, medio: 0.8, abajo: 0.36, arriba: 0.88 },
    { z: 2.1, medio: 0.72, abajo: 0.44, arriba: 0.78 },
  ],
  cabina: {
    base: 1.07,
    techo: 1.62,
    abajo: [-2.0, 1.12],
    arriba: [-1.72, 0.42],
    medioAbajo: 0.79,
    medioArriba: 0.66,
    parales: [0.27, 0.56],
  },
  ejes: [-1.28, 1.34],
  llanta: 0.36,
  puertas: [-0.85, -0.05, 0.95],
  placa: PLACA_PARTICULAR,
  pinturas: PINTURAS,
};

export const modelosDeCarro = {
  compacto: armarCarro(compacto),
  sedan: armarCarro(sedan),
  camioneta: armarCarro(camioneta),
  taxi: armarCarro({
    ...compacto,
    placa: PLACA_DE_SERVICIO,
    pinturas: [AMARILLO_DE_TAXI],
    aviso: true,
  }),
};

/** Un furgón o una buseta: cajones de costado recto. */
const cajon = (
  medio: number,
  [abajo, arriba]: readonly [number, number],
  [atras, adelante]: readonly [number, number],
  color: number,
  /** Cuánto se echa hacia atrás la punta de arriba. */
  caida = 0,
): Pieza =>
  casco(
    [
      planta(medio, abajo, [atras, adelante]),
      planta(medio, arriba - 0.08, [atras, adelante - caida]),
      planta(medio - 0.08, arriba, [atras + 0.08, adelante - caida - 0.08]),
    ],
    color,
  );

const llantasDeCarga = (
  medio: number,
  ejes: readonly number[],
  radio: number,
  fino: boolean,
): Pieza[] =>
  ejes.flatMap((z) =>
    aLosLados(1, (lado) =>
      cilindro([lado * (medio - 0.12), radio, z], radio, 0.28, fino ? 14 : 8, LLANTA),
    ).concat(
      fino
        ? [
            ...aLosLados(1, (lado) =>
              cilindro([lado * (medio - 0.03), radio + 0.08, z], radio + 0.07, 0.07, 14, NEGRO),
            ),
            ...aLosLados(1, (lado) =>
              cilindro([lado * (medio + 0.015), radio, z], radio * 0.55, 0.05, 14, RIN),
            ),
          ]
        : [],
    ),
  );

const CREMA = 0xeceae2;

const versionDeBuseta = (fino: boolean): PiezasDeVehiculo => ({
  fijas: [
    // La franja de ventanas queda un poco hundida entre la pintura y el techo.
    casco([planta(0.99, 1.3, [-3.36, 3.36]), planta(0.96, 2.14, [-3.32, 3.12])], VIDRIO),
    cajon(1.02, [2.1, 2.55], [-3.42, 3.22], CREMA, 0.1),
    ...llantasDeCarga(1.03, [-2.05, 2.15], 0.4, fino),
    ...(fino
      ? [
          ...[-2.5, -1.6, -0.7, 0.2, 1.1, 2.0].flatMap((z) =>
            aLosLados(0.985, (x) => caja([x, 1.72, z], [0.04, 0.84, 0.09], CREMA)),
          ),
          ...aLosLados(1, (x) => caja([x * 0.96, 1.72, 3.2], [0.07, 0.86, 0.1], CREMA)),
          // La puerta, a la derecha: con el frente hacia +z queda en -x.
          caja([-1.035, 1.25, 2.86], [0.03, 1.7, 0.72], VIDRIO),
          caja([-1.045, 1.25, 2.86], [0.03, 1.7, 0.04], NEGRO),
          caja([0, 0.5, 3.45], [1.95, 0.24, 0.12], NEGRO),
          caja([0, 0.5, -3.45], [1.95, 0.24, 0.12], NEGRO),
          caja([0, 0.88, 3.45], [1.0, 0.24, 0.04], NEGRO),
          caja([0, 0.5, 3.52], [0.36, 0.14, 0.02], PLACA_DE_SERVICIO),
          caja([0, 0.8, -3.46], [0.36, 0.14, 0.02], PLACA_DE_SERVICIO),
          // El tablero de la ruta, sin letras.
          caja([0.45, 1.5, 3.4], [0.7, 0.26, 0.03], 0xf2f0e8),
          ...aLosLados(1.16, (x) => caja([x, 1.9, 3.3], [0.14, 0.34, 0.08], NEGRO)),
          ...aLosLados(1.03, (x) => caja([x, 1.0, -0.4], [0.02, 0.16, 5.4], CREMA)),
        ]
      : []),
  ],
  pintadas: [cajon(1.03, [0.4, 1.38], [-3.44, 3.44], PINTADO)],
  luces: [
    ...aLosLados(0.78, (x) => caja([x, 0.82, 3.43], [0.3, 0.2, 0.08], LUZ)),
    ...aLosLados(0.86, (x) => caja([x, 0.95, -3.43], [0.18, 0.32, 0.08], FRENO)),
  ],
});

const versionDeFurgon = (fino: boolean): PiezasDeVehiculo => ({
  fijas: [
    cajon(0.98, [0.78, 2.5], [-2.6, 0.95], CREMA),
    caja([0, 0.62, -0.7], [0.8, 0.24, 3.8], NEGRO),
    casco([planta(0.86, 1.3, [1.15, 2.42]), planta(0.78, 1.95, [1.2, 2.08])], VIDRIO),
    ...llantasDeCarga(0.94, [-1.55, 1.75], 0.37, fino),
    ...(fino
      ? [
          caja([0, 1.64, -2.62], [0.025, 1.6, 0.03], NEGRO),
          ...aLosLados(0.35, (x) => caja([x, 1.5, -2.62], [0.04, 0.5, 0.05], RIN)),
          caja([0, 0.45, 2.52], [1.7, 0.2, 0.14], NEGRO),
          caja([0, 0.86, 2.52], [0.9, 0.16, 0.03], NEGRO),
          caja([0, 0.45, 2.6], [0.34, 0.13, 0.02], PLACA_DE_SERVICIO),
          caja([0, 0.62, -2.62], [0.34, 0.13, 0.03], PLACA_DE_SERVICIO),
          ...aLosLados(0.9, (x) => caja([x, 1.0, 1.28], [0.03, 0.66, 0.02], NEGRO)),
          ...aLosLados(1.02, (x) => caja([x, 1.5, 2.2], [0.14, 0.3, 0.07], NEGRO)),
        ]
      : []),
  ],
  pintadas: [
    casco(
      [
        planta(0.88, 0.45, [1.1, 2.5]),
        planta(0.9, 0.95, [1.1, 2.52]),
        planta(0.87, 1.34, [1.1, 2.44]),
      ],
      PINTADO,
    ),
    casco([planta(0.8, 1.92, [1.12, 2.1]), planta(0.72, 2.02, [1.2, 1.95])], PINTADO),
    ...(fino
      ? [1.14, 2.4].flatMap((z) =>
          aLosLados(1, (lado) =>
            vara(
              [
                [0.86 * lado, 1.3, z],
                [0.78 * lado, 1.95, z === 1.14 ? 1.18 : 2.07],
              ],
              0.045,
              PINTADO,
              4,
            ),
          ),
        )
      : []),
  ],
  luces: [
    ...aLosLados(0.68, (x) => caja([x, 0.78, 2.51], [0.28, 0.18, 0.08], LUZ)),
    ...aLosLados(0.8, (x) => caja([x, 0.68, -2.6], [0.2, 0.14, 0.08], FRENO)),
  ],
});

export const modelosDeServicio = {
  buseta: {
    cerca: versionDeBuseta(true),
    lejos: versionDeBuseta(false),
    pinturas: [0x2c6e49, 0x23538a, 0xa62b2b, 0xd98a1f],
  },
  furgon: {
    cerca: versionDeFurgon(true),
    lejos: versionDeFurgon(false),
    pinturas: [0xe9e8e4, 0xe9e8e4, 0x2d5d94, 0x9c2a26],
  },
} satisfies Record<string, ModeloDeVehiculo>;
