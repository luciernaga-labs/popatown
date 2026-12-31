import {
  Float32BufferAttribute,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  MeshLambertMaterial,
  type PerspectiveCamera,
  Vector2,
  Vector3,
  type WebGLRenderer,
} from 'three';
import { crearAzar } from '../azar/azar.ts';
import { crearEstreno } from './estreno.ts';
import { agregar } from './programa.ts';
import { LEER_TECHOS, type Techos } from './techos.ts';
import type { Brisa } from './viento.ts';

/** Gotas de un aguacero. */
const GOTAS = { tactil: 1400, computador: 2600 };
/** Metros de la caja donde caen, y cuánto va por delante de la cámara: atrás nadie las ve. */
const [LADO, ALTO, ADELANTE] = [24, 12, 9.6];
/** Metros por debajo de los ojos donde termina la caja. */
const BAJO_LOS_OJOS = 4;
/** Segundos del reloj de las gotas. Cada una cae un número entero de veces en ese rato, y así nada salta. */
const VUELTA = 48;
const CAIDAS = [31, 41] as const;
/** Metros. Una gota se ve como una raya porque cae mientras el ojo la mira. */
const LARGO = 0.5;
const GRUESO = 0.0055;
/** Píxeles. Más delgada titilaría: se aclara en vez de adelgazarse. */
const GRUESO_MINIMO = 1.4;
/** Metros que el viento más fuerte la corre por cada metro que cae. */
const INCLINA = 0.35;

export interface Lluvia {
  readonly malla: Mesh;
  /** Segundos del reloj, de 0 a 1. Los charcos salpican con el mismo. */
  readonly reloj: { readonly value: number };
  /** Pasa el tiempo y dice si se ven gotas. Quieta no hay: una gota detenida se vería rara. */
  poner(lluvia: number, segundos: number, quieta: boolean, camara: PerspectiveCamera): boolean;
}

/** Todas las gotas en un dibujo. Las mueve la tarjeta gráfica, alrededor de quien mira. */
export function crearLluvia(
  pintor: WebGLRenderer,
  techos: Techos,
  { uniformes: { empuje } }: Brisa,
  tactil: boolean,
): Lluvia {
  const cuantas = tactil ? GOTAS.tactil : GOTAS.computador;
  const azar = crearAzar(1, 'lluvia', 'gotas');
  const [desde, hasta] = CAIDAS;
  const geometria = new InstancedBufferGeometry();
  geometria.setIndex([0, 1, 2, 0, 2, 3]);
  geometria.setAttribute(
    'position',
    new Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3),
  );
  // Hacia arriba, como el humo: así la luz no cambia al girar la cámara.
  geometria.setAttribute(
    'normal',
    new Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3),
  );
  const sitios = Array.from({ length: cuantas }, () => [
    ...[azar(), azar(), azar()],
    desde + Math.floor(azar() * (hasta - desde + 1)),
  ]).flat();
  geometria.setAttribute('sitio', new InstancedBufferAttribute(Float32Array.from(sitios), 4));
  geometria.instanceCount = cuantas;

  const reloj = { value: 0 };
  const uniformes = {
    ...techos.uniformes,
    empuje,
    reloj,
    centroDeGotas: { value: new Vector3() },
    /** Metros que mide un píxel a un metro de la cámara. */
    pixel: { value: 0.001 },
    fuerza: { value: 1 },
  };
  const material = new MeshLambertMaterial({ color: 0xdfe6ec, transparent: true });
  material.depthWrite = false;
  material.onBeforeCompile = (programa) => {
    Object.assign(programa.uniforms, uniformes);
    programa.vertexShader = agregar(programa.vertexShader, VERTICES);
    programa.fragmentShader = agregar(programa.fragmentShader, PIXELES);
  };
  // Three.js reconoce un programa por el texto de la función de arriba, y el humo tiene una igual.
  material.customProgramCacheKey = () => 'gotas';
  const malla = new Mesh(geometria, material);
  // Las gotas no están donde dice la geometría.
  malla.frustumCulled = false;
  malla.renderOrder = 2;

  const estrenar = crearEstreno([material]);
  const adelante = new Vector3();
  const tamano = new Vector2();
  return {
    malla,
    reloj,
    poner(lluvia, segundos, quieta, camara) {
      const lista = estrenar();
      reloj.value = (reloj.value + segundos / VUELTA) % 1;
      const caen = lluvia > 0 && !quieta;
      malla.visible = caen || !lista;
      if (!caen) return false;
      geometria.instanceCount = Math.ceil(cuantas * lluvia ** 0.8);
      uniformes.fuerza.value = 0.55 + 0.45 * lluvia;
      camara.getWorldDirection(adelante).setY(0);
      if (adelante.lengthSq() > 0) adelante.setLength(ADELANTE);
      uniformes.centroDeGotas.value.copy(camara.position).add(adelante);
      const alto = pintor.getDrawingBufferSize(tamano).y || 1;
      uniformes.pixel.value = (2 * Math.tan((camara.fov * Math.PI) / 360)) / alto;
      return true;
    },
  };
}

const metros = (valor: number) => valor.toFixed(4);

const VERTICES = {
  common: `
    attribute vec4 sitio;
    uniform vec3 centroDeGotas;
    uniform vec2 empuje;
    uniform float reloj, pixel, fuerza;
    varying float vTapa;
    varying float vPunta;
    ${LEER_TECHOS}
    // Dónde queda en la caja. La cuenta sale de la ciudad y no de la cámara: al andar, las gotas no la siguen.
    float enCaja(float lugar, float centro, float lado) {
      return centro + mod(lugar - centro + lado * 0.5, lado) - lado * 0.5;
    }`,
  begin_vertex: `
    vPunta = position.y;
    float bajo = centroDeGotas.y + ${metros(ALTO / 2 - BAJO_LOS_OJOS)};
    float y = enCaja((sitio.y - fract(reloj * sitio.w)) * ${metros(ALTO)}, bajo, ${metros(ALTO)});
    vec2 corre = empuje * ${metros(INCLINA)};
    vec2 pie = sitio.xz * ${metros(LADO)} - corre * y;
    vec3 gota = vec3(
      enCaja(pie.x, centroDeGotas.x, ${metros(LADO)}), y, enCaja(pie.y, centroDeGotas.z, ${metros(LADO)}));
    vec3 cae = normalize(vec3(-corre.x, 1.0, -corre.y));
    vec3 alOjo = cameraPosition - gota;
    float lejos = length(alOjo);
    float minimo = ${metros(GRUESO_MINIMO)} * pixel * lejos;
    float grueso = max(${metros(GRUESO)}, minimo);
    vec2 alBorde = abs(gota.xz - centroDeGotas.xz) / ${metros(LADO / 2)};
    vTapa = fuerza * sqrt(${metros(GRUESO)} / grueso) * smoothstep(0.8, 2.2, lejos)
      * (1.0 - smoothstep(0.75, 1.0, max(alBorde.x, alBorde.y)))
      * step(techoEn(gota.xz), gota.y);
    // Lo que no se ve se encoge a nada: si no, se pintaría igual.
    float hay = step(0.01, vTapa);
    vec3 lado = normalize(cross(cae, alOjo));
    transformed = gota + (lado * position.x * grueso * 0.5 + cae * position.y * ${metros(LARGO)}) * hay;`,
};

const PIXELES = {
  common: `
    varying float vTapa;
    varying float vPunta;`,
  color_fragment: 'diffuseColor.a *= vTapa * 0.8 * (1.0 - smoothstep(0.3, 1.0, vPunta));',
};
