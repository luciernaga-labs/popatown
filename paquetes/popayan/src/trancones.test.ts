import {
  avanzarTrafico,
  crearCirculacion,
  crearProyeccion,
  crearRed,
  dondeVa,
  type Pose,
} from '@popatown/core';
import { expect, test } from 'vitest';
import { popayan } from './index.ts';

// Va aparte de `transito.test.ts` porque cada archivo corre en su propio hilo, y esta es la prueba más lenta.

const red = crearRed(popayan, crearProyeccion(popayan.origen));
const { vehiculos = {}, trafico = { densidad: 0, semilla: 0 } } = popayan;

test.each([1, 2, 3])(
  'diez minutos sin trancones y sin carros encimados (semilla %i)',
  (semilla) => {
    const problemas = new Set<string>();
    let actual = crearCirculacion(red, vehiculos, { ...trafico, semilla });
    expect(actual.carros.length).toBeGreaterThan(100);
    for (let paso = 0; paso < 10 * 60 * 30; paso++) {
      actual = avanzarTrafico(actual, red, vehiculos, [], 1 / 30);
      for (const { id, quieto } of actual.carros) if (quieto > 30) problemas.add(`${id}: trancado`);
      if (paso % 10 !== 0) continue;
      const enLaCalle = actual.carros
        .filter(({ espera }) => espera <= 0)
        .map((carro) => {
          const { largo = 0, ancho = 0 } = vehiculos[carro.vehiculo] ?? {};
          return { id: carro.id, largo, ancho, ...dondeVa(red, carro.ruta, carro.avance) };
        });
      for (const [i, uno] of enLaCalle.entries()) {
        for (const otro of enLaCalle.slice(i + 1)) {
          if (seTocan(uno, otro)) problemas.add(`${uno.id} y ${otro.id}: encimados`);
        }
      }
    }
    expect([...problemas]).toEqual([]);
    expect(actual.carros.reduce((suma, { viaje }) => suma + viaje, 0)).toBeGreaterThan(300);
  },
);

interface Caja extends Pose {
  readonly largo: number;
  readonly ancho: number;
}

/** Si dos rectángulos girados se montan: no hay ningún eje que los separe. */
function seTocan(a: Caja, b: Caja): boolean {
  if (Math.hypot(a.x - b.x, a.z - b.z) > (a.largo + b.largo) / 2 + 1) return false;
  return [a.rumbo, a.rumbo + Math.PI / 2, b.rumbo, b.rumbo + Math.PI / 2].every((rumbo) => {
    const alcance = (caja: Caja) =>
      (caja.largo * Math.abs(Math.cos(caja.rumbo - rumbo)) +
        caja.ancho * Math.abs(Math.sin(caja.rumbo - rumbo))) /
      2;
    const distancia = (a.x - b.x) * Math.sin(rumbo) - (a.z - b.z) * Math.cos(rumbo);
    return Math.abs(distancia) <= alcance(a) + alcance(b);
  });
}
