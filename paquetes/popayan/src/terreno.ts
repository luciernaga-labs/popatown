import { type Coordenada, crearProyeccion, type Punto, rodea, type Terreno } from '@popatown/core';
import { EN } from './oriente.ts';
import { ORIGEN } from './origen.ts';
import { paseo } from './paseo.ts';

interface Cota {
  readonly en: Coordenada;
  /** Metros sobre el parque. */
  readonly metros: number;
}
const cota = (en: Coordenada, metros: number): Cota => ({ en, metros });

/**
 * Calles con la altura de sus esquinas; entre dos, suben derecho. Solo la subida de la Ermita está
 * confirmada por alguien de Popayán. Las demás salen del modelo Copernicus GLO-30, con ±2 m, y se
 * dejaron suaves. Entre las carreras 6 y 5 el modelo marca medio metro, menos que su propio error: va plano.
 */
export const calles: Readonly<Record<string, readonly Cota[]>> = {
  calle4: [
    cota([-76.60569, 2.442193], 0),
    cota([-76.604835, 2.441906], 0),
    cota([-76.603954, 2.441636], 0.6),
    cota(EN.calle4k3, 0.5),
    cota(EN.calle4k2, -0.4),
    cota(EN.calle4k1, -2.4),
    cota(EN.calle4k1a, -3.6),
    cota(EN.calle4fin, -4.2),
    // La entrada de la Licorera. Sin confirmar si sube, baja o es plano.
    cota([-76.599135, 2.440675], -1),
  ],
  calle5: [
    cota([-76.606013, 2.441331], 0),
    cota([-76.605141, 2.441053], 0),
    cota([-76.60426, 2.440765], 0),
    cota(EN.calle5k3, -1),
    // Frente al atrio de la Ermita.
    cota([-76.602848, 2.440352], 1.8),
    cota(EN.calle5k2, 3.4),
    cota(EN.calle5codo, 2.6),
    cota(EN.calle5k1, -0.2),
    cota(EN.calle5k1b, -2.2),
    cota([-76.600906, 2.439489], -4.6),
  ],
  carrera3: [cota(EN.calle4k3, 0.5), cota(EN.calle5k3, -1)],
  // Al sur de la calle 5 sigue subiendo. El modelo marca un metro más, pero quedaría muy parado.
  carrera2: [cota(EN.calle4k2, -0.4), cota(EN.calle5k2, 3.4), cota([-76.60239, 2.440002], 4)],
  carrera1: [cota(EN.calle4k1, -2.4), cota(EN.calle5k1, -0.2)],
  carrera1Este: [
    cota(EN.calle4k1a, -3.6),
    cota([-76.60043, 2.4401], -4.6),
    cota([-76.600502, 2.439795], -4.8),
    cota([-76.600906, 2.439489], -4.6),
  ],
};

/** Metros entre los puntos de la cuadrícula. */
const PASO = 20;
/** El parque y las casas que lo rodean, en metros: ahí todo queda en cero. */
const PLANO = { oriente: 160, sur: 112, norte: -107 };
/** Metros por fuera de donde se camina en los que el terreno vuelve a cero. */
const DESVANECE = 170;

const { aMetros, aCoordenada } = crearProyeccion(ORIGEN);
interface Tramo {
  readonly a: Punto;
  readonly b: Punto;
  readonly alturas: readonly [number, number];
}
const enTramos = (cotas: readonly { readonly en: Punto; readonly metros: number }[]): Tramo[] =>
  cotas.slice(1).flatMap((hasta, i) => {
    const desde = cotas[i];
    return desde ? [{ a: desde.en, b: hasta.en, alturas: [desde.metros, hasta.metros] }] : [];
  });
const tramos = Object.values(calles).flatMap((cotas) =>
  enTramos(cotas.map(({ en, metros }) => ({ en: aMetros(en), metros }))),
);
const limite = (paseo.limite ?? []).map(aMetros);

/** Qué tan lejos queda un punto de un tramo y por dónde va, de 0 a 1. */
function acercar({ x, z }: Punto, a: Punto, b: Punto) {
  const [dx, dz] = [b.x - a.x, b.z - a.z];
  const avance = ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz);
  const t = Math.min(Math.max(avance, 0), 1);
  return { t, lejos: Math.hypot(a.x + dx * t - x, a.z + dz * t - z) };
}

/** Cada calle pesa según qué tan cerca está. En las manzanas, el terreno pasa suave de una a otra. */
function alturaDeCalles(punto: Punto, tramos: readonly Tramo[]): number {
  let [suma, pesos] = [0, 0];
  for (const { a, b, alturas } of tramos) {
    const { t, lejos } = acercar(punto, a, b);
    const peso = 1 / (lejos + 1) ** 3;
    suma += (alturas[0] + (alturas[1] - alturas[0]) * t) * peso;
    pesos += peso;
  }
  return suma / pesos;
}

const suavizar = (parte: number) => {
  const t = Math.min(Math.max(parte, 0), 1);
  return t * t * (3 - 2 * t);
};

function alturaEn(punto: Punto): number {
  const { x } = punto;
  // La primera cuadra al oriente del marco del parque también es casi plana: por ahí empieza a subir.
  const alOriente = suavizar((x - PLANO.oriente) / (PASO * 2));
  const fuera = rodea(limite, punto)
    ? 0
    : Math.min(
        ...limite.map((a, i) => acercar(punto, a, limite[(i + 1) % limite.length] ?? a).lejos),
      );
  return alturaDeCalles(punto, tramos) * alOriente * suavizar(1 - fuera / DESVANECE);
}

/** Hasta aquí llega el relieve de las calles. En su borde ya es cero. */
const CALLES = { x0: PLANO.oriente, x1: 1060, z0: -240, z1: 460 };

/**
 * El valle del río Molino, al norte de la biblioteca: metros que baja, cada `PASO` desde su esquina. Nadie ha
 * publicado una medida, y los modelos de satélite no lo distinguen: el muro junto al puente tiene 6 m en
 * OpenStreetMap, y de ahí sale lo demás, por comparación en fotos. Al oriente sigue la hondonada de la calle 2, y
 * hacia la carrera 7, la ladera.
 */
const VALLE = {
  x: 60,
  z: -440,
  bajan: [
    [0, 1.8, 1.4, 1, 0.8, 0.6, 0.5, 0.4, 0.1, 0, 0],
    [0, 1.9, 1.5, 1, 1.4, 1.5, 1.4, 1.1, 0.5, 0.1, 0],
    [0, 3, 2.5, 1.8, 2.4, 2.6, 2.5, 1.9, 1.1, 0.4, 0],
    [0, 3.8, 3.6, 3, 3.8, 4, 3.9, 3.1, 2, 0.8, 0.1],
    [0, 4.3, 4.4, 4.3, 5, 5.2, 5.2, 4.2, 3, 1.5, 0.3],
    [0, 4.6, 4.8, 5.4, 6, 6.1, 5.9, 4.9, 3.5, 1.9, 0.6],
    [0, 5, 5.2, 5.7, 6.8, 7, 6.4, 5.2, 3.7, 2, 0.7],
    [0, 7, 7.8, 7.8, 7.8, 7.8, 7.8, 7.8, 4.5, 1.2, 0],
    [0, 5, 6, 6.3, 6.6, 6.6, 6.4, 5.6, 2.8, 0, 0],
    [0, 4, 4.2, 6.4, 6.4, 6.2, 5.5, 4.3, 2.2, 0, 0],
    [0, 3, 2.65, 6.05, 6.1, 6, 5.2, 3.8, 1.8, 0, 0],
    [0, 2.2, 2.65, 5.8, 6, 6, 5, 3.4, 1.4, 0, 0],
    [0, 0, 0, 0, 0, 5.8, 4.4, 2, 0.8, 0, 0],
  ],
} as const;

const alturaDelValle = ({ x, z }: Punto) =>
  -(VALLE.bajan[(z - VALLE.z) / PASO]?.[(x - VALLE.x) / PASO] ?? 0);

type Esquina = readonly [x: number, z: number, metros: number];

/**
 * Las calles que bajan al río Molino, con la altura de sus esquinas en metros desde el parque. Salen de Copernicus
 * GLO-30 y bajan unos dos tercios de lo que él marca: el valle del Humilladero ya estaba menos hondo que en el
 * modelo, y el agua tiene que seguir de uno a otro. Donde la calle ya estaba publicada queda en cero.
 */
export const bajadas: Readonly<Record<string, readonly Esquina[]>> = {
  carrera8: [
    [-128, -99, 0],
    [-93, -194, -3.3],
    [-69, -262, -8],
    [-50, -317, -8.7],
    [-42, -340, -9.2],
  ],
  // Lo más bajo queda antes del puente: de ahí al norte sube, como se ve en las fotos.
  carrera7: [
    [4, -161, 0],
    [34, -250, -4.8],
    [44, -282, -5.8],
    [59, -331, -4.6],
    [57, -359, -4.2],
    [51, -377, -3.8],
    [32, -430, -2.2],
  ],
  carrera9: [
    [-223, -134, 0],
    [-188, -229, -5.2],
    [-162, -304, -9],
    [-147, -342, -9.6],
    [-127, -406, -9.1],
    [-109, -463, -7],
  ],
  carrera10: [
    [-236, -264, -5.7],
    [-213, -339, -9],
  ],
  carrera11: [
    [-415, -194, 0],
    [-388, -264, -3.6],
    [-373, -304, -5.7],
    [-349, -364, -8.5],
    [-332, -407, -9.4],
    [-300, -500, -9.6],
  ],
  carrera12: [
    [-513, -230, 0],
    [-469, -342, -5.8],
    [-449, -402, -8.5],
    [-432, -446, -9.8],
  ],
  carrera8Norte: [
    [-42, -340, -9.2],
    [-15, -412, -5.9],
    [-2, -430, -4.6],
    [31, -432, -2.4],
  ],
  calle3: [
    [4, -161, 0],
    [-93, -194, -3.3],
    [-188, -229, -5.2],
    [-242, -245, -5],
  ],
  calle3Occidente: [
    [-373, -304, -5.7],
    [-469, -342, -5.8],
  ],
  calle2: [
    [-69, -262, -8],
    [-82, -266, -8.75],
    [-162, -304, -9],
    [-213, -339, -9],
    [-332, -407, -9.4],
  ],
  calle2Occidente: [
    [-349, -364, -8.5],
    [-449, -402, -8.5],
  ],
  /** El jardín del Reloj de Sol es casi plano. */
  jardin: [
    [47, -247, -4.7],
    [57, -268, -5.4],
  ],
  calle1: [
    [113, -323, -5],
    [59, -331, -4.6],
    [-42, -346, -9.2],
    [-87, -386, -9.4],
    [-127, -406, -9.1],
  ],
  calle1Bis: [
    [-14, -412, -5.9],
    [-40, -421, -6.5],
    [-89, -414, -8.3],
    [-106, -424, -8.3],
  ],
  /** La avenida, al otro lado del río: de la glorieta hacia el occidente. */
  calle1Avenida: [
    [48, -440, -2],
    [30, -443, -2.3],
    [-109, -463, -7],
    [-204, -476, -9],
    [-300, -496, -9.6],
    [-432, -490, -9.8],
  ],
};
/** Lo que ya estaba publicado y no se mueve: la calle 4, el teatro y la biblioteca. */
const QUIETO: readonly Esquina[] = [
  [-603, -262, 0],
  [-513, -230, 0],
  [-415, -192, 0],
  [-223, -134, 0],
  [-128, -99, 0],
  [-30, -66, 0],
  [4, -161, 0],
  [62, -145, 0],
  [80, -200, 0],
  [80, -245, 0],
];
const enMetros = ([x, z, metros]: Esquina) => ({ en: { x, z }, metros });
const delRio = [QUIETO, ...Object.values(bajadas)].flatMap((una) => enTramos(una.map(enMetros)));
/** Al sur de esta línea, que deja adentro las casas de la calle 4 y del marco del parque, no hay ladera. */
const AL_SUR = [
  [-1000, 1000],
  [-1000, -423],
  [-603, -276],
  [-513, -243],
  [-415, -206],
  [-223, -148],
  [-128, -113],
  [-62, -125],
  [-8, -128],
  [4, -161],
  [62, -145],
  [80, -200],
  [1000, -200],
  [1000, 1000],
].map(([x = 0, z = 0]): Punto => ({ x, z }));

/** La ladera de las carreras 12 a 7. Al occidente y al norte vuelve a cero, donde ya no se camina. */
const LADERA = { x0: -760, x1: 60, z0: -680 };
const alturaDeLaLadera = (punto: Punto) =>
  (punto.x > LADERA.x1 && punto.z >= VALLE.z) || rodea(AL_SUR, punto)
    ? 0
    : alturaDeCalles(punto, delRio) *
      suavizar((punto.x - LADERA.x0) / 220) *
      // Al oriente de la glorieta, más allá del valle, se acaba poco a poco.
      suavizar(1 - (punto.x - LADERA.x1) / 140) *
      suavizar((punto.z - LADERA.z0) / 160);

/**
 * La hondonada de la calle 2, de la carrera 5 a la 3: la calle queda abajo, casi plana, y las carreras suben a la
 * calle 3. En fotos de Mapillary (kaxtillo, 6-02-2017) la carrera 5 cae apenas pasa la calle 3, a cerca de 9 %, y
 * se aplana en la calle 2. La NASA (SRTM) marca 9 m entre las dos esquinas y las fotos, unos 8. Aquí son 6: la calle 2
 * llega plana al puente, que ya estaba a esa altura. De la carrera 4 al oriente y la calle 1 salen solo del modelo.
 */
export const hondonada: Readonly<Record<string, readonly Esquina[]>> = {
  calle3: [
    [102, -132, 0],
    [199, -101, 0.1],
    [296, -71, 0.4],
    [392, -41, 0.2],
    [500, -8, 0],
  ],
  carrera5: [
    [199, -101, 0.1],
    [204, -114, -0.5],
    [214, -140, -2.8],
    [225, -169, -5.2],
    [235, -196, -6],
    [254, -246, -6],
    [272, -297, -5.2],
    [292, -352, -4.4],
  ],
  calle2: [
    [157, -217, -6],
    [235, -196, -6],
    [330, -165, -5.4],
    [425, -136, -2.4],
    [522, -105, -0.3],
  ],
  carrera4: [
    [296, -71, 0.4],
    [330, -165, -5.4],
    [345, -206, -5.8],
    [365, -265, -5.4],
    [392, -345, -4],
  ],
  carrera3: [
    [392, -41, 0.2],
    [425, -136, -2.4],
    [459, -234, -2],
  ],
  carrera4A: [
    [345, -206, -5.8],
    [310, -218, -6],
    [299, -242, -6],
    [315, -282, -5.6],
  ],
  calle1: [
    [272, -297, -5.2],
    [315, -282, -5.6],
    [365, -265, -5.4],
    [459, -234, -2],
  ],
  /** La calle 1 junto al río ya estaba, y no se mueve. */
  calle1Molino: [
    [172, -338, -6],
    [193, -338, -5.3],
    [215, -347, -3.6],
    [240, -377, -1],
  ],
};
const deLaHondonada = Object.values(hondonada).flatMap((una) => enTramos(una.map(enMetros)));
/** Dónde empieza, al oriente del puente, y dónde vuelve a cero, fuera de donde se camina. */
const HONDONADA = { x0: 160, x1: 560, z0: -440 };
/** De la calle 3 al sur nada cambia. */
const alSurDeLaCalle3 = ({ x, z }: Punto) => z > -101 + (x - 199) * 0.31;

/** Deja quieto el puente y su plaza. El cauce, que ya era más hondo, también. */
function conLaHondonada(punto: Punto, antes: number): number {
  if (punto.x <= HONDONADA.x0 || alSurDeLaCalle3(punto)) return antes;
  const abajo =
    alturaDeCalles(punto, deLaHondonada) *
    suavizar((HONDONADA.x1 - punto.x) / 120) *
    suavizar((punto.z - HONDONADA.z0) / 80);
  return Math.min(antes, abajo);
}

const enLasCalles = ({ x, z }: Punto) =>
  x > CALLES.x0 && x < CALLES.x1 && z > CALLES.z0 && z < CALLES.z1;

const ESQUINA = { x: LADERA.x0, z: LADERA.z0 };
const COLUMNAS = (CALLES.x1 - ESQUINA.x) / PASO + 1;
const FILAS = (CALLES.z1 - ESQUINA.z) / PASO + 1;

/** Se calcula al cargar con las alturas de arriba, que son las que se corrigen a mano. */
export const terreno: Terreno = {
  esquina: aCoordenada(ESQUINA),
  paso: PASO,
  alturas: Array.from({ length: FILAS }, (_, j) =>
    Array.from({ length: COLUMNAS }, (_, i) => {
      const punto = { x: ESQUINA.x + i * PASO, z: ESQUINA.z + j * PASO };
      const altura =
        (enLasCalles(punto) ? alturaEn(punto) : 0) +
        alturaDelValle(punto) +
        alturaDeLaLadera(punto);
      // Al centímetro: así lo casi plano queda plano, y el piso no se corta de más.
      return Math.round(conLaHondonada(punto, altura) * 100) / 100;
    }),
  ),
};
