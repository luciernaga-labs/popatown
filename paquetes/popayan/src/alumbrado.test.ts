import {
  apoyarCasas,
  crearProyeccion,
  crearRelieve,
  crearVentanas,
  encendido,
  nivelEn,
  reunirFocos,
} from '@popatown/core';
import { describe, expect, test } from 'vitest';
import { alumbrado } from './alumbrado.ts';
import { popayan } from './index.ts';
import { HUMILLADERO, medirEje } from './suelo/humilladero.ts';

const proyeccion = crearProyeccion(popayan.origen);
const relieve = crearRelieve(popayan, proyeccion);
const apoyos = apoyarCasas(popayan, proyeccion, relieve.terrenoEn);
const focos = reunirFocos(popayan, relieve, proyeccion, apoyos);

describe('la noche', () => {
  test('se prenden todos los faroles de la ciudad, los de pared y los que van en su poste', () => {
    const conLampara = focos.filter(({ lampara }) => lampara);
    const de = (inicio: string) => conLampara.filter(({ id }) => id.startsWith(inicio));
    expect(de('farol-parque')).toHaveLength(24);
    expect(de('farola-calle')).toHaveLength(16);
    expect(de('vidrio-del-humilladero')).toHaveLength(8);
    expect(de('farola-de-la-avenida')).toHaveLength(12);
    const dePared = conLampara.filter(({ id }) =>
      /-(norte|sur|oriente|occidente)(-\d+)+$/.test(id),
    );
    // Si cambia, alguien puso o quitó un farol, o `conFocos` dejó de reconocer su vidrio.
    expect(dePared).toHaveLength(486);
  });

  test.each([
    ['calle 4', 171, 1, 262, 30],
    ['calle 5', 228, 123, 327, 154],
    ['carrera 9', -188, -229, -260, -35],
  ])('ninguna mitad de la %s queda sin un farol que alumbre', (_, x0, z0, x1, z1) => {
    for (const parte of [0.25, 0.75]) {
      const [x, z] = [x0 + (x1 - x0) * parte, z0 + (z1 - z0) * parte];
      const media = Math.hypot(x1 - x0, z1 - z0) / 4;
      const cerca = focos.filter(
        ({ en, fuerza }) => fuerza > 0 && Math.hypot(en.x - x, en.z - z) < media + 5,
      );
      expect(cerca.length).toBeGreaterThan(1);
    }
  });

  test('la cabeza de cada farola queda sobre la calzada', () => {
    for (const { id, en } of focos.filter((foco) => foco.id.startsWith('farola-calle'))) {
      expect(nivelEn(relieve.partes, en), id).toBeLessThan(0);
    }
  });

  test('los faroles del Humilladero se prenden arriba del puente y no debajo', () => {
    const { en, enZ } = medirEje(HUMILLADERO);
    for (const { id, en: sitio, lampara } of focos) {
      if (!id.startsWith('vidrio-del-humilladero')) continue;
      const sobreElPiso = (lampara?.y ?? 0) - en(enZ(sitio.z)).altura;
      expect(sobreElPiso, id).toBeGreaterThan(2.4);
      expect(sobreElPiso, id).toBeLessThan(3.4);
    }
  });

  test('los faroles de pared son amarillos y a las 18:08 ya están todos', () => {
    const { horario, color = 0 } = alumbrado.grupos['parque'] ?? {};
    const dePared = focos.filter(
      ({ id, grupo }) => grupo === 'parque' && /-(norte|sur|oriente|occidente)(-\d+)+$/.test(id),
    );
    expect(dePared.length).toBeGreaterThan(450);
    for (const { id, turno } of dePared) {
      expect(horario && encendido(horario, turno, 18 + 8 / 60), id).toBe(1);
    }
    expect(color >> 16).toBeGreaterThan((color & 255) * 2);
  });

  test('los faroles no prenden todos al tiempo', () => {
    const { horario } = alumbrado.grupos['parque'] ?? {};
    if (!horario) throw new Error('Falta el grupo del parque.');
    const prendidos = [17.7, 17.8, 17.95, 18.1].map(
      (hora) =>
        focos.filter(
          ({ grupo, turno }) => grupo === 'parque' && encendido(horario, turno, hora) > 0,
        ).length,
    );
    expect(prendidos[0]).toBe(0);
    expect(new Set(prendidos).size).toBe(4);
  });

  test('prende una parte de las ventanas y ninguna es una puerta', () => {
    // En lo plano, porque la altura se mide desde el piso de cada casa.
    const enLoPlano = () => ({ base: 0, pie: 0 });
    const { malla, turnos } = crearVentanas(popayan, proyeccion, enLoPlano);
    expect(turnos.length).toBeGreaterThan(15);
    expect(turnos.length).toBeLessThan(180);
    const alturas = malla.posiciones.filter((_, i) => i % 3 === 1);
    expect(Math.min(...alturas)).toBeGreaterThan(0.45);
    expect(malla.posiciones.length / 9).toBeLessThan(2500);
  });
});
