import { metrosALinea, metrosEntre, rodea } from '@popatown/core';
import { expect, test } from 'vitest';
import { popayan } from '../index.ts';
import { choques } from '../pruebas/calle.ts';
import { proyeccion } from '../pruebas/ciudad.ts';
import { guayacanesDeLaCarrera11 } from './carrera-11.ts';

const { aMetros } = proyeccion;
const guayacanes = guayacanesDeLaCarrera11(popayan.vias);

test('los guayacanes van en el andén oriental, con campo para pasar', () => {
  expect(guayacanes).toHaveLength(3);
  const via = popayan.vias.find(({ id }) => id === 'via-239222620');
  const eje = (via?.trazado ?? []).map(aMetros);
  for (const { id, en, especie, radioTronco } of guayacanes) {
    const pie = aMetros(en);
    expect(popayan.especies, id).toHaveProperty(especie);
    const alEje = metrosALinea(pie, eje);
    expect(alEje - radioTronco, id).toBeGreaterThan((via?.ancho ?? 0) / 2 + 0.6);
    expect(popayan.edificios.filter((e) => rodea(e.contorno.map(aMetros), pie))).toEqual([]);
    // Se puede pasar por el lado de la calle: el andén no queda tapado.
    const paso = { x: pie.x - 1.2, z: pie.z };
    const llega = choques.mover({ x: paso.x + 0.4, z: paso.z + 1.2 }, paso, 0.3);
    expect(metrosEntre(llega, paso), id).toBeLessThan(0.3);
  }
});
