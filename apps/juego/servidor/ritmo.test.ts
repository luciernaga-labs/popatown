import { expect, test } from 'vitest';
import { type DeLaSala, leerDeLaSala, leerRecado, type Paso } from './recado.ts';
import { aceptar } from './ritmo.ts';

const paso: Paso = { desde: [-76.6063, 2.4418], giro: 90 };
/** Ese paso, unos metros más al norte. */
const alNorte = (metros: number): Paso => ({
  ...paso,
  desde: [paso.desde[0], paso.desde[1] + metros / 111_320],
});

const PERSONAJE = {
  ...{ piel: 'morena', peinado: 'trenzas', pelo: 'azul', prenda: 'rayas' },
  ...{ arriba: 'rojo', piernas: 'falda', abajo: 'negro', casco: 'rojo' },
};

test('lee un recado y le quita lo que traiga de más', () => {
  const texto = JSON.stringify({ paso: { ...paso, arriba: true, nombre: 'x' }, otro: 1 });
  expect(leerRecado(texto)).toEqual({ paso: { ...paso, arriba: true } });
  expect(leerRecado('{"paso":null}')).toEqual({ paso: null });
});

test('lee lo que dice la sala y descarta lo que no entiende', () => {
  const recados: DeLaSala[] = [
    { tipo: 'estan', personas: [{ id: 'a', apodo: 'Ana' }] },
    { tipo: 'llega', persona: { id: 'c', apodo: 'Luz', instagram: 'luz.ejemplo' } },
    { tipo: 'llega', persona: { id: 'd', apodo: 'Sol', personaje: PERSONAJE } },
    { tipo: 'sale', id: 'c' },
    { tipo: 'saluda', id: 'a' },
    { tipo: 'va', id: 'a', paso },
    { tipo: 'va', id: 'a', paso: null },
  ];
  for (const recado of recados) expect(leerDeLaSala(JSON.stringify(recado))).toEqual(recado);
  const malos = [
    '<html>',
    '{}',
    '{"tipo":"llega"}',
    '{"tipo":"llega","id":"a"}',
    '{"tipo":"llega","persona":{"id":"a","apodo":"<b>Ana</b>"}}',
    '{"tipo":"llega","persona":{"id":1,"apodo":"Ana"}}',
    '{"tipo":"saluda"}',
    '{"tipo":"otro","id":"a"}',
    '{"tipo":"estan","personas":{}}',
    '{"tipo":"va","id":"a"}',
    '{"tipo":"va","id":"a","paso":{"desde":[null,2],"giro":0}}',
  ];
  for (const malo of malos) expect(leerDeLaSala(malo)).toBeUndefined();
  // Uno malo no impide ver a los demás.
  const mezclados =
    '{"tipo":"estan","personas":[1,{"id":"a","apodo":"x"},{"id":"b","apodo":"Ana"}]}';
  expect(leerDeLaSala(mezclados)).toEqual({ tipo: 'estan', personas: [{ id: 'b', apodo: 'Ana' }] });
});

test('no acepta un recado dañado, incompleto o muy largo', () => {
  const malos = [
    '',
    '{',
    'null',
    '{}',
    '{"paso":1}',
    '{"saluda":1}',
    '{"presenta":"Ana"}',
    '{"paso":{"desde":[1],"giro":0}}',
    '{"paso":{"desde":[1,2,3],"giro":0}}',
    '{"paso":{"desde":["1",2],"giro":0}}',
    '{"paso":{"desde":[1,1e9],"giro":0}}',
    '{"paso":{"desde":[1,2],"giro":9999}}',
    `{"paso":null,"x":"${'a'.repeat(400)}"}`,
    new ArrayBuffer(8),
  ];
  for (const malo of malos) expect(leerRecado(malo)).toBeUndefined();
});

test('a quien camina le pasan todos los recados', () => {
  let { cuenta } = aceptar(undefined, paso, 0);
  for (let i = 1; i <= 50; i++) {
    const sigue = aceptar(cuenta, alNorte(i * 2), i * 500);
    expect(sigue.pasa).toBe(true);
    cuenta = sigue.cuenta;
  }
});

test('los recados que se juntan en el camino pasan todos, pero no más de los que caben', () => {
  let { cuenta } = aceptar(undefined, paso, 0);
  const pasan = [5000, 5001, 5002, 5003, 5004, 5005].map((cuando, i) => {
    const sigue = aceptar(cuenta, alNorte(i * 2), cuando);
    cuenta = sigue.cuenta;
    return sigue.pasa;
  });
  expect(pasan).toEqual([true, true, true, true, false, false]);
  expect(aceptar(cuenta, alNorte(8), 5500).pasa).toBe(true);
});

test('un salto imposible no pasa, pero al bajarse de algo puede salir lejos', () => {
  const { cuenta } = aceptar(undefined, paso, 0);
  expect(aceptar(cuenta, alNorte(300), 500).pasa).toBe(false);
  const encima = aceptar(cuenta, null, 500);
  expect(encima.pasa).toBe(true);
  expect(aceptar(encima.cuenta, alNorte(300), 1000).pasa).toBe(true);
});

test('quien manda demasiado seguido termina afuera', () => {
  let { cuenta } = aceptar(undefined, paso, 0);
  let vez = 0;
  for (; vez < 100; vez++) {
    const sigue = aceptar(cuenta, paso, vez);
    if (sigue.afuera) break;
    cuenta = sigue.cuenta;
  }
  expect(vez).toBeGreaterThan(10);
  expect(vez).toBeLessThan(40);
});
