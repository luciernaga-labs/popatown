import type { Malla } from '../malla/malla.ts';
import type { Punto } from '../mapa/proyeccion.ts';

/** Claridad, de 0 a 1, desde la que una pared empieza a gastarse y desde la que se gasta del todo. */
const CLARIDAD = { desde: 0.55, hasta: 0.8 };

/**
 * Dónde queda un vértice en su muro y cuánto se gasta. Se calcula al armar la malla y no en la
 * tarjeta gráfica: lejos del origen, un error pequeño en la normal corre la mancha varios metros.
 */
export interface Gasto {
  /** Metros a lo largo del muro. */
  readonly largo: number[];
  /** Metros desde el piso donde está el muro: la humedad sube del andén, aunque la calle sea inclinada. */
  readonly alto: number[];
  /**
   * De 0 a 2. Cero en techos, pisos, puertas, rejas y piedra oscura. Negativo en los vidrios y las hojas con
   * dibujo: ver `vidrios.ts` y `hojas.ts`.
   */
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
  // Sin listas de paso: esto corre en cada triángulo de los edificios, y hacerlas tarda más que las cuentas.
  for (let i = largo.length; i < posiciones.length / 3; i += 3) {
    const x = en(i, 0);
    const y = en(i, 1);
    const z = en(i, 2);
    const ux = en(i + 1, 0) - x;
    const uy = en(i + 1, 1) - y;
    const uz = en(i + 1, 2) - z;
    const vx = en(i + 2, 0) - x;
    const vy = en(i + 2, 1) - y;
    const vz = en(i + 2, 2) - z;
    const nx = uy * vz - uz * vy;
    const ny = uz * vx - ux * vz;
    const nz = ux * vy - uy * vx;
    // `Math.hypot` es varias veces más lento.
    const plano = Math.sqrt(nx * nx + nz * nz);
    const parado = plano / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1);
    for (let vertice = i; vertice < i + 3; vertice++) {
      const suX = en(vertice, 0);
      const suZ = en(vertice, 2);
      largo.push(plano > 0 ? (suX * nz - suZ * nx) / plano : 0);
      alto.push(en(vertice, 1) - pisoEn({ x: suX, z: suZ }));
      parte.push(parado > 0 ? propio * parado * cuantoSeGasta(colores, vertice) : 0);
    }
  }
}

function cuantoSeGasta(colores: readonly number[], vertice: number): number {
  const canal = (cual: number) => colores[vertice * 3 + cual] ?? 0;
  const claridad = 0.3 * canal(0) + 0.59 * canal(1) + 0.11 * canal(2);
  const { desde, hasta } = CLARIDAD;
  return Math.min(1, Math.max(0, (claridad - desde) / (hasta - desde)));
}
