import { expect, test } from 'vitest';
import { letrerosDe } from '../edificio/letreros.ts';
import { ponerTelas, type Telas } from '../edificio/telas.ts';
import { Malla } from '../malla/malla.ts';
import { crearProyeccion } from '../mapa/proyeccion.ts';
import { crearCiudad } from '../pruebas/ciudad.ts';
import { crearRelieve } from '../suelo/relieve.ts';
import { crearArboles } from './arboles.ts';
import { conUnoDeCada } from './ensayo.ts';
import { crearGente } from './gente.ts';
import { crearObjetos } from './objetos.ts';
import { crearBrisa } from './viento.ts';

const { origen, estilo } = crearCiudad({ origen: [-76.6, 2.4] });
const ciudad = conUnoDeCada({ origen, estilo });
const proyeccion = crearProyeccion(origen);
const relieve = crearRelieve(ciudad, proyeccion);

test('el ensayo trae un letrero y una tela', () => {
  const [casa] = ciudad.edificios;
  if (!casa) throw new Error('El ensayo no tiene casa');
  const telas: Telas = { malla: new Malla(), suelto: [], afuera: [] };
  ponerTelas(telas, casa, estilo, proyeccion);
  expect(letrerosDe(casa, estilo, proyeccion)).toHaveLength(1);
  expect(telas.suelto.length).toBeGreaterThan(0);
});

test('el ensayo trae un árbol, lo macizo, las hojas, alguien y un carrito', () => {
  expect(
    crearArboles(ciudad, relieve, proyeccion, true, crearBrisa(undefined)).grupo.children,
  ).toHaveLength(1);
  expect(crearObjetos(ciudad, relieve, proyeccion, true)?.mallas).toHaveLength(2);
  const { gente } = ciudad;
  if (!gente) throw new Error('El ensayo no tiene gente');
  const sinCarrito = { ...ciudad, gente: { ...gente, ambulantes: [] } };
  const mallasDe = (una: typeof ciudad) =>
    crearGente(una, relieve, proyeccion, true).grupo.children.length;
  expect(mallasDe(sinCarrito)).toBeGreaterThan(1);
  expect(mallasDe(ciudad)).toBe(mallasDe(sinCarrito) + 1);
});

test('el ensayo trae su piso: publicado, el juego no tiene con qué repartirlo', () => {
  expect(ciudad.piso).toBeDefined();
  expect(relieve.partes).toEqual([]);
});
