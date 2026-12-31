import type { Red, Tramo } from './red.ts';

/** Radianes. Con menos, la calle sigue. */
const DOBLA = 0.35;

/** Si a la par van dos filas de carros, y no una con motos al lado. */
export const tieneDosFilas = (tramo: Tramo | undefined): boolean =>
  tramo?.dosFilas === true && tramo.carril !== tramo.alAdelantar;

/** Lo mismo para la misma ruta: calcularlo en cada paso, por cada carro, costaría demasiado. */
const conocidas = new WeakMap<readonly number[], (boolean | undefined)[]>();

/**
 * Si en ese tramo de su ruta va por la izquierda. Donde hay una sola fila, por ahí van los que adelantan. Donde
 * hay dos, la escoge al entrar y no la cambia: la del lado para donde va a doblar, o cualquiera si sigue derecho.
 */
export function vaPorLaIzquierda(
  red: Red,
  ruta: readonly number[],
  indice: number,
  adelanta: boolean,
): boolean {
  if (!tieneDosFilas(red.tramos[ruta[indice] ?? -1])) return adelanta;
  const suyas = conocidas.get(ruta) ?? [];
  if (suyas.length === 0) conocidas.set(ruta, suyas);
  const sabida = suyas[indice];
  if (sabida !== undefined) return sabida;
  const sigue = (i: number) =>
    tieneDosFilas(red.tramos[ruta[i] ?? -1]) &&
    tieneDosFilas(red.tramos[ruta[i + 1] ?? -1]) &&
    Math.abs(giroEntre(red, ruta[i], ruta[i + 1])) <= DOBLA;
  let [primero, ultimo] = [indice, indice];
  while (sigue(primero - 1)) primero--;
  while (sigue(ultimo)) ultimo++;
  const giro = giroEntre(red, ruta[ultimo], ruta[ultimo + 1]);
  const escoge = (red.tramos[ruta[ultimo] ?? -1]?.siguientes.length ?? 0) > 1;
  const izquierda = escoge && Math.abs(giro) > DOBLA ? giro < 0 : sorteo(ruta) < 0.5;
  for (let i = primero; i <= ultimo; i++) suyas[i] = izquierda;
  return izquierda;
}

/** De 0 a 1. Sale solo de la ruta: así un carro guardado sigue después por la misma fila. */
const sorteo = (ruta: readonly number[]) =>
  ruta.reduce((suma, tramo) => (suma * 31 + tramo * 617 + 7) % 1009, 1) / 1009;

/** En radianes, positivo a la derecha. */
export function giroEntre(red: Red, de = -1, a = -1): number {
  const [antes, despues] = [red.tramos[de]?.rumbo, red.tramos[a]?.rumbo];
  if (!antes || !despues) return 0;
  return Math.atan2(
    antes.x * despues.z - antes.z * despues.x,
    antes.x * despues.x + antes.z * despues.z,
  );
}
