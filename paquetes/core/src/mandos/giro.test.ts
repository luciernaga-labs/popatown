import { describe, expect, test } from 'vitest';
import { crearGirador, type Giro } from './giro.ts';

const DERECHA: Giro = { x: 1, y: 0 };
const NADA: Giro = { x: 0, y: 0 };

/** Grados que gira al oprimir por ese tiempo, y los segundos que tarda en frenar. */
function oprimir(pide: Giro, segundos: number, porSegundo: number) {
  const girador = crearGirador();
  const total = { x: 0, y: 0 };
  const pasar = (orden: Giro) => {
    const { x, y } = girador.avanzar(orden, 1 / porSegundo);
    total.x += (x * 180) / Math.PI;
    total.y += (y * 180) / Math.PI;
  };
  for (let i = 0; i < Math.round(segundos * porSegundo); i++) pasar(pide);
  let frenando = 0;
  while (!girador.quieto()) {
    pasar(NADA);
    frenando++;
  }
  return { ...total, frenado: frenando / porSegundo };
}

describe('girar con teclas', () => {
  test.each([0.1, 0.5, 2])('oprimir %d segundos gira lo mismo a 30, 60 y 120', (segundos) => {
    const [a, b, c] = [30, 60, 120].map((veces) => oprimir({ x: 1, y: 1 }, segundos, veces));
    for (const otro of [b, c]) {
      expect(otro?.x).toBeCloseTo(a?.x ?? 0, 6);
      expect(otro?.y).toBeCloseTo(a?.y ?? 0, 6);
    }
  });

  test('mientras se oprime sigue girando, a 110 grados por segundo de lado y 60 de alto', () => {
    const pide = { x: 1, y: -1 };
    const [uno, dos] = [oprimir(pide, 1, 60), oprimir(pide, 2, 60)];
    expect(dos.x - uno.x).toBeCloseTo(110, 0);
    expect(dos.y - uno.y).toBeCloseTo(-60, 0);
  });

  test('un toque corto corrige unos pocos grados', () => {
    const { x } = oprimir(DERECHA, 0.08, 100);
    expect(x).toBeGreaterThan(2);
    expect(x).toBeLessThan(6);
  });

  test('al soltar frena pronto y queda quieto', () => {
    expect(oprimir(DERECHA, 1, 60).frenado).toBeLessThan(0.25);
  });

  test('parar no deja nada pendiente', () => {
    const girador = crearGirador();
    girador.avanzar(DERECHA, 1);
    girador.parar();
    expect(girador.quieto()).toBe(true);
    expect(girador.avanzar(NADA, 1)).toEqual({ x: 0, y: 0 });
  });
});
