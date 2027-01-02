import type { Brazo, Conductor, Jinete, Medida, Pierna, Pieza } from '@popatown/core';
import { caja, torno, vara } from '../objetos/formas.ts';
import { aLosLados, casco, pegado } from './formas.ts';

const ZAPATO = 0x2a2725;
/** Los cascos son casi todos negros, sin importar el color de la moto. */
const CASCO = 0x1a1b1e;
const VISERA = 0x5b6872;

export interface Ropa {
  readonly arriba: number;
  readonly abajo: number;
  readonly manos: number;
  /** El color del casco, si no es negro. */
  readonly casco?: number;
}

/** Cómo va sentado: los puntos del lado derecho. La cadera y el hombro van en el centro. */
export interface Postura {
  readonly cadera: readonly [y: number, z: number];
  readonly hombro: readonly [y: number, z: number];
  readonly codo: Medida;
  readonly mano: Medida;
  readonly rodilla: Medida;
  readonly tobillo: Medida;
}

/** Derecho y con las rodillas contra el tanque. */
export const DERECHO: Postura = {
  cadera: [0.91, -0.27],
  hombro: [1.36, -0.17],
  codo: [0.35, 1.13, 0.05],
  mano: [0.33, 1.06, 0.33],
  rodilla: [0.2, 0.79, 0.18],
  tobillo: [0.18, 0.38, -0.02],
};
/** Echado hacia adelante, con los pies recogidos. */
export const INCLINADO: Postura = {
  cadera: [0.92, -0.27],
  hombro: [1.32, -0.07],
  codo: [0.35, 1.09, 0.12],
  mano: [0.31, 1.0, 0.37],
  rodilla: [0.21, 0.77, 0.16],
  tobillo: [0.18, 0.4, -0.14],
};
/** Como en una silla, con los pies juntos en la plataforma. */
export const EN_SILLA: Postura = {
  cadera: [0.89, -0.32],
  hombro: [1.36, -0.29],
  codo: [0.31, 1.1, -0.05],
  mano: [0.3, 1.04, 0.24],
  rodilla: [0.16, 0.82, 0.13],
  tobillo: [0.14, 0.38, 0.17],
};
/** Atrás, agarrado de quien maneja. */
export const DE_PARRILLERO: Postura = {
  cadera: [0.95, -0.62],
  hombro: [1.41, -0.56],
  codo: [0.28, 1.14, -0.47],
  mano: [0.17, 1.06, -0.26],
  rodilla: [0.23, 0.79, -0.2],
  tobillo: [0.2, 0.42, -0.36],
};

const alLado = (lado: number, [x, y, z]: Medida): Medida => [x * lado, y, z];

/** `medio` es para los del tránsito y `cerca`, para quien juega. */
export type Detalle = 'cerca' | 'medio' | 'deDos' | 'lejos';
const LADOS = {
  cerca: { tronco: 12, miembro: 8, cabeza: 14 },
  medio: { tronco: 7, miembro: 5, cabeza: 8 },
  deDos: { tronco: 6, miembro: 4, cabeza: 7 },
  lejos: { tronco: 6, miembro: 3, cabeza: 5 },
};

type Puntos = readonly (readonly [en: Medida, radio: number])[];

const miembro = (puntos: Puntos, color: number, lados: number, redondo = true): Pieza => ({
  forma: 'tubo',
  puntos,
  lados,
  redondo,
  color,
});

/** Gruesos de la pierna en la cadera, la rodilla y el tobillo. */
const PIERNA = [0.095, 0.068, 0.048] as const;

const piernaDe = ({ cadera: [y, z], rodilla, tobillo }: Postura, lado: number): Pierna => ({
  cadera: alLado(lado, [0.09, y - 0.03, z + 0.02]),
  rodilla: alLado(lado, rodilla),
  tobillo: alLado(lado, tobillo),
});

const piernaEntera = ({ cadera, rodilla, tobillo }: Pierna, color: number, detalle: Detalle) => {
  const puntos = [cadera, rodilla, tobillo].map((en, i) => [en, PIERNA[i] ?? 0] as const);
  return miembro(puntos, color, LADOS[detalle].miembro, detalle !== 'lejos');
};

export function sentado(
  ropa: Ropa,
  postura: Postura,
  detalle: Detalle,
  /** Quien va atrás: lo que quien maneja le tapa no se dibuja. */
  deAtras = false,
): Pieza[] {
  const conPies = detalle !== 'lejos' || !deAtras;
  // De cerca los de quien maneja van aparte: siguen al manubrio.
  const conBrazos = conPies && (deAtras || detalle === 'lejos');
  const { tronco, casco, visera, cuello, manos } = torso(ropa, postura, detalle, deAtras);
  return [
    ...[...tronco, ...casco, ...visera, ...cuello, ...(conBrazos ? manos : [])],
    ...(conBrazos ? aLosLados(1, (lado) => brazo(postura, lado, ropa.arriba, detalle)) : []),
    ...aLosLados(1, (lado) => piernaEntera(piernaDe(postura, lado), ropa.abajo, detalle)),
    ...(conPies ? aLosLados(1, (lado) => zapato(alLado(lado, postura.tobillo), detalle)) : []),
  ];
}

const LOS_DOS = [1, -1] as const;

const brazosDe = ({ hombro: [y, z], codo, mano }: Postura): Brazo[] =>
  LOS_DOS.map((lado) => ({
    hombro: alLado(lado, [0.19, y - 0.04, z]),
    codo: alLado(lado, codo),
    mano: alLado(lado, mano),
  }));

/** Los brazos de quien ya viene en la moto, con sus manos. */
export function brazosSueltos(
  { arriba, manos: color }: Ropa,
  postura: Postura,
  detalle: Detalle,
): Jinete {
  const lados = LADOS[detalle].miembro;
  return {
    brazos: brazosDe(postura),
    partes: LOS_DOS.flatMap((lado, cual) => {
      const [hombro, codo, mano] = puntosDelBrazo(postura, lado);
      return [
        { va: 'brazo', cual, piezas: [miembro([hombro, codo], arriba, lados)] },
        {
          va: 'antebrazo',
          cual,
          piezas: [miembro([codo, mano], arriba, lados, false), manoDe(postura, lado, color)],
        },
      ] as const;
    }),
  };
}

const manoDe = ({ mano }: Postura, lado: number, color: number): Pieza =>
  miembro(
    [
      [alLado(lado, [mano[0] + 0.02, mano[1], mano[2]]), 0.04],
      [alLado(lado, [mano[0] - 0.05, mano[1], mano[2] + 0.02]), 0.037],
    ],
    color,
    5,
  );

/** Dónde quedan la rodilla y el tobillo izquierdos con el pie en el piso, sin estirar la pierna. */
const AL_PISO = { rodilla: [0.26, 0.53, 0], tobillo: [0.34, 0.125, -0.16] } as const;

/** Lo que toma el color de quien juega. */
const SIN_TENIR = 0xffffff;

/**
 * El mismo que va en el tránsito, en partes: se echa hacia la curva y al parar baja el pie izquierdo. Cada parte toma
 * el color de quien juega.
 */
export function conductor(postura: Postura): Conductor {
  const andando = piernaDe(postura, 1);
  const quieta = piernaDe(postura, -1);
  const lados = LADOS.cerca.miembro;
  // Con una punta redonda en cada coyuntura basta: la que sigue entra en ella.
  const tramo = (puntos: Puntos, redondo = true) => miembro(puntos, SIN_TENIR, lados, redondo);
  const muslo = ({ cadera, rodilla }: Pierna) =>
    tramo([
      [cadera, PIERNA[0]],
      [rodilla, PIERNA[1]],
    ]);
  const canilla = ({ rodilla, tobillo }: Pierna) =>
    tramo(
      [
        [rodilla, PIERNA[1]],
        [tobillo, PIERNA[2]],
      ],
      false,
    );
  const blanca = { arriba: SIN_TENIR, abajo: SIN_TENIR, manos: SIN_TENIR, casco: SIN_TENIR };
  const { tronco, casco, visera, cuello, manos } = torso(blanca, postura, 'cerca', false);
  return {
    partes: [
      { va: 'cuerpo', tinte: 'arriba', piezas: tronco },
      ...LOS_DOS.flatMap((lado, cual) => {
        const [hombro, codo, mano] = puntosDelBrazo(postura, lado);
        return [
          { va: 'brazo', cual, tinte: 'arriba', piezas: [tramo([hombro, codo])] },
          { va: 'antebrazo', cual, tinte: 'mangas', piezas: [tramo([codo, mano], false)] },
        ] as const;
      }),
      { va: 'manos', tinte: 'piel', piezas: manos },
      { va: 'cuerpo', tinte: 'piel', piezas: cuello },
      { va: 'cuerpo', tinte: 'casco', piezas: casco },
      { va: 'cuerpo', piezas: visera },
      { va: 'quieta', tinte: 'abajo', piezas: [muslo(quieta)] },
      { va: 'quieta', tinte: 'canillas', piezas: [canilla(quieta)] },
      { va: 'quieta', tinte: 'zapatos', piezas: [zapato(quieta.tobillo, 'cerca', SIN_TENIR)] },
      { va: 'muslo', tinte: 'abajo', piezas: [muslo(andando)] },
      { va: 'canilla', tinte: 'canillas', piezas: [canilla(andando)] },
      { va: 'pie', tinte: 'zapatos', piezas: [zapato(andando.tobillo, 'cerca', SIN_TENIR)] },
    ],
    brazos: brazosDe(postura),
    manos: postura.mano[1],
    apoyo: { andando, parado: { cadera: andando.cadera, ...AL_PISO } },
  };
}

const puntosDelBrazo = ({ hombro: [y, z], codo, mano }: Postura, lado: number) =>
  [
    [alLado(lado, [0.19, y - 0.04, z]), 0.068],
    [alLado(lado, codo), 0.053],
    [alLado(lado, mano), 0.038],
  ] as const;

const brazo = (postura: Postura, lado: number, color: number, detalle: Detalle) =>
  miembro(puntosDelBrazo(postura, lado), color, LADOS[detalle].miembro, detalle !== 'lejos');

/** De la cadera hacia arriba, sin los brazos. */
function torso(
  { arriba, manos: colorDeManos, casco: color = CASCO }: Ropa,
  postura: Postura,
  detalle: Detalle,
  deAtras: boolean,
) {
  const fino = detalle !== 'lejos';
  const lados = LADOS[detalle];
  const { cadera, hombro } = postura;
  const [yc, zc] = cadera;
  const [yh, zh] = hombro;
  const cabeza: Medida = [0, yh + 0.27, zh + 0.07];
  const tubo = (puntos: Puntos, suyo: number, cuantos = lados.miembro) =>
    miembro(puntos, suyo, cuantos, fino);
  return {
    tronco: fino
      ? [
          // El tronco: la cadera, la cintura y el pecho.
          tubo(
            [
              [[0, yc, zc], 0.145],
              [[0, (yc * 2 + yh) / 3, (zc * 2 + zh) / 3], 0.14],
              [[0, yh - 0.1, zh - 0.01], 0.165],
              [[0, yh, zh], 0.12],
            ],
            arriba,
            lados.tronco,
          ),
          tubo(
            [
              [[-0.18, yh - 0.03, zh], 0.072],
              [[0, yh, zh], 0.085],
              [[0.18, yh - 0.03, zh], 0.072],
            ],
            arriba,
          ),
        ]
      : [troncoDeLejos(cadera, hombro, arriba, deAtras)],
    // Cerrado, más angosto en la mentonera.
    casco: [
      torno(
        [0, cabeza[1], cabeza[2]],
        fino
          ? [
              [0.085, -0.165],
              [0.12, -0.09],
              [0.138, 0.01],
              [0.122, 0.09],
              [0.07, 0.145],
              [0, 0.16],
            ]
          : [
              [0.1, -0.165],
              [0.14, 0.0],
              [0.105, 0.115],
              [0, 0.155],
            ],
        lados.cabeza,
        color,
      ),
    ],
    visera: fino || !deAtras ? [visera(cabeza, fino)] : [],
    cuello:
      fino && !deAtras
        ? [
            vara(
              [
                [0, yh + 0.04, zh + 0.01],
                [0, yh + 0.17, zh + 0.05],
              ],
              0.055,
              colorDeManos,
              5,
            ),
          ]
        : [],
    manos: fino && !deAtras ? LOS_DOS.map((lado) => manoDe(postura, lado, colorDeManos)) : [],
  };
}

/** De una sola pieza y de seis lados: de lejos basta. */
const troncoDeLejos = (
  [yc, zc]: Postura['cadera'],
  [yh, zh]: Postura['hombro'],
  color: number,
  simple: boolean,
): Pieza =>
  casco(
    [
      [yc - 0.12, zc, 0.15, 0.12],
      ...(simple ? [] : [[yh - 0.12, zh - 0.01, 0.2, 0.13]]),
      simple ? [yh + 0.09, zh, 0.17, 0.08] : [yh + 0.1, zh + 0.02, 0.12, 0.07],
    ].map(([y = 0, z = 0, medio = 0, fondo = 0]): Medida[] => {
      const pecho = medio * (simple ? 0.85 : 0.6);
      return [
        ...(simple ? [] : [[-medio, y, z] as const]),
        [-pecho, y, z + fondo],
        [pecho, y, z + fondo],
        ...(simple ? [] : [[medio, y, z] as const]),
        [pecho, y, z - fondo],
        [-pecho, y, z - fondo],
      ];
    }),
    color,
  );

const zapato = ([x, y, z]: Medida, detalle: Detalle, color = ZAPATO): Pieza => {
  if (detalle === 'lejos') {
    return vara(
      [
        [x, y - 0.04, z - 0.08],
        [x, y - 0.06, z + 0.18],
      ],
      0.055,
      color,
      3,
    );
  }
  return casco(
    [
      [-0.09, 0.05, 0.02],
      ...(detalle === 'cerca' ? [[0.04, 0.052, 0.01]] : []),
      [0.18, 0.04, -0.045],
    ].map(([adelante = 0, medio = 0, sube = 0]): Medida[] => [
      [x - medio, y - 0.1, z + adelante],
      [x + medio, y - 0.1, z + adelante],
      [x + medio * 0.8, y + sube, z + adelante],
      [x - medio * 0.8, y + sube, z + adelante],
    ]),
    color,
  );
};

/** Le da la vuelta a la cara, de una sien a la otra. */
const visera = ([, y, z]: Medida, fino: boolean): Pieza => {
  // Con menos puntas la cinta corta más derecho: necesita ir más afuera para no cruzar el casco.
  const [puntas, radio] = fino ? [9, 0.143] : [3, 0.168];
  return pegado(
    [-0.035, 0.06].map((sube) =>
      Array.from({ length: puntas }, (_, i): Medida => {
        const angulo = (i / (puntas - 1) - 0.5) * 2.3;
        return [Math.sin(angulo) * radio, y + sube, z + Math.cos(angulo) * radio];
      }),
    ),
    VISERA,
  );
};

/** El cajón de los domicilios, con tapa y cinta que refleja. Sin avisos. */
export const cajon = ([x, y, z]: Medida, color: number, fino: boolean): Pieza[] => {
  const lado = 0.44;
  return [
    caja([x, y + lado / 2, z], [lado, lado, lado], color),
    caja([x, y + lado * 0.3, z], [lado + 0.012, 0.05, lado + 0.012], 0xd9dcdd),
    ...(fino ? [caja([x, y + lado * 0.82, z], [lado + 0.02, 0.03, lado + 0.02], 0x1b1c1e)] : []),
  ];
};
