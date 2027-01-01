import { DoubleSide, FrontSide, type MeshLambertMaterial } from 'three';
import { darBrillo } from './brillo.ts';
import { crearMaterial } from './geometria.ts';
import { agregar } from './programa.ts';

interface Lote {
  /** Un color más fuerte que el suyo es una luz que se aviva, como un stop al frenar. */
  readonly seAviva?: boolean;
  /** El tamaño de cada copia ya viene en su matriz: no hay que mandar otro dato por vértice. */
  readonly nieblaPorTamano?: boolean;
  /** Pinta los dos lados de cada cara, con la luz que le toca a cada uno. Es otro programa. */
  readonly porLosDosLados?: boolean;
}

/**
 * El material de todo lo que va en un `BatchedMesh`: objetos, animales, carros y lo que arrastra el viento. Lo que
 * cambia de uno a otro va como dato y no en el código, para que la tarjeta arme un solo programa. Refleja el cielo
 * lo que pase por `ponerBrillo`; al que le falte ese dato, queda mate.
 */
export function crearMaterialDeLote({
  seAviva = false,
  nieblaPorTamano = false,
  porLosDosLados = false,
}: Lote = {}): MeshLambertMaterial {
  const material = crearMaterial(porLosDosLados ? DoubleSide : FrontSide);
  // Con esto los faroles también alumbran cada lado por aparte.
  if (porLosDosLados) material.defines = { CON_REVES: '' };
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
      // La sombra se busca un poco al frente de la cara. Three.js voltea la luz del revés, pero esto no.
      worldpos_vertex: `
        #ifdef CON_REVES
          if (dot(transformedNormal, mvPosition.xyz) > 0.0) transformedNormal = -transformedNormal;
        #endif`,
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
