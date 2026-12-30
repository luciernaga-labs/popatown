import {
  BufferAttribute,
  BufferGeometry,
  Color,
  DoubleSide,
  Float32BufferAttribute,
  MeshLambertMaterial,
  SRGBColorSpace,
} from 'three';
import type { Malla } from '../malla/malla.ts';

/**
 * Convierte una malla en algo que Three.js dibuja de una sola vez: el color va en los vértices. Solo la
 * posición va en decimales completos: son cientos de miles de vértices.
 */
export function aGeometria(malla: Malla): BufferGeometry {
  const geometria = new BufferGeometry();
  geometria.setAttribute('position', new Float32BufferAttribute(malla.posiciones, 3));
  geometria.setAttribute('normal', normalesCortas(malla.normales));
  geometria.setAttribute('color', coloresCortos(malla.colores));
  return geometria;
}

/** Si solo diera sombra una cara, la luz se colaría en una línea entre el alero y el muro. */
export const crearMaterial = () =>
  new MeshLambertMaterial({ vertexColors: true, shadowSide: DoubleSide });

/**
 * En 16 bits: con 8, la luz de los muros cambiaría de tono. Llevan cuatro números por vértice porque con
 * tres algunas tarjetas de celular leen desalineado y más lento.
 */
function normalesCortas(normales: readonly number[]): BufferAttribute {
  const vertices = normales.length / 3;
  const cortas = new Int16Array(vertices * 4);
  for (let i = 0; i < vertices; i++) {
    for (let k = 0; k < 3; k++) cortas[i * 4 + k] = Math.round((normales[i * 3 + k] ?? 0) * 32767);
  }
  return new BufferAttribute(cortas, 4, true);
}

/**
 * Three.js calcula la luz en espacio lineal y no convierte los colores de los vértices. Convertir es
 * lento y la mayoría repite el del vértice anterior, así que solo se hace cuando cambia. Van en 16 bits:
 * con 8, los tonos oscuros quedarían a escalones.
 */
export function coloresCortos(colores: ArrayLike<number>): BufferAttribute {
  const vertices = colores.length / 3;
  const cortos = new Uint16Array(vertices * 4);
  const color = new Color();
  let [antesR, antesG, antesB] = [Number.NaN, Number.NaN, Number.NaN];
  for (let i = 0; i < vertices; i++) {
    const [r = 0, g = 0, b = 0] = [colores[i * 3], colores[i * 3 + 1], colores[i * 3 + 2]];
    if (r !== antesR || g !== antesG || b !== antesB) {
      color.setRGB(r, g, b, SRGBColorSpace);
      [antesR, antesG, antesB] = [r, g, b];
    }
    cortos[i * 4] = Math.round(color.r * 65535);
    cortos[i * 4 + 1] = Math.round(color.g * 65535);
    cortos[i * 4 + 2] = Math.round(color.b * 65535);
    // Three.js lee el cuarto como opacidad.
    cortos[i * 4 + 3] = 65535;
  }
  return new BufferAttribute(cortos, 4, true);
}
