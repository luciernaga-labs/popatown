import { crearProyeccion, engrosar, type Punto, type Rampa, type Suelo } from '@popatown/core';
import { ORIGEN } from '../origen.ts';
import { PLANTA } from './biblioteca.ts';
import { CESPED, coordenada, DE_PIEDRA, type Metros } from './humilladero.ts';

// La plaza empedrada al norte de la biblioteca, entre ella, las gradas que bajan al Humilladero y el patio del Museo
// Guillermo Valencia. Cómo es sale de fotos propias del proyecto, del 30 de diciembre de 2026. Los sitios se
// calcularon por perspectiva, con ±2 m. En las fotos la plaza queda más abajo que la biblioteca; aquí está a su
// altura, porque el puente y la plazoleta ya van a ese nivel.

const { aMetros } = crearProyeccion(ORIGEN);
const punto = ([x, z]: Metros): Punto => ({ x, z });

/** Metros desde un punto, a lo largo de una línea y hacia su derecha. */
export type EnLinea = (avance: number, aLaDerecha: number) => Metros;
export interface Linea {
  readonly en: EnLinea;
  readonly largo: number;
  /** Hacia dónde va, en grados: 0 es el norte y 90 el oriente. */
  readonly rumbo: number;
}
const linea = ([x0, z0]: Metros, [x1, z1]: Metros): Linea => {
  const largo = Math.hypot(x1 - x0, z1 - z0);
  const [dx, dz] = [(x1 - x0) / largo, (z1 - z0) / largo];
  return {
    largo,
    rumbo: (Math.atan2(dx, -dz) * 180) / Math.PI,
    en: (avance, aLaDerecha) => [
      x0 + dx * avance - dz * aLaDerecha,
      z0 + dz * avance + dx * aLaDerecha,
    ],
  };
};

const [, , nororiente, noroccidente] = PLANTA.map(aMetros).map(({ x, z }): Metros => [x, z]);
if (!nororiente || !noroccidente) throw new Error('Falta el costado norte de la biblioteca');
/** El borde norte de la plataforma, desde la esquina de la plazoleta. La plaza queda a su derecha. */
export const BORDE_DE_LA_BIBLIOTECA = linea(nororiente, noroccidente);
const { en: juntoALaBiblioteca } = BORDE_DE_LA_BIBLIOTECA;

/** Lo que cierra el patio del museo. El patio queda a la derecha. Cada pedazo mide un número entero de tramos de reja. */
export const TRAMO_DE_REJA = 4.15;
const seguir = ([x, z]: Metros, [dx, dz]: Metros, tramos: number): Metros => {
  const largo = (tramos * TRAMO_DE_REJA) / Math.hypot(dx, dz);
  return [x + dx * largo, z + dz * largo];
};
const DESDE_EL_MUSEO: Metros = [126.6, -178.2];
const ESQUINA_DEL_PATIO = seguir(DESDE_EL_MUSEO, [0.32, -1], 4);
const FIN_DEL_PATIO = seguir(ESQUINA_DEL_PATIO, [0.6, -1], 3);
const PUNTA_DEL_PATIO = seguir(FIN_DEL_PATIO, [0.52, -1], 2);
const QUIEBRES_DE_LA_REJA = [DESDE_EL_MUSEO, ESQUINA_DEL_PATIO, FIN_DEL_PATIO, PUNTA_DEL_PATIO];
export const REJA_DEL_PATIO: readonly Linea[] = QUIEBRES_DE_LA_REJA.slice(1).map((hasta, i) =>
  linea(QUIEBRES_DE_LA_REJA[i] ?? hasta, hasta),
);

const CANTOS = 0x7f7f7d;
const PIEDRA = 0x6b6a68;
const LOSA_CLARA = 0xa7a297;

const zona = (
  id: string,
  superficie: Suelo['superficie'],
  contorno: readonly Metros[],
  resto: Partial<Suelo> = {},
): Suelo => ({
  id: `plaza-biblioteca-${id}`,
  superficie,
  contorno: contorno.map(coordenada),
  cota: 0,
  ...resto,
});
const franja = (id: string, eje: readonly Metros[], ancho: number, resto: Partial<Suelo>) =>
  engrosar([eje.map(punto)], ancho, 'rectas').map((anillo, i) =>
    zona(
      `${id}-${i + 1}`,
      'piedra',
      anillo.map(({ x, z }): Metros => [x, z]),
      resto,
    ),
  );
const rampa = (desde: Metros, alta: number, hasta: Metros, baja: number): Rampa => ({
  desde: { en: coordenada(desde), altura: alta },
  hasta: { en: coordenada(hasta), altura: baja },
});

/** Donde terminan las gradas que suben del Humilladero, que son de `humilladero.ts`. */
const CIMA = { occidente: 97.6, oriente: 104.4, z: -205.4 };
/** El borde del jardín del norte, desde las gradas. */
export const BORDE_DEL_JARDIN_NORTE: readonly Metros[] = [
  [CIMA.oriente, CIMA.z],
  [109.4, -205.7],
  [110.4, -208.8],
  [127.4, -213.6],
];

// --- La franja de losa clara, dos escalones más alta ---

export const ALTO_DE_LA_FRANJA = 0.28;
/** Donde empieza a subir desde la plazoleta, donde ya va plana y donde vuelve a bajar hacia el puente. */
const [INICIO, SUBE, MEDIO, BAJA, FIN]: readonly [Metros, Metros, Metros, Metros, Metros] = [
  [112.4, -188.2],
  [115.4, -192.2],
  [121.5, -200.5],
  [127.8, -210],
  [130.6, -214.2],
];
const [PRIMERA] = REJA_DEL_PATIO;
if (!PRIMERA) throw new Error('Falta la reja del patio');
const [REJA_AL_INICIO, REJA_AL_SUBIR] = [PRIMERA.en(4.4, 0), PRIMERA.en(9.2, 0)];
const DE_LOSA = {
  color: LOSA_CLARA,
  dibujo: { cual: 'losa', eje: [coordenada(SUBE), coordenada(BAJA)] },
} as const;
/** El punto a esos metros de una línea, al norte de ella: por ahí sube una rampa. */
const alNorteDe = (a: Metros, b: Metros, metros: number) =>
  linea(b, a).en(linea(a, b).largo, metros);
const LARGO_DE_LA_SUBIDA = 4.8;

/** Metros de un punto a la línea donde empieza a bajar. */
const trasLaBajada = ([x, z]: Metros) => {
  const { largo } = linea(BAJA, FIN_DEL_PATIO);
  const [dx, dz] = [FIN_DEL_PATIO[0] - BAJA[0], FIN_DEL_PATIO[1] - BAJA[1]];
  return ((x - BAJA[0]) * dz - (z - BAJA[1]) * dx) / largo;
};
const LARGO_DE_LA_BAJADA = trasLaBajada(FIN);
/** Junto a la reja, a la misma distancia: ahí la rampa ya llegó abajo. */
const AL_BAJAR = linea(FIN_DEL_PATIO, PUNTA_DEL_PATIO).en(
  (linea(FIN_DEL_PATIO, PUNTA_DEL_PATIO).largo * LARGO_DE_LA_BAJADA) /
    trasLaBajada(PUNTA_DEL_PATIO),
  0,
);

const franjaDeLosPuestos: readonly Suelo[] = [
  ...franja('escalon', [SUBE, MEDIO, BAJA], 0.84, {
    cota: ALTO_DE_LA_FRANJA / 2,
    color: PIEDRA,
  }),
  zona('rampa-sur', 'piedra', [INICIO, REJA_AL_INICIO, REJA_AL_SUBIR, SUBE], {
    ...DE_LOSA,
    cota: rampa(
      INICIO,
      0,
      alNorteDe(INICIO, REJA_AL_INICIO, LARGO_DE_LA_SUBIDA),
      ALTO_DE_LA_FRANJA,
    ),
  }),
  zona('punta-norte', 'piedra', [FIN, AL_BAJAR, PUNTA_DEL_PATIO], DE_LOSA),
  zona('rampa-norte', 'piedra', [BAJA, FIN_DEL_PATIO, AL_BAJAR, FIN], {
    ...DE_LOSA,
    cota: rampa(BAJA, ALTO_DE_LA_FRANJA, alNorteDe(BAJA, FIN_DEL_PATIO, LARGO_DE_LA_BAJADA), 0),
  }),
  zona('franja', 'piedra', [SUBE, REJA_AL_SUBIR, ESQUINA_DEL_PATIO, FIN_DEL_PATIO, BAJA, MEDIO], {
    ...DE_LOSA,
    cota: ALTO_DE_LA_FRANJA,
  }),
];

// --- Junto a la biblioteca ---

/** Metros a lo largo del borde. Entre los dos queda la entrada. */
const JARDIN_DE_LAS_PALMAS = { desde: 0.4, hasta: 17.4, fondo: 3.4 };
export const ENTRADA = { desde: 18, hasta: 23 };
/** El muro alto de piedra que viene de las gradas. */
const FIN_DEL_MURO = juntoALaBiblioteca(23.3, 0.1);

const deLaBiblioteca: readonly Suelo[] = [
  zona(
    'jardin-de-las-palmas',
    'pasto',
    [
      juntoALaBiblioteca(JARDIN_DE_LAS_PALMAS.desde, -0.05),
      juntoALaBiblioteca(JARDIN_DE_LAS_PALMAS.desde, JARDIN_DE_LAS_PALMAS.fondo),
      juntoALaBiblioteca(JARDIN_DE_LAS_PALMAS.hasta, JARDIN_DE_LAS_PALMAS.fondo),
      juntoALaBiblioteca(JARDIN_DE_LAS_PALMAS.hasta, -0.05),
    ],
    CESPED,
  ),
  ...franja(
    'bordillo-de-las-palmas',
    [
      juntoALaBiblioteca(JARDIN_DE_LAS_PALMAS.desde, JARDIN_DE_LAS_PALMAS.fondo),
      juntoALaBiblioteca(JARDIN_DE_LAS_PALMAS.hasta, JARDIN_DE_LAS_PALMAS.fondo),
      juntoALaBiblioteca(JARDIN_DE_LAS_PALMAS.hasta, 0.2),
    ],
    0.25,
    { cota: 0.12, color: PIEDRA },
  ),
  // La base de piedra de la reja, un dedo por encima de la plataforma.
  ...franja(
    'base-de-la-reja',
    [juntoALaBiblioteca(3, 0), juntoALaBiblioteca(JARDIN_DE_LAS_PALMAS.hasta, 0)],
    0.36,
    { ...DE_PIEDRA, cota: 0.68 },
  ),
  // Las dos gradas de la puerta.
  ...[0.2, 0.4].map((cota, i) =>
    zona(
      `grada-de-la-puerta-${i + 1}`,
      'piedra',
      [
        juntoALaBiblioteca(ENTRADA.desde, -0.05),
        juntoALaBiblioteca(ENTRADA.desde, 0.7 - i * 0.35),
        juntoALaBiblioteca(ENTRADA.hasta, 0.7 - i * 0.35),
        juntoALaBiblioteca(ENTRADA.hasta, -0.05),
      ],
      { cota, color: PIEDRA },
    ),
  ),
  ...franja('muro-alto', [[CIMA.occidente, CIMA.z - 0.25], FIN_DEL_MURO], 0.5, {
    ...DE_PIEDRA,
    cota: rampa([CIMA.occidente, CIMA.z], 2.1, FIN_DEL_MURO, 2.9),
  }),
];

/** Donde se cruzan dos gana la última. Va después del Humilladero: tapa el prado que él deja aquí. */
export const suelosDeLaPlaza: readonly Suelo[] = [
  zona(
    'patio-del-museo',
    'pasto',
    [
      [124.4, -174.8],
      ...QUIEBRES_DE_LA_REJA,
      [143.4, -212.6],
      [160, -207.5],
      [166.2, -188.8],
      [163.4, -180.9],
      [154.8, -184],
      [148.5, -166.3],
    ],
    CESPED,
  ),
  zona(
    'empedrado',
    'piedra',
    [
      [CIMA.occidente, CIMA.z],
      ...BORDE_DEL_JARDIN_NORTE,
      FIN,
      MEDIO,
      [113, -188.4],
      juntoALaBiblioteca(0, -0.05),
      juntoALaBiblioteca(ENTRADA.hasta + 0.3, -0.05),
    ],
    {
      color: CANTOS,
      dibujo: {
        cual: 'canto-de-rio',
        eje: [[100, -205] as const, [122, -197] as const].map(coordenada),
      },
    },
  ),
  zona(
    'jardin-norte',
    'pasto',
    [...BORDE_DEL_JARDIN_NORTE, [129.2, -215.8], [127, -219], [106.2, -224], [104.6, -218.4]],
    CESPED,
  ),
  ...franja('bordillo-del-norte', BORDE_DEL_JARDIN_NORTE, 0.3, { cota: 0.14, color: PIEDRA }),
  ...franjaDeLosPuestos,
  ...deLaBiblioteca,
];
