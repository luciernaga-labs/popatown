import { describe, expect, test } from 'vitest';
import { crearDedos, RADIO_PALANCA } from './dedos.ts';

const ANCHO = 400;
const EN = { x: 100, y: 600 };
/** Un pulgar apoyado a la izquierda y corrido esa parte del radio hacia arriba. */
const empujar = (...partes: number[]) => {
  const dedos = crearDedos();
  dedos.apoyar(1, EN, ANCHO);
  for (const parte of partes) dedos.mover(1, { x: EN.x, y: EN.y - RADIO_PALANCA * parte });
  return dedos;
};

describe('palanca', () => {
  test('aparece donde se apoya el pulgar y se va al soltarlo', () => {
    const dedos = empujar();
    expect(dedos.palanca()).toEqual({ centro: EN, corrida: { x: 0, y: 0 } });
    dedos.soltar(1);
    expect(dedos.palanca()).toBeUndefined();
  });

  test('un pulgar que tiembla no camina', () => {
    expect(empujar(0.1).empuje()).toEqual({ adelante: 0, lado: 0, correr: false });
  });

  test('camina más rápido entre más se empuja, y corre en el borde', () => {
    const suave = empujar(0.3).empuje();
    expect(suave.adelante).toBeCloseTo(1 / 3);
    expect(empujar(0.7).empuje()).toMatchObject({ adelante: 1, correr: false });
    expect(empujar(1).empuje()).toMatchObject({ adelante: 1, correr: true });
  });

  test('en el borde no va y viene entre correr y caminar', () => {
    expect(empujar(1, 0.9).empuje().correr).toBe(true);
    expect(empujar(1, 0.75).empuje().correr).toBe(false);
    expect(empujar(1, 0.75, 0.9).empuje().correr).toBe(false);
  });

  test('en diagonal empuja lo mismo', () => {
    const dedos = crearDedos();
    dedos.apoyar(1, EN, ANCHO);
    dedos.mover(1, { x: EN.x + 30, y: EN.y + 30 });
    const { adelante, lado } = dedos.empuje();
    expect(Math.hypot(adelante, lado)).toBeCloseTo(1);
    expect(adelante).toBeCloseTo(-lado);
  });

  test('si el pulgar se pasa del borde, al devolverse responde de una', () => {
    const dedos = empujar(4);
    const { corrida } = dedos.palanca() ?? {};
    expect(corrida?.y).toBeCloseTo(-RADIO_PALANCA);
    dedos.mover(1, { x: EN.x, y: EN.y - RADIO_PALANCA * 2.5 });
    expect(dedos.empuje().adelante).toBeLessThan(0);
  });
});

describe('dos dedos', () => {
  test('uno camina y el otro mira, sin estorbarse', () => {
    const dedos = empujar(0.7);
    const antes = dedos.empuje();
    dedos.apoyar(2, { x: 300, y: 500 }, ANCHO);
    // Aunque crucen la pantalla, cada uno sigue en lo suyo.
    expect(dedos.mover(2, { x: 120, y: 490 })).toEqual({ x: -180, y: -10 });
    expect(dedos.empuje()).toEqual(antes);
    expect(dedos.mover(1, { x: 350, y: EN.y })).toBeUndefined();
    expect(dedos.empuje().lado).toBeCloseTo(1);
    dedos.soltar(1);
    expect(dedos.mover(2, { x: 121, y: 490 })).toEqual({ x: 1, y: 0 });
    expect(dedos.empuje().adelante).toBe(0);
  });

  test('soltar el de mirar no suelta la palanca', () => {
    const dedos = empujar(0.7);
    dedos.apoyar(2, { x: 300, y: 500 }, ANCHO);
    dedos.soltar(2);
    expect(dedos.empuje().adelante).toBe(1);
    expect(dedos.mover(2, { x: 310, y: 500 })).toBeUndefined();
  });

  test('un tercer dedo no cambia nada', () => {
    const dedos = empujar(0.7);
    dedos.apoyar(2, { x: 300, y: 500 }, ANCHO);
    dedos.apoyar(3, { x: 50, y: 500 }, ANCHO);
    expect(dedos.mover(3, { x: 90, y: 90 })).toBeUndefined();
    expect(dedos.empuje().adelante).toBe(1);
  });

  test('se pueden soltar todos, como al salir de la página', () => {
    const dedos = empujar(1);
    dedos.apoyar(2, { x: 300, y: 500 }, ANCHO);
    dedos.soltarTodos();
    expect(dedos.palanca()).toBeUndefined();
    expect(dedos.mover(2, { x: 310, y: 500 })).toBeUndefined();
    dedos.apoyar(3, EN, ANCHO);
    expect(dedos.empuje().correr).toBe(false);
  });
});
