import type { Medida, Pieza } from '@popatown/core';
import { calco, casco, pegado } from './formas.ts';

/** Un punto del plano: dos medidas en metros o en partes, según el caso. */
export type Par = readonly [number, number];

/** Cómo se redondea una punta de la carrocería. */
interface Punta {
  /** Qué parte del ancho se pierde al llegar a la punta, y en cuántos metros. */
  readonly cierra: number;
  readonly fondo: number;
  /** Cuánto se echa hacia atrás la punta a cada altura: pares de altura y metros. */
  readonly perfil: readonly Par[];
  /** El parachoques: hasta qué altura llega y cuánto sobresale. Todo lo pegado encima sale con él. */
  readonly parachoques?: { readonly hasta: number; readonly sale: number; readonly orilla: number };
}

export interface Forma {
  readonly medio: number;
  /** Alturas a lo largo del carro: pares de `z` y metros, de atrás hacia adelante. */
  readonly arriba: readonly Par[];
  readonly abajo: readonly Par[];
  /** Medio corte a lo ancho, de abajo hacia arriba: partes del ancho y de la altura. */
  readonly corte: { readonly fino: readonly Par[]; readonly simple: readonly Par[] };
  /** Lo que sube el centro sobre los bordes: el lomo del capó o del techo. */
  readonly lomo: number;
  /** Cuánto se levanta el centro del capó entre sus dos pliegues. */
  readonly pliegue?: number;
  readonly trompa: Punta;
  /** Sin ella, termina en una cara plana. */
  readonly cola?: Punta;
  /** Dónde van las llantas, y cuánto miden de radio. */
  readonly ejes: readonly number[];
  readonly llanta: number;
}

/** Un corte ya puesto en su sitio, sin el hueco de la llanta. */
interface Costilla {
  /** De abajo hacia arriba, con la inclinación de la punta. */
  readonly puntos: readonly Medida[];
  /** Metros a la punta más cercana: 0 en la punta misma. */
  readonly z: number;
  /** Hasta dónde sube el hueco de la llanta. */
  readonly hueco: number;
}

/** La superficie de un carro. Todo lo que va pegado encima se mide sobre ella. */
export interface Piel {
  readonly forma: Forma;
  readonly fino: boolean;
  /** De atrás hacia adelante. */
  readonly costillas: readonly Costilla[];
}

/** Por dentro de esta parte del ancho, el capó va levantado. */
export const PLIEGUE = 0.47;
/** Entre la llanta y su hueco. */
export const HOLGURA = 0.055;
/** Dónde va cada corte cerca de una punta, en partes de lo que se cierra. */
const HACIA_LA_PUNTA = { fino: [0, 0.05, 0.16, 0.32, 0.6, 1], simple: [0, 0.2, 1] };
/** El hueco redondo, en partes de su radio. */
const ARCO = { fino: [1.01, 0.992, 0.92, 0.77, 0.56, 0.3, 0], simple: [1.01, 0.6] };
/** Lo que sobresale lo pegado. De lejos necesita más para no titilar. */
const SALIDA = { fino: 0.007, simple: 0.014 };

const entre = (a: number, b: number, parte: number) => a + (b - a) * parte;
const cual = (fino: boolean) => (fino ? 'fino' : 'simple');

/** Lee una línea hecha de tramos rectos. Por fuera de las puntas sigue igual. */
export function leer(linea: readonly Par[], en: number): number {
  const i = linea.findIndex(([x]) => x >= en);
  const b = linea[i] ?? linea.at(-1);
  const a = linea[i - 1] ?? b;
  if (!a || !b) return 0;
  return b[0] === a[0]
    ? b[1]
    : entre(a[1], b[1], Math.max(0, Math.min(1, (en - a[0]) / (b[0] - a[0]))));
}

/** Como `leer`, pero sin quiebres: la línea pasa curva por cada punto. */
export function leerCurva(linea: readonly Par[], en: number): number {
  const i = linea.findIndex(([x]) => x >= en);
  const [a, b] = [linea[i - 1], linea[i]];
  if (!a || !b) return leer(linea, en);
  const inclinacion = (k: number) => {
    const [antes, despues] = [linea[k - 1] ?? linea[k], linea[k + 1] ?? linea[k]];
    if (!antes || !despues || despues[0] === antes[0]) return 0;
    return (despues[1] - antes[1]) / (despues[0] - antes[0]);
  };
  const largo = b[0] - a[0];
  const t = (en - a[0]) / largo;
  const [t2, t3] = [t * t, t * t * t];
  return (
    (2 * t3 - 3 * t2 + 1) * a[1] +
    (t3 - 2 * t2 + t) * largo * inclinacion(i - 1) +
    (3 * t2 - 2 * t3) * b[1] +
    (t3 - t2) * largo * inclinacion(i)
  );
}

/** Un cuarto de óvalo: así la esquina dobla parejo entre el frente y el costado. */
const redondeo = (parte: number) => 1 - Math.sqrt(Math.max(0, 1 - (1 - Math.min(parte, 1)) ** 2));

export function crearPiel(forma: Forma, fino: boolean): Piel {
  const { arriba, abajo, medio, corte, trompa, cola, ejes, llanta } = forma;
  const [atras, adelante] = [arriba[0]?.[0] ?? 0, arriba.at(-1)?.[0] ?? 0];
  const radio = llanta + HOLGURA;
  const enHueco = (z: number) => ejes.find((eje) => Math.abs(z - eje) < radio * 0.999);
  const cercaDe = (punta: Punta | undefined, z: number, hacia: 1 | -1) =>
    punta ? HACIA_LA_PUNTA[cual(fino)].map((parte) => z - hacia * parte * punta.fondo) : [z];
  const propias = [
    ...cercaDe(cola, atras, -1),
    ...(fino ? [-0.55, 0, 0.5] : [0]),
    ...cercaDe(trompa, adelante, 1),
  ].filter((z) => enHueco(z) === undefined);
  const deHuecos = ejes.flatMap((eje) =>
    ARCO[cual(fino)].flatMap((parte) => [eje - parte * radio, eje + parte * radio]),
  );
  const zetas = [...propias, ...deHuecos]
    .filter((z) => z >= atras && z <= adelante)
    .toSorted((a, b) => a - b)
    .filter((z, i, todas) => i === 0 || z - (todas[i - 1] ?? z) > 0.002);
  // Se apaga hacia la punta, donde empieza la rejilla.
  const pliegueEn = (z: number) =>
    z > 0 ? (forma.pliegue ?? 0) * Math.max(0, Math.min(1, (adelante - z) / 0.3)) : 0;
  const costillas = zetas.map((z): Costilla => {
    const [piso, techo] = [leerCurva(abajo, z), leerCurva(arriba, z)];
    const cierra = (punta: Punta | undefined, lejos: number) =>
      punta ? punta.cierra * redondeo(lejos / punta.fondo) : 0;
    const ancho = medio * (1 - cierra(trompa, adelante - z) - cierra(cola, z - atras));
    const corre = (y: number) => {
      const echar = (punta: Punta | undefined, lejos: number) =>
        punta && lejos < 0.8 ? leer(punta.perfil, y) * (1 - lejos / 0.8) ** 2 : 0;
      return echar(cola, z - atras) - echar(trompa, adelante - z);
    };
    const puntos = corte[cual(fino)].map(([aLoAncho, aLoAlto]): Medida => {
      const sube = aLoAncho <= PLIEGUE ? pliegueEn(z) : 0;
      const y =
        entre(piso, techo, aLoAlto) + (aLoAlto >= 1 ? (1 - aLoAncho) * forma.lomo + sube : 0);
      return [ancho * aLoAncho, y, z + corre(y)];
    });
    const eje = enHueco(z);
    const hueco = eje === undefined ? 0 : llanta + Math.sqrt(radio ** 2 - (z - eje) ** 2);
    return { puntos, z, hueco };
  });
  return { forma, fino, costillas };
}

/** A cuánto del centro, y en qué `z`, queda una costilla a esa altura. */
function enCostilla({ puntos }: Costilla, y: number): { readonly x: number; readonly z: number } {
  const i = puntos.findIndex(([, alto]) => alto >= y);
  const b = puntos[i < 0 ? puntos.length - 1 : i];
  const a = puntos[i < 0 ? puntos.length - 1 : Math.max(i - 1, 0)];
  if (!a || !b) return { x: 0, z: 0 };
  const parte = b[1] === a[1] ? 0 : Math.max(0, (y - a[1]) / (b[1] - a[1]));
  return { x: entre(a[0], b[0], parte), z: entre(a[2], b[2], parte) };
}

/** A cuánto del centro queda el costado. */
export function costadoEn({ costillas }: Piel, z: number, y: number): number {
  const linea = costillas.map((una): Par => {
    const { x, z: suya } = enCostilla(una, y);
    return [suya, x];
  });
  return leer(linea, z);
}

/** Lo que el centro de una punta sobresale de sus esquinas. */
const BOMBEO = 0.03;
/** Dónde se parte la cara de una punta, del centro a la esquina. */
const CARA = { fino: [0, 0.6, 1], simple: [0, 1] };

/** De abajo hacia arriba, la cara de una punta: cada fila va del centro a la esquina. */
const caraDe = ({ puntos }: Costilla, punta: 1 | -1, fino: boolean): Medida[][] =>
  puntos.map(([x, y, z], i) => {
    // Arriba y abajo no se bombea: ahí tiene que juntar con el capó y con el piso.
    const bombeo = punta * BOMBEO * (1 - ((2 * i) / (puntos.length - 1) - 1) ** 4);
    return CARA[cual(fino)].map((parte) => [x * parte, y, z + bombeo * (1 - parte * parte)]);
  });

const deLaPunta = ({ costillas }: Piel, punta: 1 | -1) =>
  punta > 0 ? costillas.toReversed() : costillas;

/** La vuelta que da la trompa o la cola a esa altura: pares de `x` y `z`, del centro al costado. */
function vuelta(piel: Piel, punta: 1 | -1, y: number): Par[] {
  const [primera, ...otras] = deLaPunta(piel, punta).slice(0, Math.ceil(piel.costillas.length / 2));
  if (!primera) return [];
  const filas = caraDe(primera, punta, piel.fino);
  const cara = CARA[cual(piel.fino)].map((_, i): Par => {
    const en = (eje: 0 | 2) => filas.map((fila): Par => [fila[i]?.[1] ?? 0, fila[i]?.[eje] ?? 0]);
    return [leer(en(0), y), leer(en(2), y)];
  });
  return [
    ...cara,
    ...otras.map((una): Par => {
      const { x, z } = enCostilla(una, y);
      return [x, z];
    }),
  ];
}

/** A cuántos metros del centro queda cada quiebre de una vuelta. */
function quiebresDe(linea: readonly Par[]): number[] {
  let suma = 0;
  return linea.map(([x, z], i) => {
    const [antesX, antesZ] = linea[i - 1] ?? [x, z];
    suma += Math.hypot(x - antesX, z - antesZ);
    return suma;
  });
}

/** Metros del centro al hueco de la llanta, siguiendo la superficie: hasta ahí llega el parachoques. */
export function orillaDe(piel: Piel, punta: 1 | -1): number {
  const { ejes, llanta } = piel.forma;
  const eje = punta > 0 ? Math.max(...ejes) : Math.min(...ejes);
  const tope = eje * punta + llanta + HOLGURA + 0.04;
  const linea = vuelta(piel, punta, llanta * 1.5);
  const largos = quiebresDe(linea);
  return leer(
    linea.map(([, z], i): Par => [-z * punta, largos[i] ?? 0]),
    -tope,
  );
}
/** Lo que sale el parachoques a `s` metros del centro. A los lados se pierde en la lámina. */
function relieveEn({ forma, fino }: Piel, punta: 1 | -1, s: number, y: number): number {
  const propio = (punta > 0 ? forma.trompa : forma.cola)?.parachoques;
  if (!fino || !propio || y > propio.hasta) return 0;
  return propio.sale * Math.max(0, Math.min(1, (propio.orilla - s) / 0.3));
}

/** El parachoques, con el escalón de arriba. */
export const parachoquesDe = (piel: Piel, punta: 1 | -1, color: number): Pieza[] => {
  const propio = (punta > 0 ? piel.forma.trompa : piel.forma.cola)?.parachoques;
  if (!piel.fino || !propio) return [];
  const base = leer(piel.forma.abajo, punta * Infinity) + 0.005;
  const medio = propio.orilla;
  const orilla = quiebresDe(vuelta(piel, punta, propio.hasta)).filter((s) => s < medio - 0.03);
  const mitad = [...orilla, medio - 0.3, medio].filter((s) => s > 0).toSorted((a, b) => a - b);
  const columnas = [...mitad.map((s) => -s).toReversed(), 0, ...mitad];
  const { puntos = [] } = deLaPunta(piel, punta)[0] ?? {};
  const alturas = [
    base,
    ...puntos.map(([, y]) => y).filter((y) => y > base + 0.02 && y < propio.hasta - 0.02),
    propio.hasta,
  ];
  const fila = (y: number) => columnas.map((s) => enLaVuelta(piel, punta, s, y, 0.4));
  const escalon = [propio.hasta, propio.hasta + 0.012];
  return [calco(alturas.map(fila), color), calco(escalon.map(fila), color)];
};

/** Un punto sobre el capó, a una parte del ancho. */
function enElCapo(piel: Piel, parte: number, z: number, capa: number): Medida {
  const filas = piel.costillas.map(({ puntos }) => {
    const ancho = Math.max(...puntos.map(([x]) => x));
    // Del centro hacia afuera: lo de arriba va al final del corte.
    const encima = puntos.slice(-5).toReversed();
    const en = (eje: 1 | 2) =>
      leer(
        encima.map((punto): Par => [punto[0] / ancho, punto[eje]]),
        Math.abs(parte),
      );
    return { x: ancho * parte, y: en(1), z: en(2) };
  });
  const leida = (eje: 'x' | 'y') =>
    leer(
      filas.map((fila): Par => [fila.z, fila[eje]]),
      z,
    );
  return [leida('x'), leida('y') + SALIDA[cual(piel.fino)] * capa, z];
}

/** Una raya sobre el capó, por los dos lados: de `parte` del ancho, a lo largo. */
export const rayasDelCapo = (
  piel: Piel,
  puntos: readonly Par[],
  grueso: number,
  color: number,
): Pieza[] => {
  const zetas = piel.costillas.map(({ z }) => z);
  const [desde, hasta] = [puntos[0]?.[0] ?? 0, puntos.at(-1)?.[0] ?? 0];
  const todas = [desde, ...zetas.filter((z) => z > desde + 0.02 && z < hasta - 0.02), hasta];
  return [-1, 1].map((lado) =>
    calco(
      [-grueso, grueso].map((corre) =>
        todas.map((z) => enElCapo(piel, lado * (leer(puntos, z) + corre), z, 1.3)),
      ),
      color,
    ),
  );
};

/**
 * La tapa negra entre el capó y el parabrisas. El capó es curvo y corta el vidrio en escalera: ella lo cubre, con el
 * borde de adelante parejo. `vidrioEn` dice en qué `z` está el vidrio a cada lado y altura.
 */
export const tapaDelCapo = (
  piel: Piel,
  medio: number,
  vidrioEn: (x: number, y: number) => number,
  color: number,
): Pieza => {
  // Se parte donde se quiebra el capó, y otra vez para seguir la curva del vidrio.
  const quiebres = piel.forma.corte.fino
    .filter(([, alto]) => alto >= 1)
    .map(([parte]) => parte * piel.forma.medio);
  const mitad = [...quiebres, medio * 0.25, medio * 0.85, medio]
    .filter((x) => x > 0.02 && x <= medio)
    .toSorted((a, b) => a - b);
  const columnas = [...mitad.map((x) => -x).toReversed(), 0, ...mitad];
  const enElSitio = (x: number, z: number) => {
    const [ancho] = enElCapo(piel, 1, z, 0);
    return enElCapo(piel, x / ancho, z, 1.5);
  };
  const [, orilla] = enElSitio(medio, vidrioEn(medio, piel.forma.arriba[0]?.[1] ?? 0));
  const filas = columnas.map((x): readonly [Medida, Medida] => {
    const abajo = vidrioEn(x, orilla);
    const toca = vidrioEn(x, enElSitio(x, abajo)[1]);
    return [enElSitio(x, toca - 0.03), enElSitio(x, abajo + 0.035)];
  });
  return calco([filas.map(([atras]) => atras), filas.map(([, adelante]) => adelante)], color);
};

/** Un rectángulo tieso, de frente: una placa no se dobla con la lámina. */
export const tiesa = (
  piel: Piel,
  punta: 1 | -1,
  [abajo, alto, medio]: readonly [number, number, number],
  color: number,
  capa: number,
): Pieza => {
  // Se apoya en lo que más sale.
  const z = [0, 0.5, 1]
    .map((parte) => enLaVuelta(piel, punta, 0, abajo + alto * parte, capa)[2] * punta)
    .reduce((a, b) => Math.max(a, b));
  return calco(
    [abajo, abajo + alto].map((y): Medida[] => [
      [-medio, y, z * punta],
      [medio, y, z * punta],
    ]),
    color,
  );
};

/** Un punto de la vuelta, a `s` metros del centro siguiendo la superficie. Negativo es la otra mano. */
function enLaVuelta(piel: Piel, punta: 1 | -1, s: number, y: number, capa: number): Medida {
  const linea = vuelta(piel, punta, y);
  const largos = quiebresDe(linea);
  const lejos = Math.min(Math.abs(s), largos.at(-1) ?? 0);
  const i = Math.max(
    1,
    largos.findIndex((largo) => largo >= lejos - 1e-9),
  );
  const [a, b] = [linea[i - 1] ?? [0, 0], linea[i] ?? [0, 0]];
  const [desde = 0, hasta = 0] = [largos[i - 1], largos[i]];
  const largo = hasta - desde || 1;
  const [dx, dz] = [(b[0] - a[0]) / largo, (b[1] - a[1]) / largo];
  const [anda, salida] = [
    lejos - desde,
    SALIDA[cual(piel.fino)] * capa + relieveEn(piel, punta, lejos, y),
  ];
  const x = a[0] + dx * anda - dz * salida * punta;
  return [Math.sign(s || 1) * x, y, a[1] + dz * anda + dx * salida * punta];
}

/** Del estribo a la base de los vidrios, con las dos puntas. */
export function cuerpo(piel: Piel, color: number): Pieza[] {
  const { costillas, forma, fino } = piel;
  const cortes = costillas.map(({ puntos, hueco }, k) => {
    const derecha = puntos.map(([x, y, z], i): Medida => {
      const alto = Math.max(y, hueco + i * 0.003);
      const costilla = costillas[k];
      return alto > y && costilla ? [enCostilla(costilla, alto).x, alto, z] : [x, y, z];
    });
    const izquierda = derecha.filter(([x]) => x > 1e-6).map(([x, y, z]): Medida => [-x, y, z]);
    return [...derecha, ...izquierda.reverse()];
  });
  // Las tapas del casco son planas y las puntas no: se cierran más adentro y se cubren con otra pieza.
  const adentro = (corte: readonly Medida[] | undefined, hacia: number) => {
    const alto = (corte ?? []).reduce((suma, [, y]) => suma + y / (corte?.length ?? 1), 0);
    return (corte ?? []).map(([x, y, z]): Medida => [x * 0.5, entre(y, alto, 0.5), z + hacia]);
  };
  const [primero, ultimo] = [costillas[0], costillas.at(-1)];
  return [
    casco(
      [...(forma.cola ? [adentro(cortes[0], 0.2)] : []), ...cortes, adentro(cortes.at(-1), -0.2)],
      color,
    ),
    ...(
      [
        [forma.cola ? primero : undefined, -1],
        [ultimo, 1],
      ] as const
    ).flatMap(([costilla, punta]) => {
      if (!costilla) return [];
      const filas = caraDe(costilla, punta, fino).map((derecha) => [
        ...derecha
          .slice(1)
          .map(([x, y, z]): Medida => [-x, y, z])
          .reverse(),
        ...derecha,
      ]);
      return [calco(filas, color)];
    }),
  ];
}

/** Lo que va pegado a una punta: una farola, una rejilla, el parachoques. */
export interface Calcomania {
  readonly punta: 1 | -1;
  /** Sus dos bordes: pares de metros desde el centro, siguiendo la superficie, y altura. */
  readonly abajo: readonly Par[];
  readonly arriba: readonly Par[];
  readonly color: number;
  /** Cuál va encima de cuál. */
  readonly capa?: number;
}

const desdeHasta = (linea: readonly Par[]) => [linea[0]?.[0] ?? 0, linea.at(-1)?.[0] ?? 0] as const;
/** Las partes de 0 a 1 en que un tramo pasa por un quiebre. Uno casi en la punta no cuenta. */
const cortar = (quiebres: readonly number[], desde: number, hasta: number) => [
  0,
  ...quiebres
    .map((en) => (en - desde) / (hasta - desde))
    .filter((parte) => parte > 0.04 && parte < 0.96)
    .toSorted((a, b) => a - b),
  1,
];

/** Se parte donde se quiebra la superficie que tiene debajo: así no se hunde en ella. */
export const enLaPunta = (
  piel: Piel,
  { punta, abajo, arriba, color, capa = 1 }: Calcomania,
): Pieza => {
  const [[a, b], [c, d]] = [desdeHasta(abajo), desdeHasta(arriba)];
  const [piso, techo] = [abajo, arriba].map(
    (linea) => (linea[0]?.[1] ?? 0) + (linea.at(-1)?.[1] ?? 0),
  );
  const [bajo, alto] = [(piso ?? 0) / 2, (techo ?? 0) / 2];
  const largos = quiebresDe(vuelta(piel, punta, (bajo + alto) / 2)).slice(1);
  // Un borde con más de dos puntos se dobla en cada uno.
  const propios = [abajo, arriba].flatMap((linea) => linea.slice(1, -1).map(([s]) => s));
  const columnas = cortar(
    [0, ...largos, ...largos.map((s) => -s), ...propios],
    (a + c) / 2,
    (b + d) / 2,
  );
  const alturas = deLaPunta(piel, punta)[0]?.puntos.map(([, y]) => y) ?? [];
  return calco(
    cortar(alturas, bajo, alto).map((fila) =>
      columnas.map((parte): Medida => {
        const [sAbajo, sArriba] = [entre(a, b, parte), entre(c, d, parte)];
        const y = entre(leer(abajo, sAbajo), leer(arriba, sArriba), fila);
        return enLaVuelta(piel, punta, entre(sAbajo, sArriba, fila), y, capa);
      }),
    ),
    color,
  );
};

/** Un redondel que sigue la curva de una punta, a los dos lados: el bombillo de una farola. */
export const redondelesEnLaPunta = (
  piel: Piel,
  punta: 1 | -1,
  [s, y]: Par,
  radio: number,
  color: number,
  capa: number,
): Pieza[] =>
  [-1, 1].map((lado) =>
    calco(
      [0.95, 0.55, -0.55, -0.95].map((alto) => {
        const medio = Math.sqrt(1 - alto * alto);
        return [-1, 1].map((parte) =>
          enLaVuelta(piel, punta, lado * s + parte * medio * radio, y + alto * radio, capa),
        );
      }),
      color,
    ),
  );

/** Lo mismo a los dos lados. */
export const enLasEsquinas = (piel: Piel, una: Calcomania): Pieza[] => {
  const alReves = (linea: readonly Par[]) => linea.map(([s, y]): Par => [-s, y]).toReversed();
  return [
    enLaPunta(piel, una),
    enLaPunta(piel, { ...una, abajo: alReves(una.abajo), arriba: alReves(una.arriba) }),
  ];
};

/** Una tira pegada a los dos costados. Los puntos van con su `z`, y `abajo` y `arriba` con sus alturas. */
export const enElCostado = (
  piel: Piel,
  filas: readonly (readonly Par[])[],
  color: number,
  capa = 1,
): Pieza[] =>
  [-1, 1].map((lado) =>
    calco(
      filas.map((fila) =>
        fila.map(([z, y]): Medida => {
          const x = costadoEn(piel, z, y) + SALIDA[cual(piel.fino)] * capa;
          return [lado * x, y, z];
        }),
      ),
      color,
    ),
  );

/** Un rectángulo pegado a los dos costados. Se parte a lo alto donde se quiebra lo de abajo. */
export const panel = (
  piel: Piel,
  zetas: readonly number[],
  [abajo, arriba]: Par,
  color: number,
  capa = 1,
): Pieza[] => {
  const medio = ((zetas[0] ?? 0) + (zetas.at(-1) ?? 0)) / 2;
  const cerca = piel.costillas.toSorted((a, b) => Math.abs(a.z - medio) - Math.abs(b.z - medio))[0];
  const filas = cortar(cerca?.puntos.map(([, y]) => y) ?? [], abajo, arriba);
  return enElCostado(
    piel,
    filas.map((parte) => zetas.map((z): Par => [z, entre(abajo, arriba, parte)])),
    color,
    capa,
  );
};

/** La unión de una puerta. */
export const junta = (piel: Piel, z: number, alto: Par, color: number): Pieza[] =>
  panel(piel, [z - 0.006, z + 0.006], alto, color);

/** Una franja de color desde el borde de abajo, que se abre en el hueco de cada llanta. */
export const franja = (piel: Piel, [desde, hasta]: Par, arriba: number, color: number): Pieza[] => {
  const tramos: Par[][] = [[]];
  for (const { z, hueco } of piel.costillas) {
    const abajo = Math.max(hueco, leer(piel.forma.abajo, z)) + 0.004;
    if (z < desde || z > hasta || abajo > arriba - 0.01) tramos.push([]);
    else tramos.at(-1)?.push([z, abajo]);
  }
  return tramos
    .filter((tramo) => tramo.length > 1)
    .flatMap((tramo) => {
      const alturas = piel.costillas[Math.floor(piel.costillas.length / 2)]?.puntos ?? [];
      const quiebres = alturas.map(([, y]) => y).filter((y) => y > 0.45 && y < arriba - 0.03);
      const filas = quiebres.map((y) => tramo.map(([z, abajo]): Par => [z, Math.max(abajo, y)]));
      return enElCostado(piel, [tramo, ...filas, tramo.map(([z]): Par => [z, arriba])], color, 2.4);
    });
};

/** Tapa por dentro el corte de la lámina, que es del color del carro y se veía claro junto a la llanta. */
export const forroDelHueco = ({ costillas, forma }: Piel, eje: number, color: number): Pieza => {
  const suyas = costillas.filter(
    ({ z, hueco }) => hueco > 0 && Math.abs(z - eje) < forma.llanta * 2,
  );
  const [primera, ultima] = [suyas[0], suyas.at(-1)];
  // Se mide sobre cada costilla: la trompa y la cola las echan hacia el centro del carro.
  const fila = (una: Costilla, y: number): Medida[] => {
    const { x, z } = enCostilla(una, y);
    const adentro = z - Math.sign(una.z - eje) * 0.012;
    return [
      [-x, y, adentro],
      [x, y, adentro],
    ];
  };
  const alPiso = (una: Costilla | undefined) =>
    una ? [fila(una, leer(forma.abajo, una.z) + 0.01)] : [];
  return pegado(
    [...alPiso(primera), ...suyas.map((una) => fila(una, una.hueco - 0.01)), ...alPiso(ultima)],
    color,
  );
};

/** El borde del hueco de cada llanta. */
export const aletas = (piel: Piel, ancho: number, color: number, capa = 1.6): Pieza[] => {
  const { ejes, llanta, abajo } = piel.forma;
  const partes = piel.fino ? 14 : 4;
  const radio = llanta + HOLGURA;
  return ejes.flatMap((eje) =>
    enElCostado(
      piel,
      [radio - 0.025, radio + ancho].map((r) =>
        Array.from({ length: partes + 1 }, (_, i): Par => {
          const angulo = -0.12 + ((Math.PI + 0.24) * i) / partes;
          const [y, z] = [llanta + Math.sin(angulo) * r, eje + Math.cos(angulo) * r];
          return [z, Math.max(y, leer(abajo, z) + 0.005)];
        }),
      ),
      color,
      capa,
    ),
  );
};
