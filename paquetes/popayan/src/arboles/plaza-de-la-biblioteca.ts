import { type Arbol, crearProyeccion } from '@popatown/core';
import { ORIGEN } from '../origen.ts';

const { aCoordenada } = crearProyeccion(ORIGEN);

/**
 * Los dos grandes frente a la biblioteca, por fotos propias del proyecto, de diciembre de
 * 2026. En las fotos hay más: van pocos porque cada árbol es una llamada de dibujo. La especie es estimada.
 */
export const arbolesDeLaPlaza: readonly Arbol[] = (
  [
    [111.9, -189.4, 10.5, 4.6],
    [107, -191.2, 9.5, 4],
  ] as const
).map(([x, z, altura, radioCopa], i) => ({
  id: `plaza-biblioteca-${i + 1}`,
  especie: 'copa-rala-oliva',
  en: aCoordenada({ x, z }),
  altura,
  radioCopa,
  alturaLibre: altura * 0.3,
  radioTronco: 0.2,
}));
