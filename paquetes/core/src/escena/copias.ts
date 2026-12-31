import {
  type BufferGeometry,
  Color,
  DoubleSide,
  DynamicDrawUsage,
  InstancedBufferAttribute,
  InstancedMesh,
  type Material,
  MeshLambertMaterial,
} from 'three';
import { agregar } from './programa.ts';

/** Los tres colores que cada persona pone en una parte de su cuerpo. */
export type Tres = readonly [primero: number, segundo: number, tercero: number];

/** Van en la malla, tres números por copia. */
const RASGOS = ['segundo', 'tercero', 'rasgos'];

/**
 * La tela, la piel y el pelo de todos. Un solo programa dibuja cualquier parte: cada punto escoge su color
 * entre los tres de la persona, y lo que ella no lleva se encoge hasta no pintar nada.
 */
export function crearMaterialDeGente(): MeshLambertMaterial {
  const material = new MeshLambertMaterial({ side: DoubleSide });
  material.onBeforeCompile = (programa) => {
    programa.vertexShader = agregar(programa.vertexShader, {
      common: `
        attribute vec4 pinta;
        attribute vec4 barriga;
        attribute vec3 luzDeBarriga;
        attribute vec3 curvas;
        attribute vec3 segundo;
        attribute vec3 tercero;
        attribute vec3 rasgos;`,
      color_vertex: `
        float ranura = floor( pinta.a * 3.0 + 0.5 );
        vec3 suyo = ranura < 0.5 ? instanceColor : ranura < 1.5 ? segundo : ranura < 2.5 ? tercero : vec3( 1.0 );
        vColor.rgb = pinta.rgb * suyo;`,
      beginnormal_vertex: 'objectNormal += luzDeBarriga * rasgos.y;',
      begin_vertex: `
        transformed += barriga.xyz * rasgos.y + curvas * rasgos.z;
        transformed *= mod( floor( rasgos.x / exp2( barriga.w ) + 0.001 ), 2.0 );`,
    });
  };
  material.customProgramCacheKey = () => 'gente';
  return material;
}

/** Lo que una persona pone en una malla. */
export interface Copia {
  readonly matrices: Float32Array;
  readonly colores: readonly [Float32Array, Float32Array, Float32Array];
  readonly rasgos: Float32Array;
}

const color = new Color();

/** Todo lo que no cambia al moverse, ya repetido por cada copia. */
export function crearCopia(
  porPersona: number,
  colores: Tres,
  rasgos: readonly [opciones: number, barriga: number, curvas: number] = [1, 0, 0],
): Copia {
  const repetir = (valores: readonly number[]) =>
    new Float32Array(Array.from({ length: porPersona }, () => valores).flat());
  const linea = (hex: number) => repetir(color.setHex(hex).toArray());
  return {
    matrices: new Float32Array(porPersona * 16),
    colores: [linea(colores[0]), linea(colores[1]), linea(colores[2])],
    rasgos: repetir(rasgos),
  };
}

/** Una malla repetida en la que solo ocupan lugar las personas a la vista, una tras otra. */
export function crearCopias(
  geometria: BufferGeometry,
  material: Material,
  { cupo, conRasgos }: { readonly cupo: number; readonly conRasgos: boolean },
) {
  const malla = new InstancedMesh(geometria, material, cupo);
  malla.instanceMatrix.setUsage(DynamicDrawUsage);
  // Three.js guarda la caja del primer cuadro, y la gente se sale de ella.
  malla.frustumCulled = false;
  // La sombra de los edificios sí les cae encima. La suya es la mancha: si dieran sombra, habría que
  // rehacer el mapa en cada cuadro.
  malla.receiveShadow = true;
  const primero = new InstancedBufferAttribute(new Float32Array(cupo * 3), 3);
  malla.instanceColor = primero;
  const propios = RASGOS.map((nombre) => {
    const suyo = new InstancedBufferAttribute(new Float32Array(cupo * 3), 3);
    if (conRasgos) geometria.setAttribute(nombre, suyo);
    return suyo;
  });
  const [segundo, tercero, rasgos] = propios;
  if (!(segundo && tercero && rasgos)) throw new Error('Faltan los rasgos de la gente');
  const fijos = conRasgos ? [primero, segundo, tercero, rasgos] : [primero];
  let cuantas = 0;
  return {
    malla,
    empezar() {
      cuantas = 0;
    },
    agregar({ matrices, colores, rasgos: suyos }: Copia, esNueva: boolean) {
      malla.instanceMatrix.array.set(matrices, cuantas * 16);
      if (esNueva) {
        primero.array.set(colores[0], cuantas * 3);
        if (conRasgos) {
          segundo.array.set(colores[1], cuantas * 3);
          tercero.array.set(colores[2], cuantas * 3);
          rasgos.array.set(suyos, cuantas * 3);
        }
      }
      cuantas += matrices.length / 16;
    },
    terminar(cambiaron: boolean) {
      malla.count = cuantas;
      malla.instanceMatrix.clearUpdateRanges();
      malla.instanceMatrix.addUpdateRange(0, cuantas * 16);
      malla.instanceMatrix.needsUpdate = true;
      if (!cambiaron) return;
      for (const fijo of fijos) {
        fijo.clearUpdateRanges();
        fijo.addUpdateRange(0, cuantas * 3);
        fijo.needsUpdate = true;
      }
    },
  };
}
