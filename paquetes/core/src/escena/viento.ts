import { type Camera, Frustum, Matrix4, Mesh, type Object3D, Sphere, Vector2 } from 'three';
import type { Viento } from '../ciudad/contrato.ts';
import { fuerzaDelViento, pasarVuelta } from '../viento/viento.ts';

/** Metros. Más lejos, lo que mueve el viento corre menos de un punto por cuadro. */
const CERCA = 40;

export interface Brisa {
  /** Los comparten todos los materiales que se mueven. */
  readonly uniformes: {
    readonly vuelta: { value: number };
    /** Hacia dónde empuja, x al oriente y z al sur. Su largo es la fuerza, de 0 a 1. */
    readonly empuje: { readonly value: Vector2 };
  };
  /** Pasa el tiempo y dice si sopla, con esa fuerza como mínimo. Quieto, todo vuelve a la forma en que se modeló. */
  soplar(segundos: number, hora: number, quieto: boolean, minimo?: number): boolean;
}

export function crearBrisa(viento: Viento | undefined): Brisa {
  const vuelta = { value: 0 };
  const empuje = { value: new Vector2() };
  const rumbo = ((viento?.hacia ?? 0) * Math.PI) / 180;
  return {
    uniformes: { vuelta, empuje },
    soplar(segundos, hora, quieto, minimo) {
      const fuerza = viento && !quieto ? fuerzaDelViento(viento, hora, minimo) : 0;
      vuelta.value = pasarVuelta(vuelta.value, segundos);
      empuje.value.set(Math.sin(rumbo), -Math.cos(rumbo)).multiplyScalar(fuerza);
      return fuerza > 0;
    },
  };
}

/**
 * `onda` va de -1 a 1. `veces` son las que cabe en una vuelta: debe ser entero, o todo saltaría al
 * empezar otra. La fuerza cambia cuánto se mueve y nunca qué tan seguido, por la misma razón.
 */
export const ONDAS = `
  uniform float vuelta;
  uniform vec2 empuje;
  float onda(float veces, float fase) {
    return sin(6.2831853 * vuelta * veces + fase);
  }`;

/** De lo que ya está levantado. */
export const esferasDe = (grupo: Object3D): Sphere[] =>
  grupo.children.flatMap((hijo) => {
    if (!(hijo instanceof Mesh && hijo.visible)) return [];
    hijo.updateMatrixWorld();
    hijo.geometry.computeBoundingSphere();
    const { boundingSphere } = hijo.geometry;
    return boundingSphere ? [new Sphere().copy(boundingSphere).applyMatrix4(hijo.matrixWorld)] : [];
  });

/** Dice si algo de lo que mueve el viento está cerca y dentro de lo que ve la cámara. */
export function crearCercania(esferas: readonly Sphere[]): (camara: Camera) => boolean {
  const cono = new Frustum();
  const vista = new Matrix4();
  return (camara) => {
    camara.updateMatrixWorld();
    cono.setFromProjectionMatrix(
      vista.multiplyMatrices(camara.projectionMatrix, camara.matrixWorldInverse),
    );
    return esferas.some(
      (esfera) => esfera.distanceToPoint(camara.position) < CERCA && cono.intersectsSphere(esfera),
    );
  };
}
