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
const tramos = Object.values(calles).flatMap((cotas) =>
  cotas.slice(1).flatMap((hasta, i) => {
    const desde = cotas[i];
    if (!desde) return [];
    const [a, b] = [aMetros(desde.en), aMetros(hasta.en)];
    return [{ a, b, alturas: [desde.metros, hasta.metros] as const }];
  }),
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
function alturaDeCalles(punto: Punto): number {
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
  return alturaDeCalles(punto) * alOriente * suavizar(1 - fuera / DESVANECE);
}

const ESQUINA = { x: PLANO.oriente, z: -240 };
const [COLUMNAS, FILAS] = [46, 36];

/** Se calcula al cargar con las alturas de arriba, que son las que se corrigen a mano. */
export const terreno: Terreno = {
  esquina: aCoordenada(ESQUINA),
  paso: PASO,
  alturas: Array.from({ length: FILAS }, (_, j) =>
    Array.from({ length: COLUMNAS }, (_, i) => {
      if (i === 0 || j === 0 || i === COLUMNAS - 1 || j === FILAS - 1) return 0;
      const altura = alturaEn({ x: ESQUINA.x + i * PASO, z: ESQUINA.z + j * PASO });
      // Al centímetro: así lo casi plano queda plano, y el piso no se corta de más.
      return Math.round(altura * 100) / 100;
    }),
  ),
};
