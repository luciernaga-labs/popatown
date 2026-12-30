import { expect, test } from 'vitest';
import type { Transito, Via } from '../ciudad/contrato.ts';
import { crearProyeccion } from '../mapa/proyeccion.ts';
import { crearRed, type Red } from './red.ts';

const proyeccion = crearProyeccion([10, 45]);
const calle = (
  nombre: string,
  puntos: readonly (readonly [x: number, z: number])[],
  sentido: Transito['sentido'] | 'cerrada' = 'ida',
): Via => ({
  id: nombre,
  nombre,
  ancho: 6,
  trazado: puntos.map(([x, z]) => proyeccion.aCoordenada({ x, z })),
  ...(sentido === 'cerrada' ? {} : { transito: { sentido, velocidad: 7 } }),
});

/** Cuatro cuadras de 100 m: tres calles hacia el oriente y el occidente, por turnos, y tres carreras. */
const calles = [
  calle('oriente-1', [
    [-200, -100],
    [200, -100],
  ]),
  calle('occidente', [
    [200, 0],
    [-200, 0],
  ]),
  calle('oriente-2', [
    [-200, 100],
    [200, 100],
  ]),
  calle('norte-1', [
    [-100, 200],
    [-100, -200],
  ]),
  // Esta va al revés de como está dibujada.
  calle(
    'sur',
    [
      [0, 200],
      [0, 100],
      [0, 0],
      [0, -100],
      [0, -200],
    ],
    'vuelta',
  ),
  calle('norte-2', [
    [100, 200],
    [100, 0],
    [100, -200],
  ]),
];
/** Las esquinas son puntos de alguna de las dos calles, como en OpenStreetMap. */
const conPuntos = calles.map((via) =>
  via.id === 'norte-1'
    ? calle('norte-1', [
        [-100, 200],
        [-100, 100],
        [-100, 0],
        [-100, -100],
        [-100, -200],
      ])
    : via.id === 'norte-2'
      ? calle('norte-2', [
          [100, 200],
          [100, 100],
          [100, 0],
          [100, -100],
          [100, -200],
        ])
      : via,
);
const crear = (vias: readonly Via[]) => crearRed({ vias }, proyeccion);
const cambiar = (via: Via) => conPuntos.map((otra) => (otra.id === via.id ? via : otra));

/** Todo lo que se alcanza desde un tramo. */
const alcance = (red: Red, desde: number) => {
  const vistos = new Set([desde]);
  for (const i of vistos) for (const otro of red.tramos[i]?.siguientes ?? []) vistos.add(otro);
  return [...vistos];
};
const sinSalida = (red: Red) =>
  red.tramos.flatMap((_, i) =>
    alcance(red, i).some((otro) => red.tramos[otro]?.siguientes.length === 0) ? [] : [i],
  );
const metrosDe = (red: Red, nombre: string) =>
  red.tramos
    .filter((tramo) => tramo.nombre === nombre)
    .reduce((suma, { largo }) => suma + largo, 0);

test('une las calles en las esquinas y respeta el sentido de cada una', () => {
  const red = crear(conPuntos);
  expect(red.nodos.filter(({ cruce }) => cruce)).toHaveLength(9);
  expect(red.entradas).toHaveLength(6);
  const rumbos = { 'oriente-1': [1, 0], occidente: [-1, 0], sur: [0, 1], 'norte-1': [0, -1] };
  for (const [nombre, [x = 0, z = 0]] of Object.entries(rumbos)) {
    expect(metrosDe(red, nombre)).toBeCloseTo(400);
    for (const { rumbo } of red.tramos.filter((tramo) => tramo.nombre === nombre)) {
      expect(rumbo.x).toBeCloseTo(x);
      expect(rumbo.z).toBeCloseTo(z);
    }
  }
});

test('de toda entrada se llega a una salida, y nadie se devuelve', () => {
  const red = crear(conPuntos);
  expect(sinSalida(red)).toEqual([]);
  for (const { hasta, desde, siguientes, porSalir } of red.tramos) {
    expect(porSalir).toBeLessThan(700);
    for (const otro of siguientes) {
      expect(red.tramos[otro]?.desde).toBe(hasta);
      expect(red.tramos[otro]?.hasta).not.toBe(desde);
    }
  }
});

test('una calle corrida 3 m sigue conectada', () => {
  const corrida = calle('occidente', [
    [200, 3],
    [-200, 3],
  ]);
  const red = crear(cambiar(corrida));
  expect(red.nodos.filter(({ cruce }) => cruce)).toHaveLength(9);
  expect(sinSalida(red)).toEqual([]);
});

test('una calle cerrada a media ciudad no encierra a nadie', () => {
  // La occidental solo pasa carros por el centro, y a lado y lado es peatonal.
  const vias = [
    ...conPuntos.filter(({ id }) => id !== 'occidente'),
    calle(
      'peatonal-1',
      [
        [200, 0],
        [100, 0],
      ],
      'cerrada',
    ),
    calle('occidente', [
      [100, 0],
      [0, 0],
      [-60, 0],
    ]),
    calle(
      'peatonal-2',
      [
        [-60, 0],
        [-200, 0],
      ],
      'cerrada',
    ),
  ];
  const red = crear(vias);
  expect(sinSalida(red)).toEqual([]);
  // La cuadra que lleva a otra calle sirve; la que muere en la peatonal, no.
  expect(metrosDe(red, 'occidente')).toBeCloseTo(100);
  expect(red.entradas).toHaveLength(5);
});

test('por una calle ciega de doble sentido no entra ni sale nadie', () => {
  const ciega = calle(
    'ciega',
    [
      [0, 50],
      [50, 50],
    ],
    'ambos',
  );
  expect(metrosDe(crear([...conPuntos, ciega]), 'ciega')).toBe(0);
});

test('en doble sentido cada uno va por su derecha', () => {
  const doble = calle(
    'doble',
    [
      [0, 50],
      [100, 50],
    ],
    'ambos',
  );
  const red = crear([...conPuntos, doble]);
  const carriles = red.tramos.filter(({ nombre }) => nombre === 'doble').map((t) => t.carril);
  expect(carriles).toEqual([1.5, 1.5]);
});
