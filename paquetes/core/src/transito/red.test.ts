import { expect, test } from 'vitest';
import type { Transito, Via } from '../ciudad/contrato.ts';
import { crearProyeccion } from '../mapa/proyeccion.ts';
import { dondeVa } from './carro.ts';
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

test('en una calle ancha de un sentido caben dos en fila, y en una angosta no', () => {
  const red = crear(conPuntos);
  expect(red.tramos.every(({ carril, alAdelantar }) => alAdelantar < 0 && carril > 0)).toBe(true);
  const angosta = crear(conPuntos.map((via) => (via.id === 'sur' ? { ...via, ancho: 4 } : via)));
  for (const { nombre, carril, alAdelantar } of angosta.tramos) {
    expect(carril === alAdelantar).toBe(nombre === 'sur');
  }
});

test('donde una calle se angosta sin cruce, quien adelanta vuelve a la fila desde antes', () => {
  const partida = [
    { ...calle('ancha', LARGA.slice(0, 2)), ancho: 7 },
    { ...calle('angosta', LARGA.slice(1)), ancho: 4 },
  ];
  const { tramos } = crear(partida);
  expect(tramos).toHaveLength(2);
  expect(tramos.every(({ carril, alAdelantar }) => carril === 0 && alAdelantar === 0)).toBe(true);
});

test('los sitios para poner carros van sobre las calles, cada diez metros', () => {
  const red = crear(conPuntos);
  const metros = red.tramos.reduce((suma, { largo }) => suma + largo, 0);
  expect(red.sitios).toHaveLength(Math.round(metros / 10));
  for (const { tramo, avance } of red.sitios) {
    expect(avance).toBeGreaterThan(0);
    expect(avance).toBeLessThan(red.tramos[tramo]?.largo ?? 0);
  }
});

const LARGA = [
  [0, 0],
  [100, 0],
  [200, 0],
] as const;

test('donde la calle se corre en un cruce sigue habiendo una sola esquina, y los carros van por el centro', () => {
  const corrida = calle('occidente', [
    [200, 0],
    [105, 1],
    [100, 0],
    [95, -1],
    [5, -1],
    [0, 0],
    [-200, 0],
  ]);
  const [recta, red] = [crear(conPuntos), crear(cambiar(corrida))];
  expect(red.nodos).toHaveLength(recta.nodos.length);
  expect(red.tramos).toHaveLength(recta.tramos.length);

  const cuadra = red.tramos.findIndex(({ nombre, desde, hasta }) => {
    const [a, b] = [red.nodos[desde], red.nodos[hasta]];
    return nombre === 'occidente' && Math.round(a?.x ?? 0) === 100 && Math.round(b?.x ?? 1) === 0;
  });
  const tramo = red.tramos[cuadra];
  // Va hacia el occidente, así que el norte le queda a la derecha.
  const enLaMitad = dondeVa(red, [cuadra], 50);
  expect(enLaMitad.z).toBeCloseTo(-1 - (tramo?.carril ?? 0), 1);
});

test('por una glorieta y por una curva de quiebres pegados se va en una sola fila', () => {
  const vuelta = Array.from({ length: 13 }, (_, i): readonly [number, number] => {
    const angulo = ((i % 12) * Math.PI) / 6;
    return [Math.round(Math.cos(angulo) * 20), Math.round(Math.sin(angulo) * 20)];
  });
  const { nodos, tramos, sitios } = crear([
    calle('glorieta', vuelta),
    calle('llega', [
      [-150, 60],
      [-60, 60],
      [-50, 56],
      [-44, 48],
      [-20, 0],
    ]),
    calle('sale', [
      [20, 0],
      [150, 0],
    ]),
  ]);
  const deLaCalle = (cual: string) => tramos.filter(({ nombre }) => nombre === cual);
  expect(deLaCalle('glorieta').length).toBeGreaterThan(5);
  for (const { carril, alAdelantar } of deLaCalle('glorieta')) expect(alAdelantar).toBe(carril);
  const curva = deLaCalle('llega').filter(({ largo }) => largo < 16);
  expect(curva).toHaveLength(2);
  for (const { carril, alAdelantar } of curva) expect(alAdelantar).toBe(carril);
  // Un carro que apareciera entre dos cruces pegados trancaría a los dos.
  for (const { tramo } of sitios) {
    const { desde = -1, hasta = -1, largo = 0 } = tramos[tramo] ?? {};
    expect(largo < 16 && nodos[desde]?.cruce && nodos[hasta]?.cruce).toBeFalsy();
  }
});
