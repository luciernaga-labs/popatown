import { expect, test } from 'vitest';
import { podar } from './poda.ts';

const CLASE = `class Punto {
  constructor() { this.x = 0; }
  usado() { return this.deAdentro(); }
  deAdentro() { return 1; }
  nadie() { return this.soloDeNadie(); }
  soloDeNadie() { return 2; }
  enTexto() { return 3; }
  static suelto() { return 4; }
  get ancho() { return 5; }
  [Symbol.iterator]() { return 6; }
  toString() { return ''; }
}
const punto = new Punto();
punto['enTexto']();`;

test('quedan los métodos que alguien nombra, aquí, en otro archivo o en un texto', () => {
  const podado = podar(CLASE, ['usado']);
  for (const queda of [
    'constructor',
    'usado()',
    'deAdentro()',
    'enTexto()',
    'Symbol',
    'toString',
  ]) {
    expect(podado).toContain(queda);
  }
});

test('se van los que nadie nombra, y los que solo llama uno de esos', () => {
  const podado = podar(CLASE, ['usado']);
  for (const sobra of ['nadie', 'soloDeNadie', 'suelto', 'ancho']) {
    expect(podado).not.toContain(sobra);
  }
});

test('si sobra uno dentro de otro que también sobra, lo de al lado queda completo', () => {
  const adentro = 'nadie() { return class { tampoco() {} }; }';
  expect(podar(`class Punto { ${adentro} usado() { return 1; } }`, ['usado'])).toBe(
    'class Punto {  usado() { return 1; } }',
  );
});

test('lo que queda sigue sirviendo', () => {
  const podado = podar(`function probar() {\n${CLASE}\nreturn punto.usado();\n}`, []);
  expect(new Function(`${podado}; return probar();`)()).toBe(1);
});
