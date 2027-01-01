import { aFecha, crearCalendario, crearRelevo, quienesEn } from '@popatown/core';
import { describe, expect, test } from 'vitest';
import { popayan } from './index.ts';

const { afluencia, festivos, gente } = popayan;
if (!afluencia || !gente) throw new Error('Popayán se quedó sin gente');
const calendario = crearCalendario(festivos);
const MIERCOLES = aFecha(2027, 2, 10);
const DOMINGO = aFecha(2027, 2, 14);
/** El lunes de San José. */
const FESTIVO = aFecha(2027, 3, 22);

/** Qué parte de la gente es de esos, entre los que caminan en pareja o entre los sentados. */
const parteDe = (cuales: readonly string[], fecha: number, hora: number, sentados = false) => {
  const quienes = quienesEn(afluencia, calendario, fecha, hora);
  if (!quienes) throw new Error('Falta la mezcla');
  const sitio = { tipo: 'sitio' as const, x: 0, z: 0, nivel: 0, rumbo: 0 };
  const ruta = {
    tipo: 'ruta' as const,
    desde: { x: 0, z: 0 },
    hasta: { x: 9, z: 0 },
    largo: 9,
    nivel: 0,
  };
  const personas = Array.from({ length: 1000 }, (_, i) => {
    const suyo = { id: `uno-${i}`, personaje: 'mujer-jean' };
    return sentados
      ? { ...suyo, recorrido: sitio }
      : { ...suyo, recorrido: ruta, velocidad: 1, fase: 0, grupo: `par-${i >> 1}` };
  });
  const salen = crearRelevo(gente, quienes).agregar(personas);
  return salen.filter(({ personaje }) => cuales.includes(personaje)).length / salen.length;
};
const COLEGIO = ['colegial', 'colegiala'];
const MORRAL = [...COLEGIO, 'estudiante'];
const OFICINA = ['oficinista', 'mujer-oficinista'];
const MAYORES = ['mayor', 'mayor-sombrero', 'mujer-mayor'];
const NINOS = ['nino', 'nina'];

describe('quién se ve a cada hora', () => {
  test('entre semana: estudiantes temprano y a la salida, y oficina al mediodía', () => {
    expect(parteDe(MORRAL, MIERCOLES, 7)).toBeGreaterThan(0.5);
    expect(parteDe(MORRAL, MIERCOLES, 17.5)).toBeGreaterThan(0.35);
    expect(parteDe(MORRAL, MIERCOLES, 10)).toBeLessThan(0.2);
    expect(parteDe(OFICINA, MIERCOLES, 12.5)).toBeGreaterThan(0.3);
    expect(parteDe(OFICINA, MIERCOLES, 10)).toBe(0);
  });

  test('a media mañana y en la tarde, los mayores están sobre todo en las bancas', () => {
    for (const hora of [10, 15]) {
      const enBancas = parteDe(MAYORES, MIERCOLES, hora, true);
      expect(enBancas).toBeGreaterThan(0.45);
      expect(enBancas).toBeGreaterThan(parteDe(MAYORES, MIERCOLES, hora) * 1.5);
    }
  });

  test('en domingo y festivo hay niños y nadie de uniforme; entre semana, al revés', () => {
    for (const fecha of [DOMINGO, FESTIVO]) {
      expect(parteDe(NINOS, fecha, 11)).toBeGreaterThan(0.15);
      expect(parteDe([...COLEGIO, ...OFICINA], fecha, 11)).toBe(0);
      expect(parteDe(NINOS, fecha, 11, true)).toBe(0);
    }
    expect(parteDe(NINOS, MIERCOLES, 11)).toBe(0);
  });

  test('al anochecer, sobre todo jóvenes', () => {
    for (const fecha of [MIERCOLES, DOMINGO]) {
      const jovenes = parteDe(['estudiante', 'bailarina', 'bailarin'], fecha, 20);
      expect(jovenes).toBeGreaterThan(0.45);
      expect(parteDe(MAYORES, fecha, 20)).toBeLessThan(0.1);
    }
  });
});
