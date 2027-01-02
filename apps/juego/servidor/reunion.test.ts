import { beforeEach, expect, test } from 'vitest';
import type { Paso } from './recado.ts';
import { type Conexion, crearReunion, redDe } from './reunion.ts';

const paso: Paso = { desde: [-76.6063, 2.4418], giro: 90 };
let conexiones: ReturnType<typeof conectar>[];
let reunion: ReturnType<typeof crearReunion>;

function conectar() {
  let guardado: ReturnType<Conexion['deserializeAttachment']> = null;
  const oidos: string[] = [];
  const cierres: number[] = [];
  const conexion: Conexion = {
    send: (texto) => oidos.push(texto),
    close: (codigo) => cierres.push(codigo),
    serializeAttachment: (dato) => {
      guardado = structuredClone(dato);
    },
    deserializeAttachment: () => structuredClone(guardado),
  };
  /** Lo que oyó desde la última vez que se preguntó. */
  const oyo = (): unknown[] => oidos.splice(0).map((texto) => JSON.parse(texto));
  return { conexion, cierres, oyo };
}
/** Cada quien llega de su red, si no se dice otra. */
const llegar = (ahora = 0, red = `red ${conexiones.length}`) => {
  const nueva = conectar();
  conexiones.push(nueva);
  reunion.recibir(nueva.conexion, ahora, red);
  return nueva;
};
const decir = ({ conexion }: ReturnType<typeof conectar>, recado: unknown, ahora = 0) =>
  reunion.oir(conexion, typeof recado === 'string' ? recado : JSON.stringify(recado), ahora);
const entrar = (apodo: string, instagram?: string) => {
  const nueva = llegar();
  decir(nueva, { presenta: { apodo, instagram } });
  return nueva;
};

beforeEach(() => {
  conexiones = [];
  reunion = crearReunion(() => conexiones.map(({ conexion }) => conexion));
});

test('el apodo va una sola vez, al llegar', () => {
  const ana = entrar('Ana', '@Ana.Ejemplo');
  expect(ana.oyo()).toEqual([{ tipo: 'estan', personas: [] }]);
  const luz = entrar('Luz');
  const [{ persona }] = ana.oyo() as [{ persona: { id: string } }];
  expect(persona).toEqual({ id: expect.any(String), apodo: 'Luz' });
  expect(luz.oyo()).toEqual([
    {
      tipo: 'estan',
      personas: [{ id: expect.any(String), apodo: 'Ana', instagram: 'ana.ejemplo' }],
    },
  ]);
  decir(luz, { paso });
  expect(ana.oyo()).toEqual([{ tipo: 'va', id: persona.id, paso }]);
  expect(luz.oyo()).toEqual([]);
});

test('sin presentarse no se ve a nadie, ni nadie se entera', () => {
  const callado = llegar();
  const ana = entrar('Ana');
  decir(ana, { paso });
  expect(callado.oyo()).toEqual([]);
  ana.oyo();
  reunion.despedir(callado.conexion);
  expect(ana.oyo()).toEqual([]);
});

test.each([
  ['caminar sin presentarse', { paso }],
  ['saludar sin presentarse', { saluda: true }],
  ['un apodo con HTML', { presenta: { apodo: '<img src=x>' } }],
  ['un apodo con letras invisibles', { presenta: { apodo: 'An\u200Ba' } }],
  ['un enlace en el Instagram', { presenta: { apodo: 'Ana', instagram: 'https://a.co' } }],
  ['un apodo de otro tipo', { presenta: { apodo: { a: 1 } } }],
  ['un texto enorme', { presenta: { apodo: 'Ana' }, x: 'a'.repeat(5000) }],
  ['algo que no es JSON', 'Ana'],
])('saca a quien empieza con %s', (_, recado) => {
  const ana = entrar('Ana');
  ana.oyo();
  const malo = llegar();
  decir(malo, recado);
  expect(malo.cierres).toEqual([1008]);
  expect(ana.oyo()).toEqual([]);
  // Ya afuera, no puede volver a intentarlo por la misma conexión.
  decir(malo, { presenta: { apodo: 'Luz' } });
  expect(ana.oyo()).toEqual([]);
});

test('nadie se hace pasar por el id de otro', () => {
  const [ana, luz, sol] = [entrar('Ana'), entrar('Luz'), entrar('Sol')];
  const [, { personas }] = [sol.oyo()].flatMap((oidos) => [oidos, ...oidos]) as [
    unknown,
    { personas: { id: string; apodo: string }[] },
  ];
  const deAna = personas.find(({ apodo }) => apodo === 'Ana')?.id;
  const deLuz = personas.find(({ apodo }) => apodo === 'Luz')?.id;
  ana.oyo();
  decir(luz, { id: deAna, tipo: 'sale', paso });
  decir(luz, { id: deAna, saluda: true });
  expect(sol.oyo()).toEqual([
    { tipo: 'va', id: deLuz, paso },
    { tipo: 'saluda', id: deLuz },
  ]);
  const mentiroso = llegar();
  decir(mentiroso, { presenta: { apodo: 'Ana', id: deAna } });
  const [{ persona }] = sol.oyo() as [{ persona: { id: string } }];
  expect(persona.id).not.toBe(deAna);
});

test('no se puede cambiar de apodo después de entrar', () => {
  const [ana, luz] = [entrar('Ana'), entrar('Luz')];
  ana.oyo();
  decir(luz, { presenta: { apodo: 'Ana' } });
  expect(luz.cierres).toEqual([1008]);
  expect(ana.oyo()).toEqual([{ tipo: 'sale', id: expect.any(String) }]);
});

test('un saludo cada tres segundos, y quien insiste sale', () => {
  const [ana, luz] = [entrar('Ana'), entrar('Luz')];
  ana.oyo();
  for (const ahora of [0, 100, 2999, 3000, 5999, 6000]) decir(luz, { saluda: true }, ahora);
  expect(ana.oyo()).toHaveLength(3);
  for (let i = 0; i < 30; i++) decir(luz, { saluda: true }, 6001 + i);
  expect(luz.cierres).toEqual([1008]);
  expect(ana.oyo()).toEqual([{ tipo: 'sale', id: expect.any(String) }]);
});

test('caben 30, y quien no se presenta pierde su sitio', () => {
  const callado = llegar();
  for (let i = 1; i < 30; i++) entrar(`Ana ${i}`);
  expect(reunion.cabe(5000, 'otra')).toBe(false);
  expect(reunion.cabe(11_000, 'otra')).toBe(true);
  expect(callado.cierres).toEqual([1008]);
  entrar('Luz');
  expect(reunion.cabe(60_000, 'otra')).toBe(false);
});

test('una sola red no llena la sala, y cuando alguien sale vuelve a caber', () => {
  const suyas = Array.from({ length: 10 }, () => llegar(0, 'casa'));
  expect(reunion.cabe(0, 'casa')).toBe(false);
  expect(reunion.cabe(0, 'otra')).toBe(true);
  for (const [i, suya] of suyas.entries()) decir(suya, { presenta: { apodo: `Ana ${i}` } });
  // A nadie le llega de qué red son los demás.
  expect(JSON.stringify(suyas.flatMap(({ oyo }) => oyo()))).not.toContain('casa');
  const [primera] = conexiones.splice(0, 1);
  if (primera) reunion.despedir(primera.conexion);
  expect(reunion.cabe(0, 'casa')).toBe(true);
});

test.each([
  ['203.0.113.7', '203.0.113.7'],
  ['2001:db8:1:2:3:4:5:6', '2001:db8:1:2'],
  ['2001:db8:1:2:ffff::1', '2001:db8:1:2'],
  ['', ''],
])('la red de %j es %j', (direccion, red) => {
  expect(redDe(direccion)).toBe(red);
});

test('la cuenta solo trae a quienes ya se presentaron y no se han ido', () => {
  llegar();
  expect(reunion.cuantos()).toBe(0);
  const ana = entrar('Ana');
  entrar('Luz');
  expect(reunion.cuantos()).toBe(2);
  reunion.despedir(ana.conexion);
  expect(reunion.cuantos()).toBe(1);
});
