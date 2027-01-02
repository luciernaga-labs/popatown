import {
  avanzar,
  crearMundo,
  type Mundo,
  metrosEntre,
  PASO,
  type Punto,
  reunirCompanero,
} from '@popatown/core';
import { popayan } from '../index.ts';
import { arriba, choques, estorbos, MONOPATIN } from './calle.ts';
import { relieve } from './ciudad.ts';

// Para las pruebas: salir a la calle con Sirio.

export const conSirio = {
  choques,
  arriba,
  companero: reunirCompanero(popayan, relieve, choques, arriba),
};
export type ConSirio = Parameters<typeof avanzar>[2];

export const sirioDe = ({ companero }: Mundo) => {
  if (!companero) throw new Error('Falta Sirio');
  return companero;
};
export const lejosDeSirio = (mundo: Mundo) => metrosEntre(sirioDe(mundo), mundo.jugador);

const cruza = (a: Punto, b: Punto, [c, d]: readonly [Punto, Punto]) => {
  const lado = (p: Punto, q: Punto, r: Punto) =>
    (q.x - p.x) * (r.z - p.z) - (q.z - p.z) * (r.x - p.x);
  return lado(a, b, c) * lado(a, b, d) < 0 && lado(c, d, a) * lado(c, d, b) < 0;
};

/** De la cadera a la nariz. */
export const puntasDe = ({ x, z, rumbo }: ReturnType<typeof sirioDe>): [Punto, Punto, Punto] => {
  const a = (largo: number) => ({ x: x + Math.sin(rumbo) * largo, z: z - Math.cos(rumbo) * largo });
  return [a(-0.35), { x, z }, a(0.55)];
};

/** Si algún muro le pasa por el cuerpo. */
export const atraviesa = (perro: ReturnType<typeof sirioDe>) => {
  const [cadera, , nariz] = puntasDe(perro);
  return estorbos.muros.some((muro) => cruza(cadera, nariz, muro));
};

export const salir = (monopatin: boolean): Mundo => {
  const mundo = crearMundo(popayan, conSirio);
  return monopatin ? { ...mundo, jugador: { ...mundo.jugador, monopatin: MONOPATIN } } : mundo;
};

/** Se queda ahí parado. */
export function esperar(mundo: Mundo, segundos: number, con: ConSirio = conSirio): Mundo {
  const quieto = { adelante: 0, lado: 0, rumbo: mundo.jugador.rumbo, correr: false };
  let actual = mundo;
  for (let i = 0; i < segundos / PASO; i++) actual = avanzar(actual, quieto, con);
  return actual;
}
