import { expect, test } from 'vitest';
import type { Quienes } from '../afluencia/afluencia.ts';
import type { Gente, Pesos } from '../ciudad/contrato.ts';
import type { Alguien } from './presencia.ts';
import { crearRelevo } from './relevo.ts';

const colores = { piel: [1], pelo: [2], arriba: [3], abajo: [4] };
const uno = (altura: number, peso: number) => ({ altura, colores, peso });
const personajes: Gente['personajes'] = {
  adulto: uno(1.7, 1),
  mayor: uno(1.6, 1),
  nino: uno(1.1, 0),
  vendedor: uno(1.7, 0),
};
const datos = { personajes, semilla: 4 };
const quienes = (horas: number, pesos: Pesos = {}, sentados: Pesos = {}): Quienes => ({
  mezcla: { desde: 0, pesos, sentados },
  horas,
});
// Solo importa quién es y con quién va.
const camina = (id: string, grupo?: string) =>
  ({ id, personaje: 'adulto', velocidad: 1, ...(grupo && { grupo }) }) as unknown as Alguien;
const quieto = (id: string, personaje: string, mas: object = {}) =>
  ({ id, personaje, ...mas }) as unknown as Alguien;
const sueltos = Array.from({ length: 300 }, (_, i) => camina(`suelto-${i}`));
const nadie = () => false;
const parte = (personas: readonly Alguien[], cual: string) =>
  personas.filter(({ personaje }) => personaje === cual).length / personas.length;

test('salen en la proporción que se pide, y los sentados pueden tener otra', () => {
  const relevo = crearRelevo(datos, quienes(8, { mayor: 3 }, { mayor: 0 }));
  expect(parte(relevo.agregar(sueltos), 'mayor')).toBeCloseTo(0.75, 1);
  const sentados = Array.from({ length: 50 }, (_, i) => quieto(`banca-${i}`, 'mayor'));
  expect(parte(relevo.agregar(sentados), 'mayor')).toBe(0);
});

test('un niño nunca sale solo ni de primero', () => {
  const parejas = Array.from({ length: 200 }, (_, i) => camina(`va-${i}`, `par-${i >> 1}`));
  const relevo = crearRelevo(datos, quienes(8, { nino: 50 }));
  expect(parte(relevo.agregar(sueltos), 'nino')).toBe(0);
  const van = relevo.agregar(parejas);
  expect(parte(van, 'nino')).toBeGreaterThan(0.4);
  expect(van.filter((_, i) => i % 2 === 0).every(({ personaje }) => personaje !== 'nino')).toBe(
    true,
  );
});

test('quien trabaja es el mismo; del cliente y de la familia cambia solo la persona', () => {
  const vende = quieto('vende', 'vendedor', { negocio: 'maiz', rutina: [] });
  const ayuda = quieto('ayuda', 'vendedor', { negocio: 'maiz' });
  const cliente = quieto('cliente', 'mayor', { negocio: 'maiz' });
  const charla = { grupo: 'familia' };
  const familia = [quieto('mama', 'adulto', { charla }), quieto('hijo', 'nino', { charla })];
  const relevo = crearRelevo(datos, quienes(8, { adulto: 0, mayor: 1 }));
  const [a, b, c, mama, hijo] = relevo.agregar([vende, ayuda, cliente, ...familia]);
  expect([a, b]).toEqual([vende, ayuda]);
  expect(c).toMatchObject({ personaje: 'mayor', id: expect.not.stringMatching(/^cliente$/) });
  expect([mama?.personaje, hijo?.personaje]).toEqual(['adulto', 'nino']);
});

test('en una hora cambian todos, de a pocos, y cada vez son otros', () => {
  const relevo = crearRelevo(datos, quienes(8));
  relevo.agregar(sueltos);
  const vistos = new Map<Alguien, string>();
  for (let horas = 8; horas < 9.5; horas += 0.001) {
    const cambios = relevo.pasar(quienes(horas), nadie);
    expect(cambios.length).toBeLessThanOrEqual(2);
    for (const { persona, ahora } of cambios.flat()) vistos.set(persona, ahora.id);
  }
  expect(vistos.size).toBe(sueltos.length);
  expect(new Set(vistos.values()).size).toBe(sueltos.length);
});

test('a quien se ve no lo cambian, ni apenas uno voltea', () => {
  const relevo = crearRelevo(datos, quienes(8));
  relevo.agregar([camina('ana')]);
  for (let horas = 8; horas < 10; horas += 0.01) {
    expect(relevo.pasar(quienes(horas), () => true)).toEqual([]);
  }
  expect(relevo.pasar(quienes(10), nadie)).toEqual([]);
  expect(relevo.pasar(quienes(10.1), nadie)).toEqual([]);
  expect(relevo.pasar(quienes(10.25), nadie)).toHaveLength(1);
});

test('si alguien cambia la hora, cambian de una los que nadie ve', () => {
  const relevo = crearRelevo(datos, quienes(8));
  relevo.agregar(sueltos);
  const seVe = (persona: Alguien) => persona === sueltos[0];
  const cambios = relevo.pasar(quienes(18, { adulto: 0 }), seVe).flat();
  expect(cambios).toHaveLength(sueltos.length - 1);
  expect(
    parte(
      cambios.map(({ ahora }) => ahora),
      'mayor',
    ),
  ).toBe(1);
});

test('quien compra puede ser cualquiera, menos el niño, que sigue siendo un niño', () => {
  const compra = { negocio: 'helados', compra: { venta: 'helados', cual: 0 } };
  const relevo = crearRelevo(datos, quienes(8, { adulto: 0 }));
  const [grande, nino] = relevo.agregar([
    quieto('grande', 'adulto', compra),
    quieto('nino', 'nino', compra),
  ]);
  expect([grande?.personaje, nino?.personaje]).toEqual(['mayor', 'nino']);
});

test('a quien está ocupado no lo cambian, así nadie lo vea o muevan el reloj, y cambia apenas termina', () => {
  const relevo = crearRelevo(datos, quienes(8));
  relevo.agregar([camina('ana')]);
  for (let horas = 8; horas < 10; horas += 0.01) {
    expect(relevo.pasar(quienes(horas), nadie, () => true)).toEqual([]);
  }
  expect(relevo.pasar(quienes(18), nadie, () => true)).toEqual([]);
  expect(relevo.pasar(quienes(18.01), nadie, nadie)).toHaveLength(1);
});
