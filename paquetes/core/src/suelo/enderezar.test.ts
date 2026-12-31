import { expect, test } from 'vitest';
import type { Coordenada, Edificio, Via } from '../ciudad/contrato.ts';
import { crearProyeccion } from '../mapa/proyeccion.ts';
import { enderezarCalles } from './enderezar.ts';

const ORIGEN: Coordenada = [0, 0];
const { aCoordenada, aMetros } = crearProyeccion(ORIGEN);
type Par = readonly [x: number, z: number];
const calle = (id: string, nombre: string, ancho: number, puntos: readonly Par[]): Via => ({
  id,
  nombre,
  ancho,
  trazado: puntos.map(([x, z]) => aCoordenada({ x, z })),
});
const casa = (x0: number, z0: number, x1: number, z1: number): Pick<Edificio, 'contorno'> => ({
  contorno: (
    [
      [x0, z0],
      [x1, z0],
      [x1, z1],
      [x0, z1],
    ] as const
  ).map(([x, z]) => aCoordenada({ x, z })),
});
const ejes = (vias: readonly Via[]) =>
  vias.map(({ id, ancho, trazado }) => ({
    id,
    ancho,
    eje: trazado.map(aMetros).map(({ x, z }) => [x, z] as const),
  }));
const cerca = (puntos: readonly Par[]) =>
  puntos.map(([x, z]) => [expect.closeTo(x, 1), expect.closeTo(z, 1)]);

test('junta las puntas corridas de una esquina en un solo punto', () => {
  const vias = enderezarCalles(
    [
      calle('occidente', 'Calle', 6, [
        [-100, 0],
        [-1, 0],
      ]),
      calle('oriente', 'Calle', 6, [
        [1, 1],
        [100, 0],
      ]),
      calle('norte', 'Carrera', 6, [
        [0, -100],
        [0, -1],
      ]),
    ],
    [],
    ORIGEN,
  );
  const puntas = [vias[0]?.trazado.at(-1), vias[1]?.trazado[0], vias[2]?.trazado.at(-1)];
  expect(puntas[1]).toEqual(puntas[0]);
  expect(puntas[2]).toEqual(puntas[0]);
});

test('quita un quiebre pequeño, pero respeta una curva de verdad', () => {
  const [recta, curva] = ejes(
    enderezarCalles(
      [
        calle('recta', 'Calle', 6, [
          [0, 0],
          [40, 1.5],
          [100, 0],
        ]),
        calle('curva', 'Otra', 6, [
          [0, 200],
          [50, 220],
          [100, 200],
        ]),
      ],
      [],
      ORIGEN,
    ),
  );
  expect(recta?.eje).toEqual(
    cerca([
      [0, 0],
      [100, 0],
    ]),
  );
  expect(curva?.eje).toHaveLength(3);
});

test('corre la calle hasta quedar entre los muros, sin mover las casas', () => {
  const casas = [casa(0, -20, 100, -3), casa(0, 7, 100, 20)];
  const [via] = ejes(
    enderezarCalles(
      [
        calle('a', 'Calle', 6, [
          [0, 0],
          [100, 0],
        ]),
      ],
      casas,
      ORIGEN,
    ),
  );
  // Entre los muros hay 10 m, con el medio en 2: allí caben los 6 pedidos y dos andenes.
  expect(via?.ancho).toBe(6);
  for (const [, z] of via?.eje ?? []) {
    expect(z).toBeGreaterThan(1);
    expect(z).toBeLessThan(3);
  }
});

test('donde no cabe, la cuadra entera se angosta y el pedazo que cambia lleva otro id', () => {
  const casas = [casa(8, -20, 92, -3.2), casa(8, 3.2, 92, 20)];
  const vias = ejes(
    enderezarCalles(
      [
        calle('a', 'Calle', 6, [
          [0, 0],
          [100, 0],
          [200, 0],
        ]),
        calle('b', 'Carrera', 6, [
          [100, 0],
          [100, 80],
        ]),
      ],
      casas,
      ORIGEN,
    ),
  );
  expect(vias.map(({ id }) => id)).toEqual(['a', 'a/2', 'b']);
  // 6,4 m menos dos andenes de 0,7 son 5, y se baja al escalón de 0,4 más cercano.
  expect(vias.map(({ ancho }) => ancho)).toEqual([4.8, 6, 6]);
});

test('una calle no pasa de angosta a muy ancha en una esquina', () => {
  const vias = enderezarCalles(
    [
      calle('angosta', 'Calle', 4, [
        [0, 0],
        [100, 0],
      ]),
      calle('ancha', 'Calle', 9, [
        [100, 0],
        [200, 0],
      ]),
    ],
    [],
    ORIGEN,
  );
  expect(vias.map(({ ancho }) => ancho)).toEqual([4, 6]);
});

test('no toca las calles de piedra, ni la esquina pegada a ellas, ni las que no tienen nombre', () => {
  const { nombre: _, ...entrada } = calle('entrada', '', 3, [
    [50, 30],
    [52, 39],
    [50, 50],
  ]);
  const piedra: Via = {
    ...calle('piedra', 'Calle', 6, [
      [100, 0],
      [150, 3],
    ]),
    superficie: 'piedra',
  };
  const vias = enderezarCalles(
    [
      calle('a', 'Calle', 6, [
        [0, 0],
        [100, 0],
      ]),
      piedra,
      entrada,
    ],
    [casa(0, -20, 100, -1)],
    ORIGEN,
  );
  expect(vias[1]).toBe(piedra);
  expect(vias[2]).toBe(entrada);
  expect(ejes(vias)[0]?.eje.at(-1)).toEqual([expect.closeTo(100, 2), expect.closeTo(0, 2)]);
});

test('una entrada sin nombre sigue llegando a su calle cuando la calle se corre', () => {
  const { nombre: _, ...entrada } = calle('entrada', '', 3, [
    [50, 0],
    [50, 30],
  ]);
  const vias = enderezarCalles(
    [
      calle('a', 'Calle', 6, [
        [0, 0],
        [100, 0],
      ]),
      entrada,
    ],
    [casa(0, -20, 100, -1)],
    ORIGEN,
  );
  const [a, corrida] = ejes(vias);
  const z = a?.eje[0]?.[1] ?? 0;
  expect(z).toBeGreaterThan(1);
  expect(corrida?.eje[0]?.[1]).toBeCloseTo(z, 1);
  expect(corrida?.eje.at(-1)).toEqual([expect.closeTo(50, 2), expect.closeTo(30, 2)]);
});

test('si las casas dan un salto en un cruce, cada cuadra va por su centro y la calle se corre allí', () => {
  const vias = enderezarCalles(
    [
      calle('a', 'Calle', 4, [
        [-100, 0],
        [0, 0],
      ]),
      calle('b', 'Calle', 4, [
        [0, 0],
        [100, 0],
      ]),
      calle('cruza', 'Carrera', 6, [
        [0, -100],
        [0, 100],
      ]),
    ],
    [
      // Seis metros entre muros en las dos cuadras, pero la segunda va 2 m más al sur.
      casa(-95, -20, -4, -4),
      casa(-95, 2, -4, 20),
      casa(4, -20, 95, -2),
      casa(4, 4, 95, 20),
    ],
    ORIGEN,
  );
  const [a, b] = ejes(vias);
  const [bocaA, bocaB] = [a?.eje.at(-2), b?.eje[1]];
  expect(bocaA?.[1]).toBeCloseTo(-1, 0);
  expect(bocaB?.[1]).toBeCloseTo(1, 0);
  // La esquina sigue siendo una sola.
  expect(a?.eje.at(-1)).toEqual(b?.eje[0]);
  // Y la boca queda junto al cruce, no a media cuadra.
  expect(Math.abs(bocaA?.[0] ?? 100)).toBeLessThan(6);
});

test('si a una acera casi no le queda andén y a la otra le sobra, la cuadra se corre sin angostarse', () => {
  const muro = (...puntos: readonly Par[]) => ({
    contorno: puntos.map(([x, z]) => aCoordenada({ x, z })),
  });
  const carreras = [-100, 0].map((x) =>
    calle(`carrera ${x}`, `Carrera ${x}`, 6, [
      [x, -50],
      [x, 0],
      [x, 50],
    ]),
  );
  const larga = calle('calle', 'Calle', 4, [
    [-200, 0],
    [-100, 0],
    [0, 0],
    [100, 0],
  ]);
  const casas = [
    // Las dos aceras de la cuadra van paralelas, pero torcidas frente a la calle.
    muro([-95, -5.6], [-5, -2.55], [-5, -15], [-95, -15]),
    muro([-95, 2.55], [-5, 5.6], [-5, 15], [-95, 15]),
    // Las de las cuadras vecinas no la dejan correrse entera.
    ...[-195, 5].flatMap((x) => [casa(x, -15, x + 90, -2.7), casa(x, 2.7, x + 90, 15)]),
  ];
  const cuadra = ejes(enderezarCalles([larga, ...carreras], casas, ORIGEN)).find(
    ({ eje }) => Math.abs((eje[0]?.[0] ?? 0) + 100) < 1,
  );
  expect(cuadra?.ancho).toBe(4);
  expect(cuadra?.eje).toHaveLength(4);
  expect(cuadra?.eje[1]?.[1]).toBeLessThan(-0.4);
  expect(cuadra?.eje[2]?.[1]).toBeGreaterThan(0.4);
});
