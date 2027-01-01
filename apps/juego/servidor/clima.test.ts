import { expect, test, vi } from 'vitest';
import { averiguarClima, type Clima, type Lectura } from './clima.ts';

const UTC = -5;
const MINUTO = 60_000;
/** A esa hora de Popayán. */
const alla = (hora: string) => Date.parse(`2026-12-30T${hora}:00-05:00`);
const lectura = (hora: number, lluvia = 0): Lectura => ({
  hora,
  tiempo: { nublado: 1, lluvia, viento: 0.1 },
});
const falla = async () => {
  throw new Error('No respondió');
};
const noSirve = async () => undefined;

test.each([
  ['05:59', 'open-meteo'],
  ['06:00', 'aeropuerto'],
  ['19:59', 'aeropuerto'],
  ['20:00', 'open-meteo'],
  ['00:00', 'open-meteo'],
])('a las %s manda %s, y a la otra ni se le pregunta', async (hora, manda) => {
  const ahora = alla(hora);
  const fuentes = {
    aeropuerto: vi.fn(async () => lectura(ahora)),
    'open-meteo': vi.fn(async () => lectura(ahora)),
  };
  expect((await averiguarClima(ahora, UTC, fuentes)).de).toBe(manda);
  expect(fuentes.aeropuerto.mock.calls.length + fuentes['open-meteo'].mock.calls.length).toBe(1);
});

test.each([
  ['falla', falla],
  ['no sirve', noSirve],
])('si la que manda %s, va la otra', async (_, mal) => {
  const dia = alla('12:00');
  const deDia = { aeropuerto: mal, 'open-meteo': async () => lectura(dia, 0.3) };
  expect(await averiguarClima(dia, UTC, deDia)).toMatchObject({ de: 'open-meteo', lluvia: 0.3 });
  const noche = alla('23:00');
  const deNoche = { aeropuerto: async () => lectura(noche, 1), 'open-meteo': mal };
  expect(await averiguarClima(noche, UTC, deNoche)).toMatchObject({ de: 'aeropuerto', lluvia: 1 });
});

test('un reporte de hace 90 minutos ya no cuenta', async () => {
  const ahora = alla('12:00');
  const con = (minutos: number) =>
    averiguarClima(ahora, UTC, {
      aeropuerto: async () => lectura(ahora - minutos * MINUTO),
      'open-meteo': async () => lectura(ahora),
    });
  expect((await con(89)).de).toBe('aeropuerto');
  expect((await con(90)).de).toBe('open-meteo');
});

test('si fallan las dos sigue lo último que se supo, y a los 90 minutos queda seco', async () => {
  const ahora = alla('12:00');
  const nada = { aeropuerto: falla, 'open-meteo': falla };
  const deHace = (minutos: number): Clima => ({
    ...lectura(0, 0.65).tiempo,
    de: 'aeropuerto',
    hora: new Date(ahora - minutos * MINUTO).toISOString(),
  });
  expect(await averiguarClima(ahora, UTC, nada, deHace(89))).toEqual(deHace(89));
  const seco = { nublado: 0, lluvia: 0, viento: 0, de: 'nadie' };
  expect(await averiguarClima(ahora, UTC, nada, deHace(90))).toMatchObject(seco);
  expect(await averiguarClima(ahora, UTC, nada)).toMatchObject(seco);
});
