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
import type { Ciudad } from '../ciudad/contrato.ts';
import type { Proyeccion } from '../mapa/proyeccion.ts';
import { levantarArbol } from '../objetos/arbol.ts';
import { BORDE, repartirDetalle, triangulosVisibles } from '../objetos/detalle.ts';
import type { Follaje } from '../objetos/follaje.ts';
import { aLineal } from './geometria.ts';

/** Máximo de triángulos entre todos los árboles. */
const TOPE_CELULAR = 45_000;
const TOPE_COMPUTADOR = 90_000;
/** Las hojas miden menos que esto del centro a la punta, en metros. */
const HOJA_MAXIMA = 8;
/** Metros. Una hoja se encoge al acercarse a la cámara, para no verla cortada en la cara. */
const EN_LA_CARA = { nada: '0.3', toda: '1.0' };

/**
 * Siembra los árboles. Cada uno pierde hojas al alejarse y las que quedan crecen, así que no hay un
 * salto entre una versión de cerca y otra de lejos. La sombra siempre sale del árbol completo.
 */
export function crearArboles(
  { arboles = [], especies = {} }: Ciudad,
  proyeccion: Proyeccion,
  tactil: boolean,
): Group {
  const grupo = new Group();
  const tope = tactil ? TOPE_CELULAR : TOPE_COMPUTADOR;
  const plantas = arboles.flatMap((arbol) => {
    const especie = especies[arbol.especie];
    if (!especie) return [];
    const follaje = levantarArbol(arbol, especie);
    const { x, z } = proyeccion.aMetros(arbol.en);
    const detalle = { value: 1 };
    const planta = new Mesh(aGeometria(follaje), crearMaterial(detalle));
    planta.position.set(x, 0, z);
    planta.castShadow = true;
    const { triangulosDeMadera, triangulosDeHojas } = follaje;
    const tamano = { triangulosDeMadera, triangulosDeHojas };
    return [{ planta, detalle, tamano, arbol }];
  });

  const ojo = new Vector3();
  const anterior = new Vector3(Number.NaN);
  const repartir = (camara: Camera) => {
    ojo.setFromMatrixPosition(camara.matrixWorld);
    // Todos los árboles preguntan en el mismo cuadro; basta con responder una vez.
    if (ojo.equals(anterior)) return;
    anterior.copy(ojo);
    const distancias = plantas.map(({ planta: { position }, arbol }) => {
      const alto = Math.max(arbol.alturaLibre - ojo.y, 0, ojo.y - arbol.altura);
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

  for (const { planta, detalle, tamano } of plantas) {
    planta.onBeforeShadow = () => planta.geometry.setDrawRange(0, Number.POSITIVE_INFINITY);
    planta.onBeforeRender = (_pintor, _mundo, camara) => {
      repartir(camara);
      planta.geometry.setDrawRange(0, triangulosVisibles(tamano, detalle.value) * 3);
    };
    grupo.add(planta);
  }
  return grupo;
}

/** Los formatos cortos ocupan la mitad: son cientos de miles de vértices. */
function aGeometria({ posiciones, normales, colores, hojas }: Follaje): BufferGeometry {
  const geometria = new BufferGeometry();
  const vertices = posiciones.length / 3;
  geometria.setAttribute('position', new Float32BufferAttribute(posiciones, 3));
  const normal = new Int8Array(vertices * 4);
  const color = new Uint16Array(vertices * 4);
  const hoja = new Int16Array(vertices * 4);
  const lineales = aLineal(new Float32BufferAttribute(colores, 3));
  for (let i = 0; i < vertices; i++) {
    for (let k = 0; k < 3; k++) {
      normal[i * 4 + k] = Math.round((normales[i * 3 + k] ?? 0) * 127);
      color[i * 4 + k] = Math.round(lineales.getComponent(i, k) * 65535);
      hoja[i * 4 + k] = Math.round(((hojas[i * 4 + k] ?? 0) / HOJA_MAXIMA) * 32767);
    }
    color[i * 4 + 3] = 65535;
    hoja[i * 4 + 3] = Math.round((hojas[i * 4 + 3] ?? 0) * 32767);
  }
  geometria.setAttribute('normal', new BufferAttribute(normal, 4, true));
  geometria.setAttribute('color', new BufferAttribute(color, 4, true));
  geometria.setAttribute('hoja', new BufferAttribute(hoja, 4, true));
  return geometria;
}

function crearMaterial(detalle: { value: number }): MeshLambertMaterial {
  const material = new MeshLambertMaterial({ vertexColors: true, side: DoubleSide });
  material.onBeforeCompile = (programa) => {
    programa.uniforms.detalle = detalle;
    programa.vertexShader = programa.vertexShader
      .replace(
        '#include <common>',
        `#include <common>\nattribute vec4 hoja;\nuniform float detalle;`,
      )
      .replace(
        '#include <begin_vertex>',
        `float asoma = clamp(1.0 + (detalle - hoja.w) / (${BORDE} * detalle), 0.0, 1.0);
        float crece = pow(detalle, -0.45);
        vec3 alCentro = hoja.xyz * ${HOJA_MAXIMA.toFixed(1)};
        float lejos = distance((modelMatrix * vec4(position + alCentro, 1.0)).xyz, cameraPosition);
        float lugar = smoothstep(${EN_LA_CARA.nada}, ${EN_LA_CARA.toda}, lejos - length(alCentro));
        vec3 transformed = position + alCentro * (1.0 - asoma * crece * lugar);`,
      );
    // Three.js voltea la normal en el revés de la hoja y la dejaría negra.
    programa.fragmentShader = programa.fragmentShader.replace(
      '#include <normal_fragment_begin>',
      'vec3 normal = normalize(vNormal);\nvec3 nonPerturbedNormal = normal;',
    );
  };
  return material;
}
