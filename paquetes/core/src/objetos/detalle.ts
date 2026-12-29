import type { Follaje } from './follaje.ts';

type Tamano = Pick<Follaje, 'triangulosDeMadera' | 'triangulosDeHojas'>;

/** Metros hasta los que un árbol se ve completo. */
const CERCA = 45;
/** Con menos hojas que estas la copa ya no se lee. */
const MINIMO_DE_TRIANGULOS = 110;
const PARTE_MINIMA = 0.1;
/** Las últimas hojas crecen o se encogen poco a poco. Es la parte de más que se dibuja para eso. */
export const BORDE = 0.1;

/**
 * Qué parte de sus hojas muestra cada árbol, de 0 a 1. Cambia sin saltos al mover la cámara, y
 * entre todos nunca pasan de `tope` triángulos.
 */
export function repartirDetalle(
  arboles: readonly Tamano[],
  distancias: readonly number[],
  tope: number,
): number[] {
  const con = (cerca: number) =>
    arboles.map(({ triangulosDeHojas }, i) => {
      const minima = Math.min(1, Math.max(PARTE_MINIMA, MINIMO_DE_TRIANGULOS / triangulosDeHojas));
      return Math.min(1, Math.max(minima, cerca / Math.max(distancias[i] ?? 0, 1)));
    });
  const cabe = (partes: readonly number[]) =>
    arboles.reduce((total, arbol, i) => total + triangulosVisibles(arbol, partes[i] ?? 0), 0) <=
    tope;
  const completo = con(CERCA);
  if (cabe(completo)) return completo;
  let [bajo, alto] = [0, CERCA];
  for (let i = 0; i < 16; i++) {
    const medio = (bajo + alto) / 2;
    if (cabe(con(medio))) bajo = medio;
    else alto = medio;
  }
  return con(bajo);
}

export const triangulosVisibles = (
  { triangulosDeMadera, triangulosDeHojas }: Tamano,
  parte: number,
): number => triangulosDeMadera + Math.ceil(triangulosDeHojas * Math.min(1, parte * (1 + BORDE)));
