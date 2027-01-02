import { crearProyeccion, crearRelieve, type Punto } from '@popatown/core';
import { popayan } from '../index.ts';

// Para las pruebas: la ciudad ya medida en metros y con su piso puesto.

export const proyeccion = crearProyeccion(popayan.origen);
export const relieve = crearRelieve(popayan, proyeccion);
export const p = (x: number, z: number): Punto => ({ x, z });
