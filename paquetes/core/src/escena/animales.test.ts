import { BatchedMesh, PerspectiveCamera, Vector3 } from 'three';
import { expect, test } from 'vitest';
import { reunirAves } from '../animales/aves.ts';
import { INVENTADA } from '../animales/inventada.ts';
import { reunirAnimales } from '../animales/manada.ts';
import { crearChoques } from '../choques/choques.ts';
import type { Ave, Ciudad, Coordenada } from '../ciudad/contrato.ts';
import { crearProyeccion } from '../mapa/proyeccion.ts';
import { crearAnimales } from './animales.ts';
import type { Entrada } from './entrada.ts';
import { crearPaseo } from './paseo.ts';

const proyeccion = crearProyeccion([0, 0]);
const en = (x: number, z: number): Coordenada => proyeccion.aCoordenada({ x, z });
const ciudad = {
  origen: [0, 0],
  paseo: { desde: en(0, 40), giro: 0 },
  animales: [
    {
      especie: 'palomas',
      id: 'palomas',
      cantidad: 9,
      enCelular: 5,
      colores: [0x888888],
      sitio: { en: en(0, 0), radio: 1.5 },
    },
    { especie: 'perro', id: 'perro', pelaje: 0xb98a55, en: en(6, 0), radio: 1.5 },
  ],
} as unknown as Ciudad;
const enPlano = { terrenoEn: () => 0 };
const animales = reunirAnimales(ciudad, [], proyeccion, false);

test('gasta dos llamadas y no da sombra al sol', () => {
  const { grupo } = crearAnimales(animales, enPlano);
  expect(grupo.children).toHaveLength(2);
  expect(grupo.children.some(({ castShadow }) => castShadow)).toBe(false);
  expect(
    crearAnimales({ ...animales, bandadas: [], perros: [] }, enPlano).grupo.children,
  ).toHaveLength(0);
});

test('las aves no gastan más llamadas, y sin ninguna en el aire no se dibujan', () => {
  const bandada: Ave = {
    ...INVENTADA,
    id: 'bandada',
    rutina: {
      clase: 'cruza',
      cantidad: [4, 4],
      altura: [40, 40],
      cada: [20, 30],
      rumbo: 90,
      desvio: 0,
      sitios: [en(0, 0)],
      llegada: 170,
      vueltas: [0, 0],
      radio: [1, 1],
      separacion: [2, 2, 1],
      quiebro: 0,
    },
  };
  const aves = reunirAves({ aves: [bandada] }, proyeccion, { alturaEn: () => 0 });
  const escena = crearAnimales({ ...animales, aves }, enPlano);
  expect(escena.grupo.children).toHaveLength(2);
  const camara = new PerspectiveCamera(50, 1.5, 0.1, 4000);
  camara.position.set(0, 2, 80);
  camara.lookAt(new Vector3(0, 40, 0));
  const ve = (reloj: number) => {
    const estados = {
      animales: animales.inicio,
      aves: { bandada: { numero: 0, reloj, sitio: 0 } },
    };
    escena.mover(estados, 0);
    return escena.seVe(camara);
  };
  const [malla] = escena.grupo.children;
  if (!(malla instanceof BatchedMesh)) throw new Error('Falta la malla');
  const dibujadas = () =>
    Array.from({ length: malla.instanceCount }, (_, i) => malla.getVisibleAt(i)).filter(Boolean)
      .length;
  expect(ve(-5).alguno).toBe(false);
  const antes = dibujadas();
  expect(ve(16)).toEqual({ alguno: true, volando: false });
  expect(dibujadas()).toBe(antes + 24);
  expect(ve(-5).alguno).toBe(false);
  expect(dibujadas()).toBe(antes);
});

test('sabe si la cámara ve alguno', () => {
  const escena = crearAnimales(animales, enPlano);
  escena.mover({ animales: animales.inicio, aves: {} }, 0);
  const camara = new PerspectiveCamera(50, 1.5, 0.1, 4000);
  camara.position.set(0, 2, 12);
  camara.lookAt(new Vector3(0, 0, 0));
  expect(escena.seVe(camara)).toEqual({ alguno: true, volando: false });
  camara.lookAt(new Vector3(0, 0, 60));
  expect(escena.seVe(camara).alguno).toBe(false);
});

test.each([30, 60, 75, 90, 144])(
  'a %i cuadros por segundo, con alguien quieto, siguen vivos',
  (cuadros) => {
    const entrada = {
      girar: () => false,
      orden: () => ({ adelante: 0, lado: 0, rumbo: 0, correr: false }),
      inclinacion: () => 0,
    } as unknown as Entrada;
    const paseo = crearPaseo(
      ciudad,
      { alturaEn: () => 0 },
      { choques: crearChoques({ muros: [], postes: [] }), animales },
      entrada,
      { conVaiven: false },
    );
    for (let i = 0; i < cuadros * 4; i++) paseo.seguir(1 / cuadros, false);
    expect(paseo.animales.perro?.reloj).toBeGreaterThan(3.7);
    expect(paseo.animales.palomas?.reloj).toBeCloseTo(4, 1);
  },
);
