import {
  type BufferGeometry,
  CircleGeometry,
  Float32BufferAttribute,
  InstancedMesh,
  Matrix4,
  MeshBasicMaterial,
} from 'three';

/** Metros. La separa del piso para que no parpadee. */
export const ALTO_MANCHA = 0.015;
/** Metros. */
export const RADIO_MANCHA = 0.36;
/** Todo queda en un punto, que no pinta nada. */
export const SIN_DIBUJAR = new Matrix4().makeScale(0, 0, 0);

/** La sombra de quien se mueve: una mancha redonda que se desvanece hacia el borde. */
export function crearManchas(cuantas: number): InstancedMesh<BufferGeometry, MeshBasicMaterial> {
  const circulo = new CircleGeometry(RADIO_MANCHA, 10).rotateX(-Math.PI / 2);
  const { count } = circulo.getAttribute('position');
  // El primer punto es el centro; los demás van en el borde.
  const colores = Array.from({ length: count }, (_, i) => [0, 0, 0, i === 0 ? 0.5 : 0]).flat();
  circulo.setAttribute('color', new Float32BufferAttribute(colores, 4));
  const material = new MeshBasicMaterial({
    vertexColors: true,
    transparent: true,
    depthWrite: false,
  });
  const malla = new InstancedMesh(circulo, material, cuantas);
  malla.frustumCulled = false;
  return malla;
}
