import {
  abrirPiso,
  crearProyeccion,
  type ParteDeSuelo,
  recortarPiso,
  repartirSuelo,
} from '@popatown/core';
import { expect, test } from 'vitest';
import { popayan } from './index.ts';
import { piso } from './piso.ts';

const proyeccion = crearProyeccion(popayan.origen);

test('el piso guardado es el de las calles, andenes y casas de hoy', () => {
  // Sin `toEqual`: la diferencia serían miles de números y taparía el mensaje.
  const igual = JSON.stringify(recortarPiso(popayan, proyeccion)) === JSON.stringify(piso);
  expect(igual, 'Cambió algo del piso. Corre `pnpm piso` y guarda también datos/piso.json.').toBe(
    true,
  );
});

test('abrirlo da lo mismo que repartirlo: formas, alturas, colores y dibujos', () => {
  /** La altura es una función: se compara por lo que responde en cada punta. */
  const describir = ({ cota, ...parte }: ParteDeSuelo) => ({
    ...parte,
    alturas: cota && parte.anillos.flat().map(cota),
  });
  const abiertas = abrirPiso(piso, popayan, proyeccion).map(describir);
  const repartidas = repartirSuelo(popayan, proyeccion).map(describir);
  expect(abiertas).toEqual(repartidas);
});
