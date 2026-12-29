import type { Estilo } from '../ciudad/contrato.ts';
import type { Malla, Vector } from '../malla/malla.ts';
import { type Anillo, desplazar, triangular } from '../malla/poligonos.ts';

const ALERO = 0.9;
const PENDIENTE = 0.42;
/** Cada cuántos metros hacia adentro sube el techo. Lo que quede en el centro es plano. */
const PASOS = [1.6, 3.2, 4.8];
/** Lo máximo que sube la teja sobre los muros. */
export const SUBIDA_TEJA = Math.max(...PASOS) * PENDIENTE;
/** Lo que baja el alero, con su cara de abajo, respecto al tope de los muros. */
export const CAIDA_ALERO = ALERO * PENDIENTE + 0.02;
const ARRIBA: Vector = [0, 1, 0];
const ABAJO: Vector = [0, -1, 0];

/** Techo de teja: baja hacia la calle y hacia los patios, y sale un poco de los muros. */
export function ponerTeja(
  malla: Malla,
  anillos: readonly Anillo[],
  altura: number,
  { colores }: Estilo,
): void {
  const alero = desplazar(anillos, ALERO);
  let nivel = { anillos: alero, y: altura - ALERO * PENDIENTE };
  for (const paso of PASOS) {
    const siguiente = { anillos: desplazar(anillos, -paso), y: altura + paso * PENDIENTE };
    ponerFranja(malla, nivel, siguiente, colores.techo);
    nivel = siguiente;
    if (siguiente.anillos.length === 0) break;
  }
  ponerPlano(malla, nivel.anillos, nivel.y, colores.techo);

  const y = altura - CAIDA_ALERO;
  for (const [a, b, c] of triangular(alero, anillos)) {
    if (a && b && c)
      malla.triangulo([a.x, y, a.z], [b.x, y, b.z], [c.x, y, c.z], ABAJO, colores.muro);
  }
}

export function ponerPlano(
  malla: Malla,
  anillos: readonly Anillo[],
  y: number,
  color: number,
): void {
  for (const [a, b, c] of triangular(anillos, [])) {
    if (a && b && c) malla.triangulo([a.x, y, a.z], [b.x, y, b.z], [c.x, y, c.z], ARRIBA, color);
  }
}

interface Nivel {
  readonly anillos: readonly Anillo[];
  readonly y: number;
}

/** Une dos niveles: los puntos que vienen del nivel de adentro quedan más altos. */
function ponerFranja(malla: Malla, afuera: Nivel, adentro: Nivel, color: number): void {
  const clave = ({ x, z }: { x: number; z: number }) => `${x.toFixed(2)},${z.toFixed(2)}`;
  const altos = new Set(adentro.anillos.flat().map(clave));
  const subir = (p: { x: number; z: number }): Vector => [
    p.x,
    altos.has(clave(p)) ? adentro.y : afuera.y,
    p.z,
  ];
  for (const [a, b, c] of triangular(afuera.anillos, adentro.anillos)) {
    if (a && b && c) malla.triangulo(subir(a), subir(b), subir(c), ARRIBA, color);
  }
}
