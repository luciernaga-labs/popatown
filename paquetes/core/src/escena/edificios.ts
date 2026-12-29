import {
  BufferGeometry,
  Color,
  Float32BufferAttribute,
  Mesh,
  MeshLambertMaterial,
  SRGBColorSpace,
} from 'three';
import type { Ciudad } from '../ciudad/contrato.ts';
import { ponerEdificio } from '../edificio/edificio.ts';
import { Malla } from '../malla/malla.ts';
import type { Proyeccion } from '../mapa/proyeccion.ts';

/** Une todos los edificios en una malla: el color va en los vértices y se dibuja de una sola vez. */
export function crearEdificios({ edificios, estilo }: Ciudad, proyeccion: Proyeccion): Mesh {
  const malla = new Malla();
  for (const edificio of edificios) ponerEdificio(malla, edificio, estilo, proyeccion);

  const geometria = new BufferGeometry();
  geometria.setAttribute('position', new Float32BufferAttribute(malla.posiciones, 3));
  geometria.setAttribute('normal', new Float32BufferAttribute(malla.normales, 3));
  geometria.setAttribute('color', aLineal(new Float32BufferAttribute(malla.colores, 3)));
  return new Mesh(geometria, new MeshLambertMaterial({ vertexColors: true }));
}

/** Three.js calcula la luz en espacio lineal y no convierte los colores de los vértices. */
function aLineal(colores: Float32BufferAttribute): Float32BufferAttribute {
  const color = new Color();
  for (let i = 0; i < colores.count; i++) {
    color.setRGB(colores.getX(i), colores.getY(i), colores.getZ(i), SRGBColorSpace);
    colores.setXYZ(i, color.r, color.g, color.b);
  }
  return colores;
}
