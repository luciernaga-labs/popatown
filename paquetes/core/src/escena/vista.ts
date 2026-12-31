import { Frustum, Matrix4, type PerspectiveCamera, Sphere, Vector3 } from 'three';
import type { Mirada } from '../mapa/mirada.ts';
import type { Punto } from '../mapa/proyeccion.ts';
import type { Vista } from '../mapa/vista.ts';

/** Metros. Aunque quede a la espalda, tan cerca cuenta como a la vista: se notaría al voltear. */
const JUNTO = 8;
/** Lo que se agranda cada cosa según su distancia: la cámara alcanza a girar antes del próximo cuadro. */
const AL_GIRAR = 0.12;
/** Metros. Más cerca, no se confía en que un edificio tape. */
const TAPA_DESDE = 50;
/** Metros de quien mira al piso. Más arriba se ve por encima de los techos. */
const SOBRE_LOS_TECHOS = 5;

export interface VistaDeCamara {
  /** Toma a dónde apunta la cámara. Hay que llamarlo cada vez que se mueva. */
  enfocar(): void;
  readonly ve: Vista;
}

/** Lo que alcanza a ver una cámara. Ante la duda dice que sí: sirve para saber qué puede cambiar sin que se note. */
export function crearVista(
  camara: PerspectiveCamera,
  terrenoEn: (punto: Punto) => number,
  tapa?: Mirada,
): VistaDeCamara {
  const cono = new Frustum();
  const matriz = new Matrix4();
  const esfera = new Sphere(new Vector3());
  let porEncima = false;
  return {
    enfocar() {
      camara.updateMatrixWorld();
      cono.setFromProjectionMatrix(
        matriz.multiplyMatrices(camara.projectionMatrix, camara.matrixWorldInverse),
      );
      porEncima = camara.position.y - terrenoEn(camara.position) > SOBRE_LOS_TECHOS;
    },
    ve(punto, radio, alcance) {
      const { x, z } = punto;
      const ojo = camara.position;
      const [dx, dz] = [x - ojo.x, z - ojo.z];
      const lejos = Math.hypot(dx, dz);
      if (lejos - radio > alcance) return false;
      if (lejos - radio < JUNTO) return true;
      esfera.center.set(x, punto.y ?? terrenoEn(punto) + 1, z);
      esfera.radius = radio + 1 + lejos * AL_GIRAR;
      if (!cono.intersectsSphere(esfera)) return false;
      if (porEncima || !tapa || lejos - radio < TAPA_DESDE) return true;
      const [lx, lz] = [(-dz / lejos) * radio, (dx / lejos) * radio];
      return [-1, 0, 1].some((lado) => !tapa(ojo, { x: x + lx * lado, z: z + lz * lado }));
    },
  };
}
