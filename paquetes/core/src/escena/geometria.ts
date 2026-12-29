import {
  BufferGeometry,
  Color,
  DoubleSide,
  Float32BufferAttribute,
  Mesh,
  MeshLambertMaterial,
  SRGBColorSpace,
} from 'three';
import type { Malla } from '../malla/malla.ts';

/** Convierte una malla en algo que Three.js dibuja de una sola vez: el color va en los vértices. */
export const aMesh = (malla: Malla): Mesh => new Mesh(aGeometria(malla), crearMaterial());

export function aGeometria(malla: Malla): BufferGeometry {
  const geometria = new BufferGeometry();
  geometria.setAttribute('position', new Float32BufferAttribute(malla.posiciones, 3));
  geometria.setAttribute('normal', new Float32BufferAttribute(malla.normales, 3));
  geometria.setAttribute('color', aLineal(new Float32BufferAttribute(malla.colores, 3)));
  return geometria;
}

/** Si solo diera sombra una cara, la luz se colaría en una línea entre el alero y el muro. */
export const crearMaterial = () =>
  new MeshLambertMaterial({ vertexColors: true, shadowSide: DoubleSide });

/**
 * Three.js calcula la luz en espacio lineal y no convierte los colores de los vértices. Convertir es
 * lento y la mayoría repite el del vértice anterior, así que solo se hace cuando cambia.
 */
export function aLineal(colores: Float32BufferAttribute): Float32BufferAttribute {
  const color = new Color();
  let anterior = [Number.NaN, Number.NaN, Number.NaN];
  for (let i = 0; i < colores.count; i++) {
    const [r, g, b] = [colores.getX(i), colores.getY(i), colores.getZ(i)];
    if (r !== anterior[0] || g !== anterior[1] || b !== anterior[2]) {
      color.setRGB(r, g, b, SRGBColorSpace);
      anterior = [r, g, b];
    }
    colores.setXYZ(i, color.r, color.g, color.b);
  }
  return colores;
}
