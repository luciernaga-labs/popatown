import { crearProyeccion, revisarCiudad } from '@popatown/core';
import { expect, test } from 'vitest';
import { aplicarRecetas, juntarRecetas } from './aplicar-recetas.ts';
import { arboles } from './arboles/parque-caldas.ts';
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

test('los 47 árboles nacen en tierra y ninguno estorba un camino', () => {
  const { aMetros } = crearProyeccion(popayan.origen);
  const camas = trazado
    .filter(({ superficie }) => superficie === 'tierra' || superficie === 'pasto')
    .map(({ contorno, huecos = [] }) => [contorno, ...huecos].map((anillo) => anillo.map(aMetros)));
  expect(arboles).toHaveLength(47);
  expect(arboles.filter(({ especie }) => especie === 'araucaria-columnar')).toHaveLength(7);
  for (const { id, en, radioTronco } of arboles) {
    const tronco = aMetros(en);
    // Doce puntos alrededor del pie, que es más ancho que el resto del tronco.
    const pie = Array.from({ length: 12 }, (_, i) => ({
      x: tronco.x + Math.cos((i / 6) * Math.PI) * radioTronco * 1.45,
      z: tronco.z + Math.sin((i / 6) * Math.PI) * radioTronco * 1.45,
    }));
    expect(
      camas.some((cama) => pie.every((punto) => dentroDe(cama, punto))),
      id,
    ).toBe(true);
  }
});

type Metros = { readonly x: number; readonly z: number };

/** Cuenta los bordes que cruza una línea hacia el oriente: si son impares, está adentro. */
const dentroDe = (anillos: readonly (readonly Metros[])[], { x, z }: Metros) =>
  anillos
    .flatMap((anillo) => anillo.map((b, i) => [anillo.at(i - 1) ?? b, b] as const))
    .filter(([a, b]) => a.z > z !== b.z > z && x < ((b.x - a.x) * (z - a.z)) / (b.z - a.z) + a.x)
    .length %
    2 ===
  1;

test('avisa si una receta apunta a un edificio que no existe', () => {
  const receta = { fachada: { techo: 'teja', frentes: [] } } as const;
  expect(() => aplicarRecetas(popayan.edificios, { 'edificio-0': receta })).toThrow('edificio-0');
});

test('un edificio no puede estar en dos cuadras', () => {
  expect(juntarRecetas([{ a: 1, b: 2 }, { c: 3 }])).toEqual({ a: 1, b: 2, c: 3 });
  expect(() => juntarRecetas([{ a: 1, b: 2 }, { b: 3 }, { c: 4, a: 5 }])).toThrow(/b, a$/);
});
