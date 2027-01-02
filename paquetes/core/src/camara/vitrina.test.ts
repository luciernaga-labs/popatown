import { describe, expect, test } from 'vitest';
import { crearChoques } from '../choques/choques.ts';
import { crearVitrina, type Libre } from './vitrina.ts';

const quien = { x: 5, z: 5 };
const normal = { x: 5.5, z: 8, y: 1.55, rumbo: 0, inclinacion: 0 };
const libre = crearChoques({ muros: [], postes: [] });
const PANTALLAS: readonly (readonly [string, Libre, number, number])[] = [
  ['parado', { x: 0, y: 0.1, ancho: 1, alto: 0.42 }, 75, 390 / 844],
  ['acostado', { x: 0.38, y: 0.1, ancho: 0.62, alto: 0.9 }, 62, 844 / 390],
];

describe('mostrar a quien juega de frente', () => {
  test.each(PANTALLAS)(
    'con el celular %s cabe entero en la parte libre',
    (_, parte, campo, aspecto) => {
      const vitrina = crearVitrina(libre, () => 0);
      vitrina.abrir(quien, parte, Math.PI);
      vitrina.avanzar(Number.POSITIVE_INFINITY);
      const { x, y, z, corre, inclinacion } = vitrina.mirar(quien, 0, normal, campo, aspecto);
      expect(inclinacion).toBe(0);
      const metros = Math.hypot(x - quien.x, z - quien.z);
      const abarca = Math.tan((campo * Math.PI) / 360) * 2 * metros;
      const aLaAltura = (alto: number) => 0.5 + corre.y - (alto - y) / abarca;
      expect(aLaAltura(1.75)).toBeGreaterThan(parte.y);
      expect(aLaAltura(0)).toBeLessThan(parte.y + parte.alto);
      for (const lado of [-0.35, 0.35]) {
        const en = 0.5 + corre.x + lado / (abarca * aspecto);
        expect(en).toBeGreaterThan(parte.x);
        expect(en).toBeLessThan(parte.x + parte.ancho);
      }
    },
  );

  test('escoge un lado despejado y no atraviesa el muro', () => {
    const muro = [
      { x: -40, z: 6 },
      { x: 40, z: 6 },
    ] as const;
    const vitrina = crearVitrina(crearChoques({ muros: [muro], postes: [] }), () => 0);
    vitrina.abrir(quien, { x: 0, y: 0, ancho: 1, alto: 0.5 }, Math.PI);
    vitrina.avanzar(Number.POSITIVE_INFINITY);
    const { x, z } = vitrina.mirar(quien, 0, normal, 75, 0.46);
    expect(z).toBeLessThan(5.8);
    expect(Math.hypot(x - quien.x, z - quien.z)).toBeGreaterThan(2);
  });

  test('va y vuelve sin brincos, y al cerrar queda la vista de siempre', () => {
    const vitrina = crearVitrina(libre, () => 0);
    const mirar = () => vitrina.mirar(quien, 0, normal, 75, 0.46);
    vitrina.abrir(quien, { x: 0, y: 0, ancho: 1, alto: 0.5 }, 1);
    let antes = mirar();
    expect(antes).toMatchObject({ ...normal, corre: { x: 0, y: 0 } });
    for (let i = 0; i < 120; i++) {
      if (i === 60) vitrina.cerrar();
      vitrina.avanzar(1 / 60);
      const ahora = mirar();
      expect(Math.hypot(ahora.x - antes.x, ahora.z - antes.z)).toBeLessThan(0.35);
      antes = ahora;
    }
    expect(vitrina.cara).toBeUndefined();
  });
});
