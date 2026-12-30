/**
 * Grados de alto que abarca la vista a pie. En una pantalla parada se abre más: si no, sería mirar por
 * una rendija.
 */
export const campoAPie = (aspecto: number) => (aspecto < 1 ? 75 : 62);

/**
 * Cuánto baja, por cada metro hacia adelante, algo que se ve a esa parte del camino entre el centro y el
 * borde de abajo.
 */
export const bajadaAPie = (aspecto: number, parte: number) => tangente(campoAPie(aspecto)) * parte;

/** Radianes que abarca la misma vista de lado a lado. */
export const aberturaAPie = (aspecto: number) =>
  Math.atan(tangente(campoAPie(aspecto)) * aspecto) * 2;

/** Grados de alto de una cámara puesta a mano, y el ancho que nunca pierde en una pantalla parada. */
const CAMPO_NORMAL = 40;
// Cambiarlo daña la comparación con las medidas viejas de los celulares.
const ANCHO_MINIMO = 32.7;

export function campoDeToma(aspecto: number): number {
  const mitad = Math.max(tangente(CAMPO_NORMAL), tangente(ANCHO_MINIMO) / aspecto);
  return (Math.atan(mitad) * 360) / Math.PI;
}

const tangente = (campo: number) => Math.tan((campo * Math.PI) / 360);
