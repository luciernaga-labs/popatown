import { type BufferGeometry, InstancedMesh, Mesh, type Object3D, type TypedArray } from 'three';

/**
 * Megas de los datos de las mallas: vértices, caras y copias. No cuenta texturas ni sombras. Lo que
 * usan varias mallas se suma una sola vez. La memoria que dicen algunos navegadores incluye basura
 * sin recoger y cambia en cada carga: con ella no se pueden comparar dos versiones.
 */
export function pesarMallas(raiz: Object3D): number {
  const datos = new Set<TypedArray>();
  raiz.traverse((cosa) => {
    if (!(cosa instanceof Mesh)) return;
    const { attributes, index }: BufferGeometry = cosa.geometry;
    for (const { array } of Object.values(attributes)) datos.add(array);
    if (index) datos.add(index.array);
    if (!(cosa instanceof InstancedMesh)) return;
    datos.add(cosa.instanceMatrix.array);
    if (cosa.instanceColor) datos.add(cosa.instanceColor.array);
  });
  let bytes = 0;
  for (const { byteLength } of datos) bytes += byteLength;
  return bytes / 2 ** 20;
}
