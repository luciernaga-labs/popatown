import { expect, test } from 'vitest';
import { crearMapa, METROS, PUNTOS } from './mapa.ts';

const foco = (x: number, z: number) => ({
  id: 'uno',
  grupo: 'calle',
  en: { x, z },
  radio: 22,
  fuerza: 0.8,
  turno: 0,
});
const leer = (datos: Uint8Array, x: number, z: number, canal = 0) => {
  const punto = (metros: number) => Math.floor((metros / METROS + 0.5) * PUNTOS);
  return datos[(punto(z) * PUNTOS + punto(x)) * 4 + canal] ?? -1;
};

test('alumbra bajo el foco, baja con la distancia y no pasa de su radio ni de su canal', () => {
  const mapa = crearMapa();
  mapa.sumar(foco(10, -20), 1, 1);
  const alumbra = [0, 5, 10, 20, 24].map((lejos) => leer(mapa.datos, 10 + lejos, -20, 1));
  expect(alumbra).toEqual([...alumbra].sort((a, b) => b - a));
  expect(alumbra[0]).toBeGreaterThan(200);
  expect(alumbra.at(-1)).toBe(0);
  expect(leer(mapa.datos, 10, -20, 0)).toBe(0);
});

test('el último canal no mancha a los demás ni a los puntos vecinos', () => {
  const mapa = crearMapa();
  mapa.sumar(foco(10, -20), 3, 1);
  expect(leer(mapa.datos, 10, -20, 3)).toBeGreaterThan(200);
  expect(mapa.datos.some((valor, i) => i % 4 !== 3 && valor > 0)).toBe(false);
});

test('al apagar todos por partes no queda ninguna mancha', () => {
  const mapa = crearMapa();
  const focos = [foco(0, 0), foco(5, 3), foco(METROS / 2, 0)];
  for (const uno of focos) for (let i = 0; i < 10; i++) mapa.sumar(uno, 0, 0.1);
  expect(leer(mapa.datos, 0, 0)).toBeGreaterThan(200);
  for (const uno of focos) for (let i = 0; i < 5; i++) mapa.sumar(uno, 0, -0.2);
  expect(mapa.datos.every((valor) => valor === 0)).toBe(true);
});

test('el borde queda en negro: es lo que se lee fuera del mapa', () => {
  const mapa = crearMapa();
  mapa.sumar(foco(METROS / 2 - 1, 0), 0, 1);
  const orilla = Array.from(
    { length: PUNTOS },
    (_, j) => mapa.datos[(j * PUNTOS + PUNTOS - 1) * 4],
  );
  expect(orilla.every((valor) => valor === 0)).toBe(true);
});
