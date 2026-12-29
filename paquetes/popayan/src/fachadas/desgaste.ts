import type { Receta } from './receta.ts';

/** El orden sale de las fotos; los números son criterio de arte. Lo que no está aquí se gasta 1. */
const DESGASTES: Readonly<Record<string, number>> = {
  'conjunto-9900488': 1.1, // casa de dos balcones
  'conjunto-9820281': 1.3, // edificio moderno junto a la Catedral
  'edificio-197016003': 0.6, // Catedral
  'conjunto-9820285': 0.6, // Palacio
  'conjunto-7969079': 0.6, // Alcaldía
  'conjunto-9900472': 0.6, // Gobernación
  'conjunto-9900489': 0.6, // casa de las flores
  'conjunto-9900490': 0.6, // Banco Agrario
  'edificio-558076636': 0.6, // Banco de Occidente
  'edificio-558076637': 0.6, // Bancolombia
  'edificio-767338827': 0.6, // Banco de Bogotá
};

export function conDesgaste(
  recetas: Readonly<Record<string, Receta>>,
): Readonly<Record<string, Receta>> {
  return Object.fromEntries(
    Object.entries(recetas).map(([id, receta]) => {
      const desgaste = DESGASTES[id];
      if (desgaste === undefined) return [id, receta];
      return [id, { ...receta, fachada: { ...receta.fachada, desgaste } }];
    }),
  );
}
