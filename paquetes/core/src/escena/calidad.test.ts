import { describe, expect, test } from 'vitest';
import { ajustarResolucion, RESOLUCION_INICIAL, type Resolucion } from './calidad.ts';

const correr = (desde: Resolucion, cuadrosPorSegundo: number, segundos: number, minima = 0.5) => {
  let resolucion = desde;
  for (let i = 0; i < cuadrosPorSegundo * segundos; i++) {
    resolucion = ajustarResolucion(resolucion, 1 / cuadrosPorSegundo, minima);
  }
  return resolucion;
};

describe('resolución adaptable', () => {
  test('a 60 cuadros se queda completa', () => {
    expect(correr(RESOLUCION_INICIAL, 60, 30).escala).toBe(1);
  });

  test('baja un paso tras segundo y medio de lentitud, no antes', () => {
    expect(correr(RESOLUCION_INICIAL, 20, 1.3).escala).toBe(1);
    expect(correr(RESOLUCION_INICIAL, 20, 1.6).escala).toBeCloseTo(0.85);
  });

  test('nunca baja del mínimo', () => {
    expect(correr(RESOLUCION_INICIAL, 10, 60, 0.6).escala).toBe(0.6);
  });

  test('un tirón suelto no la cambia', () => {
    const tiron = ajustarResolucion(correr(RESOLUCION_INICIAL, 60, 1), 3, 0.5);
    expect(correr(tiron, 60, 3).escala).toBe(1);
  });

  test('sube cuando sobra tiempo', () => {
    const baja = correr(RESOLUCION_INICIAL, 20, 1.6);
    expect(correr(baja, 60, 3).escala).toBeCloseTo(0.85);
    expect(correr(baja, 60, 5).escala).toBe(1);
  });

  test('si la subida no aguanta, espera el doble', () => {
    const baja = correr(RESOLUCION_INICIAL, 20, 1.6);
    const fallida = correr(correr(baja, 60, 5), 20, 2);
    expect(fallida.escala).toBeCloseTo(0.85);
    expect(correr(fallida, 60, 7).escala).toBeCloseTo(0.85);
    expect(correr(fallida, 60, 9).escala).toBe(1);
  });

  test('una subida que aguantó no cuenta como fallida después', () => {
    const firme = correr(correr(RESOLUCION_INICIAL, 20, 1.6), 60, 15);
    expect(correr(correr(firme, 20, 2), 60, 5).escala).toBe(1);
  });

  test('entre 28 y 50 cuadros no se mueve', () => {
    const baja = correr(RESOLUCION_INICIAL, 20, 1.6);
    expect(correr(baja, 40, 30).escala).toBeCloseTo(0.85);
  });
});
