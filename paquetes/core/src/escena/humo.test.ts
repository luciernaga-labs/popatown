import { PerspectiveCamera } from 'three';
import { expect, test } from 'vitest';
import type { Ciudad } from '../ciudad/contrato.ts';
import { crearProyeccion } from '../mapa/proyeccion.ts';
import { crearHumo } from './humo.ts';
import { crearBrisa } from './viento.ts';

const ciudad = {
  humo: ['una', 'otra'].map((id) => ({ id, en: [0, 0], altura: 1, radio: 0.3, negocio: 'cena' })),
} as unknown as Ciudad;
const crear = () => {
  const humo = crearHumo(
    ciudad,
    { alturaEn: () => 0 },
    crearProyeccion([0, 0]),
    crearBrisa(undefined),
  );
  if (!humo) throw new Error('La ciudad de prueba tiene humo.');
  return humo;
};

test('se dibuja una vez al cargar sin que se vea, y después solo si está abierto', () => {
  const humo = crear();
  const { malla } = humo;
  const pinta = () => [malla.visible, [malla.material].flat()[0]?.colorWrite];
  expect(humo.poner([], 0, false)).toBe(false);
  expect(pinta()).toEqual([true, false]);
  humo.poner([], 0, false);
  expect(pinta()).toEqual([false, true]);
  // Recién abierto todavía no sale nada, pero hay que seguir pintando.
  expect(humo.poner(['cena'], 0, false)).toBe(true);
  expect(humo.poner(['cena'], 60, false)).toBe(true);
  expect(pinta()).toEqual([true, true]);
  // Al cerrar se va poco a poco.
  expect(humo.poner([], 0.1, false)).toBe(true);
  expect(humo.poner([], 60, false)).toBe(false);
  expect(malla.visible).toBe(false);
});

test('con «reducir movimiento» no hay humo', () => {
  const humo = crear();
  humo.poner(['cena'], 60, false);
  humo.poner(['cena'], 60, false);
  expect(humo.poner(['cena'], 1, true)).toBe(false);
  expect(humo.malla.visible).toBe(false);
});

test('solo se ve de cerca y de frente', () => {
  const { seVe } = crear();
  const camara = new PerspectiveCamera(60, 1, 0.1, 500);
  camara.position.set(0, 1.6, 10);
  expect(seVe(camara)).toBe(true);
  camara.position.z = 60;
  expect(seVe(camara)).toBe(false);
  camara.position.z = 10;
  camara.rotation.y = Math.PI;
  expect(seVe(camara)).toBe(false);
});

test('una ciudad sin humo no dibuja nada', () => {
  const sin = { ...ciudad, humo: [] };
  expect(
    crearHumo(sin, { alturaEn: () => 0 }, crearProyeccion([0, 0]), crearBrisa(undefined)),
  ).toBeUndefined();
});
