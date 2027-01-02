import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import servidor from './index.ts';

const MINUTO = 60_000;
/** Las 10 de la mañana en Popayán. */
const LAS_10 = Date.parse('2026-12-30T15:00:00Z');

const traer = vi.fn<(direccion: string, opciones: RequestInit) => Promise<Response>>();
const archivos = vi.fn(async (_: Request) => new Response(null, { status: 404 }));
const sala = vi.fn(async (_: Request) => new Response('sala'));
const cuantos = vi.fn(async () => 4);
const salas = vi.fn((_: string) => ({ fetch: sala, cuantos }));
let guardados: Map<string, Response>;
let tareas: Promise<unknown>[];

const responderBien = async (direccion: string) =>
  direccion.includes('aviationweather')
    ? Response.json([
        { obsTime: Date.now() / 1000, rawOb: 'METAR SKPP', wxString: 'RA', wspd: 5, clouds: [] },
      ])
    : new Response(null, { status: 500 });
const pedir = async (
  direccion = 'https://ejemplo.test/tiempo',
  opciones?: RequestInit,
  OTROS = true,
) => {
  const respuesta = await servidor.fetch(
    new Request(direccion, opciones),
    { ARCHIVOS: { fetch: archivos }, OTROS },
    { waitUntil: (tarea) => tareas.push(tarea), exports: { Sala: { getByName: salas } } },
  );
  await Promise.all(tareas);
  return respuesta;
};

beforeEach(() => {
  guardados = new Map();
  tareas = [];
  archivos.mockClear();
  sala.mockClear();
  salas.mockClear();
  cuantos.mockReset().mockResolvedValue(4);
  traer.mockReset().mockImplementation(responderBien);
  vi.useFakeTimers({ now: LAS_10, toFake: ['Date'] });
  vi.stubGlobal('fetch', traer);
  vi.stubGlobal('caches', {
    open: async () => ({
      match: async (clave: string) => guardados.get(clave)?.clone(),
      put: async (clave: string, respuesta: Response) => {
        guardados.set(clave, respuesta);
      },
    }),
  });
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

test('responde el clima y no pide que se guarde en el navegador', async () => {
  const respuesta = await pedir();
  expect(respuesta.headers.get('Cache-Control')).toBe('no-store');
  expect(await respuesta.json()).toEqual({
    nublado: 1,
    lluvia: 0.65,
    viento: 0.2,
    de: 'aeropuerto',
    hora: '2026-12-30T15:00:00.000Z',
  });
});

test('a las fuentes no les llega nada de quien visita', async () => {
  await pedir('https://ejemplo.test/tiempo?quien=yo', {
    headers: {
      'User-Agent': 'secreto',
      'Accept-Language': 'secreto',
      'CF-Connecting-IP': 'secreto',
    },
  });
  const [direccion, opciones] = traer.mock.calls[0] ?? [];
  expect(direccion).toBe('https://aviationweather.gov/api/data/metar?ids=SKPP&format=json&hours=2');
  expect(opciones?.headers).toEqual({ Accept: 'application/json' });
  expect([...guardados.keys()]).toEqual(['https://ejemplo.test/tiempo']);
});

test('pregunta a las fuentes una vez cada diez minutos', async () => {
  await pedir();
  vi.setSystemTime(LAS_10 + 9 * MINUTO);
  await pedir('https://ejemplo.test/tiempo?otra=vez');
  expect(traer).toHaveBeenCalledTimes(1);
  vi.setSystemTime(LAS_10 + 10 * MINUTO);
  await pedir();
  expect(traer).toHaveBeenCalledTimes(2);
});

test('si las fuentes se caen usa lo guardado, y a los 90 minutos queda seco', async () => {
  await pedir();
  traer.mockRejectedValue(new Error('Sin red'));
  const lluviaA = async (minutos: number) => {
    vi.setSystemTime(LAS_10 + minutos * MINUTO);
    const { lluvia, de } = (await (await pedir()).json()) as { lluvia: number; de: string };
    return [lluvia, de];
  };
  expect(await lluviaA(60)).toEqual([0.65, 'aeropuerto']);
  // Se preguntó hace menos de diez minutos, pero el dato ya venció.
  expect(await lluviaA(89)).toEqual([0.65, 'aeropuerto']);
  expect(await lluviaA(90)).toEqual([0, 'nadie']);
});

test('sin caché también responde', async () => {
  vi.stubGlobal('caches', { open: () => Promise.reject(new Error('No hay')) });
  expect((await pedir()).status).toBe(200);
  vi.stubGlobal('caches', {
    open: async () => ({ match: async () => new Response('roto'), put: () => Promise.reject() }),
  });
  expect((await pedir()).status).toBe(200);
});

test('lo demás lo responden los archivos del sitio', async () => {
  expect((await pedir('https://ejemplo.test/nada')).status).toBe(404);
  expect(archivos).toHaveBeenCalledOnce();
  expect(traer).not.toHaveBeenCalled();
  expect((await pedir('https://ejemplo.test/tiempo', { method: 'POST' })).status).toBe(405);
});

test('a la sala solo se entra por WebSocket y desde el mismo sitio', async () => {
  const entrar = async (headers: Record<string, string>) =>
    (await pedir('https://ejemplo.test/sala', { headers })).status;
  const Upgrade = 'websocket';
  expect(await entrar({})).toBe(426);
  expect(await entrar({ Upgrade })).toBe(403);
  expect(await entrar({ Upgrade, Origin: 'https://otro.test' })).toBe(403);
  expect(sala).not.toHaveBeenCalled();
  expect(await entrar({ Upgrade, Origin: 'https://ejemplo.test' })).toBe(200);
  expect(salas).toHaveBeenLastCalledWith('popayan');
  expect(sala).toHaveBeenCalledOnce();
});

test('dice cuántas personas hay, solo el número, y despierta la sala una vez', async () => {
  const respuesta = await pedir('https://ejemplo.test/cuantos?quien=yo');
  expect(respuesta.headers.get('Cache-Control')).toBe('max-age=15');
  expect(await respuesta.text()).toBe('4');
  expect(await (await pedir('https://ejemplo.test/cuantos?quien=otra')).json()).toBe(4);
  expect(cuantos).toHaveBeenCalledOnce();
  expect([...guardados.keys()]).toEqual(['https://ejemplo.test/cuantos']);
});

test('si la sala no responde, la cuenta falla y no se guarda', async () => {
  cuantos.mockRejectedValue(new Error('Sin cupo'));
  expect((await pedir('https://ejemplo.test/cuantos')).status).toBe(503);
  expect(guardados.size).toBe(0);
  expect((await pedir('https://ejemplo.test/cuantos', { method: 'POST' })).status).toBe(405);
});

test('apagada, la sala no existe', async () => {
  const headers = { Upgrade: 'websocket', Origin: 'https://ejemplo.test' };
  expect((await pedir('https://ejemplo.test/sala', { headers }, false)).status).toBe(404);
  expect((await pedir('https://ejemplo.test/cuantos', undefined, false)).status).toBe(404);
  expect(salas).not.toHaveBeenCalled();
  expect((await pedir(undefined, undefined, false)).status).toBe(200);
});
