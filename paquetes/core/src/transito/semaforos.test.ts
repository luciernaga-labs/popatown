import { expect, test } from 'vitest';
import type { Semaforo, Via } from '../ciudad/contrato.ts';
import { crearProyeccion } from '../mapa/proyeccion.ts';
import { avanzarTrafico, crearCirculacion } from './avanzar.ts';
import { dondeVa } from './carro.ts';
import { crearRed } from './red.ts';
import { colorDe, estaPorCambiar } from './semaforos.ts';

const proyeccion = crearProyeccion([10, 45]);
const en = (x: number, z: number) => proyeccion.aCoordenada({ x, z });
const calle = (id: string, trazado: Via['trazado']): Via => ({
  id,
  ancho: 6,
  trazado,
  transito: { sentido: 'ida', velocidad: 8 },
});
const semaforo = (id: string, donde: Semaforo['en'], desde: number): Semaforo => ({
  id,
  en: donde,
  ciclo: 30,
  verde: { desde, dura: 10 },
  ambar: 3,
  poste: { en: donde, giro: 0, luces: { rojo: [0, 3, 0], ambar: [0, 2.7, 0], verde: [0, 2.4, 0] } },
});
const oriente = semaforo('oriente', en(-8, 0), 0);
const sur = semaforo('sur', en(0, -8), 15);
/** Dos calles que se cruzan en el centro, con un semáforo en cada llegada. */
const ciudad = {
  vias: [
    calle('oriente', [en(-150, 0), en(0, 0), en(150, 0)]),
    calle('sur', [en(0, -150), en(0, 0), en(0, 150)]),
  ],
  semaforos: [oriente, sur],
};
const red = crearRed(ciudad, proyeccion);

test('pasa de verde a ámbar y a rojo, y se repite', () => {
  expect([0, 9.9, 10, 12.9, 13, 29.9, 30].map((reloj) => colorDe(oriente, reloj))).toEqual([
    'verde',
    'verde',
    'ambar',
    'ambar',
    'rojo',
    'rojo',
    'verde',
  ]);
  expect(colorDe(sur, 14)).toBe('rojo');
  expect(colorDe(sur, 15)).toBe('verde');
});

test('el ámbar acompaña al rojo justo antes del verde, y para los carros sigue en rojo', () => {
  const avisa = { ...sur, rojoConAmbar: 2 };
  expect([12.9, 13, 14.9, 15, 42.9, 43].map((reloj) => estaPorCambiar(avisa, reloj))).toEqual([
    false,
    true,
    true,
    false,
    false,
    true,
  ]);
  expect(colorDe(avisa, 14)).toBe('rojo');
  for (let reloj = 0; reloj < 30; reloj += 0.1) expect(estaPorCambiar(sur, reloj)).toBe(false);
});

test('cada semáforo manda solo en la calle que llega a su cruce', () => {
  const mandan = red.tramos.filter(({ semaforo }) => semaforo !== undefined);
  expect(mandan.map(({ semaforo, rumbo }) => [semaforo, Math.round(rumbo.x)])).toEqual([
    [0, 1],
    [1, 0],
  ]);
  for (const { hasta } of mandan) expect(red.nodos[hasta]?.cruce).toBe(true);
});

test('nadie entra al cruce en rojo, y en verde sí pasan', () => {
  const vehiculos = {
    carro: { largo: 4, ancho: 1.7, velocidad: 9, aceleracion: 3.6, frenado: 7.8, peso: 1 },
  };
  const calles = { red, vehiculos, semaforos: ciudad.semaforos };
  const foco = { x: 0, z: 0 };
  let actual = crearCirculacion(calles, { densidad: 40, semilla: 1 }, foco);
  const entraron: string[] = [];
  /** Metros de cada carro al cruce, por su calle. Negativo si no ha llegado. */
  const van = () =>
    new Map(
      actual.carros
        .filter(({ espera }) => espera <= 0)
        .map(({ id, viaje, ruta, avance }) => {
          const { x, z, rumbo } = dondeVa(red, ruta, avance);
          const haciaElSur = Math.abs(Math.cos(rumbo)) > 0.5;
          return [
            `${id}-${viaje}`,
            { cual: haciaElSur ? sur : oriente, falta: haciaElSur ? z : x },
          ];
        }),
    );
  let antes = van();
  for (let paso = 0; paso < 180 * 30; paso++) {
    actual = avanzarTrafico(actual, calles, { foco }, 1 / 30);
    const ahora = van();
    for (const [quien, { cual, falta }] of ahora) {
      const previo = antes.get(quien);
      // La trompa va dos metros adelante, y el cruce empieza tres antes del centro.
      if (previo?.cual === cual && previo.falta < -5 && falta >= -5) {
        entraron.push(colorDe(cual, actual.reloj));
      }
    }
    antes = ahora;
  }
  expect(entraron).not.toContain('rojo');
  expect(entraron.filter((color) => color === 'verde').length).toBeGreaterThan(5);
});
