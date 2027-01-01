import { BufferAttribute, type BufferGeometry, Color, type MeshLambertMaterial } from 'three';
import type { Desgaste } from '../ciudad/contrato.ts';
import type { Gasto } from '../edificio/desgaste.ts';
import { DE_EDIFICIO, reflejar } from './brillo.ts';
import { declararHojas, type HojasPintadas, LEER_HOJA } from './hojas.ts';
import { agregar } from './programa.ts';
import { pedirManchas } from './ruido.ts';

/** Le da a cada vértice lo que el material de `envejecer` necesita saber de su muro. */
export function ponerGasto(geometria: BufferGeometry, { largo, alto, parte }: Gasto): void {
  // Todo en decimales: en un byte suelto, algunas tarjetas de celular leen desalineado y más lento.
  const muro = new Float32Array(largo.length * 3);
  for (let i = 0; i < largo.length; i++) {
    muro[i * 3] = largo[i] ?? 0;
    muro[i * 3 + 1] = alto[i] ?? 0;
    muro[i * 3 + 2] = parte[i] ?? 0;
  }
  geometria.setAttribute('muro', new BufferAttribute(muro, 3));
}

/**
 * Envejece los muros sin sumar triángulos ni llamadas: una textura pequeña y dos lecturas por píxel.
 * Las geometrías que lo usen deben pasar por `ponerGasto`. Lo que trae la parte en negativo es vidrio: no se gasta y
 * refleja el cielo, y lo que trae menos de -1,5 es una hoja con dibujo.
 */
export function envejecer(
  material: MeshLambertMaterial,
  { color, alto, fuerza }: Desgaste,
  hojas?: HojasPintadas,
): void {
  const uniformes = {
    ...hojas?.uniformes,
    manchas: { value: pedirManchas() },
    humedad: { value: new Color(color) },
    altoHumedad: { value: alto },
    fuerza: { value: fuerza },
  };
  material.onBeforeCompile = (programa) => {
    Object.assign(programa.uniforms, uniformes);
    programa.vertexShader = agregar(programa.vertexShader, {
      common: `
        attribute vec3 muro;
        varying vec3 vMuro;`,
      begin_vertex: 'vMuro = muro;',
    });
    programa.fragmentShader = agregar(programa.fragmentShader, {
      common: `
        varying vec3 vMuro;
        uniform sampler2D manchas;
        uniform vec3 humedad;
        uniform float altoHumedad;
        uniform float fuerza;
        ${hojas ? declararHojas(hojas) : ''}`,
      // Las dos lecturas se repiten cada 21 y cada 3,7 m: juntas no vuelven a coincidir en una cuadra.
      color_fragment: `
        float cal = texture2D(manchas, vMuro.xy * vec2(0.047, 0.061)).r;
        float grano = texture2D(manchas, vMuro.xy * vec2(0.27, 0.23)).r;
        float mojado = 1.0 - smoothstep(0.0, altoHumedad * (0.33 + 0.67 * cal), vMuro.y);
        vec3 gastado = mix(vec3(1.0), humedad, mojado * (0.05 + grano));
        gastado *= 1.0 + 0.16 * (cal - 0.5) + 0.1 * (grano - 0.5);
        diffuseColor.rgb *= max(vec3(0.0), mix(vec3(1.0), gastado, max(vMuro.z, 0.0) * fuerza));
        float brilla = -vMuro.z;
        ${hojas ? LEER_HOJA : ''}`,
      emissivemap_fragment: reflejar('brilla', DE_EDIFICIO),
    });
  };
  if (hojas) material.customProgramCacheKey = () => `muros|${hojas.uniformes.otros.value.length}`;
}
