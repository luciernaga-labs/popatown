import { expect, test } from 'vitest';
import { acostarse, haciaElLado } from '../transito/gesto.ts';
import { type Curva, SIN_CURVA, sentirCurva, sigueIgual } from './curva.ts';

const CUADRO = 1 / 60;

/** Un segundo y medio doblando parejo, con lo que pide la física para esa velocidad y ese timón. */
const doblar = (velocidad: number, timon: number, desde: Curva = SIN_CURVA) =>
  Array.from({ length: 90 }).reduce<Curva>(
    (curva) =>
      sentirCurva(
        curva,
        {
          giro: velocidad * Math.tan(timon) * CUADRO,
          acostada: acostarse(haciaElLado(velocidad, timon, 1.3)),
          rapidez: velocidad / 9,
        },
        CUADRO,
      ),
    desde,
  );

test('en recta y quieto el horizonte va derecho', () => {
  expect(doblar(9, 0)).toMatchObject({ atraso: 0, ladeo: 0 });
  expect(doblar(0, 0.4)).toEqual(SIN_CURVA);
});

test('se ladea hacia la curva, pocos grados, y a baja velocidad casi nada', () => {
  const grados = (curva: Curva) => (curva.ladeo * 180) / Math.PI;
  const derecha = doblar(9, 0.15);
  expect(grados(derecha)).toBeGreaterThan(1.5);
  expect(doblar(9, -0.15).ladeo).toBeCloseTo(-derecha.ladeo);
  expect(grados(doblar(14, 0.6))).toBeLessThan(4);
  expect(grados(doblar(1.5, 0.3))).toBeLessThan(0.5);
});

test('llega después que la moto, sin quedarse a un lado, y al salir todo vuelve a su sitio', () => {
  const curva = doblar(9, 0.15);
  expect(curva.atraso).toBeGreaterThan(0.05);
  expect(doblar(9, 0.6).atraso).toBeLessThanOrEqual(0.2);
  expect(curva.afan).toBeGreaterThan(0.7);
  let despues = curva;
  for (let i = 0; i < 6; i++) despues = doblar(0, 0, despues);
  expect(sigueIgual(despues, SIN_CURVA)).toBe(true);
});
