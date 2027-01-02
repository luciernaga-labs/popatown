import {
  BufferAttribute,
  BufferGeometry,
  type Camera,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshLambertMaterial,
  Vector3,
} from 'three';
import type { Arbol, Ciudad } from '../ciudad/contrato.ts';
import type { Caja } from '../malla/cajas.ts';
import type { Proyeccion } from '../mapa/proyeccion.ts';
import { levantarArbol } from '../objetos/arbol.ts';
import { BORDE, repartirDetalle, triangulosVisibles } from '../objetos/detalle.ts';
import type { Follaje } from '../objetos/follaje.ts';
import { pieDeArbol, type Relieve } from '../suelo/relieve.ts';
import { coloresCortos } from './geometria.ts';
import { agregar } from './programa.ts';
import { type Brisa, ONDAS } from './viento.ts';

/** Máximo de triángulos entre todos los árboles. */
const TOPE_CELULAR = 45_000;
const TOPE_COMPUTADOR = 90_000;
/** Las hojas miden menos que esto del centro a la punta, en metros. */
const HOJA_MAXIMA = 8;
/** Metros. Una hoja se encoge al acercarse a la cámara, para no verla cortada en la cara. */
const EN_LA_CARA = { nada: '0.3', toda: '1.0' };

export interface ArbolesEnEscena {
  /** Tiene todos sus árboles desde el comienzo, sin nada adentro. */
  readonly grupo: Group;
  /** Levanta los que faltan, o solo los que `cuales` escoja. Entre uno y otro llama a `ceder`. */
  levantar(ceder: () => Promise<void>, cuales?: (caja: Caja) => boolean): Promise<void>;
}

/**
 * Siembra los árboles. Cada uno pierde hojas al alejarse y las que quedan crecen, así que no hay un
 * salto entre una versión de cerca y otra de lejos. La sombra siempre sale del árbol completo.
 */
export function crearArboles(
  { arboles = [], especies = {} }: Ciudad,
  relieve: Pick<Relieve, 'partes' | 'alturaEn' | 'terrenoEn'>,
  proyeccion: Proyeccion,
  tactil: boolean,
  brisa: Brisa,
): ArbolesEnEscena {
  const grupo = new Group();
  const tope = tactil ? TOPE_CELULAR : TOPE_COMPUTADOR;
  const vacia = aGeometria(SIN_HOJAS);
  const faltan = new Set(
    arboles.flatMap((arbol) => {
      const especie = especies[arbol.especie];
      if (!especie) return [];
      const pie = proyeccion.aMetros(arbol.en);
      const detalle = { value: 1 };
      const planta = new Mesh(vacia, crearMaterial(detalle, arbol.altura, brisa));
      planta.position.set(pie.x, pieDeArbol(relieve, pie), pie.z);
      planta.visible = false;
      planta.castShadow = true;
      grupo.add(planta);
      return [{ planta, detalle, arbol, especie }];
    }),
  );
  const plantas: {
    readonly planta: Mesh;
    readonly detalle: { value: number };
    readonly tamano: Pick<Follaje, 'triangulosDeMadera' | 'triangulosDeHojas'>;
    readonly arbol: Arbol;
  }[] = [];

  const ojo = new Vector3();
  const anterior = new Vector3(Number.NaN);
  const repartir = (camara: Camera) => {
    ojo.setFromMatrixPosition(camara.matrixWorld);
    // Todos los árboles preguntan en el mismo cuadro; basta con responder una vez.
    if (ojo.equals(anterior)) return;
    anterior.copy(ojo);
    const distancias = plantas.map(({ planta: { position }, arbol }) => {
      const sobreElPie = ojo.y - position.y;
      const alto = Math.max(arbol.alturaLibre - sobreElPie, 0, sobreElPie - arbol.altura);
      const lejos = Math.hypot(position.x - ojo.x, position.z - ojo.z) - arbol.radioCopa;
      return Math.hypot(Math.max(lejos, 0), alto);
    });
    const partes = repartirDetalle(
      plantas.map(({ tamano }) => tamano),
      distancias,
      tope,
    );
    for (const [i, { detalle }] of plantas.entries()) detalle.value = partes[i] ?? 1;
  };

  return {
    grupo,
    async levantar(ceder, cuales = () => true) {
      for (const falta of faltan) {
        const { planta, detalle, arbol, especie } = falta;
        const { x, z } = planta.position;
        const ancho = arbol.radioCopa;
        if (!cuales({ x0: x - ancho, x1: x + ancho, z0: z - ancho, z1: z + ancho })) continue;
        const follaje = levantarArbol(arbol, especie);
        const { triangulosDeMadera, triangulosDeHojas } = follaje;
        const tamano = { triangulosDeMadera, triangulosDeHojas };
        planta.geometry = aGeometria(follaje);
        planta.onBeforeShadow = () => planta.geometry.setDrawRange(0, Number.POSITIVE_INFINITY);
        planta.onBeforeRender = (_pintor, _mundo, camara) => {
          repartir(camara);
          planta.geometry.setDrawRange(0, triangulosVisibles(tamano, detalle.value) * 3);
        };
        planta.visible = true;
        plantas.push({ planta, detalle, tamano, arbol });
        faltan.delete(falta);
        // Con uno más, los triángulos se reparten otra vez aunque la cámara siga quieta.
        anterior.setScalar(Number.NaN);
        await ceder();
      }
    },
  };
}

const SIN_HOJAS: Follaje = {
  posiciones: new Float32Array(),
  normales: new Float32Array(),
  colores: new Float32Array(),
  hojas: new Float32Array(),
  triangulosDeMadera: 0,
  triangulosDeHojas: 0,
};

/** Los formatos cortos ocupan la mitad. En las hojas, a la normal le bastan 8 bits: en un muro no. */
function aGeometria({ posiciones, normales, colores, hojas }: Follaje): BufferGeometry {
  const geometria = new BufferGeometry();
  const vertices = posiciones.length / 3;
  geometria.setAttribute('position', new Float32BufferAttribute(posiciones, 3));
  const normal = new Int8Array(vertices * 4);
  const hoja = new Int16Array(vertices * 4);
  for (let i = 0; i < vertices; i++) {
    for (let k = 0; k < 3; k++) {
      normal[i * 4 + k] = Math.round((normales[i * 3 + k] ?? 0) * 127);
      hoja[i * 4 + k] = Math.round(((hojas[i * 4 + k] ?? 0) / HOJA_MAXIMA) * 32767);
    }
    hoja[i * 4 + 3] = Math.round((hojas[i * 4 + 3] ?? 0) * 32767);
  }
  geometria.setAttribute('normal', new BufferAttribute(normal, 4, true));
  geometria.setAttribute('color', coloresCortos(colores));
  geometria.setAttribute('hoja', new BufferAttribute(hoja, 4, true));
  return geometria;
}

function crearMaterial(
  detalle: { value: number },
  altura: number,
  { uniformes }: Brisa,
): MeshLambertMaterial {
  const material = new MeshLambertMaterial({ vertexColors: true, side: DoubleSide });
  material.onBeforeCompile = (programa) => {
    // La altura va como dato: escrita en el código, todos los árboles usarían la del primero.
    Object.assign(programa.uniforms, uniformes, { detalle, altura: { value: altura } });
    programa.vertexShader = agregar(programa.vertexShader, {
      common: `
        attribute vec4 hoja;
        uniform float detalle;
        uniform float altura;
        ${ONDAS}`,
      // Todo el movimiento sale del centro de la hoja, así que ninguna se estira. La sombra es la del
      // árbol quieto: moverla pediría rehacer el mapa en cada cuadro.
      begin_vertex: `
        float asoma = clamp(1.0 + (detalle - hoja.w) / (${BORDE} * detalle), 0.0, 1.0);
        float crece = pow(detalle, -0.45);
        vec3 alCentro = hoja.xyz * ${HOJA_MAXIMA.toFixed(1)};
        vec3 centro = position + alCentro;
        vec3 lugar = (modelMatrix * vec4(centro, 1.0)).xyz;
        float cabe = smoothstep(${EN_LA_CARA.nada}, ${EN_LA_CARA.toda}, distance(lugar, cameraPosition) - length(alCentro));
        vec3 brazo = -alCentro * asoma * crece * cabe;

        float fuerza = length(empuje);
        float fase = modelMatrix[3].x * 0.13 + modelMatrix[3].z * 0.09;
        float racha = 0.7 + 0.3 * onda(5.0, fase);
        float sube = clamp(centro.y / altura, 0.0, 1.0);
        vec2 tronco = empuje * altura * 0.01 * sube * sube * (0.6 + 0.4 * onda(17.0, fase * 3.0));
        float lejos = min(length(centro.xz) * 0.25, 1.0) * sube;
        vec3 rama = vec3(empuje.x, 0.5 * fuerza, empuje.y) * 0.2 * lejos
          * onda(37.0, dot(lugar, vec3(0.7, 0.5, 0.6)));
        float giro = 0.25 * onda(89.0, dot(lugar, vec3(3.1, 2.3, 2.7)));
        vec3 aleteo = cross(vec3(-empuje.y, 0.0, empuje.x), brazo) * giro;
        transformed = centro + brazo + (vec3(tronco.x, 0.0, tronco.y) + rama + aleteo) * racha;`,
    });
    // Three.js voltea la normal en el revés de la hoja y la dejaría negra.
    programa.fragmentShader = programa.fragmentShader.replace(
      '#include <normal_fragment_begin>',
      'vec3 normal = normalize(vNormal);\nvec3 nonPerturbedNormal = normal;',
    );
  };
  return material;
}
