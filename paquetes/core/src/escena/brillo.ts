import { BufferAttribute, type BufferGeometry, type MeshLambertMaterial } from 'three';
import { agregar } from './programa.ts';

/** Cuántas veces más claro que la niebla es el cielo que se refleja. A ojo, para un mediodía. */
const CIELO = 2.2;

/** Le da a cada vértice cuánto refleja el cielo: 0 es mate y 1, vidrio. */
export function ponerBrillo(geometria: BufferGeometry, cuanto: number): void {
  const vertices = geometria.getAttribute('position').count;
  geometria.setAttribute('brillo', new BufferAttribute(new Float32Array(vertices).fill(cuanto), 1));
}

interface Reflejo {
  /** El color del cielo, en el lenguaje de la tarjeta. */
  readonly cielo: string;
  /** Cuánto se ve en una cara mirada de frente. */
  readonly deFrente: number;
  /** Lo que se le suma al mirarla de lado. */
  readonly deLado: number;
}

const DE_CARRO: Reflejo = { cielo: `fogColor * ${CIELO.toFixed(1)}`, deFrente: 0.07, deLado: 0.6 };
/**
 * Una fachada es plana y casi siempre se mira de frente: con lo de un carro no se notaría. La niebla por sí misma
 * aviva su color sin pedir otro dato: más azul a mediodía, más naranja al atardecer y casi negra de noche.
 */
export const DE_EDIFICIO: Reflejo = {
  cielo: 'fogColor * fogColor * 1.9',
  deFrente: 0.2,
  deLado: 0.5,
};

/** Suma el reflejo a lo que alumbra. `cuanto` va de 0 a 1 y sale de un dato del vértice. */
export const reflejar = (cuanto: string, { cielo, deFrente, deLado }: Reflejo) => `
  #if NUM_HEMI_LIGHTS > 0
  if (${cuanto} > 0.0) {
    vec3 haciaElOjo = normalize(vViewPosition);
    // De frente refleja poco y de lado, mucho, como la pintura y el vidrio de verdad.
    float roce = 1.0 - saturate(dot(haciaElOjo, normal));
    float altura = dot(reflect(-haciaElOjo, normal), hemisphereLights[0].direction);
    // Bajo el horizonte se refleja la calle y arriba, el cielo.
    #ifdef USE_FOG
      vec3 cielo = ${cielo};
    #else
      vec3 cielo = hemisphereLights[0].skyColor;
    #endif
    vec3 loQueVe = mix(
      cielo * 0.15,
      cielo,
      smoothstep(-0.05, 0.45, altura)
    );
    totalEmissiveRadiance += loQueVe * (${cuanto}) * (${deFrente} + ${deLado} * roce * roce * roce * roce);
  }
  #endif`;

/**
 * Refleja el cielo sin texturas ni otra pasada de dibujo. El color es el de la niebla, que sigue la hora:
 * la luz de relleno no sirve, porque de noche se deja alta para caminar viendo. Las geometrías que lo usen
 * deben pasar por `ponerBrillo`, y va antes de alumbrar el material, que se suma a este cambio.
 */
export function darBrillo(material: MeshLambertMaterial): void {
  material.onBeforeCompile = (programa) => {
    programa.vertexShader = agregar(programa.vertexShader, {
      common: `
        attribute float brillo;
        varying float vBrillo;`,
      begin_vertex: 'vBrillo = brillo;',
    });
    programa.fragmentShader = agregar(programa.fragmentShader, {
      common: 'varying float vBrillo;',
      emissivemap_fragment: reflejar('vBrillo', DE_CARRO),
    });
  };
}
