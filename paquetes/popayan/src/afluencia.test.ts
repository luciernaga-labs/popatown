import {
  crearCalles,
  crearChoques,
  crearChoquesDeCarro,
  crearMundo,
  crearProyeccion,
  crearRelieve,
  type Dia,
  parquear,
  reunirEstorbos,
  turnarParqueados,
} from '@popatown/core';
import { describe, expect, test } from 'vitest';
import { popayan } from './index.ts';

const { afluencia, luz, trafico } = popayan;
const calles = crearCalles(popayan, crearProyeccion(popayan.origen));
if (!afluencia || !luz || !calles || !trafico) throw new Error('Popayán se quedó sin horarios');
const franjaDe = (dia: Dia, hora: number) => {
  const franja = afluencia.dias[dia].findLast(({ desde }) => desde <= hora);
  if (!franja) throw new Error(`${dia} no empieza a las 0`);
  return franja;
};

describe('cuánta gente y cuántos carros', () => {
  test('entre semana todos los días son iguales y al mediodía está lleno', () => {
    for (const dia of ['lunes', 'martes', 'jueves', 'viernes'] as const) {
      expect(afluencia.dias[dia]).toEqual(afluencia.dias.miercoles);
    }
    expect(franjaDe('lunes', 12)).toEqual({
      desde: 12,
      gente: 1,
      andenes: 1,
      vehiculos: 1,
      parqueados: 1,
    });
  });

  test('en la madrugada casi no hay nadie, ningún día', () => {
    for (const dia of Object.keys(afluencia.dias) as Dia[]) {
      expect(franjaDe(dia, 3).gente).toBeLessThan(0.05);
      expect(franjaDe(dia, 3).vehiculos).toBeLessThan(0.1);
    }
  });

  test('el sábado es normal hasta el mediodía y la tarde baja', () => {
    expect(franjaDe('sabado', 10)).toEqual(franjaDe('lunes', 10));
    expect(franjaDe('sabado', 15).gente).toBeLessThan(franjaDe('lunes', 15).gente);
    expect(franjaDe('sabado', 20)).toEqual(franjaDe('lunes', 20));
  });

  test('el domingo es cerca de la mitad, con más gente en el parque que en las calles', () => {
    const [domingo, lunes] = [franjaDe('domingo', 12), franjaDe('lunes', 12)];
    expect(domingo.gente / lunes.gente).toBeGreaterThan(0.4);
    expect(domingo.gente / lunes.gente).toBeLessThan(0.7);
    expect(domingo.andenes).toBeLessThan(domingo.gente);
    expect(domingo.vehiculos).toBeLessThan(lunes.vehiculos / 2);
  });
});

describe('los puestos', () => {
  test('en cada negocio atiende alguien: los clientes no se quedan solos', () => {
    const { puestos = [], bailes = [], ambulantes = [] } = popayan.gente ?? {};
    const conGente = new Set(puestos.flatMap(({ negocio }) => negocio ?? []));
    const atienden = new Set([
      ...puestos.flatMap(({ negocio, atiende }) => (negocio && atiende ? negocio : [])),
      ...[...bailes, ...ambulantes].flatMap(({ negocio }) => negocio ?? []),
    ]);
    expect(conGente.size).toBeGreaterThan(15);
    for (const negocio of conGente) expect(atienden, negocio).toContain(negocio);
  });

  test('a las 9 están todos los de la mañana y a las 3 no hay ninguno', () => {
    const abiertosA = (hora: number) =>
      Object.entries(popayan.negocios ?? {}).filter(
        ([, { abre, cierra }]) => hora >= abre && hora < cierra,
      );
    // Los chuzos y los dos ensayos son de la tarde.
    expect(abiertosA(9)).toHaveLength(Object.keys(popayan.negocios ?? {}).length - 3);
    expect(abiertosA(3)).toEqual([]);
  });
});

test('de madrugada hay muchos menos parqueados, pero siempre uno cerca de donde había', () => {
  const proyeccion = crearProyeccion(popayan.origen);
  const relieve = crearRelieve(popayan, proyeccion);
  const choques = crearChoquesDeCarro(
    relieve,
    crearChoques(reunirEstorbos(popayan, relieve, proyeccion)),
  );
  const inicio = parquear(calles, trafico, choques);
  const manejo = { choques, inicio, parqueo: turnarParqueados(inicio, trafico.semilla) };
  const a = (entrada: number) =>
    crearMundo({ ...popayan, luz: { ...luz, entrada } }, { calles, manejo });
  const [madrugada, mediodia] = [a(3), a(13)];
  expect(mediodia.parqueados).toHaveLength(inicio.length);
  expect(madrugada.parqueados.length).toBeLessThan(inicio.length * 0.6);
  for (const { x, z } of inicio) {
    const cerca = Math.min(
      ...madrugada.parqueados.map((otro) => Math.hypot(otro.x - x, otro.z - z)),
    );
    expect(cerca).toBeLessThan(60);
  }
  const andan = ({ circulacion }: typeof madrugada) =>
    circulacion?.carros.filter(({ espera }) => espera <= 0).length ?? 0;
  expect(andan(madrugada)).toBeLessThan(andan(mediodia) / 5);
  // Con la misma semilla, el mismo día y la misma hora, todo igual.
  expect(a(3)).toEqual(madrugada);
});
