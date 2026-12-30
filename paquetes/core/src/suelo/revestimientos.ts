import type { Ciudad } from '../ciudad/contrato.ts';
import { cruz, type Malla, sumar, type Vector } from '../malla/malla.ts';
import type { Proyeccion } from '../mapa/proyeccion.ts';

/**
 * Agrega los revestimientos a la malla del suelo. Devuelve lo mismo que `ponerSuelo`: tres números por vértice, para
 * pintar el dibujo.
 */
export function ponerRevestimientos(
  malla: Malla,
  { revestimientos = [], dibujos = {} }: Pick<Ciudad, 'revestimientos' | 'dibujos'>,
  proyeccion: Proyeccion,
): number[] {
  const claves = Object.keys(dibujos);
  const tendido: number[] = [];
  for (const { filas, color, dibujo } of revestimientos) {
    const cual = claves.indexOf(dibujo);
    const puestas = filas.map((fila) =>
      fila.map(({ en, altura, enDibujo }) => {
        const { x, z } = proyeccion.aMetros(en);
        const sitio: Vector = [x, altura, z];
        return { sitio, enDibujo };
      }),
    );
    type Punta = (typeof puestas)[number][number];
    const poner = (a: Punta, b: Punta, c: Punta) => {
      const afuera = cruz(sumar(b.sitio, a.sitio, -1), sumar(c.sitio, a.sitio, -1));
      const antes = malla.posiciones.length;
      malla.triangulo(a.sitio, b.sitio, c.sitio, afuera, color);
      // Donde dos puntas caen en el mismo sitio no hay triángulo.
      if (malla.posiciones.length === antes) return;
      for (const { enDibujo } of [a, b, c]) tendido.push(...enDibujo, cual);
    };
    for (const [j, arriba] of puestas.entries()) {
      for (const [i, d] of arriba.entries()) {
        const [a, b, c] = [puestas[j - 1]?.[i], puestas[j - 1]?.[i + 1], arriba[i + 1]];
        if (!a || !b || !c) continue;
        poner(a, b, c);
        poner(a, c, d);
      }
    }
  }
  return tendido;
}
