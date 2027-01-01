import {
  duracionDelDia,
  fuerzaDelSol,
  mezclarAmbientes,
  pasarHora,
  ubicarSol,
} from '@popatown/core';
import { describe, expect, test } from 'vitest';
import { luz } from './luz.ts';
import { ORIGEN } from './origen.ts';

const canales = (color: number) => [color >> 16, (color >> 8) & 255, color & 255];

describe('el día en Popayán', () => {
  test('dura 18 minutos y se entra con los colores aprobados', () => {
    expect(duracionDelDia(luz.ritmo)).toBe(18 * 60);
    expect(luz.ambientes.some(({ hora }) => hora === luz.entrada)).toBe(true);
  });

  test('quien entra a las 9:00 ve la puesta del sol antes de diez minutos', () => {
    let hora = luz.entrada;
    for (let segundo = 0; segundo < 600; segundo++) hora = pasarHora(hora, 1, luz.ritmo);
    expect(ubicarSol(ORIGEN, luz, hora).altura).toBeLessThan(-6);
    expect(hora).toBeLessThan(21);
  });

  test('la luz no salta en todo el día', () => {
    const luces = (hora: number) => {
      const { sol, relleno, rebote, cielo, exposicion } = mezclarAmbientes(luz, hora);
      return {
        fuerzas: [
          sol.intensidad * fuerzaDelSol(ubicarSol(ORIGEN, luz, hora).altura),
          relleno.intensidad,
          rebote?.intensidad ?? 0,
          exposicion,
        ],
        tonos: [cielo.alto, cielo.medio, cielo.horizonte].flatMap(canales),
      };
    };
    // Un cuadro a 30 por segundo.
    let antes = luces(0);
    for (let hora = pasarHora(0, 1 / 30, luz.ritmo); hora > 0.01; ) {
      const ahora = luces(hora);
      const cambio = (a: readonly number[], b: readonly number[]) =>
        Math.max(...a.map((valor, i) => Math.abs(valor - (b[i] ?? 0))));
      expect(cambio(ahora.fuerzas, antes.fuerzas)).toBeLessThan(0.01);
      expect(cambio(ahora.tonos, antes.tonos)).toBeLessThanOrEqual(1);
      antes = ahora;
      hora = pasarHora(hora, 1 / 30, luz.ritmo);
    }
  });

  test('a las 18:10 y a las 18:35 el cielo es azul y no morado', () => {
    for (const hora of [18 + 10 / 60, 18 + 35 / 60]) {
      const [rojo = 0, verde = 0, azul = 0] = canales(mezclarAmbientes(luz, hora).cielo.medio);
      expect(verde).toBeGreaterThan(rojo);
      expect(azul).toBeGreaterThan(verde);
    }
  });

  test('de noche queda luz para caminar', () => {
    const { relleno, rebote, sol } = mezclarAmbientes(luz, 0);
    expect(sol.intensidad).toBe(0);
    expect(relleno.intensidad + (rebote?.intensidad ?? 0)).toBeGreaterThan(1.5);
  });
});
