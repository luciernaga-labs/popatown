import { expect, test } from 'vitest';
import { leerRecado } from '../servidor/recado.ts';
import { crearEspera, crearPaso, crearTurno } from './turno.ts';

const AQUI = [-76.60631, 2.44187] as const;
const paso = crearPaso(AQUI, 90);
const [ana, luz] = [
  { id: 'a', apodo: 'Ana' },
  { id: 'b', apodo: 'Luz' },
];
const masAlla = crearPaso([AQUI[0], AQUI[1] + 1e-5], 90);

test('solo no manda nada', () => {
  const turno = crearTurno();
  expect(turno.decir(paso, 0)).toBeUndefined();
  turno.oir({ tipo: 'estan', personas: [] });
  expect(turno.decir(paso, 1000)).toBeUndefined();
});

test('con alguien más manda el suyo de una vez, y después solo si cambia y no muy seguido', () => {
  const turno = crearTurno();
  turno.oir({ tipo: 'estan', personas: [ana] });
  expect(leerRecado(turno.decir(paso, 0))).toEqual({ paso });
  expect(turno.decir(paso, 5000)).toBeUndefined();
  expect(leerRecado(turno.decir(masAlla, 5100))).toEqual({ paso: masAlla });
  expect(turno.decir(paso, 5500)).toBeUndefined();
  expect(turno.decir(paso, 5600)).toBeDefined();
});

test('a quien llega le cuenta dónde está aunque esté quieto', () => {
  const turno = crearTurno();
  turno.oir({ tipo: 'estan', personas: [ana] });
  turno.decir(paso, 0);
  turno.oir({ tipo: 'llega', persona: luz });
  expect(turno.decir(paso, 2000)).toBeDefined();
  expect(turno.decir(paso, 4000)).toBeUndefined();
});

test('mirar un poco alrededor no cuenta, y voltearse sí', () => {
  const turno = crearTurno();
  turno.oir({ tipo: 'estan', personas: [ana] });
  turno.decir(crearPaso(AQUI, 358), 0);
  expect(turno.decir(crearPaso(AQUI, 4), 1000)).toBeUndefined();
  expect(turno.decir(crearPaso(AQUI, 40), 2000)).toBeDefined();
});

test('al subirse a algo avisa una vez, y al bajarse vuelve', () => {
  const turno = crearTurno();
  turno.oir({ tipo: 'estan', personas: [ana] });
  turno.decir(paso, 0);
  expect(turno.decir(null, 1000)).toBe('{"paso":null}');
  expect(turno.decir(null, 2000)).toBeUndefined();
  expect(turno.decir(paso, 3000)).toBeDefined();
});

test('dice a quién poner, mover y quitar', () => {
  const turno = crearTurno();
  turno.oir({ tipo: 'estan', personas: [ana, luz] });
  expect(turno.oir({ tipo: 'va', id: 'a', paso })).toEqual([{ tipo: 'va', persona: ana, paso }]);
  expect(turno.oir({ tipo: 'va', id: 'a', paso: null })).toEqual([{ tipo: 'sale', id: 'a' }]);
  expect(turno.oir({ tipo: 'saluda', id: 'a' })).toEqual([{ tipo: 'saluda', id: 'a' }]);
  for (const tipo of ['sale', 'saluda'] as const) {
    expect(turno.oir({ tipo, id: 'nadie' })).toEqual([]);
  }
  expect(turno.oir({ tipo: 'va', id: 'nadie', paso })).toEqual([]);
  expect(turno.oir({ tipo: 'sale', id: 'a' })).toEqual([{ tipo: 'sale', id: 'a' }]);
  expect(turno.soltar()).toEqual([{ tipo: 'sale', id: 'b' }]);
  expect(turno.haySala).toBe(false);
});

test('a quien se oculta no se le ve ni se le oye, y al mostrarlo sale donde va', () => {
  const ocultos = new Set<string>();
  const turno = crearTurno(({ apodo }) => ocultos.has(apodo));
  turno.oir({ tipo: 'estan', personas: [ana, luz] });
  turno.oir({ tipo: 'va', id: 'a', paso });
  turno.oir({ tipo: 'va', id: 'b', paso });
  ocultos.add('Ana');
  expect(turno.repasar()).toEqual([
    { tipo: 'sale', id: 'a' },
    { tipo: 'va', persona: luz, paso },
  ]);
  expect(turno.oir({ tipo: 'va', id: 'a', paso: masAlla })).toEqual([{ tipo: 'sale', id: 'a' }]);
  expect(turno.oir({ tipo: 'saluda', id: 'a' })).toEqual([]);
  ocultos.clear();
  expect(turno.repasar()).toContainEqual({ tipo: 'va', persona: ana, paso: masAlla });
});

test('el paso va con siete decimales y el giro entre 0 y 360', () => {
  expect(crearPaso([-76.606310123456, 2.4418700001], -0.4)).toEqual({
    desde: [-76.6063101, 2.44187],
    giro: 0,
  });
  expect(crearPaso(AQUI, -90, true)).toEqual({ desde: AQUI, giro: 270, arriba: true });
});

test('cada vez espera más para reconectarse, hasta un tope, y empieza de nuevo si duró', () => {
  const esperar = crearEspera(() => 1);
  expect([0, 0, 0, 0].map(esperar)).toEqual([1000, 2000, 4000, 8000]);
  for (let i = 0; i < 10; i++) esperar(0);
  expect(esperar(0)).toBe(600_000);
  expect(esperar(40_000)).toBe(1000);
});
