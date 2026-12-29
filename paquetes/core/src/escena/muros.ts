import {
  type BufferGeometry,
  Color,
  DataTexture,
  Float32BufferAttribute,
  LinearFilter,
  LinearMipmapLinearFilter,
  type MeshLambertMaterial,
  RedFormat,
  RepeatWrapping,
} from 'three';
import { crearAzar } from '../azar/azar.ts';
import type { Desgaste } from '../ciudad/contrato.ts';
import type { Gasto } from '../edificio/desgaste.ts';

const LADO = 128;
/** Celdas a lo ancho de cada capa de ruido: de la mancha grande al grano. Cada una pesa la mitad. */
const CAPAS = [4, 9, 21, 43];
/** Fija: la misma mancha en cada carga y en cada equipo. */
const SEMILLA = 1;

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

/** Pone código después de las partes de Three.js. Si una ya no existe, falla: el muro quedaría liso sin avisar. */
function agregar(programa: string, partes: Readonly<Record<string, string>>): string {
  return Object.entries(partes).reduce((junto, [parte, codigo]) => {
    const marca = `#include <${parte}>`;
    if (!junto.includes(marca)) throw new Error(`Three.js ya no trae ${marca} en su material.`);
    return junto.replace(marca, [marca, codigo].join('\n'));
  }, programa);
}

/** Ruido suave que se repite sin costura. */
function crearManchas(): DataTexture {
  const capas = CAPAS.map((celdas, i) => {
    const azar = crearAzar(SEMILLA, 'muros', `${i}`);
    const rejilla = Array.from({ length: celdas * celdas }, azar);
    return { celdas, peso: 0.5 ** i, rejilla };
  });
  const total = capas.reduce((suma, { peso }) => suma + peso, 0);
  const datos = Uint8Array.from({ length: LADO * LADO }, (_, i) => {
    const [x, y] = [(i % LADO) / LADO, Math.floor(i / LADO) / LADO];
    const suma = capas.reduce(
      (junto, { celdas, peso, rejilla }) =>
        junto + peso * leer(rejilla, celdas, x * celdas, y * celdas),
      0,
    );
    return Math.round((suma / total) * 255);
  });
  const textura = new DataTexture(datos, LADO, LADO, RedFormat);
  textura.wrapS = textura.wrapT = RepeatWrapping;
  textura.magFilter = LinearFilter;
  // Sin las versiones pequeñas, las manchas titilarían de lejos.
  textura.minFilter = LinearMipmapLinearFilter;
  textura.generateMipmaps = true;
  textura.needsUpdate = true;
  return textura;
}

/** El valor entre las cuatro puntas de la celda. La última celda se une con la primera. */
function leer(rejilla: readonly number[], celdas: number, x: number, y: number): number {
  const [ix, iy] = [Math.floor(x), Math.floor(y)];
  const [tx, ty] = [curva(x - ix), curva(y - iy)];
  const en = (dx: number, dy: number) =>
    rejilla[((iy + dy) % celdas) * celdas + ((ix + dx) % celdas)] ?? 0;
  const fila = (dy: number) => en(0, dy) * (1 - tx) + en(1, dy) * tx;
  return fila(0) * (1 - ty) + fila(1) * ty;
}

const curva = (t: number) => t * t * (3 - 2 * t);
