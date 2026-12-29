import { afterEach, describe, expect, test, vi } from 'vitest';
import {
  ajustarResolucion,
  crearDensidad,
  elegirCalidad,
  RESOLUCION_INICIAL,
  type Resolucion,
} from './calidad.ts';

const correr = (
  desde: Resolucion,
  cuadrosPorSegundo: number,
  segundos: number,
  minima = 0.5,
  objetivo = 60,
) => {
  let resolucion = desde;
  for (let i = 0; i < cuadrosPorSegundo * segundos; i++) {
    resolucion = ajustarResolucion(resolucion, 1 / cuadrosPorSegundo, minima, objetivo);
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
    const tiron = ajustarResolucion(correr(RESOLUCION_INICIAL, 60, 1), 3, 0.5, 60);
    expect(correr(tiron, 60, 3).escala).toBe(1);
  });

  test('un cuadro largo cada tres segundos no le impide subir', () => {
    let resolucion = correr(RESOLUCION_INICIAL, 20, 1.6);
    for (let i = 0; i < 60 * 9; i++) {
      resolucion = ajustarResolucion(resolucion, i % 180 === 179 ? 0.08 : 1 / 60, 0.5, 60);
    }
    expect(resolucion.escala).toBe(1);
  });

  test('sube cuando sobra tiempo', () => {
    const baja = correr(RESOLUCION_INICIAL, 20, 1.6);
    expect(correr(baja, 60, 3).escala).toBeCloseTo(0.85);
    expect(correr(baja, 60, 5).escala).toBe(1);
  });

  test('si la subida no aguanta, espera el doble', () => {
    const baja = correr(RESOLUCION_INICIAL, 20, 1.6);
    const fallida = correr(correr(baja, 60, 5), 20, 2.5);
    expect(fallida.escala).toBeCloseTo(0.85);
    expect(correr(fallida, 60, 7).escala).toBeCloseTo(0.85);
    expect(correr(fallida, 60, 9).escala).toBe(1);
  });

  test('una subida que aguantó no cuenta como fallida después', () => {
    const firme = correr(correr(RESOLUCION_INICIAL, 20, 1.6), 60, 15);
    expect(correr(correr(firme, 20, 2.5), 60, 5).escala).toBe(1);
  });

  test('entre 28 y 48 cuadros no se mueve', () => {
    const baja = correr(RESOLUCION_INICIAL, 20, 1.6);
    expect(correr(baja, 40, 30).escala).toBeCloseTo(0.85);
  });

  test('con tope de 30 también vuelve a subir', () => {
    const baja = correr(RESOLUCION_INICIAL, 20, 1.6);
    expect(correr(baja, 30, 3, 0.5, 30).escala).toBeCloseTo(0.85);
    expect(correr(baja, 30, 5, 0.5, 30).escala).toBe(1);
    // Sin tope, ir a 30 no demuestra que sobre tiempo.
    expect(correr(baja, 30, 30).escala).toBeCloseTo(0.85);
  });

  test('con tope de 30, un cuadro perdido no le impide subir', () => {
    let resolucion = correr(RESOLUCION_INICIAL, 20, 1.6);
    for (let i = 0; i < 180; i++) {
      resolucion = ajustarResolucion(resolucion, i % 45 === 44 ? 0.05 : 1 / 30, 0.5, 30);
    }
    expect(resolucion.escala).toBe(1);
  });

  test('con tope de 30, si la subida no aguanta prueba cada vez menos', () => {
    // Un equipo que solo llega a 30 con la imagen reducida.
    let resolucion = RESOLUCION_INICIAL;
    let subidas = 0;
    let enBaja = 0;
    for (let t = 0; t < 300; ) {
      const duracion = resolucion.escala > 0.9 ? 0.05 : 1 / 30;
      const nueva = ajustarResolucion(resolucion, duracion, 0.5, 30);
      if (nueva.escala > resolucion.escala) subidas++;
      if (duracion < 0.05) enBaja += duracion;
      resolucion = nueva;
      t += duracion;
    }
    expect(subidas).toBeLessThanOrEqual(7);
    expect(enBaja / 300).toBeGreaterThan(0.9);
  });
});

afterEach(() => vi.unstubAllGlobals());

test('mirar las hojas sin moverse no baja la nitidez, aunque la pantalla no dé 30 exactos', () => {
  vi.stubGlobal('devicePixelRatio', 2);
  const { densidad, cuadrosAlViento: objetivo } = elegirCalidad(true);
  const cambios: number[] = [];
  const nitidez = crearDensidad(densidad, (valor) => cambios.push(valor));
  for (let i = 0; i < 600; i++) nitidez.medir({ pasaron: 0.038, objetivo });
  expect(cambios).toEqual([]);
});
