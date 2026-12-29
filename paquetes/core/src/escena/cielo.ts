import {
  BackSide,
  BoxGeometry,
  Color,
  DataTexture,
  LinearFilter,
  LinearMipmapLinearFilter,
  LinearSRGBColorSpace,
  Mesh,
  RedFormat,
  RepeatWrapping,
  ShaderMaterial,
  Vector2,
  Vector3,
} from 'three';
import type { Ambiente, Luz } from '../ciudad/contrato.ts';
import { crearManchas } from '../luz/nubes.ts';

const LADO_DE_LAS_NUBES = 256;

export interface Cielo {
  readonly malla: Mesh;
  /** `sol` dice hacia dónde está y `fuerza`, de 0 a 1, cuánto alumbra. */
  poner(ambiente: Ambiente, sol: Vector3, fuerza: number): void;
}

/**
 * El cielo: tres colores, el sol y nubes que solo dependen de la hora. Se pinta de último y al
 * fondo, así que no gasta en lo que tapan los edificios.
 */
export function crearCielo({ vueltas, inicio }: Luz['nubes']): Cielo {
  const nubes = new DataTexture(
    crearManchas(LADO_DE_LAS_NUBES),
    LADO_DE_LAS_NUBES,
    LADO_DE_LAS_NUBES,
    RedFormat,
  );
  nubes.wrapS = nubes.wrapT = RepeatWrapping;
  nubes.magFilter = LinearFilter;
  nubes.minFilter = LinearMipmapLinearFilter;
  nubes.generateMipmaps = true;
  nubes.needsUpdate = true;
  const colores = {
    alto: { value: new Color() },
    medio: { value: new Color() },
    horizonte: { value: new Color() },
    borde: { value: new Color() },
    centro: { value: new Color() },
    colorDelSol: { value: new Color() },
  };
  const [haciaElSol, corrida] = [new Vector3(), new Vector2()];
  const datos = {
    ...colores,
    nubes: { value: nubes },
    cantidad: { value: 0 },
    corrida: { value: corrida },
    haciaElSol: { value: haciaElSol },
    fuerza: { value: 0 },
  };
  const material = new ShaderMaterial({
    uniforms: datos,
    vertexShader: VERTICES,
    fragmentShader: PUNTOS,
    side: BackSide,
    depthWrite: false,
    toneMapped: false,
    fog: false,
  });
  const malla = new Mesh(new BoxGeometry(100, 100, 100), material);
  malla.frustumCulled = false;
  malla.renderOrder = 1;
  return {
    malla,
    poner({ hora, sol, cielo, nubes: { borde, centro, cantidad } }, hacia, fuerza) {
      const pares = { ...cielo, borde, centro, colorDelSol: sol.color };
      for (const [nombre, { value }] of Object.entries(colores)) {
        // Se guardan como salen en pantalla: así el color de la ciudad es justo el que se ve.
        value.setHex(pares[nombre as keyof typeof colores], LinearSRGBColorSpace);
      }
      datos.cantidad.value = cantidad;
      datos.fuerza.value = fuerza;
      haciaElSol.copy(hacia);
      const dia = hora / 24;
      corrida.set((inicio[0] + dia * vueltas[0]) % 1, (inicio[1] + dia * vueltas[1]) % 1);
    },
  };
}

const VERTICES = `
varying vec3 vHacia;
void main() {
  vHacia = position;
  vec4 lugar = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0);
  gl_Position = lugar.xyww;
}`;

const PUNTOS = `
uniform vec3 alto, medio, horizonte, borde, centro, colorDelSol, haciaElSol;
uniform sampler2D nubes;
uniform float cantidad, fuerza;
uniform vec2 corrida;
varying vec3 vHacia;
void main() {
  vec3 hacia = normalize(vHacia);
  float altura = max(hacia.y, 0.0);
  vec3 color = mix(horizonte, medio, smoothstep(0.0, 0.24, altura));
  color = mix(color, alto, smoothstep(0.2, 1.0, altura));

  float cerca = max(dot(hacia, haciaElSol), 0.0);
  float halo = 0.45 * pow(cerca, 24.0) + 0.25 * pow(cerca, 5.0) * (1.0 - haciaElSol.y);
  color = mix(color, colorDelSol, halo * fuerza);
  color = mix(color, vec3(1.0), smoothstep(0.9995, 0.9998, cerca) * fuerza);

  // Un techo plano visto desde abajo: hacia el horizonte las nubes se juntan.
  vec2 lugar = hacia.xz / (altura + 0.18) * 0.35 - corrida;
  float mancha = texture2D(nubes, lugar).r * 0.72 + texture2D(nubes, lugar * 3.0).r * 0.28;
  float corte = mix(1.1, -0.15, cantidad);
  float tapa = smoothstep(corte - 0.08, corte + 0.14, mancha) * smoothstep(0.0, 0.2, altura);
  float grosor = smoothstep(corte, corte + 0.5, mancha);
  vec3 nube = mix(borde, centro, grosor);
  nube = mix(nube, colorDelSol, 0.35 * pow(cerca, 8.0) * fuerza * (1.0 - grosor));
  color = mix(color, nube, tapa * 0.92);

  // Un grano que no se ve y evita franjas en los degradados oscuros.
  float grano = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
  gl_FragColor = vec4(color + (grano - 0.5) / 255.0, 1.0);
}`;
