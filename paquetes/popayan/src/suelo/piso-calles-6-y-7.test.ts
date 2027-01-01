import { crearProyeccion, repartirSuelo, rodea } from '@popatown/core';
import { expect, test } from 'vitest';
import { popayan } from '../index.ts';
import { alMuro, type Calle, calle6, calle7, enLaCuadra } from './calles-6-y-7.ts';
import { FONDO_DE_LA_PLAZOLETA } from './piso-calles-6-y-7.ts';

const proyeccion = crearProyeccion(popayan.origen);
const andenes = repartirSuelo(popayan, proyeccion).filter(
  ({ superficie }) => superficie !== 'calzada' && superficie !== 'bordillo',
);

/** Metros que se dejan en cada esquina: ahí manda el andén de la otra calle. */
const ESQUINA = 8;

/** Lo que se pisa a esos metros del muro, hacia la calle, a lo largo de una acera. */
function pisos(calle: Calle, cuadra: number, acera: 1 | -1, delMuro = 0.4): string[] {
  const [a, b] = [calle.esquinas[cuadra], calle.esquinas[cuadra + 1]];
  if (!a || !b) throw new Error('Esa cuadra no existe');
  const largo = Math.hypot(b.x - a.x, b.z - a.z);
  const vistos = new Set<string>();
  for (let avance = ESQUINA; avance < largo - ESQUINA; avance += 1) {
    const punto = enLaCuadra(calle, cuadra, avance, (alMuro(calle, cuadra) - delMuro) * acera);
    // Un hueco es otro anillo: cuenta si el punto queda en un número impar de ellos.
    const piso = andenes.find(
      ({ anillos }) => anillos.filter((anillo) => rodea(anillo, punto)).length % 2 === 1,
    );
    if (piso) vistos.add(piso.dibujo?.cual ?? (piso.color === undefined ? 'liso' : 'pieza'));
  }
  return [...vistos].sort();
}

const [NORTE, SUR] = [1, -1] as const;

test.each([
  ['calle 6, de la 3 a la 4', calle6, 1, NORTE, ['concreto-con-juntas']],
  ['calle 6, de la 5 a la 6', calle6, 3, NORTE, ['losa']],
  ['calle 6, de la 9 a la 10', calle6, 7, SUR, ['concreto-roto']],
  ['el Ulloa', calle7, 1, NORTE, ['ladrillito']],
  ['frente al Ulloa', calle7, 1, SUR, ['concreto-con-juntas']],
  ['calle 7, sur de la 4 a la 5', calle7, 2, SUR, ['concreto-roto']],
  // Con su tramo de ladrillo y la rampa del parqueadero.
  ['calle 7, de la 9 a la 10', calle7, 7, NORTE, ['concreto-roto', 'ladrillito', 'pieza']],
  // Sin foto: se queda como estaba.
  ['calle 6, de la 8 a la 9', calle6, 6, NORTE, ['liso']],
] as const)('%s: el andén es el de las fotos en toda la cuadra', (_, calle, cuadra, acera, son) => {
  expect(pisos(calle, cuadra, acera)).toEqual(son);
});

test('la plazoleta llega al fondo sin dejar pasto', () => {
  const alFondo = 0.3 - FONDO_DE_LA_PLAZOLETA;
  expect(pisos(calle7, 3, NORTE, alFondo)).toEqual(['baldosa-lisa']);
});

test('solo está gastada la calzada que se vio gastada', () => {
  const gastadas = popayan.vias.filter(({ gasto }) => gasto);
  expect(gastadas.map(({ nombre, gasto }) => `${nombre}: ${gasto}`).sort()).toEqual([
    ...Array.from({ length: 4 }, () => 'Calle 7: gastado'),
    'Calle 7: roto',
  ]);
});
