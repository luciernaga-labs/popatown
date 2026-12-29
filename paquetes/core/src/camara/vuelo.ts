import type { Volumen } from '../edificio/volumen.ts';
import type { Punto } from '../mapa/proyeccion.ts';

/** Metros libres alrededor de los muros: cubre aleros y columnas, y que la lente no corte la pared. */
const MARGEN = 3.5;
const SOBRE_EL_TECHO = 2;
const SOBRE_EL_SUELO = 2;
/** Metros de rampa por cada metro que hay que subir. */
const RAMPA = 0.6;
/** Metros en los que la altura pedida y la mínima se funden, para que no se note un quiebre. */
const FUSION = 3;

/**
 * Dice a qué altura puede ir la cámara: sube por una rampa antes de llegar a cada edificio y le
 * pasa por encima. Solo depende de la posición, así que no salta ni guarda lo que pasó antes.
 */
export function crearVuelo(
  volumenes: readonly Volumen[],
): (posicion: Punto, altura: number) => number {
  const obstaculos = volumenes.map(({ contorno, tope }) => {
    const cima = tope + SOBRE_EL_TECHO;
    const rampa = cima * RAMPA;
    const alcance = MARGEN + rampa;
    const xs = contorno.map(({ x }) => x);
    const zs = contorno.map(({ z }) => z);
    return {
      contorno,
      cima,
      rampa,
      oeste: Math.min(...xs) - alcance,
      este: Math.max(...xs) + alcance,
      norte: Math.min(...zs) - alcance,
      sur: Math.max(...zs) + alcance,
    };
  });

  return (posicion, altura) => {
    const { x, z } = posicion;
    let minima = SOBRE_EL_SUELO;
    for (const { contorno, cima, rampa, oeste, este, norte, sur } of obstaculos) {
      if (cima <= minima || x < oeste || x > este || z < norte || z > sur) continue;
      const lejos = Math.max(distancia(posicion, contorno) - MARGEN, 0) / rampa;
      minima = Math.max(minima, cima * suavizar(1 - lejos));
    }
    return mayorSuave(altura, minima);
  };
}

/** Metros hasta el contorno; cero si está adentro. */
function distancia({ x, z }: Punto, contorno: readonly Punto[]): number {
  let adentro = false;
  let menor = Number.POSITIVE_INFINITY;
  let a = contorno.at(-1);
  for (const b of contorno) {
    if (a) {
      const dx = b.x - a.x;
      const dz = b.z - a.z;
      const largo = dx * dx + dz * dz;
      const t = largo && Math.min(Math.max(((x - a.x) * dx + (z - a.z) * dz) / largo, 0), 1);
      menor = Math.min(menor, Math.hypot(a.x + dx * t - x, a.z + dz * t - z));
      if (a.z > z !== b.z > z && x < a.x + ((z - a.z) / dz) * dx) adentro = !adentro;
    }
    a = b;
  }
  return adentro ? 0 : menor;
}

function suavizar(t: number): number {
  const u = Math.min(Math.max(t, 0), 1);
  return u * u * (3 - 2 * u);
}

/** Como `Math.max`, pero redondea la esquina hacia arriba: nunca da menos que el mayor. */
function mayorSuave(a: number, b: number): number {
  const cerca = Math.max(FUSION - Math.abs(a - b), 0);
  return Math.max(a, b) + (cerca * cerca) / (4 * FUSION);
}
