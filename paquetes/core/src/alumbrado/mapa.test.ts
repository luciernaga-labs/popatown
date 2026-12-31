import { expect, test } from 'vitest';
import { crearMapa, medirCuadricula, medirPisos } from './mapa.ts';

const foco = (x: number, z: number, piso = 0) => ({
  id: 'uno',
  grupo: 'calle',
  en: { x, z },
  radio: 22,
  fuerza: 0.8,
  piso,
  turno: 0,
});
/** Lo que hay en el punto que cae en ese sitio. */
const buscar = (focos: Parameters<typeof medirCuadricula>[0], paso = 1) => {
  const cuadricula = medirCuadricula(focos, paso);
  const { ancho, esquina } = cuadricula;
  const punto = (x: number, z: number) =>
    Math.floor((z - esquina.z) / cuadricula.paso) * ancho +
    Math.floor((x - esquina.x) / cuadricula.paso);
  return { cuadricula, punto };
};

test('alumbra bajo el foco, baja con la distancia y no pasa de su radio ni de su canal', () => {
  const uno = foco(510, -320);
  const { cuadricula, punto } = buscar([uno, foco(0, 0)]);
  const mapa = crearMapa(cuadricula);
  mapa.sumar(uno, 1, 1);
  const leer = (lejos: number, canal: number) => mapa.datos[punto(510 - lejos, -320) * 4 + canal];
  const alumbra = [0, 5, 10, 20, 24].map((lejos) => leer(lejos, 1) ?? -1);
  expect(alumbra).toEqual([...alumbra].sort((a, b) => b - a));
  expect(alumbra[0]).toBeGreaterThan(200);
  expect(alumbra.at(-1)).toBe(0);
  expect(mapa.datos.some((valor, i) => i % 4 !== 1 && valor > 0)).toBe(false);
});

test('al apagar todos por partes no queda ninguna mancha', () => {
  const focos = [foco(0, 0), foco(5, 3), foco(110, 0)];
  const { cuadricula, punto } = buscar(focos);
  const mapa = crearMapa(cuadricula);
  for (const uno of focos) for (let i = 0; i < 10; i++) mapa.sumar(uno, 0, 0.1);
  expect(mapa.datos[punto(0, 0) * 4]).toBeGreaterThan(200);
  for (const uno of focos) for (let i = 0; i < 5; i++) mapa.sumar(uno, 0, -0.2);
  expect(mapa.datos.every((valor) => valor === 0)).toBe(true);
});

test('la orilla queda en negro: es lo que se lee fuera del mapa', () => {
  const focos = [foco(0, 0), foco(50, 80)];
  const { cuadricula } = buscar(focos);
  const { ancho, alto } = cuadricula;
  const mapa = crearMapa(cuadricula);
  for (const uno of focos) mapa.sumar(uno, 0, 1);
  const enLaOrilla = mapa.datos.filter((_, i) => {
    const [x, z] = [Math.floor(i / 4) % ancho, Math.floor(i / 4 / ancho)];
    return x === 0 || z === 0 || x === ancho - 1 || z === alto - 1;
  });
  expect(enLaOrilla.length).toBeGreaterThan(0);
  expect(enLaOrilla.every((valor) => valor === 0)).toBe(true);
});

test('una ciudad enorme no pide una textura más grande de lo que aguanta la tarjeta', () => {
  const { ancho, alto, paso } = medirCuadricula([foco(-4000, 0), foco(4000, 100)], 1);
  expect(Math.max(ancho, alto)).toBeLessThanOrEqual(2048);
  expect(paso).toBeGreaterThan(3);
});

test('la altura se cuenta desde el piso del foco, y lejos de todos, desde el terreno', () => {
  const enElPuente = foco(0, 0, 8);
  const focos = [enElPuente, foco(200, 0, -3)];
  const { cuadricula, punto } = buscar(focos, 4);
  const pisos = medirPisos(focos, cuadricula, () => -3);
  expect(pisos[punto(0, 0)]).toBeCloseTo(8);
  expect(pisos[punto(100, 0)]).toBeCloseTo(-3);
  expect(pisos[punto(199, 0)]).toBeCloseTo(-3);
});
