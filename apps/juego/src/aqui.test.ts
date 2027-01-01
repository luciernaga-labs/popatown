import { expect, test } from 'vitest';
import { escribirAqui, leerAqui } from './aqui.ts';
import { leerHora } from './hora.ts';

const SITIO = 'https://ejemplo.test';
const abrir = (url: string) => {
  const pedido = new URL(url).searchParams;
  return { llegada: leerAqui(pedido.get('aqui')), hora: leerHora(pedido.get('hora')) };
};

test('el enlace abre en el mismo sitio, mirando igual y a la misma hora', () => {
  const url = escribirAqui(SITIO, {
    desde: [-76.60639271, 2.44168493],
    giro: 197.4,
    inclinacion: -5.2,
    hora: 17.51,
  });
  expect(url).toBe(`${SITIO}/?aqui=-76.606393,2.441685,197,-5&hora=17:30`);
  expect(abrir(url)).toEqual({
    llegada: { desde: [-76.606393, 2.441685], giro: 197, inclinacion: -5 },
    hora: 17.5,
  });
});

test('da igual cuántas vueltas haya dado, y dice si va por el puente', () => {
  const desde = [-76.6, 2.44] as const;
  const url = escribirAqui(SITIO, { desde, giro: -730, arriba: true, hora: 23.9999 });
  expect(url).toBe(`${SITIO}/?aqui=-76.600000,2.440000,350,0,puente&hora=23:59`);
  expect(abrir(url).llegada).toEqual({ desde, giro: 350, inclinacion: 0, arriba: true });
});

test('lo que no se entiende no cuenta', () => {
  for (const malo of [
    null,
    '',
    ',,,',
    '-76.6,2.4',
    '-76.6,2.4,0',
    '-76.6,2.4,0,0,0',
    '-76.6,2.4,0,0,puente,puente',
    '-76.6,2.4,0,0,',
    'NaN,2.4,0,0',
    'Infinity,2.4,0,0',
    '1e2,2.4,0,0',
    ' -76.6,2.4,0,0',
    '-76.6,2.4,0,90',
    '-76.6,2.4,900,0',
    '200,2.4,0,0',
    '-76.6,89,0,0',
    '<script>,2,3,4',
  ]) {
    expect(leerAqui(malo), String(malo)).toBeUndefined();
  }
});
