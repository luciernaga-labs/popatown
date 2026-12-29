import { describe, expect, test } from 'vitest';
import type { Ambiente } from '../ciudad/contrato.ts';
import { duracionDelDia, fuerzaDelSol, mezclarAmbientes, pasarHora, repartirSol } from './dia.ts';

const RITMO = [
  { desde: 6, segundosPorHora: 60 },
  { desde: 18, segundosPorHora: 20 },
];

const ambiente = (hora: number, gris: number, extra: Partial<Ambiente> = {}): Ambiente => {
  const color = gris * 0x010101;
  return {
    hora,
    sol: { color, intensidad: gris },
    relleno: { cielo: color, piso: color, intensidad: 1 },
    cielo: { alto: color, medio: color, horizonte: color },
    nubes: { borde: color, centro: color, cantidad: 0.5 },
    niebla: { color, densidad: 0 },
    exposicion: 1,
    ...extra,
  };
};

describe('paso del día', () => {
  test('de noche va más rápido y a medianoche vuelve a cero', () => {
    expect(pasarHora(9, 30, RITMO)).toBeCloseTo(9.5);
    expect(pasarHora(20, 10, RITMO)).toBeCloseTo(20.5);
    expect(pasarHora(23.75, 10, RITMO)).toBeCloseTo(0.25);
    expect(pasarHora(3, 20, RITMO)).toBeCloseTo(4);
  });

  test('suma lo que dura el día completo', () => {
    expect(duracionDelDia(RITMO)).toBe(12 * 60 + 12 * 20);
  });
});

describe('mezcla de ambientes', () => {
  const ambientes = [ambiente(6, 0), ambiente(18, 100)] as const;

  test('en su hora sale igual y entre dos sale la mitad', () => {
    expect(mezclarAmbientes({ ambientes }, 18)).toEqual(ambientes[1]);
    expect(mezclarAmbientes({ ambientes }, 12)).toEqual(ambiente(12, 50));
  });

  test('cruza la medianoche', () => {
    expect(mezclarAmbientes({ ambientes }, 0)).toEqual(ambiente(0, 50));
    expect(mezclarAmbientes({ ambientes }, 3).sol.intensidad).toBeCloseTo(25);
  });

  test('con un solo ambiente siempre se ve igual', () => {
    expect(mezclarAmbientes({ ambientes: [ambiente(9, 80)] }, 20)).toEqual(ambiente(20, 80));
  });

  test('un rebote que falta se apaga sin cambiar de lado', () => {
    const rebote = { color: 0xff0000, intensidad: 2, desde: [1, 1, 0] } as const;
    const con = [ambiente(6, 0, { rebote }), ambiente(18, 0)] as const;
    expect(mezclarAmbientes({ ambientes: con }, 12).rebote).toEqual({ ...rebote, intensidad: 1 });
  });
});

describe('reparto del sol', () => {
  test('las dos partes suman uno y cada puesto cambia solo cuando no alumbra', () => {
    let antes = repartirSol(0, 48);
    for (let i = 1; i <= 24_000; i++) {
      const ahora = repartirSol((i / 1000) % 24, 48);
      expect(ahora[0].parte + ahora[1].parte).toBeCloseTo(1, 9);
      for (const [puesto, parada] of ahora.entries()) {
        const previa = antes[puesto];
        if (!previa) throw new Error('Falta un puesto');
        expect(Math.abs(parada.parte - previa.parte)).toBeLessThan(0.003);
        if (parada.hora !== previa.hora) expect(parada.parte).toBeLessThan(0.003);
      }
      antes = ahora;
    }
  });

  test('se apaga poco a poco en el horizonte', () => {
    expect(fuerzaDelSol(-5)).toBe(0);
    expect(fuerzaDelSol(3)).toBeCloseTo(0.5);
    expect(fuerzaDelSol(40)).toBe(1);
  });
});
