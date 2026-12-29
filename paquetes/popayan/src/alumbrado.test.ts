import {
  crearProyeccion,
  crearVentanas,
  encendido,
  nivelEn,
  repartirSuelo,
  reunirFocos,
} from '@popatown/core';
import { describe, expect, test } from 'vitest';
import { alumbrado } from './alumbrado.ts';
import { popayan } from './index.ts';

const proyeccion = crearProyeccion(popayan.origen);
const suelo = repartirSuelo(popayan, proyeccion);
const focos = reunirFocos(popayan, suelo, proyeccion);

describe('la noche', () => {
  test('alumbran los 24 faroles del parque, las 16 farolas de calle y todos los de pared', () => {
    const conLampara = focos.filter(({ lampara }) => lampara);
    const de = (inicio: string) => conLampara.filter(({ id }) => id.startsWith(inicio));
    expect(de('farol-parque')).toHaveLength(24);
    expect(de('farola-calle')).toHaveLength(16);
    // Si cambia, alguien puso o quitó un farol, o `conFocos` dejó de reconocer su vidrio.
    expect(conLampara).toHaveLength(24 + 16 + 32);
  });

  test('la cabeza de cada farola queda sobre la calzada', () => {
    for (const { id, en } of focos.filter((foco) => foco.id.startsWith('farola-calle'))) {
      expect(nivelEn(suelo, en), id).toBeLessThan(0);
    }
  });

  test('ningún foco queda fuera del mapa de luz', () => {
    for (const { id, en } of focos) {
      expect(Math.max(Math.abs(en.x), Math.abs(en.z)), id).toBeLessThan(110);
    }
  });

  test('los faroles no prenden todos al tiempo', () => {
    const { horario } = alumbrado.grupos['faroles'] ?? {};
    if (!horario) throw new Error('Falta el grupo de los faroles.');
    const prendidos = [18, 18.1, 18.25, 18.4].map(
      (hora) =>
        focos.filter(
          ({ grupo, turno }) => grupo === 'faroles' && encendido(horario, turno, hora) > 0,
        ).length,
    );
    expect(prendidos[0]).toBe(0);
    expect(new Set(prendidos).size).toBe(4);
  });

  test('prende una parte de las ventanas y ninguna es una puerta', () => {
    const { malla, turnos } = crearVentanas(popayan, proyeccion);
    expect(turnos.length).toBeGreaterThan(15);
    expect(turnos.length).toBeLessThan(60);
    const alturas = malla.posiciones.filter((_, i) => i % 3 === 1);
    expect(Math.min(...alturas)).toBeGreaterThan(0.45);
    expect(malla.posiciones.length / 9).toBeLessThan(1500);
  });
});
