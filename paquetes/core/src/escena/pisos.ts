import {
  Color,
  DataArrayTexture,
  LinearFilter,
  LinearMipmapLinearFilter,
  type MeshLambertMaterial,
  RepeatWrapping,
  RGFormat,
  Vector4,
} from 'three';
import type { Dibujo } from '../ciudad/contrato.ts';
import { NEUTRO, pintarDibujo } from '../suelo/dibujos.ts';
import { agregar } from './programa.ts';
import { pedirManchas } from './ruido.ts';

/** Puntos por lado de cada dibujo: menos de un centímetro por punto. */
const LADO = 512;
/** Mirado de lado, un piso se borra sin esto. Con más, el celular lee demasiado. */
const LECTURAS_DE_LADO = 4;
/** Metros a los que se repiten las manchas y las calvas. */
const REPETIR_MANCHAS = 13;

export interface PisosPintados {
  /** Le da a un material los dibujos del piso. La geometría debe traer en `piso` lo que anota `ponerSuelo`. */
  vestir(material: MeshLambertMaterial): void;
  /**
   * Pinta los que falten, o solo los que estén en `cuales`. Entre un dibujo y otro llama a `ceder`, con la parte
   * que lleva.
   */
  pintar(ceder: (parte: number) => Promise<void>, cuales?: ReadonlySet<number>): Promise<void>;
}

/**
 * Los dibujos del piso, sin sumar triángulos ni llamadas: una textura con una capa por dibujo y dos lecturas por
 * píxel. Los materiales se pueden vestir antes de pintarlos.
 */
export function crearPisos(dibujos: readonly Dibujo[]): PisosPintados | undefined {
  if (dibujos.length === 0) return undefined;
  const manchas = pedirManchas();
  const puntos = new Uint8Array(LADO * LADO * 2 * dibujos.length);
  const textura = apilar(puntos, dibujos.length);
  const medidas = dibujos.map(() => new Vector4());
  const uniformes = {
    dibujos: { value: textura },
    manchas: { value: manchas },
    /** Largo y ancho de cada dibujo, dónde queda su eje (-1 si se repite) y desde qué mancha hay calvas. */
    medidas: { value: medidas },
    otros: {
      value: dibujos.map((dibujo) => {
        if (dibujo.tipo === 'losetas') return new Color(dibujo.cinta);
        if (dibujo.tipo === 'cesped') return new Color(dibujo.tierra);
        if (dibujo.tipo === 'rayas') return new Color(dibujo.pintura);
        if (dibujo.tipo === 'empedrado') return new Color(dibujo.mortero);
        if (dibujo.tipo === 'ladrillos') return new Color(dibujo.viejos?.otro ?? 0);
        return new Color(dibujo.tipo === 'moldura' ? dibujo.color : 0);
      }),
    },
  };
  const alCompilar: MeshLambertMaterial['onBeforeCompile'] = (programa) => {
    Object.assign(programa.uniforms, uniformes);
    programa.vertexShader = agregar(programa.vertexShader, {
      common: `
        attribute vec3 piso;
        varying vec3 vPiso;
        varying vec2 vSitio;`,
      begin_vertex: `
        vPiso = piso;
        vSitio = position.xz;`,
    });
    programa.fragmentShader = agregar(programa.fragmentShader, {
      common: `
        varying vec3 vPiso;
        varying vec2 vSitio;
        uniform highp sampler2DArray dibujos;
        uniform sampler2D manchas;
        uniform vec4 medidas[${dibujos.length}];
        uniform vec3 otros[${dibujos.length}];`,
      // La claridad va al cuadrado porque aquí el color ya es lineal.
      color_fragment: `
        int cualPiso = int(max(vPiso.z, 0.0) + 0.5);
        vec4 medida = medidas[cualPiso];
        vec2 enPiso = vPiso.xy * medida.xy;
        if (medida.z >= 0.0) enPiso.y = clamp(enPiso.y + medida.z, 0.01, 0.99);
        vec2 punto = texture(dibujos, vec3(enPiso, float(cualPiso))).rg;
        float mancha = texture2D(manchas, vSitio / ${REPETIR_MANCHAS.toFixed(1)}).r;
        float claridad = punto.r * ${(255 / NEUTRO).toFixed(4)} * (0.92 + 0.16 * mancha);
        float otro = max(punto.g, smoothstep(medida.w - 0.02, medida.w + 0.05, mancha));
        vec3 pintado = mix(diffuseColor.rgb, otros[cualPiso], otro) * claridad * claridad;
        diffuseColor.rgb = mix(diffuseColor.rgb, pintado, step(-0.5, vPiso.z));`,
    });
  };
  const faltan = new Map(dibujos.entries());
  return {
    vestir(material) {
      material.onBeforeCompile = alCompilar;
      // Cuántos son va escrito en el código: con otra cantidad es otro programa.
      material.customProgramCacheKey = () => `pisos|${dibujos.length}`;
    },
    async pintar(ceder, cuales) {
      const ahora = [...faltan].filter(([capa]) => cuales?.has(capa) ?? true);
      for (const [i, [capa, dibujo]] of ahora.entries()) {
        const { datos, largo, ancho, eje = -1 } = pintarDibujo(dibujo, LADO);
        puntos.set(datos, capa * LADO * LADO * 2);
        const calvas = dibujo.tipo === 'cesped' ? dibujo.calvas : 0;
        medidas[capa]?.set(1 / largo, 1 / ancho, eje, umbral(manchas.image.data, calvas));
        faltan.delete(capa);
        await ceder((i + 1) / ahora.length);
      }
      if (ahora.length > 0) textura.needsUpdate = true;
    },
  };
}

/** Desde qué valor de mancha queda por encima esa parte del total. Con cero, ninguna llega. */
function umbral(manchas: ArrayLike<number> | null, parte: number): number {
  if (parte <= 0 || !manchas) return 2;
  const orden = Uint8Array.from(manchas).sort();
  return (orden[Math.floor((1 - parte) * (orden.length - 1))] ?? 0) / 255;
}

function apilar(datos: Uint8Array<ArrayBuffer>, capas: number): DataArrayTexture {
  const textura = new DataArrayTexture(datos, LADO, LADO, capas);
  textura.format = RGFormat;
  textura.wrapS = textura.wrapT = RepeatWrapping;
  textura.magFilter = LinearFilter;
  // Sin las versiones pequeñas, las juntas titilarían de lejos.
  textura.minFilter = LinearMipmapLinearFilter;
  textura.generateMipmaps = true;
  textura.anisotropy = LECTURAS_DE_LADO;
  return textura;
}
