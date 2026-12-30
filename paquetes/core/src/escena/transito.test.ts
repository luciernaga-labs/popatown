import { BatchedMesh, Matrix4, PerspectiveCamera, Vector3 } from 'three';
import { expect, test } from 'vitest';
import type { Ciudad, Pieza } from '../ciudad/contrato.ts';
import { crearProyeccion } from '../mapa/proyeccion.ts';
import { NIVEL_CALZADA } from '../suelo/repartir.ts';
import type { Circulacion } from '../transito/avanzar.ts';
import { crearRed } from '../transito/red.ts';
import { crearTransito } from './transito.ts';

const proyeccion = crearProyeccion([10, 45]);
const caja: Pieza = { forma: 'caja', centro: [0, 0.5, 0], medidas: [1, 1, 1], color: 0xffffff };
const version = { fijas: [caja], pintadas: [caja], luces: [caja] };
const ciudad = {
  vias: [
    {
      id: 'recta',
      ancho: 6,
      trazado: [proyeccion.aCoordenada({ x: 0, z: 0 }), proyeccion.aCoordenada({ x: 1000, z: 0 })],
      transito: { sentido: 'ida', velocidad: 8 },
    },
  ],
  vehiculos: {
    carro: {
      largo: 4,
      ancho: 1.7,
      velocidad: 8,
      aceleracion: 3,
      frenado: 7,
      peso: 1,
      modelo: { cerca: version, lejos: version, pinturas: [0xff0000] },
    },
  },
} as unknown as Ciudad;
const calles = { red: crearRed(ciudad, proyeccion), vehiculos: ciudad.vehiculos ?? {} };
const circulacion: Circulacion = {
  semilla: 1,
  carros: [
    { id: 0, vehiculo: 'carro', viaje: 0, ruta: [0], avance: 500, marcha: 0, quieto: 0, espera: 0 },
  ],
  cruces: {},
};
/** Sube un metro por cada diez hacia el oriente. */
const enLoma = { terrenoEn: ({ x }: { x: number }) => x / 10 };

test('son tres llamadas, y el carro sube inclinado con la loma', () => {
  const transito = crearTransito(ciudad, calles, enLoma);
  expect(transito.grupo.children).toHaveLength(3);
  transito.mover(circulacion, circulacion, 1, { x: 500, z: 0 });
  const [malla] = transito.grupo.children;
  if (!(malla instanceof BatchedMesh)) throw new Error('Falta la malla');
  const matriz = malla.getMatrixAt(0, new Matrix4());
  const sitio = new Vector3().setFromMatrixPosition(matriz);
  expect(sitio.x).toBeCloseTo(500, 1);
  expect(sitio.y).toBeCloseTo(50 + NIVEL_CALZADA, 1);
  const [lado, arriba, frente] = [new Vector3(), new Vector3(), new Vector3()];
  matriz.extractBasis(lado, arriba, frente);
  expect(frente.y / frente.x).toBeCloseTo(0.1, 2);
  expect(arriba.y).toBeGreaterThan(0.99);
  // Con el frente en +z y arriba en +y, +x queda a la izquierda: al norte de quien va al oriente.
  expect(lado.z).toBeCloseTo(-1, 2);
  expect(matriz.determinant()).toBeCloseTo(1);
});

test('sabe si la cámara ve alguno, y no guarda carros que ya se fueron', () => {
  const transito = crearTransito(ciudad, calles, enLoma);
  const camara = new PerspectiveCamera(50, 1.5, 0.1, 4000);
  camara.position.set(480, 52, 0);
  camara.lookAt(new Vector3(500, 50, 0));
  expect(transito.seVe(camara)).toBe(false);
  transito.mover(circulacion, circulacion, 1, { x: 500, z: 0 });
  expect(transito.seVe(camara)).toBe(true);
  transito.mover(circulacion, circulacion, 1, { x: 0, z: 0 });
  expect(transito.seVe(camara)).toBe(false);
});

test('la luz sobre el piso solo se dibuja con el alumbrado prendido', () => {
  const transito = crearTransito(ciudad, calles, enLoma);
  const [, , charcos] = transito.grupo.children;
  transito.alumbrar(0);
  expect(charcos?.visible).toBe(false);
  transito.alumbrar(0.4);
  expect(charcos?.visible).toBe(true);
});
