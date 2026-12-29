import {
  type BufferGeometry,
  CircleGeometry,
  Color,
  DoubleSide,
  Float32BufferAttribute,
  Frustum,
  Group,
  InstancedMesh,
  Matrix4,
  MeshBasicMaterial,
  MeshLambertMaterial,
  type PerspectiveCamera,
  Sphere,
  Vector3,
} from 'three';
import type { Ciudad } from '../ciudad/contrato.ts';
import { caminar, type Hueso, type Postura, pararse } from '../gente/andar.ts';
import { type Aspecto, vestir } from '../gente/aspecto.ts';
import { esquivar } from '../gente/esquivar.ts';
import { EN_REPOSO, gestoDe } from '../gente/gesto.ts';
import { type Caminante, limitar, poblar } from '../gente/persona.ts';
import { quedarse } from '../gente/quedarse.ts';
import { trazarRutas } from '../gente/rutas.ts';
import { type Ocupante, ocupar } from '../gente/sitio.ts';
import type { Vector } from '../malla/malla.ts';
import type { Proyeccion, Punto } from '../mapa/proyeccion.ts';
import type { ParteDeSuelo } from '../suelo/repartir.ts';
import { abrirFalda, crearPartes, type Parte } from './cuerpo.ts';

/** Metros. Más lejos alguien mide unos tres puntos en pantalla: no vale la pena moverlo. */
const LEJOS = 400;
/** Caminantes en un aparato táctil. Quienes están en un sitio salen todos. */
const CAMINANTES_EN_CELULAR = 14;
const ZAPATO = 0x2a2725;
/** Metros. La separa del piso para que no parpadee. */
const ALTO_MANCHA = 0.015;
/** Metros. Más cerca, la cámara vería a la persona por dentro. */
const EN_LA_CARA = 0.5;

export interface GenteEnEscena {
  readonly grupo: Group;
  /**
   * Pone a todos donde van en ese segundo. Quietos, no se mueven de ahí. Si hay un jugador, quien
   * camina lo esquiva y quien aun así le quede en la cara no se dibuja.
   */
  mover(segundos: number, quietos: boolean, jugador?: Punto): void;
  /** Si la cámara alcanza a ver a alguien. No sabe si un edificio lo tapa. */
  seVe(camara: PerspectiveCamera): boolean;
}

/** Qué hueso sigue cada parte, de qué color es y quién la lleva. */
interface Pieza {
  readonly parte: Parte;
  readonly huesos: (postura: Postura) => readonly Hueso[];
  readonly color: (aspecto: Aspecto) => number;
  readonly lleva?: (aspecto: Aspecto) => boolean;
  /** Cuánto se estira hacia adelante y atrás: 1 es lo normal. */
  readonly fondo?: (postura: Postura) => number;
}

const PIEZAS: readonly Pieza[] = [
  { parte: 'tronco', huesos: ({ tronco }) => [tronco], color: ({ arriba }) => arriba },
  { parte: 'cabeza', huesos: ({ cabeza }) => [cabeza], color: ({ piel }) => piel },
  {
    parte: 'peloCorto',
    huesos: ({ cabeza }) => [cabeza],
    color: ({ pelo }) => pelo,
    lleva: ({ peloLargo }) => !peloLargo,
  },
  {
    parte: 'peloLargo',
    huesos: ({ cabeza }) => [cabeza],
    color: ({ pelo }) => pelo,
    lleva: ({ peloLargo }) => peloLargo,
  },
  {
    parte: 'sombrero',
    huesos: ({ cabeza }) => [cabeza],
    color: ({ sombrero = 0 }) => sombrero,
    lleva: ({ sombrero }) => sombrero !== undefined,
  },
  {
    parte: 'falda',
    huesos: faldaDe,
    color: ({ abajo }) => abajo,
    lleva: ({ falda }) => falda,
    fondo: abrirFalda,
  },
  {
    parte: 'muslo',
    huesos: ({ muslos }) => muslos,
    color: ({ falda, piel, abajo }) => (falda ? piel : abajo),
  },
  {
    parte: 'pierna',
    huesos: ({ piernas }) => piernas,
    color: ({ falda, piel, abajo }) => (falda ? piel : abajo),
  },
  { parte: 'pie', huesos: ({ pies }) => pies, color: () => ZAPATO },
  { parte: 'brazo', huesos: ({ brazos }) => brazos, color: ({ arriba }) => arriba },
  { parte: 'antebrazo', huesos: ({ antebrazos }) => antebrazos, color: ({ piel }) => piel },
];

/** Dibuja a la gente con una malla por parte del cuerpo, repetida para todos. */
export function crearGente(
  ciudad: Ciudad,
  suelo: readonly ParteDeSuelo[],
  proyeccion: Proyeccion,
  tactil: boolean,
): GenteEnEscena {
  const grupo = new Group();
  const vacio = { grupo, mover() {}, seVe: () => false };
  if (!ciudad.gente) return vacio;
  const { semilla } = ciudad.gente;
  const caminantes = poblar(ciudad, trazarRutas(ciudad, suelo, proyeccion), semilla);
  const personas = [
    ...(tactil ? limitar(caminantes, CAMINANTES_EN_CELULAR, semilla) : caminantes),
    ...ocupar(ciudad, suelo, proyeccion, semilla),
  ];
  if (personas.length === 0) return vacio;
  const aspectos = vestir(ciudad.gente, personas);

  const partes = crearPartes();
  const material = new MeshLambertMaterial({ side: DoubleSide });
  const mallas = PIEZAS.flatMap(({ parte, huesos, color, lleva = () => true, fondo = () => 1 }) => {
    const quienes = aspectos.flatMap((aspecto, i) => (lleva(aspecto) ? [i] : []));
    if (quienes.length === 0) return [];
    const porPersona = PARES.has(parte) ? 2 : 1;
    const malla = repetir(partes[parte], material, quienes.length * porPersona);
    // La sombra de los edificios sí les cae encima. La suya es la mancha: si dieran sombra, habría
    // que rehacer el mapa en cada cuadro.
    malla.receiveShadow = true;
    const tono = new Color();
    for (const [orden, i] of quienes.entries()) {
      const aspecto = aspectos[i];
      if (!aspecto) continue;
      tono.setHex(color(aspecto));
      for (let j = 0; j < porPersona; j++) malla.setColorAt(orden * porPersona + j, tono);
    }
    return [{ malla, huesos, fondo, quienes, porPersona }];
  });
  const manchas = crearManchas(personas.length);
  grupo.add(...mallas.map(({ malla }) => malla), manchas);

  const esferas = personas.map(() => new Sphere(new Vector3(), 1.1));
  const cono = new Frustum();
  const vista = new Matrix4();
  const matriz = new Matrix4();
  /** Metros que cada quien va apartado de su ruta. */
  const apartados = personas.map(() => 0);
  let ultimo = 0;
  /** A dónde se corre cada quien. Si no hay sitio, falta. */
  const correrse = (
    i: number,
    { tronco }: Postura,
    pasaron: number,
    jugador?: Punto,
  ): Punto | undefined => {
    const recorrido = personas[i]?.recorrido;
    if (!recorrido || !jugador) return SIN_CORRERSE;
    const [x, , z] = tronco.origen;
    let corrido = SIN_CORRERSE;
    if (recorrido.tipo !== 'sitio') {
      const { desde, hasta, largo } = recorrido;
      const metros = esquivar(recorrido, { x, z }, jugador, apartados[i] ?? 0, pasaron);
      apartados[i] = metros;
      corrido = {
        x: ((desde.z - hasta.z) / largo) * metros,
        z: ((hasta.x - desde.x) / largo) * metros,
      };
    }
    const lejos = Math.hypot(x + corrido.x - jugador.x, z + corrido.z - jugador.z);
    return lejos < EN_LA_CARA ? undefined : corrido;
  };
  return {
    grupo,
    mover(segundos, quietos, jugador) {
      const pasaron = segundos - ultimo;
      ultimo = segundos;
      if (!jugador) apartados.fill(0);
      const posturas = personas.map((persona, i) => posar(persona, aspectos[i], segundos, quietos));
      const corridos = posturas.map((postura, i) => correrse(i, postura, pasaron, jugador));
      for (const { malla, huesos, fondo, quienes, porPersona } of mallas) {
        for (const [orden, i] of quienes.entries()) {
          const [postura, aspecto] = [posturas[i], aspectos[i]];
          if (!postura || !aspecto) continue;
          for (const [j, hueso] of huesos(postura).entries()) {
            acomodar(matriz, hueso, aspecto, fondo(postura), corridos[i]);
            malla.setMatrixAt(orden * porPersona + j, matriz);
          }
        }
        malla.instanceMatrix.needsUpdate = true;
      }
      for (const [i, postura] of posturas.entries()) {
        const [x, y, z] = postura.tronco.origen;
        esferas[i]?.center.set(x, y, z);
        const piso = personas[i]?.recorrido.nivel ?? 0;
        const corrido = corridos[i];
        if (corrido) matriz.makeTranslation(x + corrido.x, piso + ALTO_MANCHA, z + corrido.z);
        else matriz.copy(SIN_DIBUJAR);
        manchas.setMatrixAt(i, matriz);
      }
      manchas.instanceMatrix.needsUpdate = true;
    },
    seVe(camara) {
      camara.updateMatrixWorld();
      cono.setFromProjectionMatrix(
        vista.multiplyMatrices(camara.projectionMatrix, camara.matrixWorldInverse),
      );
      return esferas.some(
        (esfera) =>
          esfera.center.distanceTo(camara.position) < LEJOS && cono.intersectsSphere(esfera),
      );
    },
  };
}

/** De pie cuelga del tronco; sentada sigue las piernas. */
function faldaDe({ sentada, tronco, muslos: [izquierdo, derecho] }: Postura): readonly Hueso[] {
  if (!sentada) return [tronco];
  const promedio = (a: Vector, b: Vector): Vector => [
    (a[0] + b[0]) / 2,
    (a[1] + b[1]) / 2,
    (a[2] + b[2]) / 2,
  ];
  return [
    {
      origen: tronco.origen,
      arriba: promedio(izquierdo.arriba, derecho.arriba),
      frente: promedio(izquierdo.frente, derecho.frente),
    },
  ];
}

const SIN_CORRERSE: Punto = { x: 0, z: 0 };
/** Todo queda en un punto, que no pinta nada. */
const SIN_DIBUJAR = new Matrix4().makeScale(0, 0, 0);

const PARES: ReadonlySet<Parte> = new Set(['muslo', 'pierna', 'pie', 'brazo', 'antebrazo']);

function posar(
  persona: Caminante | Ocupante,
  aspecto: Aspecto | undefined,
  segundos: number,
  quietos: boolean,
): Postura {
  if (!aspecto) throw new Error(`${persona.id} no tiene aspecto`);
  if (!('velocidad' in persona)) {
    return quedarse(persona, aspecto, quietos ? EN_REPOSO : gestoDe(persona, segundos));
  }
  return quietos ? pararse(persona, aspecto, segundos) : caminar(persona, aspecto, segundos);
}

function repetir(geometria: BufferGeometry, material: MeshLambertMaterial, veces: number) {
  const malla = new InstancedMesh(geometria, material, veces);
  // Three.js guarda la caja del primer cuadro, y la gente se sale de ella.
  malla.frustumCulled = false;
  return malla;
}

/** Una mancha redonda que se desvanece hacia el borde. */
function crearManchas(cuantas: number): InstancedMesh {
  const circulo = new CircleGeometry(0.36, 10).rotateX(-Math.PI / 2);
  const { count } = circulo.getAttribute('position');
  // El primer punto es el centro; los demás van en el borde.
  const colores = Array.from({ length: count }, (_, i) => [0, 0, 0, i === 0 ? 0.5 : 0]).flat();
  circulo.setAttribute('color', new Float32BufferAttribute(colores, 4));
  const material = new MeshBasicMaterial({
    vertexColors: true,
    transparent: true,
    depthWrite: false,
  });
  const malla = new InstancedMesh(circulo, material, cuantas);
  malla.frustumCulled = false;
  return malla;
}

const escala = new Vector3();
const arriba = new Vector3();
const lado = new Vector3();
const frente = new Vector3();
const poner = (destino: Vector3, [x, y, z]: Vector) => destino.set(x, y, z);

function acomodar(
  matriz: Matrix4,
  hueso: Hueso,
  { altura, grosor }: Aspecto,
  fondo: number,
  corrido: Punto | undefined,
): void {
  if (!corrido) {
    matriz.copy(SIN_DIBUJAR);
    return;
  }
  poner(arriba, hueso.arriba);
  lado.crossVectors(arriba, poner(frente, hueso.frente)).normalize();
  frente.crossVectors(lado, arriba);
  matriz.makeBasis(lado, arriba, frente);
  matriz.scale(escala.set(altura * grosor, altura, altura * grosor * fondo));
  const [x, y, z] = hueso.origen;
  matriz.setPosition(x + corrido.x, y, z + corrido.z);
}
