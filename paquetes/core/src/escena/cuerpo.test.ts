import { expect, test } from 'vitest';
import { crearPartes } from './cuerpo.ts';

/** Lo que el celular aguanta por persona, con mancha incluida. */
const TOPE = 710;
const MANCHA = 10;

test('nadie pasa de 710 triángulos, tampoco con falda, gorra, morral y pelo largo', () => {
  const partes = crearPartes();
  const contar = (nombres: readonly (keyof typeof partes)[]) =>
    nombres.reduce((suma, nombre) => {
      const { index } = partes[nombre];
      return suma + (index ? index.count : partes[nombre].getAttribute('position').count) / 3;
    }, 0);
  const una = contar(['tronco', 'cabeza', 'peloLargo', 'falda', 'tocado', 'carga']);
  const dos = contar(['muslo', 'pierna', 'pie', 'brazo', 'antebrazo']) * 2;
  expect(una + dos + MANCHA).toBeLessThanOrEqual(TOPE);
});
