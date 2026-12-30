import { expect, test } from 'vitest';
import { crearPausas } from './pausas.ts';

/** Un reloj que se mueve a mano. Cada pausa dura 100 ms. */
function preparar() {
  let ahora = 0;
  let pausas = 0;
  const turnos = {
    ahora: () => ahora,
    siguiente: async () => {
      pausas++;
      ahora += 100;
    },
  };
  const trabajar = (ms: number) => {
    ahora += ms;
  };
  return { ...crearPausas(turnos), trabajar, cuantas: () => pausas };
}

test('no cede antes de 12 ms y sí después', async () => {
  const { ceder, trabajar, cuantas } = preparar();
  trabajar(11);
  await ceder();
  expect(cuantas()).toBe(0);
  trabajar(1);
  await ceder();
  expect(cuantas()).toBe(1);
  trabajar(11);
  await ceder();
  expect(cuantas()).toBe(1);
});

test('la pausa no cuenta como trabajo', async () => {
  const { ceder, trabajar, trabajado } = preparar();
  trabajar(50);
  await ceder();
  trabajar(5);
  await ceder();
  trabajar(20);
  expect(trabajado()).toBe(75);
});

test('con el reloj del navegador también vuelve', async () => {
  const { ceder, trabajado } = crearPausas();
  while (trabajado() < 12);
  await ceder();
  expect(trabajado()).toBeGreaterThanOrEqual(12);
});
