import { BufferAttribute, type BufferGeometry, type MeshLambertMaterial } from 'three';
import { agregar } from './programa.ts';

/** Cuántas veces más claro que la niebla es el cielo que se refleja. A ojo, para un mediodía. */
const CIELO = 2.2;

/** Le da a cada vértice cuánto refleja el cielo: 0 es mate y 1, lo que más. */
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
  /** Qué tan claro se ve según la `altura` del rebote: bajo cero es la calle y uno, lo más alto del cielo. */
  readonly degradado: string;
}

/** Un horizonte nítido es lo que hace ver lisa la lata; el cielo es más claro cerca de las fachadas. */
const DE_CARRO: Reflejo = {
  cielo: `fogColor * ${CIELO.toFixed(1)}`,
  deFrente: 0.045,
  deLado: 0.7,
  degradado:
    'mix(0.1, mix(1.0, 0.62, smoothstep(0.15, 0.9, altura)), smoothstep(-0.035, 0.05, altura))',
};
/**
 * Una fachada es plana y casi siempre se mira de frente: con lo de un carro no se notaría. La niebla por sí misma
 * aviva su color sin pedir otro dato: más azul a mediodía, más naranja al atardecer y casi negra de noche.
 */
export const DE_EDIFICIO: Reflejo = {
  cielo: 'fogColor * fogColor * 1.9',
  deFrente: 0.2,
  deLado: 0.5,
  degradado: 'mix(0.15, 1.0, smoothstep(-0.05, 0.45, altura))',
};

/** Suma el reflejo a lo que alumbra. `cuanto` va de 0 a 1 y sale de un dato del vértice. */
export const reflejar = (cuanto: string, { cielo, deFrente, deLado, degradado }: Reflejo) => `
  #if NUM_HEMI_LIGHTS > 0
  if (${cuanto} > 0.0) {
    vec3 haciaElOjo = normalize(vViewPosition);
    // De frente refleja poco y de lado, mucho, como la pintura y el vidrio de verdad.
    float roce = 1.0 - saturate(dot(haciaElOjo, normal));
    float altura = dot(reflect(-haciaElOjo, normal), hemisphereLights[0].direction);
    #ifdef USE_FOG
      vec3 cielo = ${cielo};
    #else
      vec3 cielo = hemisphereLights[0].skyColor;
    #endif
    vec3 loQueVe = cielo * ${degradado};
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
      // Un color más fuerte que el suyo es una luz que se aviva, como un stop al frenar.
      emissivemap_fragment: `
        totalEmissiveRadiance += max(vColor.rgb - 1.0, 0.0);
        ${reflejar('vBrillo', DE_CARRO)}`,
      // El destello del sol. Va después de las luces: ahí ya se sabe si le da sombra.
      lights_fragment_end: `
        #if NUM_DIR_LIGHTS > 0
        if (vBrillo > 0.0) {
          vec3 rebota = reflect(-normalize(vViewPosition), normal);
          float deFrente = saturate(dot(rebota, directLight.direction));
          totalEmissiveRadiance += directLight.color * vBrillo *
            (0.35 * pow(deFrente, 240.0) + 0.035 * pow(deFrente, 18.0));
        }
        #endif`,
    });
  };
}
