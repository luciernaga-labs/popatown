import {
  BatchedMesh,
  Color,
  Frustum,
  Group,
  Matrix4,
  type PerspectiveCamera,
  Sphere,
  Vector3,
} from 'three';
import type { Animales, EstadoDeAnimales } from '../animales/manada.ts';
import { type PosturaDePaloma, posarPaloma } from '../animales/paloma.ts';
import { posarPerro } from '../animales/perro.ts';
import type { Hueso } from '../gente/andar.ts';
import type { Vector } from '../malla/malla.ts';
import { armar } from '../objetos/modelo.ts';
import type { Relieve } from '../suelo/relieve.ts';
import { BICHOS, type Bicho, PALOMA } from './bichos.ts';
import { aGeometria, crearMaterial } from './geometria.ts';
import { ALTO_MANCHA, crearManchas, RADIO_MANCHA, SIN_DIBUJAR } from './manchas.ts';

/** Metros. Más lejos una paloma mide un par de puntos en pantalla. */
const LEJOS = 130;
/** Metros de la mancha de cada uno. */
const SOMBRA = { paloma: 0.17, perro: 0.42 };
/** Metros de altura a los que la mancha de quien vuela ya no se ve. */
const SIN_SOMBRA = 3;

/** Tronco, cabeza, ojos, cola, cuatro muslos y cuatro patas. */
const PARTES_DE_PERRO = 12;
const DE_PALOMA = [
  'cuerpoDePaloma',
  'cabezaDePaloma',
  'alasRecogidas',
  'alaIzquierda',
  'alaDerecha',
] as const;

export interface AnimalesEnEscena {
  readonly grupo: Group;
  /** Pone a cada uno donde va según el estado. `ahora` son segundos y solo mueve gestos. */
  mover(estados: EstadoDeAnimales, ahora: number): void;
  /** Si la cámara alcanza a ver alguno, y si hay alguno en el aire. No sabe si un edificio los tapa. */
  seVe(camara: PerspectiveCamera): { readonly alguno: boolean; readonly volando: boolean };
}

/** Dibuja a todos los animales en una llamada y sus sombras en otra. */
export function crearAnimales(
  { bandadas, perros }: Animales,
  { terrenoEn }: Pick<Relieve, 'terrenoEn'>,
): AnimalesEnEscena {
  const grupo = new Group();
  const palomas = bandadas.flatMap(({ id, palomas: suyas }) =>
    suyas.map((paloma) => ({ paloma, bandada: id })),
  );
  const cuantos = palomas.length + perros.length;
  if (cuantos === 0) {
    return { grupo, mover() {}, seVe: () => ({ alguno: false, volando: false }) };
  }

  const geometrias = Object.entries(BICHOS).map(
    ([cual, piezas]) => [cual as Bicho, aGeometria(armar(piezas))] as const,
  );
  const vertices = geometrias.reduce(
    (suma, [, una]) => suma + una.getAttribute('position').count,
    0,
  );
  const partes = palomas.length * DE_PALOMA.length + perros.length * PARTES_DE_PERRO;
  const malla = new BatchedMesh(partes, vertices, 0, crearMaterial());
  const guardadas = new Map(geometrias.map(([cual, una]) => [cual, malla.addGeometry(una)]));
  for (const [, una] of geometrias) una.dispose();
  const tono = new Color();
  const agregar = (cual: Bicho, color: number) => {
    const copia = malla.addInstance(guardadas.get(cual) ?? 0);
    malla.setColorAt(copia, tono.setHex(color));
    return copia;
  };
  const copiasDePaloma = palomas.map(({ paloma: { color } }) =>
    DE_PALOMA.map((cual) => agregar(cual, color)),
  );
  const copiasDePerro = perros.map(({ color }) => ({
    tronco: agregar('troncoDePerro', color),
    cabeza: agregar('cabezaDePerro', color),
    ojos: agregar('ojosDePerro', color),
    cola: agregar('colaDePerro', color),
    muslos: Array.from({ length: 4 }, () => agregar('musloDePerro', color)),
    patas: Array.from({ length: 4 }, () => agregar('pataDePerro', color)),
  }));
  // Three.js guarda la caja del primer cuadro, y las palomas se salen de ella.
  malla.frustumCulled = false;
  malla.sortObjects = false;
  malla.receiveShadow = true;
  const manchas = crearManchas(cuantos);
  grupo.add(malla, manchas);

  const esferas = Array.from({ length: cuantos }, () => new Sphere(new Vector3(), 0.7));
  const enElAire = palomas.map(() => false);
  const cono = new Frustum();
  const vista = new Matrix4();
  const matriz = new Matrix4();

  const ponerMancha = (i: number, [x, piso, z]: Vector, radio: number, alto: number) => {
    const queda = Math.max(1 - alto / SIN_SOMBRA, 0);
    const escala = (radio / RADIO_MANCHA) * queda;
    if (escala === 0) matriz.copy(SIN_DIBUJAR);
    else matriz.makeScale(escala, 1, escala).setPosition(x, piso + ALTO_MANCHA, z);
    manchas.setMatrixAt(i, matriz);
  };

  return {
    grupo,
    mover(estados, ahora) {
      for (const [i, { paloma, bandada }] of palomas.entries()) {
        const estado = estados[bandada];
        const copias = copiasDePaloma[i];
        if (!estado || !copias) continue;
        const plana = posarPaloma(paloma, estado);
        const piso = terrenoEn(plana);
        const postura = { ...plana, y: plana.y + piso };
        for (const [j, parte] of acomodarPaloma(postura).entries()) {
          malla.setMatrixAt(copias[j] ?? 0, parte);
        }
        enElAire[i] = postura.alas > 0;
        esferas[i]?.center.set(postura.x, postura.y, postura.z);
        const alto = paloma.comida ? plana.y - paloma.nivel : SIN_SOMBRA;
        ponerMancha(i, [postura.x, piso + paloma.nivel, postura.z], SOMBRA.paloma, alto);
      }
      for (const [k, { id, andanza, nivel }] of perros.entries()) {
        const estado = estados[id];
        const copias = copiasDePerro[k];
        if (!estado || !copias) continue;
        const postura = posarPerro(andanza, nivel, estado.reloj, estado.marcha, ahora);
        const [x, y, z] = postura.tronco.origen;
        const piso = terrenoEn({ x, z });
        const poner = (copia: number | undefined, hueso: Hueso) =>
          malla.setMatrixAt(copia ?? 0, acomodarHueso(matriz, hueso, piso));
        poner(copias.tronco, postura.tronco);
        poner(copias.cabeza, postura.cabeza);
        poner(copias.ojos, postura.cabeza);
        malla.setVisibleAt(copias.ojos, postura.dormido < 0.5);
        poner(copias.cola, postura.cola);
        for (const [j, hueso] of postura.muslos.entries()) poner(copias.muslos[j], hueso);
        for (const [j, hueso] of postura.patas.entries()) poner(copias.patas[j], hueso);
        const i = palomas.length + k;
        esferas[i]?.center.set(x, piso + y, z);
        ponerMancha(i, [x, piso + nivel, z], SOMBRA.perro, 0);
      }
      manchas.instanceMatrix.needsUpdate = true;
    },
    seVe(camara) {
      camara.updateMatrixWorld();
      cono.setFromProjectionMatrix(
        vista.multiplyMatrices(camara.projectionMatrix, camara.matrixWorldInverse),
      );
      const vistos = esferas.map(
        (esfera) =>
          esfera.center.distanceTo(camara.position) < LEJOS && cono.intersectsSphere(esfera),
      );
      return {
        alguno: vistos.includes(true),
        volando: enElAire.some((vuela, i) => vuela && vistos[i]),
      };
    },
  };
}

const lado = new Vector3();
const arriba = new Vector3();
const frente = new Vector3();

function acomodarHueso(matriz: Matrix4, hueso: Hueso, piso: number): Matrix4 {
  arriba.set(...hueso.arriba);
  lado.crossVectors(arriba, frente.set(...hueso.frente)).normalize();
  frente.crossVectors(lado, arriba);
  const [x, y, z] = hueso.origen;
  return matriz.makeBasis(lado, arriba, frente).setPosition(x, piso + y, z);
}

const cuerpo = new Matrix4();
const giro = new Matrix4();
const cabeza = new Matrix4();
const recogidas = new Matrix4();
const izquierda = new Matrix4();
const derecha = new Matrix4();
const PARTES = [cuerpo, cabeza, recogidas, izquierda, derecha];

/** En el orden de `DE_PALOMA`. Las matrices se vuelven a usar en la siguiente. */
function acomodarPaloma(postura: PosturaDePaloma): readonly Matrix4[] {
  const { x, y, z, rumbo, cabeceo, cuello, alas, golpe } = postura;
  cuerpo.makeRotationY(Math.PI - rumbo).setPosition(x, y, z);
  cuerpo.multiply(giro.makeRotationX(cabeceo));
  cabeza.copy(cuerpo).multiply(giro.makeRotationX(cuello).setPosition(...PALOMA.cuello));
  recogidas.copy(cuerpo);
  if (alas > 0.5) recogidas.multiply(SIN_DIBUJAR);
  const [ancho, alto, largo] = PALOMA.hombro;
  for (const [ala, cual] of [
    [izquierda, 1],
    [derecha, -1],
  ] as const) {
    ala.copy(cuerpo);
    if (alas === 0) ala.multiply(SIN_DIBUJAR);
    else {
      giro.makeRotationZ(golpe * cual).setPosition(ancho * cual, alto, largo);
      ala.multiply(giro).multiply(giro.makeScale(alas, 1, 1));
    }
  }
  return PARTES;
}
