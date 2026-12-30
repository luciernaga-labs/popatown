import { Float32BufferAttribute, Mesh, Sphere, Vector3 } from 'three';
import type { Ciudad } from '../ciudad/contrato.ts';
import { type Apoyos, subir } from '../edificio/apoyo.ts';
import { ponerTelas, type Telas } from '../edificio/telas.ts';
import { Malla } from '../malla/malla.ts';
import type { Proyeccion } from '../mapa/proyeccion.ts';
import { aGeometria, crearMaterial } from './geometria.ts';
import { agregar } from './programa.ts';
import { type Brisa, ONDAS } from './viento.ts';

export interface Banderas {
  readonly malla: Mesh;
  /** Dónde están, una por edificio. */
  readonly esferas: readonly Sphere[];
}

/** Todas las banderas en una malla. */
export function crearTelas(
  { edificios, estilo }: Ciudad,
  proyeccion: Proyeccion,
  { uniformes }: Brisa,
  apoyos: Apoyos,
): Banderas | undefined {
  const telas: Telas = { malla: new Malla(), suelto: [], afuera: [] };
  const { posiciones } = telas.malla;
  const esferas = edificios.flatMap((edificio) => {
    const desde = posiciones.length;
    ponerTelas(telas, edificio, estilo, proyeccion);
    if (posiciones.length === desde) return [];
    subir(telas.malla, desde, apoyos(edificio.id));
    const puntos = Array.from({ length: (posiciones.length - desde) / 3 }, (_, i) =>
      new Vector3().fromArray(posiciones, desde + i * 3),
    );
    return [new Sphere().setFromPoints(puntos)];
  });
  if (telas.suelto.length === 0) return undefined;

  const geometria = aGeometria(telas.malla);
  geometria.setAttribute('suelto', new Float32BufferAttribute(telas.suelto, 1));
  geometria.setAttribute('afuera', new Float32BufferAttribute(telas.afuera, 2));
  const material = crearMaterial();
  // La luz sale de la cara ya movida: así los pliegues se ven pasar.
  material.flatShading = true;
  material.onBeforeCompile = (programa) => {
    Object.assign(programa.uniforms, uniformes);
    programa.vertexShader = agregar(programa.vertexShader, {
      common: `
        attribute float suelto;
        attribute vec2 afuera;
        ${ONDAS}`,
      // El muro no deja que la tela entre: se corre a lo largo de él y se infla hacia la calle.
      begin_vertex: `
        float fuerza = length(empuje);
        float lugar = position.x * 0.9 + position.z * 0.7;
        float racha = 0.75 + 0.25 * onda(7.0, lugar * 0.15);
        float larga = onda(47.0, lugar - suelto * 4.0);
        float corta = onda(83.0, lugar * 1.7 - suelto * 7.0 + position.y * 1.5);
        vec2 aLoLargo = empuje - afuera * dot(empuje, afuera);
        vec2 corre = aLoLargo * (0.5 + 0.25 * larga)
          + afuera * fuerza * (0.35 + 0.33 * larga + 0.13 * corta);
        transformed.xz += corre * racha * suelto / (1.0 + suelto);`,
      // La sombra guardada es la de la tela quieta: preguntando desde ahí, no se mancha con ella.
      project_vertex: 'transformed = position;',
    });
  };
  const malla = new Mesh(geometria, material);
  malla.castShadow = true;
  malla.receiveShadow = true;
  // Así Three.js arma su programa al cargar, y no a mitad del paseo cuando se ve la primera bandera.
  malla.frustumCulled = false;
  return { malla, esferas };
}
