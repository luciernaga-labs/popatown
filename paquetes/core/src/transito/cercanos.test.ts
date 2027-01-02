import { expect, test } from 'vitest';
import { crearProyeccion } from '../mapa/proyeccion.ts';
import type { Circulacion } from './avanzar.ts';
import type { Carro } from './carro.ts';
import {
  type Candidato,
  carrosCercanos,
  doblaHacia,
  pinturaDe,
  repartirDetalle,
} from './cercanos.ts';
import { crearRed } from './red.ts';
import { ALCANCE } from './reparto.ts';

const { aCoordenada } = crearProyeccion([10, 45]);
/** Una calle recta de 1.000 m hacia el oriente. */
const red = crearRed(
  {
    vias: [
      {
        id: 'recta',
        ancho: 6,
        trazado: [aCoordenada({ x: 0, z: 0 }), aCoordenada({ x: 1000, z: 0 })],
        transito: { sentido: 'ida', velocidad: 8 },
      },
    ],
  },
  crearProyeccion([10, 45]),
);
const carro = (id: number, avance: number, otros: Partial<Carro> = {}): Carro => ({
  id,
  vehiculo: 'moto',
  viaje: 0,
  ruta: [0],
  avance,
  marcha: 0,
  quieto: 0,
  espera: 0,
  ...otros,
});
const con = (carros: readonly Carro[]): Circulacion => ({
  semilla: 1,
  densidad: 0,
  foco: { x: 0, z: 0 },
  carros,
  cruces: {},
  reloj: 0,
});
const mirar = (carros: readonly Carro[], x: number, antes = carros, parte = 1) =>
  carrosCercanos(con(antes), con(carros), parte, { red, vehiculos: {} }, { x, z: 0 });

test('salen del más cerca al más lejos, y encogen en el borde', () => {
  const vistos = mirar([carro(0, 300 + ALCANCE - 5), carro(1, 330), carro(2, 300)], 300);
  expect(vistos.map(({ id }) => id)).toEqual([2, 1, 0]);
  expect(vistos[0]?.escala).toBe(1);
  expect(vistos.at(-1)?.escala).toBeCloseTo(0.25, 1);
  expect(mirar([carro(0, 500)], 200)).toEqual([]);
});

test('al entrar y al salir del mapa crece y encoge, y mientras espera no se ve', () => {
  expect(mirar([carro(0, 10)], 0)[0]?.escala).toBeCloseTo(0.5, 1);
  expect(mirar([carro(0, 990)], 1000)[0]?.escala).toBeCloseTo(0.5, 1);
  expect(mirar([carro(0, 500, { espera: 3 })], 500)).toEqual([]);
});

test('va entre los dos estados, pero no cruza el mapa al empezar otro viaje', () => {
  expect(mirar([carro(0, 502)], 500, [carro(0, 500)], 0.5)[0]?.x).toBeCloseTo(501, 1);
  const otro = mirar([carro(0, 100, { viaje: 1 })], 100, [carro(0, 990)], 0.5);
  expect(otro[0]?.x).toBeCloseTo(100, 1);
});

test('conserva su color en todo el viaje', () => {
  const pinturas = [1, 2, 3, 4, 5];
  const color = (viaje: number) => pinturaDe(con([]), { id: 7, viaje }, pinturas);
  expect(color(0)).toBe(color(0));
  expect(new Set(Array.from({ length: 30 }, (_, i) => color(i))).size).toBeGreaterThan(3);
});

const enFila = (desde: number, cuantos: number, paso = 1): Candidato[] =>
  Array.from({ length: cuantos }, (_, i) => ({ quien: `${i}`, lejos: desde + i * paso }));

test('el detalle es para los diez más cercanos, anden o estén parqueados', () => {
  const nadie = new Set<string>();
  const andan = enFila(12, 8);
  const parqueados = enFila(2, 8).map((uno) => ({ ...uno, quien: `parqueado ${uno.quien}` }));
  const detallados = repartirDetalle([...andan, ...parqueados], nadie);
  expect(detallados.size).toBe(10);
  expect(parqueados.every(({ quien }) => detallados.has(quien))).toBe(true);
  expect(repartirDetalle(enFila(40, 5), nadie).size).toBe(0);
});

test('quien ya lleva el detalle no lo pierde por centímetros', () => {
  const uno = (lejos: number) => [{ quien: 'a', lejos }];
  const antes = new Set(['a']);
  expect(repartirDetalle(uno(30), new Set()).has('a')).toBe(false);
  expect(repartirDetalle(uno(30), antes).has('a')).toBe(true);
  expect(repartirDetalle(uno(35), antes).has('a')).toBe(false);
  // Con el cupo lleno, otro se lo quita solo si está bastante más cerca.
  const otros = enFila(1, 9).map((otro) => ({ ...otro, quien: `cerca ${otro.quien}` }));
  const contra = (lejos: number) =>
    repartirDetalle([...otros, ...uno(20), { quien: 'b', lejos }], antes);
  expect(contra(18).has('a')).toBe(true);
  expect(contra(14).has('b')).toBe(true);
});

test.each([
  ['derecho', 90, 0, 0],
  ['al salir del mapa', 195, 0, 0],
  ['a la derecha', 90, 100, 1],
  ['a la izquierda', 90, -100, -1],
  ['lejos de la esquina', 50, 100, 0],
])('la direccional avisa: %s', (_, avance, lado, dobla) => {
  const proyeccion = crearProyeccion([10, 45]);
  const puntos = [
    { x: 0, z: 0 },
    { x: 100, z: 0 },
    lado === 0 ? { x: 200, z: 0 } : { x: 100, z: lado },
  ];
  const trazado = puntos.map(proyeccion.aCoordenada);
  const esquina = crearRed(
    { vias: [{ id: 'a', ancho: 6, trazado, transito: { sentido: 'ida', velocidad: 8 } }] },
    proyeccion,
  );
  const rumbo = Math.PI / 2;
  const ruta = lado === 0 ? [0] : [0, 1];
  const suyo = { ruta, avance, vehiculo: 'moto', rumbo };
  expect(doblaHacia({ red: esquina, vehiculos: {} }, suyo)).toBe(dobla);
});
