import { InstancedMesh, Matrix4, PerspectiveCamera, Vector3 } from 'three';
import { expect, test } from 'vitest';
import type { Ciudad, Coordenada } from '../ciudad/contrato.ts';
import { crearProyeccion } from '../mapa/proyeccion.ts';
import { repartirSuelo } from '../suelo/repartir.ts';
import { crearGente } from './gente.ts';

const proyeccion = crearProyeccion([0, 0]);
const en = (x: number, z: number): Coordenada => proyeccion.aCoordenada({ x, z });
const ciudad: Ciudad = {
  id: 'prueba',
  nombre: 'Prueba',
  origen: [0, 0],
  vista: { desde: en(0, 0), altura: 10, encuadre: [] },
  estilo: {
    pisosPorDefecto: 2,
    alturaPiso: 3,
    colores: {
      cielo: 0,
      suelo: 0,
      via: 0,
      muro: 0,
      techo: 0,
      carpinteria: 0,
      hierro: 0,
      piedra: 0,
    },
  },
  edificios: [],
  vias: [{ id: 'sendero', trazado: [en(-40, 0), en(40, 0)], ancho: 3, superficie: 'piedra' }],
  gente: {
    personajes: {
      ana: { altura: 1.6, colores: { piel: [1], pelo: [2], arriba: [3], abajo: [4] }, peso: 1 },
    },
    densidad: 5,
    alcance: 100,
    semilla: 3,
  },
  creditos: [],
};
const crear = (otra: Ciudad, tactil = false) =>
  crearGente(otra, repartirSuelo(otra, proyeccion), proyeccion, tactil);
const mirar = (desde: Vector3, hacia: Vector3) => {
  const camara = new PerspectiveCamera(50, 1.5, 1, 4000);
  camara.position.copy(desde);
  camara.lookAt(hacia);
  return camara;
};

test('sabe si la cámara ve a alguien: mirando a otro lado o desde muy lejos, no', () => {
  const gente = crear(ciudad);
  gente.mover(0, false);
  const centro = new Vector3(0, 1, 0);
  expect(gente.seVe(mirar(new Vector3(0, 20, 60), centro))).toBe(true);
  expect(gente.seVe(mirar(new Vector3(0, 20, 60), new Vector3(0, 20, 200)))).toBe(false);
  expect(gente.seVe(mirar(new Vector3(0, 200, 600), centro))).toBe(false);
});

test('gasta como mucho 12 llamadas y no da sombra al sol', () => {
  const { grupo } = crear(ciudad);
  expect(grupo.children.length).toBeGreaterThan(5);
  expect(grupo.children.length).toBeLessThanOrEqual(12);
  expect(grupo.children.some(({ castShadow }) => castShadow)).toBe(false);
});

test('en celular salen menos caminantes, pero todos los de los puestos', () => {
  if (!ciudad.gente) throw new Error('Falta la gente');
  const puestos = [-3, -1, 1].map((x, i) => ({
    id: `puesto-${i}`,
    en: en(x, 8),
    giro: 0,
    personaje: 'ana',
    ...(i === 0 ? {} : { asiento: 0.45 }),
  }));
  const llena = { ...ciudad, gente: { ...ciudad.gente, densidad: 60, puestos } };
  const cuantas = (tactil: boolean) => {
    const [tronco, ...resto] = crear(llena, tactil).grupo.children;
    expect(resto.length).toBeLessThan(12);
    if (!(tronco instanceof InstancedMesh)) throw new Error('Falta la malla del tronco');
    return tronco.count;
  };
  expect(cuantas(true)).toBe(17);
  expect(cuantas(false)).toBeGreaterThan(25);
});

test('quietos quedan de pie y al seguir caminan', () => {
  const gente = crear(ciudad);
  const [tronco] = gente.grupo.children;
  if (!(tronco instanceof InstancedMesh)) throw new Error('Falta la malla del tronco');
  const leer = () => {
    const matriz = new Matrix4();
    tronco.getMatrixAt(0, matriz);
    return matriz.toArray();
  };
  gente.mover(4, true);
  const antes = leer();
  gente.mover(4, true);
  expect(leer()).toEqual(antes);
  gente.mover(5, false);
  expect(leer()).not.toEqual(antes);
});

test('una ciudad sin gente no dibuja nada', () => {
  const { gente: _, ...vacia } = ciudad;
  const gente = crear(vacia);
  gente.mover(1, false);
  expect(gente.grupo.children).toEqual([]);
  expect(gente.seVe(mirar(new Vector3(0, 20, 60), new Vector3()))).toBe(false);
});
