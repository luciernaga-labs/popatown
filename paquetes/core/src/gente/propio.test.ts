import { expect, test } from 'vitest';
import type { Vestuario } from '../ciudad/contrato.ts';
import { leerEleccion, tintesDe, vestirPropio } from './propio.ts';

const color = (clave: string, valor: number) => ({ clave, nombre: clave, valor });
const vestuario: Vestuario = {
  cuerpo: { altura: 1.68, curvas: 0.3, zapatos: 0x222222, medias: 0xffffff },
  piel: [color('clara', 1), color('oscura', 2)],
  peinado: [
    { clave: 'corto', nombre: 'Corto', valor: 'corto' },
    { clave: 'trenzas', nombre: 'Trenzas', valor: 'trenzas' },
  ],
  pelo: [color('negro', 3)],
  prenda: [
    { clave: 'camiseta', nombre: 'Camiseta', valor: { ropa: 'camiseta', mangaLarga: false } },
    { clave: 'saco', nombre: 'Saco', valor: { ropa: 'saco', mangaLarga: true } },
  ],
  arriba: [color('azul', 4), color('rojo', 5)],
  piernas: [
    { clave: 'pantalon', nombre: 'Pantalón', valor: 'pantalon' },
    { clave: 'falda', nombre: 'Falda', valor: 'falda' },
  ],
  abajo: [color('jean', 6)],
  casco: [color('rojo', 7), color('blanco', 8)],
};
const deEntrada = leerEleccion(vestuario, undefined);

test.each([
  ['nada', null],
  ['un texto', 'hola'],
  ['una lista', [1, 2]],
  ['claves que no existen', { piel: 'verde', casco: 9, peinado: { clave: 'corto' } }],
  ['algo heredado', { piel: '__proto__', arriba: 'constructor' }],
])('con %s queda lo que trae puesto', (_, dato) => {
  expect(leerEleccion(vestuario, dato)).toEqual(deEntrada);
});

test('respeta lo que sí existe y bota lo demás', () => {
  const leida = leerEleccion(vestuario, { piel: 'oscura', arriba: 'morado', sobra: 'x' });
  expect(leida).toEqual({ ...deEntrada, piel: 'oscura' });
  expect(leerEleccion(vestuario, JSON.parse(JSON.stringify(leida)))).toEqual(leida);
});

test('en la moto lleva los mismos colores, con la piel a la vista si va descubierta', () => {
  const corta = vestirPropio(vestuario, { ...deEntrada, piernas: 'falda', casco: 'blanco' });
  expect(corta.aspecto).toMatchObject({ piel: 1, arriba: 4, falda: true, mangaLarga: false });
  expect(tintesDe(corta)).toMatchObject({ mangas: 1, canillas: 1, arriba: 4, casco: 8 });
  const larga = vestirPropio(vestuario, { ...deEntrada, prenda: 'saco' });
  expect(tintesDe(larga)).toMatchObject({ mangas: 4, canillas: 6 });
});
