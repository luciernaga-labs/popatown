import {
  type BufferGeometry,
  Color,
  Float32BufferAttribute,
  type MeshLambertMaterial,
} from 'three';
import type { Desgaste } from '../ciudad/contrato.ts';
import type { Gasto } from '../edificio/desgaste.ts';
import { agregar } from './programa.ts';
import { crearManchas } from './ruido.ts';

/** Envejece los muros sin sumar triángulos ni llamadas: una textura pequeña y dos lecturas por píxel. */
export function envejecer(
  geometria: BufferGeometry,
  material: MeshLambertMaterial,
  { largo, parte }: Gasto,
  { color, alto, fuerza }: Desgaste,
): void {
  // Los dos en decimales: en un byte suelto, algunas tarjetas de celular leen desalineado y más lento.
  const muro = new Float32BufferAttribute(largo.length * 2, 2);
  for (const [i, metros] of largo.entries()) muro.setXY(i, metros, parte[i] ?? 0);
  geometria.setAttribute('muro', muro);

  const uniformes = {
    manchas: { value: crearManchas() },
    humedad: { value: new Color(color) },
    altoHumedad: { value: alto },
    fuerza: { value: fuerza },
  };
  material.onBeforeCompile = (programa) => {
    Object.assign(programa.uniforms, uniformes);
    programa.vertexShader = agregar(programa.vertexShader, {
      common: `
        attribute vec2 muro;
        varying vec3 vMuro;`,
      begin_vertex: 'vMuro = vec3(muro.x, position.y, muro.y);',
    });
    programa.fragmentShader = agregar(programa.fragmentShader, {
      common: `
        varying vec3 vMuro;
        uniform sampler2D manchas;
        uniform vec3 humedad;
        uniform float altoHumedad;
        uniform float fuerza;`,
      // Las dos lecturas se repiten cada 21 y cada 3,7 m: juntas no vuelven a coincidir en una cuadra.
      color_fragment: `
        float cal = texture2D(manchas, vMuro.xy * vec2(0.047, 0.061)).r;
        float grano = texture2D(manchas, vMuro.xy * vec2(0.27, 0.23)).r;
        float mojado = 1.0 - smoothstep(0.0, altoHumedad * (0.33 + 0.67 * cal), vMuro.y);
        vec3 gastado = mix(vec3(1.0), humedad, mojado * (0.05 + grano));
        gastado *= 1.0 + 0.16 * (cal - 0.5) + 0.1 * (grano - 0.5);
        diffuseColor.rgb *= max(vec3(0.0), mix(vec3(1.0), gastado, vMuro.z * fuerza));`,
    });
  };
}
