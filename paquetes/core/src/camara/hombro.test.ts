import { describe, expect, test } from 'vitest';
import { crearChoques } from '../choques/choques.ts';
import type { Punto } from '../mapa/proyeccion.ts';
import { A_LA_ESPALDA, crearHombro, NO_CABE } from './hombro.ts';

const CUADRO = 1 / 60;
const plano = () => 0;
const muro = (x: number) =>
  [
    { x, z: -40 },
    { x, z: 40 },
  ] as const;
const conMuros = (...xs: number[]) => crearChoques({ muros: xs.map(muro), postes: [] });
const quien = { x: 0, z: 0 };
const mirando = (rumbo: number) => ({ rumbo, inclinacion: 0 });
const lejosDe = (a: Punto, b: Punto) => Math.hypot(a.x - b.x, a.z - b.z);

describe('la cámara sobre el hombro', () => {
  test('sin muros va detrás, a la derecha, desde el primer cuadro', () => {
    const hombro = crearHombro(conMuros(), plano);
    const en = hombro.mover(quien, mirando(0), CUADRO);
    expect(en.x).toBeCloseTo(0.5, 1);
    expect(lejosDe(en, quien)).toBeCloseTo(A_LA_ESPALDA);
    expect(hombro.tapa()).toBe(false);
  });

  test('en un andén angosto, pegado al muro y casi de frente a él, no se le va encima', () => {
    const choques = conMuros(0.36);
    for (const tuerce of [-0.15, 0, 0.15]) {
      const hombro = crearHombro(choques, plano);
      let en = hombro.mover(quien, mirando(tuerce), CUADRO);
      for (let i = 0; i < 300; i++) en = hombro.mover(quien, mirando(tuerce), CUADRO);
      expect(lejosDe(en, quien)).toBeGreaterThan(1.5);
      expect(en.x).toBeLessThan(0.36 - 0.2);
      expect(hombro.tapa()).toBe(false);
    }
  });

  test('entre dos muros, al dar la vuelta entera, se arrima sin brincar y sin pasarlos', () => {
    const hombro = crearHombro(conMuros(-0.8, 0.8), plano);
    let antes = hombro.mover(quien, mirando(0), CUADRO);
    for (let rumbo = 0; rumbo < Math.PI * 2; rumbo += 1.5 * CUADRO) {
      const en = hombro.mover(quien, mirando(rumbo), CUADRO);
      expect(Math.abs(en.x)).toBeLessThan(0.6);
      // Aquí los muros obligan a ir más rápido que en una esquina.
      expect(Math.hypot(lejosDe(en, antes), en.y - antes.y)).toBeLessThan(0.3);
      antes = en;
    }
  });

  test('de espaldas a un muro no hay campo: el cuerpo no se dibuja', () => {
    const hombro = crearHombro(conMuros(-0.4), plano);
    const en = hombro.mover(quien, mirando(Math.PI / 2), CUADRO);
    expect(lejosDe(en, quien)).toBeLessThan(NO_CABE);
    expect(hombro.tapa()).toBe(true);
  });

  test('nunca queda bajo el piso, aunque suba una loma detrás o mire hacia arriba', () => {
    const loma = ({ z }: Punto) => z * 0.6;
    const hombro = crearHombro(conMuros(), loma);
    for (let i = 0; i < 300; i++) {
      const en = hombro.mover(quien, { rumbo: 0, inclinacion: 1 }, CUADRO);
      expect(en.y).toBeGreaterThan(loma(en));
    }
  });
});
