import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import type { Clima } from '../servidor/clima.ts';
import { leerClima, seguirClima } from './clima.ts';

const MINUTO = 60_000;
const LLUEVE: Clima = {
  nublado: 1,
  lluvia: 0.65,
  viento: 0.2,
  de: 'aeropuerto',
  hora: '2026-12-31T15:00:00.000Z',
};
const traer = vi.fn<(direccion: string, opciones: RequestInit) => Promise<Response>>();
let pestana: { hidden: boolean; addEventListener: (cual: string, hacer: () => void) => void };
let alVolver: () => void;

beforeEach(() => {
  vi.useFakeTimers();
  pestana = {
    hidden: false,
    addEventListener: (_, hacer) => {
      alVolver = hacer;
    },
  };
  vi.stubGlobal('document', pestana);
  vi.stubGlobal('fetch', traer);
  traer.mockReset().mockImplementation(async () => Response.json(LLUEVE));
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

test('acepta una respuesta completa y ninguna otra', () => {
  expect(leerClima(LLUEVE)).toEqual(LLUEVE);
  const raras = [null, 'nada', [], {}, { ...LLUEVE, lluvia: 7 }, { ...LLUEVE, de: 'otra' }];
  for (const rara of raras) expect(leerClima(rara)).toBeUndefined();
});

test('pregunta al entrar y cada quince minutos, solo con la pestaña a la vista', async () => {
  const alLlegar = vi.fn();
  seguirClima(alLlegar);
  await vi.advanceTimersByTimeAsync(0);
  expect(alLlegar).toHaveBeenCalledWith(LLUEVE);
  await vi.advanceTimersByTimeAsync(14 * MINUTO);
  expect(traer).toHaveBeenCalledTimes(1);
  await vi.advanceTimersByTimeAsync(MINUTO);
  expect(traer).toHaveBeenCalledTimes(2);
  pestana.hidden = true;
  await vi.advanceTimersByTimeAsync(60 * MINUTO);
  expect(traer).toHaveBeenCalledTimes(2);
  pestana.hidden = false;
  alVolver();
  expect(traer).toHaveBeenCalledTimes(3);
});

test('no manda nada de quien juega', () => {
  seguirClima(() => {});
  const [direccion, opciones] = traer.mock.calls[0] ?? [];
  expect(direccion).toBe('/tiempo');
  expect(opciones).toMatchObject({ credentials: 'omit', referrerPolicy: 'no-referrer' });
  expect(opciones?.body).toBeUndefined();
});

test.each([
  ['no hay red', () => Promise.reject(new Error('Sin red'))],
  ['responde un error', async () => new Response(null, { status: 500 })],
  ['responde una página', async () => new Response('<!doctype html>')],
  ['responde otra cosa', async () => Response.json({ hola: 1 })],
])('si %s sigue seco y no se queja', async (_, falla) => {
  traer.mockImplementation(falla);
  const alLlegar = vi.fn();
  seguirClima(alLlegar);
  await vi.advanceTimersByTimeAsync(200 * MINUTO);
  expect(alLlegar).not.toHaveBeenCalled();
});

test('si deja de responder, la lluvia no se queda para siempre', async () => {
  const alLlegar = vi.fn();
  seguirClima(alLlegar);
  await vi.advanceTimersByTimeAsync(0);
  traer.mockRejectedValue(new Error('Sin red'));
  await vi.advanceTimersByTimeAsync(89 * MINUTO);
  expect(alLlegar).toHaveBeenCalledTimes(1);
  await vi.advanceTimersByTimeAsync(2 * MINUTO);
  expect(alLlegar).toHaveBeenCalledTimes(2);
  expect(alLlegar.mock.lastCall?.[0]).toMatchObject({ lluvia: 0, nublado: 0, de: 'nadie' });
});
