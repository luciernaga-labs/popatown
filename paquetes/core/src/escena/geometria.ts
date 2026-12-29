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
export function aMesh(malla: Malla): Mesh {
  const geometria = new BufferGeometry();
  geometria.setAttribute('position', new Float32BufferAttribute(malla.posiciones, 3));
  geometria.setAttribute('normal', new Float32BufferAttribute(malla.normales, 3));
  geometria.setAttribute('color', aLineal(new Float32BufferAttribute(malla.colores, 3)));
  // Si solo diera sombra una cara, la luz se colaría en una línea entre el alero y el muro.
  const material = new MeshLambertMaterial({ vertexColors: true, shadowSide: DoubleSide });
  return new Mesh(geometria, material);
}

/** Three.js calcula la luz en espacio lineal y no convierte los colores de los vértices. */
export function aLineal(colores: Float32BufferAttribute): Float32BufferAttribute {
  const color = new Color();
  for (let i = 0; i < colores.count; i++) {
    color.setRGB(colores.getX(i), colores.getY(i), colores.getZ(i), SRGBColorSpace);
    colores.setXYZ(i, color.r, color.g, color.b);
  }
  return colores;
}
