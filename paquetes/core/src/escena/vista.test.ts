import { PerspectiveCamera } from 'three';
import { expect, test } from 'vitest';
import type { Punto } from '../mapa/proyeccion.ts';
import { crearVista } from './vista.ts';

/** Mira al norte, que es hacia menos z. Todo lo que quede más allá de 80 m al norte está tapado. */
const tapa = (_: Punto, { z }: Punto) => z < -80;
const crear = (altura = 1.7, conTapa = true) => {
  const camara = new PerspectiveCamera(60, 1.6, 0.1, 1000);
  camara.position.set(0, altura, 0);
  camara.lookAt(0, altura, -10);
  const vista = crearVista(camara, () => 0, conTapa ? tapa : undefined);
  vista.enfocar();
  return { ...vista, camara };
};

test('ve lo que tiene al frente y no lo que queda atrás ni lo que está lejos', () => {
  const { ve } = crear();
  expect(ve({ x: 0, z: -40 }, 0.5, 200)).toBe(true);
  expect(ve({ x: 0, z: 40 }, 0.5, 200)).toBe(false);
  expect(ve({ x: 0, z: -70 }, 0.5, 60)).toBe(false);
});

test('lo que está pegado a la espalda cuenta como a la vista', () => {
  expect(crear().ve({ x: 0, z: 6 }, 0.5, 200)).toBe(true);
});

test('un edificio tapa, menos desde el aire', () => {
  expect(crear().ve({ x: 0, z: -100 }, 0.5, 200)).toBe(false);
  expect(crear(1.7, false).ve({ x: 0, z: -100 }, 0.5, 200)).toBe(true);
  expect(crear(40).ve({ x: 0, z: -100 }, 0.5, 200)).toBe(true);
});

test('si la cámara gira, ve lo que antes tenía atrás', () => {
  const { ve, enfocar, camara } = crear();
  camara.lookAt(0, 1.7, 10);
  enfocar();
  expect(ve({ x: 0, z: 40 }, 0.5, 200)).toBe(true);
});
