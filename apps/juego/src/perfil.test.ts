import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { crearPerfil } from './perfil.ts';

const ana = { apodo: 'Ana', instagram: 'ana.ejemplo' };
let guardado: Map<string, string>;

beforeEach(() => {
  guardado = new Map();
  vi.stubGlobal('localStorage', {
    getItem: (clave: string) => guardado.get(clave) ?? null,
    setItem: (clave: string, valor: string) => guardado.set(clave, valor),
    removeItem: (clave: string) => guardado.delete(clave),
  });
});
afterEach(() => vi.unstubAllGlobals());

test('la próxima visita recuerda el apodo, a quién ocultó y si prefiere ir solo', () => {
  const perfil = crearPerfil();
  expect(perfil.presentacion).toBeUndefined();
  perfil.entrar(ana);
  perfil.ocultar({ apodo: 'Luz' });
  expect(crearPerfil()).toMatchObject({ presentacion: ana, solo: false });
  expect(crearPerfil().oculta({ apodo: 'luz' })).toBe(true);
  perfil.irSolo();
  expect(crearPerfil()).toMatchObject({ presentacion: ana, solo: true });
  perfil.entrar(ana);
  expect(crearPerfil().solo).toBe(false);
});

test('oculta a quien tiene el mismo apodo e Instagram, aunque llegue con otro id', () => {
  const perfil = crearPerfil();
  const visita = { id: 'uno', ...ana };
  perfil.ocultar(visita);
  perfil.ocultar(visita);
  expect(perfil.ocultos).toEqual([ana]);
  const otra = { ...ana, id: 'dos' };
  expect(perfil.oculta(otra)).toBe(true);
  expect(perfil.oculta({ apodo: 'Ana' })).toBe(false);
  perfil.mostrar(ana);
  expect(perfil.oculta(otra)).toBe(false);
});

test('al borrar no queda nada', () => {
  const perfil = crearPerfil();
  perfil.entrar(ana);
  perfil.ocultar({ apodo: 'Luz' });
  perfil.borrar();
  expect(guardado.size).toBe(0);
  expect(perfil).toMatchObject({ presentacion: undefined, solo: false, ocultos: [] });
});

test.each(['{', '[]', '7', '{"apodo":"<b>x</b>"}', '{"apodo":7,"ocultos":"x"}'])(
  'lo guardado que venga dañado no se usa: %s',
  (texto) => {
    guardado.set('otros', texto);
    expect(crearPerfil()).toMatchObject({ presentacion: undefined, ocultos: [] });
  },
);

test('si el navegador no deja guardar, dura la visita', () => {
  const negar = () => {
    throw new Error('Bloqueado');
  };
  vi.stubGlobal('localStorage', { getItem: negar, setItem: negar, removeItem: negar });
  const perfil = crearPerfil();
  perfil.entrar(ana);
  perfil.ocultar({ apodo: 'Luz' });
  expect(perfil.presentacion).toEqual(ana);
  expect(perfil.oculta({ apodo: 'Luz' })).toBe(true);
  perfil.borrar();
  expect(perfil.presentacion).toBeUndefined();
});
