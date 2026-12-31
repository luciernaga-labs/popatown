import type { Medida, Pieza } from '@popatown/core';
import {
  aLosLados,
  aro,
  casco,
  cilindro,
  hexagono,
  LLANTA,
  NEGRO,
  pegado,
  RIN,
  radios,
  redondel,
} from './formas.ts';

/** Un corte a lo ancho de la carrocería. Todo en metros. */
export interface Corte {
  readonly z: number;
  /** Del centro al costado. */
  readonly medio: number;
  readonly abajo: number;
  readonly arriba: number;
}

/** Una planta de la cabina, a cierta altura. */
export interface Nivel {
  readonly y: number;
  readonly medio: number;
  readonly atras: number;
  readonly adelante: number;
}

export interface Cabina {
  /** De la base de los vidrios al techo. Los vidrios van entre los dos primeros. */
  readonly niveles: readonly [Nivel, Nivel, ...Nivel[]];
  /** Lo que se le quita a cada esquina: ahí quedan los parales. */
  readonly chaflan: { readonly ancho: number; readonly fondo: number };
  /** De atrás hacia adelante, entre qué `z` va cada ventana. Infinito es hasta la esquina. */
  readonly ventanas: readonly (readonly [desde: number, hasta: number])[];
}

export interface Carroceria {
  /** De atrás hacia adelante. */
  readonly cortes: readonly Corte[];
  readonly cabina: Cabina;
  /** Dónde van las llantas. */
  readonly ejes: readonly number[];
  readonly llanta: number;
}

/** Lo que sobresale una calcomanía. De lejos necesita más para no titilar. */
const PEGADO = { cerca: 0.008, lejos: 0.016 };
/** Entre la llanta y su hueco. */
const HOLGURA = 0.06;
/** El hueco redondo, como partes de su radio. Los dos primeros hacen el borde casi vertical. */
const ARCO = { cerca: [1, 0.97, 0.75, 0.4], lejos: [1, 0.6] };

const entre = (a: number, b: number, parte: number) => a + (b - a) * parte;

export function corteEn(cortes: readonly Corte[], z: number): Corte {
  const i = cortes.findIndex((corte) => corte.z >= z);
  const b = cortes[i] ?? cortes.at(-1);
  const a = cortes[i - 1] ?? b;
  if (!a || !b) return { z, medio: 0, abajo: 0, arriba: 0 };
  const parte = b.z === a.z ? 0 : Math.min((z - a.z) / (b.z - a.z), 1);
  return {
    z,
    medio: entre(a.medio, b.medio, parte),
    abajo: entre(a.abajo, b.abajo, parte),
    arriba: entre(a.arriba, b.arriba, parte),
  };
}

/** Medio contorno, de abajo hacia arriba: el estribo, la panza, el filo de los vidrios. */
const contorno = ({ medio, abajo, arriba }: Corte, fino: boolean): [x: number, y: number][] => {
  const alto = arriba - abajo;
  return fino
    ? [
        [medio * 0.94, abajo],
        [medio * 0.995, abajo + alto * 0.16],
        [medio, abajo + alto * 0.62],
        [medio * 0.965, arriba - alto * 0.08],
        [medio * 0.87, arriba],
      ]
    : [
        [medio * 0.97, abajo],
        [medio, abajo + alto * 0.6],
        [medio * 0.9, arriba],
      ];
};

/** A cuánto del centro queda el costado a esa altura. */
export const costadoEn = (corte: Corte, y: number, fino = true): number => {
  const puntos = contorno(corte, fino);
  const i = puntos.findIndex(([, alto]) => alto >= y);
  const [b, a] = [puntos[i] ?? puntos.at(-1), puntos[Math.max(i - 1, 0)]];
  if (!a || !b) return 0;
  const parte = b[1] === a[1] ? 0 : Math.max((y - a[1]) / (b[1] - a[1]), 0);
  return entre(a[0], b[0], parte);
};

/** Los cortes con el hueco de cada llanta: ahí el borde de abajo sube en redondo. */
function conHuecos({ cortes, ejes, llanta }: Carroceria, fino: boolean) {
  const radio = llanta + HOLGURA;
  const [primero = 0, ultimo = 0] = [cortes[0]?.z, cortes.at(-1)?.z];
  const enHueco = (z: number) => ejes.find((eje) => Math.abs(z - eje) < radio - 1e-6);
  const deHuecos = ejes.flatMap((eje) =>
    ARCO[fino ? 'cerca' : 'lejos'].flatMap((parte) => [eje - parte * radio, eje + parte * radio]),
  );
  // De lejos bastan las puntas: los huecos ya cortan el resto.
  const propios = fino ? cortes : [...cortes.slice(0, 2), ...cortes.slice(-2)];
  return [...propios.map(({ z }) => z).filter((z) => enHueco(z) === undefined), ...deHuecos]
    .filter((z) => z >= primero && z <= ultimo)
    .toSorted((a, b) => a - b)
    .map((z) => {
      const corte = corteEn(cortes, z);
      const eje = enHueco(z);
      const sube = eje === undefined ? 0 : llanta + Math.sqrt(radio ** 2 - (z - eje) ** 2);
      return { corte, borde: Math.max(corte.abajo, sube) };
    });
}

/** Del estribo a la base de los vidrios. */
export const cuerpo = (carro: Carroceria, fino: boolean, color: number): Pieza =>
  casco(
    conHuecos(carro, fino).map(({ corte, borde }) => {
      const derecha = contorno(corte, fino).map(([x, y], i): Medida => {
        const alto = Math.max(y, borde + i * 0.004);
        return [alto > y ? costadoEn(corte, alto, fino) : x, alto, corte.z];
      });
      return [...derecha, ...derecha.map(([x, y, z]): Medida => [-x, y, z]).reverse()];
    }),
    color,
  );

/** La franja de abajo, solo en el tramo recto entre las llantas. */
export const estribo = (
  { cortes }: Carroceria,
  alto: number,
  tramo: readonly [number, number],
  color: number,
): Pieza[] =>
  aLosLados(1, (lado) =>
    pegado(
      [0, alto].map((sube) =>
        tramo.map((z): Medida => {
          const corte = corteEn(cortes, z);
          const y = corte.abajo + sube;
          return [lado * (costadoEn(corte, y, false) + PEGADO.lejos), y, z];
        }),
      ),
      color,
    ),
  );

/** Una franja por todo el borde de abajo, que rodea los huecos de las llantas. */
export const faldon = (carro: Carroceria, alto: number, color: number): Pieza[] => {
  const tramo = conHuecos(carro, true);
  return aLosLados(1, (lado) =>
    pegado(
      [0, alto / 2, alto].map((sube) =>
        tramo.map(({ corte, borde }): Medida => {
          const y = Math.min(Math.max(borde + sube * 0.55, corte.abajo + sube), corte.arriba);
          return [lado * (costadoEn(corte, y) + PEGADO.cerca), y, corte.z];
        }),
      ),
      color,
    ),
  );
};

const salida = (fino: boolean) => PEGADO[fino ? 'cerca' : 'lejos'];

/** La punta de adelante (`1`) o la de atrás (`-1`), con sus dos últimos cortes. */
const punta = (cortes: readonly Corte[], cual: 1 | -1) => {
  const orden = cual > 0 ? cortes.toReversed() : cortes;
  return [orden[0], orden[1]] as const;
};

/** Pegado a la trompa o a la cola, centrado: rejilla, placa, bómper. */
export const alFrente = (
  cortes: readonly Corte[],
  cual: 1 | -1,
  [abajo, arriba]: readonly [number, number],
  medios: readonly [abajo: number, arriba: number],
  color: number,
  capa = 1,
): Pieza => {
  const z = (punta(cortes, cual)[0]?.z ?? 0) + cual * capa * PEGADO.lejos;
  return pegado(
    [abajo, arriba].map((y, i): Medida[] => {
      const medio = medios[i] ?? 0;
      return [
        [-medio, y, z],
        [medio, y, z],
      ];
    }),
    color,
  );
};

/** Una luz que dobla la esquina. `adentro` es dónde empieza, como parte del ancho de la punta. */
export const enLaEsquina = (
  cortes: readonly Corte[],
  cual: 1 | -1,
  [abajo, arriba]: readonly [number, number],
  adentro: number,
  color: number,
  { capa = 1, fino = true } = {},
): Pieza[] => {
  const [borde, otro] = punta(cortes, cual);
  if (!borde || !otro) return [];
  const z = borde.z + cual * capa * PEGADO.lejos;
  return aLosLados(1, (lado) =>
    pegado(
      (fino ? [abajo, (abajo + arriba) / 2, arriba] : [abajo, arriba]).map((y): Medida[] => {
        const [enBorde, enOtro] = [
          Math.min(y, borde.arriba - 0.01),
          Math.min(y, otro.arriba - 0.03),
        ];
        return [
          [lado * borde.medio * adentro, enBorde, z],
          [lado * (costadoEn(borde, enBorde) + 0.01 * capa), enBorde, z],
          [lado * (costadoEn(otro, enOtro) + 0.022 * capa), enOtro, otro.z],
        ];
      }),
      color,
    ),
  );
};

/** La junta de una puerta. Pasa por cada quiebre del costado: si no, se hundiría en la panza. */
export const junta = (
  { cortes }: Carroceria,
  z: number,
  [abajo, arriba]: readonly [number, number],
  fino = true,
): Pieza[] => {
  const corte = corteEn(cortes, z);
  const quiebres = contorno(corte, fino).flatMap(([, y]) => (y > abajo && y < arriba ? [y] : []));
  return aLosLados(1, (lado) =>
    pegado(
      [abajo, ...quiebres, arriba].map((y): Medida[] => {
        const x = lado * (costadoEn(corte, y, fino) + salida(fino));
        return [
          [x, y, z - 0.008],
          [x, y, z + 0.008],
        ];
      }),
      NEGRO,
    ),
  );
};

/** Ocho puntas en vez de cuatro: la cabina no queda como una caja. */
const planta = ({ y, medio, atras, adelante }: Nivel, { ancho, fondo }: Cabina['chaflan']) => {
  const derecha: Medida[] = [
    [medio - ancho, y, atras],
    [medio, y, atras + fondo],
    [medio, y, adelante - fondo],
    [medio - ancho, y, adelante],
  ];
  return [...derecha, ...derecha.map(([x, alto, z]): Medida => [-x, alto, z]).reverse()];
};

export const casa = ({ niveles, chaflan }: Cabina, color: number): Pieza =>
  casco(
    niveles.map((nivel) => planta(nivel, chaflan)),
    color,
  );

type Tramo = readonly [desde: number, hasta: number];

const nivelEn = (a: Nivel, b: Nivel, parte: number): Nivel => ({
  y: entre(a.y, b.y, parte),
  medio: entre(a.medio, b.medio, parte),
  atras: entre(a.atras, b.atras, parte),
  adelante: entre(a.adelante, b.adelante, parte),
});

/** Lo que queda de lámina entre un vidrio y la esquina de la cabina. */
const MARCO = 0.045;

/**
 * Pegado al costado de la cabina, entre dos `z`. Si se pasan de la cabina, el borde sigue su inclinación.
 * `alto` va de 0 a 1.
 */
export const enElCostado = (
  { niveles: [a, b], chaflan }: Cabina,
  largo: Tramo,
  alto: Tramo,
  fino: boolean,
  color: number,
  capa = 1,
): Pieza[] =>
  aLosLados(1, (lado) =>
    pegado(
      alto.map((parte) => {
        const nivel = nivelEn(a, b, parte);
        const x = lado * (nivel.medio + salida(fino) * capa);
        const [atras, adelante] = [
          nivel.atras + chaflan.fondo + MARCO,
          nivel.adelante - chaflan.fondo - MARCO,
        ];
        return largo.map((z): Medida => [x, nivel.y, Math.min(Math.max(z, atras), adelante)]);
      }),
      color,
    ),
  );

/** El parabrisas, el vidrio de atrás o un aviso. `piso` es entre qué niveles va. */
export const deFrente = (
  { niveles, chaflan }: Cabina,
  cual: 1 | -1,
  alto: Tramo,
  fino: boolean,
  color: number,
  { medio = 0.98, piso = 0, capa = 1 } = {},
): Pieza[] => {
  const [a, b] = [niveles[piso], niveles[piso + 1]];
  if (!a || !b) return [];
  return [
    pegado(
      alto.map((parte): Medida[] => {
        const nivel = nivelEn(a, b, parte);
        const x = (nivel.medio - chaflan.ancho) * medio;
        const z = (cual > 0 ? nivel.adelante : nivel.atras) + cual * salida(fino) * capa * 1.2;
        const y = nivel.y + salida(fino) * capa * 0.6;
        return [
          [-x, y, z],
          [x, y, z],
        ];
      }),
      color,
    ),
  ];
};

export const vidrios = (cabina: Cabina, fino: boolean, color: number): Pieza[] => [
  ...deFrente(cabina, 1, [0.04, 0.95], fino, color),
  ...deFrente(cabina, -1, [0.12, 0.92], fino, color),
  ...cabina.ventanas.flatMap((tramo) => enElCostado(cabina, tramo, [0.08, 0.92], fino, color)),
];

/** `x` es la cara de afuera de la llanta. */
export function rueda(x: number, z: number, radio: number, ancho: number, brazos = 5): Pieza[] {
  const lado = Math.sign(x);
  const cara = (capa: number): Medida => [x + lado * 0.006 * capa, radio, z];
  return [
    cilindro([x - (lado * ancho) / 2, radio, z], radio, ancho, 14, LLANTA),
    redondel(cara(1), radio * 0.62, 0x3a3d40),
    aro(cara(2), [radio * 0.56, radio * 0.68], 12, RIN),
    ...radios(cara(3), radio * 0.6, radio * 0.12, brazos, RIN),
    redondel(cara(4), radio * 0.15, 0x6d7174),
  ];
}

/** Las dos ruedas de un eje en un solo cilindro: de lejos, lo de la mitad se pierde en la sombra. */
export const ejeDeLejos = (medio: number, z: number, radio: number): Pieza[] => [
  cilindro([0, radio, z], radio, medio * 2, 8, LLANTA),
  ...aLosLados(medio + 0.012, (x) => hexagono([x, radio, z], radio * 0.62, 0x8b8f93)),
];

/** Las ruedas en sus huecos, y lo oscuro que se ve detrás. */
export const ruedas = (
  { cortes, ejes, llanta }: Carroceria,
  fino: boolean,
  brazos?: number,
): Pieza[] =>
  ejes.flatMap((z) => {
    const { medio } = corteEn(cortes, z);
    const [ancho, radio] = [llanta * 0.66, llanta + HOLGURA];
    const tapa = medio - ancho - 0.02;
    return [
      ...(fino
        ? [-1, 1].flatMap((lado) => rueda(lado * (medio - 0.015), z, llanta, ancho, brazos))
        : ejeDeLejos(medio - 0.015, z, llanta)),
      casco(
        [-radio, radio].map((corre): Medida[] => [
          [-tapa, llanta * 0.7, z + corre],
          [tapa, llanta * 0.7, z + corre],
          [tapa, llanta + radio + 0.01, z + corre],
          [-tapa, llanta + radio + 0.01, z + corre],
        ]),
        NEGRO,
      ),
    ];
  });
