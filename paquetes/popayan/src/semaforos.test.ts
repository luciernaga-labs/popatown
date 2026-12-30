import { crearProyeccion, crearRed } from '@popatown/core';
import { expect, test } from 'vitest';
import { popayan } from './index.ts';
import { objetosDeSemaforo, semaforos } from './semaforos.ts';

const proyeccion = crearProyeccion(popayan.origen);
const { nodos, tramos } = crearRed(popayan, proyeccion);

type Punto = ReturnType<typeof proyeccion.aMetros>;

test('los dos semáforos mandan en el mismo cruce, cada uno en su calle', () => {
  const mandan = semaforos.map((_, i) => tramos.filter(({ semaforo }) => semaforo === i));
  expect(mandan.map((suyos) => suyos.map(({ nombre }) => nombre))).toEqual([
    ['Calle 3'],
    ['Carrera 3'],
  ]);
  const cruces = new Set(mandan.flat().map(({ hasta }) => hasta));
  expect(cruces.size).toBe(1);
  for (const cruce of cruces) expect(nodos[cruce]?.cruce).toBe(true);
});

test('nunca hay dos calles en verde o en ámbar a la vez', () => {
  for (let reloj = 0; reloj < (semaforos[0]?.ciclo ?? 0); reloj += 0.1) {
    const abiertos = semaforos.filter(
      ({ verde, ambar }) => reloj >= verde.desde && reloj < verde.desde + verde.dura + ambar,
    );
    expect(abiertos.length).toBeLessThan(2);
  }
});

test('los postes quedan en el andén: ni en la calzada ni contra un muro', () => {
  expect(objetosDeSemaforo).toHaveLength(2);
  const calles = popayan.vias.filter(({ transito }) => transito);
  for (const { en } of objetosDeSemaforo) {
    const pie = proyeccion.aMetros(en);
    const alBorde = calles.map(({ trazado, ancho }) => {
      const puntos = trazado.map(proyeccion.aMetros);
      const lejos = puntos.slice(1).map((b, i) => aLaLinea(pie, puntos[i] ?? b, b));
      return Math.min(...lejos) - ancho / 2;
    });
    expect(Math.min(...alBorde)).toBeGreaterThan(0.3);
    expect(Math.min(...alBorde)).toBeLessThan(1);
    for (const { id, contorno } of popayan.edificios) {
      const puntos = contorno.map(proyeccion.aMetros);
      const lados = puntos.map((b, i) => [puntos.at(i - 1) ?? b, b] as const);
      const cruces = lados.filter(
        ([a, b]) =>
          a.z > pie.z !== b.z > pie.z && pie.x < ((b.x - a.x) * (pie.z - a.z)) / (b.z - a.z) + a.x,
      );
      expect(cruces.length % 2, id).toBe(0);
      expect(Math.min(...lados.map(([a, b]) => aLaLinea(pie, a, b))), id).toBeGreaterThan(0.4);
    }
  }
});

/** Metros de un punto a un pedazo de línea. */
function aLaLinea(punto: Punto, a: Punto, b: Punto): number {
  const [dx, dz] = [b.x - a.x, b.z - a.z];
  const parte = ((punto.x - a.x) * dx + (punto.z - a.z) * dz) / (dx * dx + dz * dz || 1);
  const t = Math.min(Math.max(parte, 0), 1);
  return Math.hypot(punto.x - a.x - dx * t, punto.z - a.z - dz * t);
}
