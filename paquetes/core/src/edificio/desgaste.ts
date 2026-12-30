import type { Malla } from '../malla/malla.ts';
import type { Punto } from '../mapa/proyeccion.ts';

/** Claridad, de 0 a 1, desde la que una pared empieza a gastarse y desde la que se gasta del todo. */
const CLARIDAD = [0.55, 0.8] as const;

/**
 * Dónde queda un vértice en su muro y cuánto se gasta. Se calcula al armar la malla y no en la
 * tarjeta gráfica: lejos del origen, un error pequeño en la normal corre la mancha varios metros.
 */
export interface Gasto {
  /** Metros a lo largo del muro. */
  readonly largo: number[];
  /** Metros desde el piso donde está el muro: la humedad sube del andén, aunque la calle sea inclinada. */
  readonly alto: number[];
  /** De 0 a 2. Cero en techos, pisos, puertas, rejas y piedra oscura. */
  readonly parte: number[];
}

/** Mide los triángulos que la malla tiene de más. Así cada edificio se mide apenas se dibuja. */
export function medirGasto(
  { largo, alto, parte }: Gasto,
  malla: Malla,
  propio: number,
  pisoEn: (punto: Punto) => number = () => 0,
): void {
  const { posiciones, colores } = malla;
  const en = (vertice: number, eje: number) => posiciones[vertice * 3 + eje] ?? 0;
  for (let i = largo.length; i < posiciones.length / 3; i += 3) {
    const lado = (hasta: number, eje: number) => en(i + hasta, eje) - en(i, eje);
    const [ux, uy, uz, vx, vy, vz] = [
      lado(1, 0),
      lado(1, 1),
      lado(1, 2),
      lado(2, 0),
      lado(2, 1),
      lado(2, 2),
    ];
    const [nx, ny, nz] = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
    const plano = Math.hypot(nx, nz);
    const parado = plano / (Math.hypot(nx, ny, nz) || 1);
    for (const vertice of [i, i + 1, i + 2]) {
      largo.push(plano > 0 ? (en(vertice, 0) * nz - en(vertice, 2) * nx) / plano : 0);
      alto.push(en(vertice, 1) - pisoEn({ x: en(vertice, 0), z: en(vertice, 2) }));
      parte.push(parado > 0 ? propio * parado * cuantoSeGasta(colores, vertice) : 0);
    }
  }
}

function cuantoSeGasta(colores: readonly number[], vertice: number): number {
  const [desde, hasta] = CLARIDAD;
  const canal = (cual: number) => colores[vertice * 3 + cual] ?? 0;
  const claridad = 0.3 * canal(0) + 0.59 * canal(1) + 0.11 * canal(2);
  return Math.min(1, Math.max(0, (claridad - desde) / (hasta - desde)));
}
