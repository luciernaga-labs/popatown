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
/** Metros al oriente hasta donde manda la ladera. De ahí a dos pasos, las alturas de `calles`. */
const AL_ORIENTE = 160;
/** Metros por fuera de donde se camina en los que el terreno vuelve a cero. */
const DESVANECE = 170;
/** Metros por fuera en los que la ladera todavía va completa: la carrera 13 corre por ahí y se ve desde la 12. */
const FIRME = 80;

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
type Esquina = readonly [x: number, z: number, metros: number];
const enMetros = ([x, z, metros]: Esquina) => ({ en: { x, z }, metros });
const conTramos = (calles: Readonly<Record<string, readonly Esquina[]>>) =>
  Object.values(calles).flatMap((una) => enTramos(una.map(enMetros)));

/**
 * Cuánto baja la ciudad por cada metro que marca Copernicus GLO-30. Es el número que se cambia si en la calle se ve
 * que baja más o menos: mueve todas las esquinas de `segunElModelo` a la vez. El modelo cuenta techos y árboles, y en
 * el valle del Molino, que se hizo con fotos, la ciudad baja de 0,5 a 0,6. Entre 0,5 y 0,65 basta con cambiarlo y correr
 * `pnpm piso`; con otro hay que mover también las esquinas puestas a mano junto al río.
 */
export const ESCALA = 0.55;
/** Una esquina con la altura que le pone el modelo, en metros desde el parque. */
const segunElModelo = (x: number, z: number, modelo: number): Esquina => [x, z, modelo * ESCALA];

/**
 * Las calles al sur del parque. Donde Copernicus y SRTM no coinciden va el que menos baja, y en la calle 6 con
 * carrera 3, que es donde más se apartan, un número entre los dos.
 */
export const alSur: Readonly<Record<string, readonly Esquina[]>> = {
  calle6: [
    segunElModelo(-3, 159, -1.7),
    segunElModelo(92, 188, -1.3),
    segunElModelo(192, 221, -3),
    segunElModelo(291, 252, -2.5),
    [371, 272, 1.7],
  ],
  calle7: [
    segunElModelo(-35, 244, -4.6),
    segunElModelo(55, 282, -5),
    segunElModelo(155, 322, -6.4),
    segunElModelo(250, 358, -7.5),
    // Sin modelo. En las fotos la calle deja de verse pasada la carrera 3: no vuelve a subir.
    [350, 390, -4.4],
    [402, 403, -4.4],
  ],
  // Estimadas: bajan parejo de una calle a la otra.
  carrera2Sur: [
    [371, 272, 1.7],
    [382, 311, 0.1],
    [393, 352, -1.6],
  ],
  calle6A: [
    [393, 352, -1.6],
    [325, 343, -3.2],
    [312, 375, -4.3],
  ],
  carrera5: [
    [129, 92, 0],
    segunElModelo(92, 188, -1.3),
    segunElModelo(55, 282, -5),
    segunElModelo(19, 376, -7.9),
  ],
  carrera4: [
    [227, 122, 0],
    segunElModelo(192, 221, -3),
    segunElModelo(155, 322, -6.4),
    segunElModelo(121, 413, -9.2),
  ],
  carrera3: [[326, 153, -1], segunElModelo(291, 252, -2.5), segunElModelo(250, 358, -7.5)],
};
const delOriente = Object.values(calles).flatMap((cotas) =>
  enTramos(cotas.map(({ en, metros }) => ({ en: aMetros(en), metros }))),
);
const conElSur = [...delOriente, ...conTramos(alSur)];
/** De la calle 5 al norte las del sur no cuentan: moverían unos centímetros las puertas del Palacio Nacional. */
const tramosDe = ({ x, z }: Punto) => (z > 92 + (x - 129) * 0.315 ? conElSur : delOriente);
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

/** Qué tanto pesa el terreno: completo hasta esos metros por fuera de donde se camina, y de ahí se acaba poco a poco. */
function alcance(punto: Punto, firme: number): number {
  if (rodea(limite, punto)) return 1;
  const fuera = Math.min(
    ...limite.map((a, i) => acercar(punto, a, limite[(i + 1) % limite.length] ?? a).lejos),
  );
  return suavizar(1 - (fuera - firme) / DESVANECE);
}
/** Cuánto manda cada lado: 0 es la ladera y 1, las calles del oriente. */
const alOriente = ({ x }: Punto) => suavizar((x - AL_ORIENTE) / (PASO * 2));

/** Hasta aquí llega el relieve de las calles. En su borde ya es cero. */
const CALLES = { x0: AL_ORIENTE, x1: 1060, z0: -240, z1: 640 };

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

/**
 * Las calles de la ladera: de la carrera 7 hacia el occidente y las que bajan al río Molino. Las esquinas con su altura
 * puesta salen de fotos o ya estaban junto al puente y su plaza, y no siguen la `ESCALA`.
 */
export const bajadas: Readonly<Record<string, readonly Esquina[]>> = {
  carrera8: [
    segunElModelo(-127, -99, -2.9),
    segunElModelo(-92, -194, -8.2),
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
    segunElModelo(-223, -133, -5.2),
    segunElModelo(-188, -229, -13.8),
    segunElModelo(-161, -304, -16.8),
    segunElModelo(-147, -342, -17.4),
    segunElModelo(-126, -405, -17),
    segunElModelo(-107, -462, -14.5),
  ],
  carrera10: [
    segunElModelo(-320, -164, -8.1),
    // En la mitad de la cuadra no hay paso: son los patios del convento.
    segunElModelo(-241, -244, -13.9),
    segunElModelo(-213, -338, -17.7),
  ],
  carrera11: [
    segunElModelo(-415, -194, -11.3),
    segunElModelo(-371, -302, -16.8),
    segunElModelo(-347, -364, -18.7),
    segunElModelo(-333, -402, -18.7),
    segunElModelo(-301, -499, -19),
  ],
  carrera12: [
    segunElModelo(-514, -229, -12.9),
    segunElModelo(-472, -340, -18.8),
    segunElModelo(-448, -402, -18.9),
    segunElModelo(-429, -453, -19.2),
  ],
  carrera13: [
    segunElModelo(-518, -489, -20.7),
    segunElModelo(-536, -435, -20.1),
    segunElModelo(-561, -372, -19),
    segunElModelo(-606, -261, -14.7),
    segunElModelo(-632, -196, -13.8),
  ],
  carrera8Norte: [
    [-42, -340, -9.2],
    [-15, -412, -5.9],
    [-2, -430, -4.6],
    [31, -432, -2.4],
  ],
  calle3: [
    [4, -161, 0],
    segunElModelo(-92, -194, -8.2),
    segunElModelo(-188, -229, -13.8),
    segunElModelo(-241, -244, -13.9),
  ],
  calle3Occidente: [segunElModelo(-371, -302, -16.8), segunElModelo(-472, -340, -18.8)],
  calle2: [
    [-69, -262, -8],
    [-82, -266, -8.75],
    segunElModelo(-161, -304, -16.8),
    segunElModelo(-213, -338, -17.7),
    segunElModelo(-333, -402, -18.7),
  ],
  calle2Occidente: [segunElModelo(-347, -364, -18.7), segunElModelo(-448, -402, -18.9)],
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
    segunElModelo(-126, -405, -17),
  ],
  calle1Bis: [
    [-14, -412, -5.9],
    [-40, -421, -6.5],
    segunElModelo(-89, -414, -15.2),
    segunElModelo(-106, -424, -16),
  ],
  /** La avenida, al otro lado del río: de la glorieta hacia el occidente. */
  calle1Avenida: [
    [48, -440, -2],
    [30, -443, -2.3],
    segunElModelo(-107, -462, -14.5),
    segunElModelo(-204, -476, -17.5),
    segunElModelo(-301, -499, -19),
    segunElModelo(-432, -490, -19.4),
  ],
  calle4: [
    [-77, -82, 0],
    segunElModelo(-127, -99, -2.9),
    segunElModelo(-223, -133, -5.2),
    segunElModelo(-320, -164, -8.1),
    segunElModelo(-415, -194, -11.3),
    segunElModelo(-514, -229, -12.9),
    segunElModelo(-606, -261, -14.7),
  ],
  calle5: [
    [-100, 18, 0],
    segunElModelo(-163, -3, -3.7),
    segunElModelo(-259, -35, -5.5),
    segunElModelo(-356, -66, -9.1),
    segunElModelo(-439, -93, -10.7),
    segunElModelo(-517, -149, -11.6),
    segunElModelo(-632, -196, -13.8),
  ],
  calle6: [
    segunElModelo(-3, 159, -1.7),
    segunElModelo(-103, 127, -3.2),
    segunElModelo(-200, 95, -6.9),
    segunElModelo(-296, 63, -8.8),
    segunElModelo(-393, 29, -10.2),
    segunElModelo(-495, -4, -11.9),
    segunElModelo(-563, -28, -12.3),
  ],
  calle7: [
    segunElModelo(-35, 244, -4.6),
    segunElModelo(-133, 209, -6.5),
    segunElModelo(-231, 179, -8.5),
    segunElModelo(-329, 146, -10.5),
    segunElModelo(-425, 112, -10.9),
    segunElModelo(-516, 79, -11.9),
    segunElModelo(-578, 58, -12.4),
  ],
  carrera6Sur: [
    [18, 110, 0],
    segunElModelo(-3, 159, -1.7),
    segunElModelo(-35, 244, -4.6),
    segunElModelo(-72, 343, -7.2),
  ],
  carrera7Sur: [
    [-80, 68, 0],
    segunElModelo(-103, 127, -3.2),
    segunElModelo(-133, 209, -6.5),
    segunElModelo(-170, 309, -9),
  ],
  carrera8Sur: [
    segunElModelo(-127, -99, -2.9),
    segunElModelo(-163, -3, -3.7),
    segunElModelo(-200, 95, -6.9),
    segunElModelo(-231, 179, -8.5),
    segunElModelo(-266, 276, -10.6),
  ],
  carrera9Sur: [
    segunElModelo(-223, -133, -5.2),
    segunElModelo(-259, -35, -5.5),
    segunElModelo(-296, 63, -8.8),
    segunElModelo(-329, 146, -10.5),
    segunElModelo(-365, 242, -11.7),
  ],
  carrera10Sur: [
    segunElModelo(-320, -164, -8.1),
    segunElModelo(-356, -66, -9.1),
    segunElModelo(-393, 29, -10.2),
    segunElModelo(-425, 112, -10.9),
  ],
  carrera11Sur: [
    segunElModelo(-514, -229, -12.9),
    segunElModelo(-517, -149, -11.6),
    segunElModelo(-563, -28, -12.3),
    segunElModelo(-578, 58, -12.4),
  ],
};
/**
 * Lo que no se mueve, en cero: el parque y las casas de su marco, el teatro y la biblioteca. Va pegado a las casas, en
 * puntos de la cuadrícula: si uno de los de una casa bajara, la casa quedaría inclinada.
 */
const QUIETO = [
  [-60, -125],
  [-8, -128],
  [4, -161],
  [62, -145],
  [80, -200],
  [80, -245],
  [200, -245],
  [200, 100],
  [60, 100],
  [60, 120],
  [-60, 120],
  [-60, 80],
  [-80, 80],
  [-100, 60],
  [-100, -60],
  [-80, -80],
  [-60, -125],
].map(([x = 0, z = 0]): Punto => ({ x, z }));
const quietos: readonly Tramo[] = QUIETO.slice(1).flatMap((b, i) => {
  const a = QUIETO[i];
  return a ? [{ a, b, alturas: [0, 0] as const }] : [];
});
const deLaLadera = [...quietos, ...conTramos(bajadas), ...conTramos(alSur)];

const LADERA = { x0: -860, x1: 60, z0: -780 };
function alturaDeLaLadera(punto: Punto): number {
  const { x, z } = punto;
  // Ahí manda el valle.
  const enElValle = x > LADERA.x1 && z >= VALLE.z && z < -100;
  if (enElValle || rodea(QUIETO, punto)) return 0;
  // Al oriente de la glorieta, más allá del valle, se acaba poco a poco.
  const alNorte = z < VALLE.z ? suavizar(1 - (x - LADERA.x1) / 140) : 1;
  return alturaDeCalles(punto, deLaLadera) * alNorte;
}

/** Un solo terreno: la ladera al occidente y al sur del parque, y las calles al oriente. */
function alturaEn(punto: Punto): number {
  const parte = alOriente(punto);
  const ladera = parte < 1 ? alturaDeLaLadera(punto) * (1 - parte) : 0;
  const oriente = enLasCalles(punto) ? alturaDeCalles(punto, tramosDe(punto)) * parte : 0;
  return ladera || oriente ? (ladera + oriente) * alcance(punto, FIRME * (1 - parte)) : 0;
}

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
const deLaHondonada = conTramos(hondonada);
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
      const altura = alturaEn(punto) + alturaDelValle(punto);
      // Al centímetro: así lo casi plano queda plano, y el piso no se corta de más.
      return Math.round(conLaHondonada(punto, altura) * 100) / 100;
    }),
  ),
};
