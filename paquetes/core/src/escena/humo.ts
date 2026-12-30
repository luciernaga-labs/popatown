import {
  type Camera,
  Float32BufferAttribute,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  MeshLambertMaterial,
  PlaneGeometry,
  Sphere,
  Vector3,
} from 'three';
import type { Ciudad } from '../ciudad/contrato.ts';
import { avivar, reunirHumo, SUBE } from '../humo/humo.ts';
import type { Proyeccion } from '../mapa/proyeccion.ts';
import type { Relieve } from '../suelo/relieve.ts';
import { crearEstreno } from './estreno.ts';
import { agregar } from './programa.ts';
import { type Brisa, crearCercania, ONDAS } from './viento.ts';

/** Vidas de una bocanada en una vuelta del reloj del viento: unos cinco segundos cada una. */
const VIDAS = 13;
/** Metros que la corre el viento más fuerte en toda su vida. */
const DERIVA = 2.2;
/** Qué tanto tapa una sola en su centro, antes de desvanecerse. Pasa de 1 porque casi toda está ya abierta. */
const TAPA = 1.4;

export interface Humo {
  readonly malla: Mesh;
  /**
   * Pasa el tiempo y dice si hay humo, según los negocios abiertos. Quieto, no hay: un humo detenido se
   * vería raro.
   */
  poner(abiertos: readonly string[], segundos: number, quieto: boolean): boolean;
  /** Si alguna fuente está cerca y a la vista, prendida o no. */
  seVe(camara: Camera): boolean;
}

/** Todo el humo de la ciudad en un dibujo. */
export function crearHumo(
  ciudad: Ciudad,
  relieve: Pick<Relieve, 'alturaEn'>,
  proyeccion: Proyeccion,
  { uniformes }: Brisa,
): Humo | undefined {
  const fuentes = reunirHumo(ciudad, relieve, proyeccion);
  if (fuentes.length === 0) return undefined;
  const bocanadas = fuentes.flatMap((fuente, i) =>
    fuente.bocanadas.map((bocanada) => ({ ...bocanada, en: fuente.en, i })),
  );
  const porBocanada = (valores: number[], cuantos: number) =>
    new InstancedBufferAttribute(Float32Array.from(valores), cuantos);
  const niveles = porBocanada(
    bocanadas.map(() => 0),
    1,
  );

  const cuadro = new PlaneGeometry(2, 2);
  const geometria = new InstancedBufferGeometry();
  geometria.setIndex(cuadro.index);
  geometria.setAttribute('position', cuadro.getAttribute('position'));
  // Siempre hacia arriba: si mirara a la cámara, el humo cambiaría de luz al girar.
  const haciaArriba = [0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0];
  geometria.setAttribute('normal', new Float32BufferAttribute(haciaArriba, 3));
  geometria.setAttribute(
    'sitio',
    porBocanada(
      bocanadas.flatMap(({ x, z, en }) => [en[0] + x, en[1], en[2] + z]),
      3,
    ),
  );
  geometria.setAttribute(
    'suerte',
    porBocanada(
      bocanadas.flatMap(({ fase, azar }) => [fase, azar]),
      2,
    ),
  );
  geometria.setAttribute('nivel', niveles);
  geometria.instanceCount = bocanadas.length;

  const material = new MeshLambertMaterial({ color: 0xd3d6d9, transparent: true });
  material.depthWrite = false;
  material.onBeforeCompile = (programa) => {
    Object.assign(programa.uniforms, uniformes);
    programa.vertexShader = agregar(programa.vertexShader, VERTICES);
    programa.fragmentShader = agregar(programa.fragmentShader, PIXELES);
  };
  const malla = new Mesh(geometria, material);
  // La caja del cuadro sin mover no dice dónde está el humo.
  malla.frustumCulled = false;
  // Los letreros tampoco guardan profundidad: así uno de atrás no queda pintado encima.
  malla.renderOrder = 1;

  const estrenar = crearEstreno([material]);
  const seVe = crearCercania(
    fuentes.map(({ en: [x, y, z] }) => new Sphere(new Vector3(x, y + SUBE / 2, z), SUBE)),
  );
  let antes = fuentes.map(() => 0);
  return {
    malla,
    seVe,
    poner(abiertos, segundos, quieto) {
      const lista = estrenar();
      const prendidas = fuentes.map(
        ({ negocio }) => !quieto && (negocio === undefined || abiertos.includes(negocio)),
      );
      const ahora = prendidas.map((prendida, i) =>
        quieto ? 0 : avivar(antes[i] ?? 0, prendida, segundos),
      );
      if (ahora.some((nivel, i) => nivel !== antes[i])) {
        for (const [orden, { i }] of bocanadas.entries()) niveles.setX(orden, ahora[i] ?? 0);
        niveles.needsUpdate = true;
        antes = ahora;
      }
      const hay = ahora.some((nivel, i) => nivel > 0 || prendidas[i]);
      malla.visible = hay || !lista;
      return hay;
    },
  };
}

const VERTICES = {
  common: `
    attribute vec3 sitio;
    attribute vec2 suerte;
    attribute float nivel;
    varying vec2 vLado;
    varying vec2 vSuerte;
    varying float vTapa;
    ${ONDAS}`,
  // Queda en metros de la ciudad desde aquí, porque la luz de los faroles se busca con ese lugar.
  begin_vertex: `
    float edad = fract(vuelta * ${VIDAS.toFixed(1)} + suerte.x);
    vLado = position.xy;
    vSuerte = vec2(edad, suerte.y);
    float sube = edad * (1.35 - 0.35 * edad);
    vec3 centro = sitio;
    // Al subir se juntan en un hilo, y luego el viento lo abre.
    centro.y += sube * ${SUBE.toFixed(2)};
    centro.xz += empuje * ${DERIVA.toFixed(2)} * edad * sqrt(edad);
    centro.xz += 0.16 * edad * vec2(onda(11.0, suerte.y * 2.0 - sube * 5.0), onda(9.0, 1.7 - sube * 4.0));
    float radio = mix(0.12, 0.5, edad) * (0.8 + 0.4 * suerte.y);
    float lejos = -(viewMatrix * vec4(centro, 1.0)).z;
    // Pegado a la cara taparía toda la vista.
    vTapa = nivel * ${TAPA.toFixed(2)} * smoothstep(0.0, 0.08, edad) * pow(1.0 - edad, 1.6)
      * smoothstep(0.7, 2.5, lejos);
    // Lo que ya no se ve se encoge a nada: si no, se pintaría igual.
    radio *= step(0.01, vTapa);
    vec3 derecha = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
    vec3 arriba = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
    transformed = centro + (derecha * position.x + arriba * position.y) * radio;`,
};

const PIXELES = {
  common: `
    varying vec2 vLado;
    varying vec2 vSuerte;
    varying float vTapa;`,
  // Un círculo sin borde, roto por unas ondas para que no parezca una bola.
  color_fragment: `
    float borde = max(1.0 - dot(vLado, vLado), 0.0);
    float giro = vSuerte.y * 6.2831853 + vSuerte.x * 1.5;
    vec2 lado = mat2(cos(giro), sin(giro), -sin(giro), cos(giro)) * vLado;
    float roto = 0.75 + 0.25 * sin(lado.x * 4.0 + 1.6 * sin(lado.y * 3.0 + giro));
    diffuseColor.a *= borde * borde * roto * vTapa;`,
};
