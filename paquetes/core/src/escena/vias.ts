import { BufferGeometry, DoubleSide, Float32BufferAttribute, Mesh, MeshBasicMaterial } from 'three';
import type { Ciudad } from '../ciudad/contrato.ts';
import type { Proyeccion } from '../mapa/proyeccion.ts';

const ALTURA_SOBRE_EL_SUELO = 0.05;

/** Dibuja cada tramo de vía como un rectángulo plano. */
export function crearVias({ vias, estilo }: Ciudad, proyeccion: Proyeccion): Mesh {
  const posiciones: number[] = [];
  for (const via of vias) {
    const puntos = via.trazado.map(proyeccion.aMetros);
    for (const [i, b] of puntos.entries()) {
      const a = puntos[i - 1];
      if (!a) continue;
      const largo = Math.hypot(b.x - a.x, b.z - a.z);
      if (largo === 0) continue;
      const dx = (-(b.z - a.z) / largo) * (via.ancho / 2);
      const dz = ((b.x - a.x) / largo) * (via.ancho / 2);
      const y = ALTURA_SOBRE_EL_SUELO;
      const a1 = [a.x + dx, y, a.z + dz];
      const a2 = [a.x - dx, y, a.z - dz];
      const b1 = [b.x + dx, y, b.z + dz];
      const b2 = [b.x - dx, y, b.z - dz];
      posiciones.push(...a1, ...b1, ...a2, ...a2, ...b1, ...b2);
    }
  }
  const geometria = new BufferGeometry();
  geometria.setAttribute('position', new Float32BufferAttribute(posiciones, 3));
  return new Mesh(
    geometria,
    new MeshBasicMaterial({ color: estilo.colores.via, side: DoubleSide }),
  );
}
