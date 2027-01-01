import {
  type Camera,
  Color,
  DepthTexture,
  Group,
  LinearFilter,
  LinearMipmapLinearFilter,
  MeshBasicMaterial,
  NearestFilter,
  type Object3D,
  OrthographicCamera,
  type Scene,
  type Texture,
  UnsignedShortType,
  Vector2,
  Vector3,
  type WebGLRenderer,
  WebGLRenderTarget,
} from 'three';

/** Metros de lado de lo que alcanza el mapa, y puntos: 19 cm cada uno. */
const LADO = 96;
const PUNTOS = 512;
const PUNTO = LADO / PUNTOS;
/** Metros que se aleja quien juega antes de rehacerlo. Le quedan 28 m por delante, y las gotas llegan a 22. */
const SE_REHACE = 20;
/** Metros por encima y por debajo de quien juega que alcanza a medir. */
const [SOBRE, BAJO] = [70, 40];
/** Solo los edificios están en esta capa. */
const CAPA = 1;
/** Qué tan borroso se lee lo cubierto: el borde de un alero queda repartido en casi un metro. */
const BORROSO = 1.7;
const NADA = new Color(0);
const NINGUNA = new Group();

export interface Techos {
  readonly uniformes: {
    readonly techos: { readonly value: DepthTexture };
    /** Blanco donde hay edificio y negro donde no. A diferencia de las alturas, se puede suavizar. */
    readonly cubierto: { readonly value: Texture };
    /** El centro del mapa, x y z, y la altura desde donde mira. */
    readonly centroDeTechos: { readonly value: Vector3 };
  };
  /** Suma edificios. Los que se levanten después se anotan llamando otra vez. */
  anotar(edificios: Object3D): void;
  /** Lo rehace si quien juega se alejó o si hay edificios nuevos. */
  seguir(deQuienMira: Camera): void;
}

/**
 * Qué tan alto es lo primero que toca una gota que cae: los edificios vistos desde arriba, alrededor de quien
 * juega. Con esto no llueve ni se moja debajo de un portal.
 */
export function crearTechos(pintor: WebGLRenderer, mundo: Scene): Techos {
  const mapa = new WebGLRenderTarget(PUNTOS, PUNTOS, {
    generateMipmaps: true,
    minFilter: LinearMipmapLinearFilter,
    magFilter: LinearFilter,
  });
  const alturas = new DepthTexture(PUNTOS, PUNTOS, UnsignedShortType);
  alturas.minFilter = alturas.magFilter = NearestFilter;
  mapa.depthTexture = alturas;
  const medio = LADO / 2;
  const camara = new OrthographicCamera(-medio, medio, medio, -medio, 0, SOBRE + BAJO);
  camara.up.set(0, 0, -1);
  camara.layers.set(CAPA);
  const material = new MeshBasicMaterial({ fog: false });
  const centro = new Vector3();
  const hecho = new Vector2(Number.POSITIVE_INFINITY);
  const fondo = new Color();
  let faltan = true;
  return {
    uniformes: {
      techos: { value: alturas },
      cubierto: { value: mapa.texture },
      centroDeTechos: { value: centro },
    },
    anotar(edificios) {
      edificios.traverse((cosa) => cosa.layers.enable(CAPA));
      faltan = true;
    },
    seguir(deQuienMira) {
      const { x, y, z } = deQuienMira.position;
      if (!faltan && Math.hypot(x - hecho.x, z - hecho.y) < SE_REHACE) return;
      faltan = false;
      hecho.set(x, z);
      // De a puntos enteros: si no, el borde de un alero temblaría al rehacerlo.
      centro.set(Math.round(x / PUNTO) * PUNTO, y + SOBRE, Math.round(z / PUNTO) * PUNTO);
      camara.position.copy(centro);
      camara.lookAt(centro.x, centro.y - 1, centro.z);
      const [antes, suyo] = [pintor.getRenderTarget(), mundo.overrideMaterial];
      mundo.overrideMaterial = material;
      pintor.setRenderTarget(mapa);
      pintor.getClearColor(fondo);
      const opaco = pintor.getClearAlpha();
      pintor.setClearColor(NADA, 1);
      pintor.clear();
      pintor.render(mundo, camara);
      pintor.setRenderTarget(antes);
      pintor.setClearColor(fondo, opaco);
      mundo.overrideMaterial = suyo;
      // Esta cámara no ve las luces, y Three.js armaría otros programas para la sombra como si no hubiera.
      pintor.compile(NINGUNA, deQuienMira, mundo);
    },
  };
}

const EN_MAPA = `vec2(lugar.x - centroDeTechos.x, centroDeTechos.z - lugar.y) / ${LADO.toFixed(1)} + 0.5`;

/** `cubiertoEn` va de 0, a cielo abierto, a 1, bajo techo. Pasa de uno a otro poco a poco. */
export const LEER_CUBIERTO = `
  uniform sampler2D cubierto;
  uniform highp vec3 centroDeTechos;
  float cubiertoEn(highp vec2 lugar) {
    return textureLod(cubierto, ${EN_MAPA}, ${BORROSO.toFixed(1)}).r;
  }`;

/** `techoEn` da la altura del techo en ese punto, y un número muy bajo donde no hay o no se sabe. */
export const LEER_TECHOS = `
  uniform highp sampler2D techos;
  uniform highp vec3 centroDeTechos;
  float techoEn(highp vec2 lugar) {
    highp vec2 enMapa = ${EN_MAPA};
    if (any(lessThan(enMapa, vec2(0.0))) || any(greaterThan(enMapa, vec2(1.0)))) return -1e4;
    highp float fondo = texture2D(techos, enMapa).r;
    return fondo > 0.9999 ? -1e4 : centroDeTechos.y - fondo * ${(SOBRE + BAJO).toFixed(1)};
  }`;
