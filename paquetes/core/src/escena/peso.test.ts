import { BufferAttribute, BufferGeometry, Group, InstancedMesh, Mesh } from 'three';
import { expect, test } from 'vitest';
import { pesarMallas } from './peso.ts';

const MEGA = 2 ** 20;

const crearGeometria = () => {
  const geometria = new BufferGeometry();
  geometria.setAttribute('position', new BufferAttribute(new Float32Array(MEGA / 4), 1));
  geometria.setIndex(new BufferAttribute(new Uint16Array(MEGA / 4), 1));
  return geometria;
};

test('suma vértices y caras, también en los grupos de adentro', () => {
  const grupo = new Group().add(new Mesh(crearGeometria()));
  expect(pesarMallas(new Group().add(grupo, new Mesh(crearGeometria())))).toBe(3);
});

test('una geometría que usan dos mallas pesa una sola vez', () => {
  const geometria = crearGeometria();
  expect(pesarMallas(new Group().add(new Mesh(geometria), new Mesh(geometria)))).toBe(1.5);
});

test('cada copia suma su matriz', () => {
  const copias = new InstancedMesh(crearGeometria(), undefined, MEGA / 64);
  expect(pesarMallas(copias)).toBe(2.5);
});
