import { describe, expect, test } from 'vitest';
import {
  type Andar,
  andarMoto,
  type EstadoDeMoto,
  explosionesPorSegundo,
  MOTOS,
  mezclarMoto,
  sonarMoto,
} from './motos.ts';
import { MUESTRAS, type Onda } from './ondas.ts';

const { moto, automatica } = MOTOS;
const LATIDO = 0.1;

/** Cómo va el motor en cada latido, con esa rapidez a cada segundo. */
function andar(cual: typeof moto, rapidez: (segundos: number) => number, dura: number): Andar[] {
  let va: Andar | undefined;
  return Array.from({ length: Math.round(dura / LATIDO) }, (_, i) => {
    va = andarMoto(cual, va, rapidez(i * LATIDO), LATIDO);
    return va;
  });
}

test('Un cilindro de cuatro tiempos explota cada dos vueltas', () => {
  expect(explosionesPorSegundo(6000)).toBe(50);
});

describe('La onda', () => {
  /** Qué tanta fuerza lleva a esos Hz. */
  const fuerzaEn = (onda: Onda, hz: number) => {
    const giro = (2 * Math.PI * Math.round((hz * onda.length) / MUESTRAS)) / onda.length;
    let [seno, coseno] = [0, 0];
    onda.forEach((valor, i) => {
      seno += valor * Math.sin(giro * i);
      coseno += valor * Math.cos(giro * i);
    });
    return Math.hypot(seno, coseno);
  };

  test.each(['gas', 'suelta'] as const)('%s suena en los múltiplos de la explosión', (estado) => {
    const onda = sonarMoto(moto, 'moto', estado);
    const cada = explosionesPorSegundo(estado === 'gas' ? 4200 : 3400);
    for (const vez of [2, 3, 4, 6]) {
      expect(fuerzaEn(onda, vez * cada)).toBeGreaterThan(fuerzaEn(onda, (vez + 0.5) * cada) * 4);
    }
  });

  test.each<EstadoDeMoto>(['ralenti', 'gas', 'suelta'])('%s no satura', (estado) => {
    for (const [cual, una] of Object.entries(MOTOS)) {
      const onda = sonarMoto(una, cual, estado);
      expect(onda.every((valor) => Math.abs(valor) <= 1)).toBe(true);
    }
  });
});

describe('Al andar', () => {
  test('Quieta va a las vueltas de la ficha y solo suena el ralentí', () => {
    const va = andar(moto, () => 0, 2).at(-1);
    expect(va?.vueltas).toBe(1450);
    const suenan = va && mezclarMoto(moto, va).filter(({ fuerza }) => fuerza > 0);
    expect(suenan?.map(({ estado }) => estado)).toEqual(['ralenti']);
  });

  test('Al acelerar sube de cambio, y ahí las vueltas caen y se suelta el gas', () => {
    const van = andar(moto, (t) => Math.min(t * 3.6, 9), 4);
    const pasa = van.findIndex(({ cambio }) => cambio === 1);
    const [antes, despues] = [van[pasa - 1], van[pasa + 3]];
    expect(van.at(-1)?.cambio).toBe(2);
    expect(despues?.vueltas).toBeLessThan((antes?.vueltas ?? 0) * 0.85);
    expect(van[pasa + 1]?.gas).toBeLessThan((antes?.gas ?? 0) * 0.6);
  });

  test('Al frenar suena con el acelerador suelto', () => {
    const va = andar(moto, (t) => (t < 2 ? 9 : 9 - (t - 2) * 3), 3).at(-1);
    const fuerza = Object.fromEntries(
      (va ? mezclarMoto(moto, va) : []).map((uno) => [uno.estado, uno.fuerza]),
    );
    expect(fuerza['suelta']).toBeGreaterThan(fuerza['gas'] ?? 1);
  });

  test('La automática no tiene cambios: acelera sin que caigan las vueltas', () => {
    const van = andar(automatica, (t) => t * 3.6, 2.5).map(({ vueltas }) => vueltas);
    expect(van.every((vueltas, i) => i === 0 || vueltas >= (van[i - 1] ?? 0) - 1)).toBe(true);
  });
});
