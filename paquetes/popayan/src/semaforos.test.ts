import { crearRed, metrosALinea, metrosEntre, rodea } from '@popatown/core';
import { expect, test } from 'vitest';
import { popayan } from './index.ts';
import { proyeccion } from './pruebas/ciudad.ts';
import { objetosDeSemaforo, semaforos } from './semaforos.ts';

const { nodos, tramos } = crearRed(popayan, proyeccion);

test('cada semáforo manda en un cruce, y los dos de la calle 3 en el mismo', () => {
  const mandan = semaforos.map((_, i) => tramos.filter(({ semaforo }) => semaforo === i));
  expect(mandan.slice(0, 2).map((suyos) => suyos.map(({ nombre }) => nombre))).toEqual([
    ['Calle 3'],
    ['Carrera 3'],
  ]);
  for (const suyos of mandan) expect(suyos).toHaveLength(1);
  expect(new Set(mandan.slice(0, 2).map(([suyo]) => suyo?.hasta)).size).toBe(1);
  for (const { hasta } of mandan.flat()) expect(nodos[hasta]?.cruce).toBe(true);
});

/** Los de una misma esquina: sus paradas quedan a menos de media cuadra. */
const esquinas = semaforos.reduce<(typeof semaforos)[number][][]>((juntos, uno) => {
  const cerca = (otro: typeof uno) => {
    return metrosEntre(proyeccion.aMetros(uno.en), proyeccion.aMetros(otro.en)) < 50;
  };
  const suya = juntos.find((esquina) => esquina.some(cerca));
  if (suya) suya.push(uno);
  else juntos.push([uno]);
  return juntos;
}, []);

test('hay semáforo en la calle 3 con carrera 3 y, por la calle 1, en las carreras 9 y 11', () => {
  expect(esquinas.map(({ length }) => length)).toEqual([2, 4, 4]);
});

test('nunca hay dos calles en verde o en ámbar a la vez', () => {
  for (const esquina of esquinas) {
    for (let reloj = 0; reloj < (esquina[0]?.ciclo ?? 0); reloj += 0.1) {
      const abiertos = esquina.filter(
        ({ verde, ambar }) => reloj >= verde.desde && reloj < verde.desde + verde.dura + ambar,
      );
      expect(new Set(abiertos.map(({ verde }) => verde.desde)).size).toBeLessThan(2);
    }
  }
});

test('los postes quedan en el andén: ni en la calzada ni contra un muro', () => {
  expect(objetosDeSemaforo).toHaveLength(semaforos.length);
  const calles = popayan.vias.filter(({ transito }) => transito);
  for (const { en } of objetosDeSemaforo) {
    const pie = proyeccion.aMetros(en);
    const alBorde = calles.map(
      ({ trazado, ancho }) => metrosALinea(pie, trazado.map(proyeccion.aMetros)) - ancho / 2,
    );
    expect(Math.min(...alBorde)).toBeGreaterThan(0.3);
    expect(Math.min(...alBorde)).toBeLessThan(1);
    for (const { id, contorno } of popayan.edificios) {
      const borde = contorno.map(proyeccion.aMetros);
      expect(rodea(borde, pie), id).toBe(false);
      expect(metrosALinea(pie, [...borde, ...borde.slice(0, 1)]), id).toBeGreaterThan(0.4);
    }
  }
});
