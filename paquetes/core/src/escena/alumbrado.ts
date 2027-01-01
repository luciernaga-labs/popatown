import {
  Color,
  CustomBlending,
  DataTexture,
  DataUtils,
  HalfFloatType,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  LinearFilter,
  type Material,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  type Object3D,
  OneFactor,
  OneMinusSrcColorFactor,
  PlaneGeometry,
  RedFormat,
  ShaderMaterial,
  Vector4,
} from 'three';
import { type FocoPuesto, reunirFocos } from '../alumbrado/focos.ts';
import { encendido } from '../alumbrado/horario.ts';
import { type Cuadricula, crearMapa, medirCuadricula, medirPisos } from '../alumbrado/mapa.ts';
import { crearVentanas } from '../alumbrado/ventanas.ts';
import type { Alumbrado, Ciudad } from '../ciudad/contrato.ts';
import { MAXIMO_DE_GRUPOS as CANALES } from '../ciudad/limites.ts';
import type { Apoyos } from '../edificio/apoyo.ts';
import type { Proyeccion } from '../mapa/proyeccion.ts';
import type { Relieve } from '../suelo/relieve.ts';
import { aGeometria } from './geometria.ts';
import { agregar } from './programa.ts';

/**
 * Veces por hora de la ciudad que se mira qué prendió. Al anochecer son unas 8 por segundo: basta
 * para que cada bombilla caliente poco a poco sin subir el mapa en cada cuadro.
 */
const VECES_POR_HORA = 600;

/** Metros por punto del mapa de luz. El charco de un farol de pared tiene unos 4 de lado a lado. */
const PUNTO_DE_LUZ = 1;
/** Lo mismo para la altura del piso, que cambia despacio. */
const PUNTO_DE_PISO = 4;

export interface LucesDeNoche {
  /** Los halos de los faroles y las ventanas encendidas. Solo se ven cuando alguno está prendido. */
  readonly mallas: readonly Mesh[];
  /** Hace que un material reciba la luz. Va después de cualquier otro cambio a su programa. */
  alumbrar(material: Material): void;
  /** Prende y apaga lo que toque a esa hora. */
  poner(hora: number): void;
  /** Qué parte de los focos está prendida, de 0 a 1. */
  nivel(): number;
}

/** La luz eléctrica sale de un mapa visto desde arriba: una lectura por píxel, sin importar cuántos focos haya. */
export function crearLucesDeNoche(
  ciudad: Ciudad,
  relieve: Pick<Relieve, 'alturaEn' | 'terrenoEn'>,
  proyeccion: Proyeccion,
  apoyos: Apoyos,
): LucesDeNoche | undefined {
  const alumbrado = ciudad.luz?.alumbrado;
  if (!alumbrado) return undefined;
  const claves = Object.keys(alumbrado.grupos);
  const focos = reunirFocos(ciudad, relieve, proyeccion, apoyos);
  const niveles = focos.map(() => 0);
  const cuadricula = medirCuadricula(focos, PUNTO_DE_LUZ);
  const mapa = crearMapa(cuadricula);
  const textura = new DataTexture(mapa.datos, cuadricula.ancho, cuadricula.alto);
  textura.magFilter = textura.minFilter = LinearFilter;
  textura.needsUpdate = true;
  const uniformes = {
    mapaDeLuz: { value: textura },
    sitioDeLuz: { value: sitioDe(cuadricula) },
    ...uniformesDelPiso(focos, relieve),
    /** Qué parte de los focos está prendida. */
    nivelDeLuz: { value: 0 },
    ...uniformesDe(alumbrado),
  };
  const halos = crearHalos(focos, alumbrado);
  const ventanas = crearVidrios(ciudad, proyeccion, apoyos);

  let vez: number | undefined;
  return {
    mallas: [halos.malla, ventanas.malla],
    alumbrar(material) {
      const [antes, clave] = [material.onBeforeCompile, material.customProgramCacheKey()];
      material.onBeforeCompile = (programa, pintor) => {
        antes.call(material, programa, pintor);
        Object.assign(programa.uniforms, uniformes);
        programa.vertexShader = agregar(programa.vertexShader, VERTICES);
        programa.fragmentShader = agregar(programa.fragmentShader, PIXELES);
      };
      // Three.js reconoce un programa por el texto de esta función, y aquí sería el mismo para todos.
      material.customProgramCacheKey = () => `${clave}|alumbrado`;
    },
    poner(hora) {
      const ahora = Math.floor(hora * VECES_POR_HORA);
      if (ahora === vez) return;
      vez = ahora;
      const horaDeLuz = ahora / VECES_POR_HORA;
      let cambio = false;
      for (const [i, foco] of focos.entries()) {
        const { horario } = alumbrado.grupos[foco.grupo] ?? {};
        const nivel = horario ? encendido(horario, foco.turno, horaDeLuz) : 0;
        const antes = niveles[i] ?? 0;
        if (nivel === antes) continue;
        mapa.sumar(foco, claves.indexOf(foco.grupo), nivel - antes);
        niveles[i] = nivel;
        cambio = true;
      }
      if (cambio) {
        textura.needsUpdate = true;
        halos.poner(niveles);
      }
      uniformes.nivelDeLuz.value = niveles.reduce(
        (suma, nivel) => suma + nivel / niveles.length,
        0,
      );
      const hayFocos = uniformes.nivelDeLuz.value > 0;
      const prendidas = ventanas.poner(horaDeLuz);
      halos.malla.visible = hayFocos;
      ventanas.malla.visible = prendidas;
    },
    nivel: () => uniformes.nivelDeLuz.value,
  };
}

/** Los materiales que reciben luz en todo lo que cuelga de unas cosas, sin repetir. */
export function materialesConLuz(cosas: readonly Object3D[]): Set<MeshLambertMaterial> {
  const materiales = new Set<MeshLambertMaterial>();
  for (const cosa of cosas) {
    cosa.traverse((parte) => {
      if (!(parte instanceof Mesh)) return;
      for (const material of [parte.material].flat()) {
        if (material instanceof MeshLambertMaterial) materiales.add(material);
      }
    });
  }
  return materiales;
}

/** Lo que lleva de metros a un sitio del mapa: la esquina y cuánto mide cada metro. */
const sitioDe = ({ ancho, alto, paso, esquina }: Cuadricula) =>
  new Vector4(esquina.x, esquina.z, 1 / (ancho * paso), 1 / (alto * paso));

/** Va en flotantes de 16 bits: los de 32 no se pueden suavizar en todos los celulares. */
function uniformesDelPiso(focos: readonly FocoPuesto[], { terrenoEn }: Pick<Relieve, 'terrenoEn'>) {
  const cuadricula = medirCuadricula(focos, PUNTO_DE_PISO);
  const { ancho, alto } = cuadricula;
  const pisos = medirPisos(focos, cuadricula, terrenoEn);
  const datos = Uint16Array.from(pisos, DataUtils.toHalfFloat);
  const textura = new DataTexture(datos, ancho, alto, RedFormat, HalfFloatType);
  textura.magFilter = textura.minFilter = LinearFilter;
  textura.needsUpdate = true;
  return { pisosDeLuz: { value: textura }, sitioDePisos: { value: sitioDe(cuadricula) } };
}

/** Cada grupo en su canal. Los que falten quedan en negro. */
function uniformesDe({ grupos }: Alumbrado) {
  const todos = Object.values(grupos);
  const canales = Array.from({ length: CANALES }, (_, i) => todos[i]);
  const alturas = (cual: 0 | 1 | 2 | 3) =>
    new Vector4(...canales.map((grupo) => grupo?.alturas[cual] ?? cual));
  return {
    coloresDeLuz: {
      value: canales.map((grupo) =>
        new Color(grupo?.color ?? 0).multiplyScalar(grupo?.intensidad ?? 0),
      ),
    },
    desdeLuz: { value: alturas(0) },
    llenoLuz: { value: alturas(1) },
    bajaLuz: { value: alturas(2) },
    hastaLuz: { value: alturas(3) },
  };
}

const VERTICES = {
  common: `
    varying vec4 vLuz;
    #ifdef CON_REVES
      varying vec4 vLuzDelReves;
    #endif
    uniform float nivelDeLuz;
    uniform sampler2D pisosDeLuz;
    uniform vec4 sitioDePisos;
    // Un muro lee el mapa 1,2 m hacia afuera: así solo alumbra la cara que mira al farol. Lo que está
    // más alto que un farol y mira al cielo recibe muy poco, y lo que mira al piso, la mitad.
    vec4 luzHacia(vec3 cara, vec3 enMundo) {
      vec2 dondeLee = enMundo.xz + cara.xz * 1.2;
      // De día nadie lo usa, y así no se lee la textura.
      float sobreElPiso = nivelDeLuz > 0.0
        ? enMundo.y - texture2D(pisosDeLuz, (dondeLee - sitioDePisos.xy) * sitioDePisos.zw).r
        : 0.0;
      float recibe = cara.y > 0.0
        ? mix(1.0, 0.15, smoothstep(0.3, 0.8, cara.y) * step(3.0, sobreElPiso))
        : mix(1.0, 0.5, smoothstep(0.3, 0.8, -cara.y));
      return vec4(dondeLee, sobreElPiso, recibe);
    }`,
  project_vertex: `
    vec4 enMundo = vec4(transformed, 1.0);
    #ifdef USE_BATCHING
      enMundo = batchingMatrix * enMundo;
    #endif
    #ifdef USE_INSTANCING
      enMundo = instanceMatrix * enMundo;
    #endif
    enMundo = modelMatrix * enMundo;
    vec3 cara = transformDirectionByInverseViewMatrix(transformedNormal, viewMatrix);
    vLuz = luzHacia(cara, enMundo.xyz);
    #ifdef CON_REVES
      vLuzDelReves = luzHacia(-cara, enMundo.xyz);
    #endif`,
};

const PIXELES = {
  // El piso mojado pregunta por `CON_ALUMBRADO` antes de reflejar los faroles.
  common: `
    #define CON_ALUMBRADO
    varying vec4 vLuz;
    #ifdef CON_REVES
      varying vec4 vLuzDelReves;
    #endif
    uniform sampler2D mapaDeLuz;
    uniform vec4 sitioDeLuz;
    uniform float nivelDeLuz;
    uniform vec3 coloresDeLuz[${CANALES}];
    uniform vec4 desdeLuz, llenoLuz, bajaLuz, hastaLuz;
    vec4 leerLuz(vec2 metros) {
      return texture2D(mapaDeLuz, (metros - sitioDeLuz.xy) * sitioDeLuz.zw);
    }`,
  emissivemap_fragment: `
    if (nivelDeLuz > 0.0) {
      vec4 suya = vLuz;
      #ifdef CON_REVES
        if (!gl_FrontFacing) suya = vLuzDelReves;
      #endif
      vec4 luz = leerLuz(suya.xy);
      vec4 altura = vec4(suya.z);
      luz *= luz * smoothstep(desdeLuz, llenoLuz, altura) * (1.0 - smoothstep(bajaLuz, hastaLuz, altura));
      totalEmissiveRadiance += diffuseColor.rgb * suya.w
        * (coloresDeLuz[0] * luz.r + coloresDeLuz[1] * luz.g + coloresDeLuz[2] * luz.b + coloresDeLuz[3] * luz.a);
      #ifdef USE_COLOR
        totalEmissiveRadiance += diffuseColor.rgb * (1.0 - vColor.a) * nivelDeLuz;
      #endif
    }`,
};

/** Cuántas veces el radio de la lámpara mide el halo. */
const HALO = 7;

/** Cuadros que miran a la cámara, todos en un dibujo. El centro tapa el globo y lo deja encendido. */
function crearHalos(focos: readonly FocoPuesto[], { grupos }: Alumbrado) {
  const conLampara = focos.flatMap(({ grupo, en, lampara }, i) =>
    lampara ? [{ i, color: new Color(grupos[grupo]?.color ?? 0), en, lampara }] : [],
  );
  const sitios = conLampara.flatMap(({ en, lampara: { y, radio } }) => [en.x, y, en.z, radio]);
  const tintes = new InstancedBufferAttribute(
    Float32Array.from(conLampara.flatMap(({ color: { r, g, b } }) => [r, g, b, 0])),
    4,
  );
  const geometria = new InstancedBufferGeometry();
  geometria.setIndex(new PlaneGeometry(2, 2).index);
  geometria.setAttribute('position', new PlaneGeometry(2, 2).getAttribute('position'));
  geometria.setAttribute('sitio', new InstancedBufferAttribute(Float32Array.from(sitios), 4));
  geometria.setAttribute('tinte', tintes);
  geometria.instanceCount = conLampara.length;
  const material = new ShaderMaterial({
    vertexShader: VERTICES_DEL_HALO,
    fragmentShader: PIXELES_DEL_HALO,
    transparent: true,
    depthWrite: false,
    // Se suma hasta llegar a blanco y no más: sobre un muro claro, la suma simple lo quemaba.
    blending: CustomBlending,
    blendSrc: OneFactor,
    blendDst: OneMinusSrcColorFactor,
  });
  const malla = new Mesh(geometria, material);
  malla.frustumCulled = false;
  return {
    malla,
    poner(niveles: readonly number[]): void {
      for (const [orden, { i }] of conLampara.entries()) tintes.setW(orden, niveles[i] ?? 0);
      tintes.needsUpdate = true;
    },
  };
}

const VERTICES_DEL_HALO = `
attribute vec4 sitio;
attribute vec4 tinte;
varying vec2 vLado;
varying vec4 vTinte;
varying float vCerca;
void main() {
  vLado = position.xy * ${HALO.toFixed(1)};
  vTinte = tinte;
  vec4 centro = viewMatrix * vec4(sitio.xyz, 1.0);
  // De cerca el halo llenaría la pantalla: queda solo el globo.
  vCerca = smoothstep(1.0, 5.0, -centro.z);
  vec4 lugar = centro + vec4(position.xy * sitio.w * ${HALO.toFixed(1)}, 0.0, 0.0);
  gl_Position = projectionMatrix * lugar;
  // Se compara como si estuviera medio metro más cerca: si no, el propio globo y el muro lo cortarían.
  vec4 cerca = projectionMatrix * vec4(centro.xy, min(centro.z + 0.5, -0.1), 1.0);
  gl_Position.z = cerca.z / cerca.w * gl_Position.w;
}`;

const PIXELES_DEL_HALO = `
varying vec2 vLado;
varying vec4 vTinte;
varying float vCerca;
void main() {
  float lejos = length(vLado);
  float globo = 1.0 - smoothstep(0.75, 1.1, lejos);
  float borde = max(1.0 - lejos / ${HALO.toFixed(1)}, 0.0);
  float halo = borde * borde * borde * 0.3 * vCerca;
  vec3 color = mix(vTinte.rgb, vec3(1.0), 0.45) * globo + vTinte.rgb * halo;
  gl_FragColor = vec4(color * vTinte.w, 1.0);
  #include <colorspace_fragment>
}`;

function crearVidrios(ciudad: Ciudad, proyeccion: Proyeccion, apoyos: Apoyos) {
  const { malla: vidrios, turnos } = crearVentanas(ciudad, proyeccion, apoyos);
  const { color = 0, horario } = ciudad.luz?.alumbrado?.ventanas ?? {};
  const geometria = aGeometria(vidrios);
  const malla = new Mesh(geometria, new MeshBasicMaterial({ color }));
  // Después del muro: van tan pegadas a él que de lejos quedan a la misma profundidad, y gana la última.
  malla.renderOrder = 1;
  return {
    malla,
    /** Van en orden, así que basta con decir hasta dónde se dibuja. Dice si alguna está prendida. */
    poner(hora: number): boolean {
      const prende = ({ turno }: { readonly turno: number }) =>
        horario !== undefined && encendido(horario, turno, hora) > 0.5;
      const primera = turnos.findIndex(prende);
      const inicio = turnos[primera - 1]?.hasta ?? 0;
      const fin = turnos.findLast(prende)?.hasta ?? 1;
      geometria.setDrawRange(inicio * 3, (fin - inicio) * 3);
      return primera >= 0;
    },
  };
}
