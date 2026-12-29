import { crearProyeccion, revisarCiudad } from '@popatown/core';
import { expect, test } from 'vitest';
import { aplicarRecetas } from './aplicar-recetas.ts';
import { popayan } from './index.ts';
import { PISOS, trazado } from './suelo/parque-caldas.ts';

test('los datos de Popayán cumplen el contrato del core', () => {
  expect(revisarCiudad(popayan)).toEqual([]);
});

test('el centro no llega vacío', () => {
  expect(popayan.edificios.length).toBeGreaterThan(50);
  expect(popayan.vias.length).toBeGreaterThan(10);
});

test('el parque es verde y sus cuatro calles son de piedra', () => {
  expect(popayan.suelos?.some(({ superficie }) => superficie === 'pasto')).toBe(true);
  // Las cuatro líneas peatonales que rodean el jardín en OpenStreetMap.
  const costados = ['via-1490622776', 'via-1497655380', 'via-1497655382', 'via-1497655385'];
  for (const id of costados) {
    expect(popayan.vias.find((via) => via.id === id)?.superficie).toBe('piedra');
  }
});

test('por cada camino del parque cabe una persona', () => {
  const { aMetros } = crearProyeccion(popayan.origen);
  // Media persona a cada lado del eje.
  const HOLGURA = 0.6;
  // La isla central no cuenta: los senderos terminan a su pie, a menos distancia.
  const bordes = trazado
    .filter(({ nivel = 0 }) => nivel > 0 && nivel !== PISOS.isla.nivel)
    .flatMap(({ contorno, huecos = [] }) => [contorno, ...huecos])
    .flatMap((anillo) => {
      const puntos = anillo.map(aMetros);
      return puntos.map((a, i) => [a, puntos[(i + 1) % puntos.length] ?? a] as const);
    });
  const lejania = (x: number, z: number) =>
    Math.min(
      ...bordes.map(([a, b]) => {
        const [dx, dz] = [b.x - a.x, b.z - a.z];
        const avance = ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz || 1);
        const t = Math.max(0, Math.min(1, avance));
        return Math.hypot(a.x + dx * t - x, a.z + dz * t - z);
      }),
    );
  const senderos = popayan.vias.filter(
    ({ id, ancho, trazado: eje }) =>
      id.startsWith('parque-') || (ancho === 2.5 && eje.every((punto) => cerca(aMetros(punto)))),
  );
  expect(senderos).toHaveLength(10);
  for (const { id, trazado: eje } of senderos) {
    const puntos = eje.map(aMetros);
    for (const [i, a] of puntos.entries()) {
      const b = puntos[i + 1];
      if (!b) continue;
      const pasos = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.25);
      for (let k = 0; k <= pasos; k++) {
        const [x, z] = [a.x + ((b.x - a.x) * k) / pasos, a.z + ((b.z - a.z) * k) / pasos];
        expect(lejania(x, z), `${id} en ${x.toFixed(1)}, ${z.toFixed(1)}`).toBeGreaterThan(HOLGURA);
      }
    }
  }
});

const cerca = ({ x, z }: { x: number; z: number }) => Math.hypot(x, z) < 90;

test('avisa si una receta apunta a un edificio que no existe', () => {
  const receta = { fachada: { techo: 'teja', frentes: [] } } as const;
  expect(() => aplicarRecetas(popayan.edificios, { 'edificio-0': receta })).toThrow('edificio-0');
});
