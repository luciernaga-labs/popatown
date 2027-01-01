import type { MeshLambertMaterial } from 'three';
import { darBrillo } from './brillo.ts';
import { crearMaterial } from './geometria.ts';
import { agregar } from './programa.ts';

interface Lote {
  /** Un color más fuerte que el suyo es una luz que se aviva, como un stop al frenar. */
  readonly seAviva?: boolean;
  /** El tamaño de cada copia ya viene en su matriz: no hay que mandar otro dato por vértice. */
  readonly nieblaPorTamano?: boolean;
}

/**
 * El material de todo lo que va en un `BatchedMesh`: objetos, animales, carros y lo que arrastra el viento. Lo que
 * cambia de uno a otro va como dato y no en el código, para que la tarjeta arme un solo programa. Refleja el cielo
 * lo que pase por `ponerBrillo`; al que le falte ese dato, queda mate.
 */
export function crearMaterialDeLote({
  seAviva = false,
  nieblaPorTamano = false,
}: Lote = {}): MeshLambertMaterial {
  const material = crearMaterial();
  darBrillo(material);
  const brillar = material.onBeforeCompile;
  const uniformes = {
    seAviva: { value: seAviva ? 1 : 0 },
    nieblaPorTamano: { value: nieblaPorTamano ? 1 : 0 },
  };
  material.onBeforeCompile = (programa, pintor) => {
    brillar.call(material, programa, pintor);
    Object.assign(programa.uniforms, uniformes);
    programa.vertexShader = agregar(programa.vertexShader, {
      common: 'uniform float nieblaPorTamano;',
      fog_vertex: `
        #if defined(USE_FOG) && defined(USE_BATCHING)
          vFogDepth /= mix(1.0, length(batchingMatrix[0].xyz), nieblaPorTamano);
        #endif`,
    });
    programa.fragmentShader = agregar(programa.fragmentShader, {
      common: 'uniform float seAviva;',
      emissivemap_fragment: 'totalEmissiveRadiance += max(vColor.rgb - 1.0, 0.0) * seAviva;',
    });
  };
  material.customProgramCacheKey = () => 'lote';
  return material;
}
