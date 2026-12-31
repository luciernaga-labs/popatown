import { type Acabado, crearProyeccion, Malla, ponerEdificio } from '@popatown/core';
import { expect, test } from 'vitest';
import { popayan } from '../index.ts';

const proyeccion = crearProyeccion(popayan.origen);
const conVidrio = popayan.edificios.filter(({ fachada }) => fachada?.vidrios);

const enHexa = (color: number) => color.toString(16).padStart(6, '0');

test('cada color de vidrio se usa en su edificio', () => {
  // Si falla, alguien cambió el color en la receta y no en `vidrios.ts`: ese vidrio quedó mate.
  expect(conVidrio.length).toBeGreaterThan(40);
  const perdidos = conVidrio.flatMap((edificio) => {
    const malla = new Malla();
    ponerEdificio(malla, edificio, popayan.estilo, proyeccion);
    const usados = new Set<string>();
    for (let i = 0; i < malla.colores.length; i += 9) {
      const [r = 0, g = 0, b = 0] = malla.colores.slice(i, i + 3).map((c) => Math.round(c * 255));
      usados.add(enHexa((r << 16) | (g << 8) | b));
    }
    return (edificio.fachada?.vidrios ?? [])
      .map(enHexa)
      .filter((color) => !usados.has(color))
      .map((color) => `${edificio.id}: ${color}`);
  });
  expect(perdidos).toEqual([]);
});

test('ni los muros ni los techos ni la piedra ni el hierro son vidrio', () => {
  const chocan = conVidrio.filter(({ fachada }) => {
    const acabados: Acabado[] = fachada ? [fachada, ...(fachada.cuerpos ?? [])] : [];
    return acabados.some(({ colores }) => {
      const propios = { ...popayan.estilo.colores, ...colores };
      return [propios.muro, propios.techo, propios.piedra, propios.hierro].some((color) =>
        fachada?.vidrios?.includes(color),
      );
    });
  });
  expect(chocan.map(({ id }) => id)).toEqual([]);
});
