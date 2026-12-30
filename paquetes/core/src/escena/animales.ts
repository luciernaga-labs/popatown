import {
  BatchedMesh,
  type BufferGeometry,
  Color,
  Frustum,
  Group,
  Matrix4,
  type PerspectiveCamera,
  Sphere,
  Vector3,
} from 'three';
import type { PosturaDeAve } from '../animales/ave.ts';
import { type Aves, type EstadoDeAves, SIN_AVES } from '../animales/aves.ts';
import { type Cruzan, posarCruce } from '../animales/cruce.ts';
import type { Animales, EstadoDeAnimales } from '../animales/manada.ts';
import { type PosturaDePaloma, posarPaloma } from '../animales/paloma.ts';
import { posarPerro } from '../animales/perro.ts';
import { articulaciones, emplumar, type Plumaje } from '../animales/plumaje.ts';
import { cuantas, type Posadas, posarAve } from '../animales/posarse.ts';
import type { Pieza } from '../ciudad/contrato.ts';
import type { Hueso } from '../gente/andar.ts';
import type { Vector } from '../malla/malla.ts';
import { armar } from '../objetos/modelo.ts';
import type { Relieve } from '../suelo/relieve.ts';
import { BICHOS, type Bicho, PALOMA } from './bichos.ts';
import { aGeometria, crearMaterial } from './geometria.ts';
import { ALTO_MANCHA, crearManchas, RADIO_MANCHA, SIN_DIBUJAR } from './manchas.ts';

/** Metros. Más lejos una paloma mide un par de puntos en pantalla. */
const LEJOS = 130;
/** Metros a los que se dejan de contar las aves del cielo y las que se posan. */
const LEJOS_EN_EL_CIELO = 300;
const LEJOS_DE_UNA_POSADA = 90;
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

const DE_AVE = [
  'cuerpo',
  'cabeza',
  'cola',
  'alaIzquierda',
  'alaDerecha',
  'posada',
] as const satisfies readonly (keyof Plumaje)[];
/** Lados de un cuerpo redondo: las del cielo solo se ven de lejos. */
const LADOS = { cruza: 5, posa: 8 };

export interface AnimalesEnEscena {
  readonly grupo: Group;
  /** Pone a cada uno donde va según el estado. `ahora` son segundos y solo mueve gestos. */
  mover(estados: { animales: EstadoDeAnimales; aves: EstadoDeAves }, ahora: number): void;
  /** Si la cámara alcanza a ver alguno, y si hay una paloma o un ave de las que se posan en el aire. No sabe si un edificio los tapa. */
  seVe(camara: PerspectiveCamera): { readonly alguno: boolean; readonly volando: boolean };
}

/** Dibuja a todos los animales en una llamada y sus sombras en otra. */
export function crearAnimales(
  { bandadas, perros, aves = SIN_AVES }: Animales & { readonly aves?: Aves },
  { terrenoEn }: Pick<Relieve, 'terrenoEn'>,
): AnimalesEnEscena {
  const grupo = new Group();
  const palomas = bandadas.flatMap(({ id, palomas: suyas }) =>
    suyas.map((paloma) => ({ paloma, bandada: id })),
  );
  const cuantos = palomas.length + perros.length;
  const deAve = (ave: Cruzan | Posadas, cantidad: number) => {
    const { rutina, cuerpo } = ave;
    const erguida = rutina.clase === 'posa' ? (rutina.erguida * Math.PI) / 180 : 0;
    const plumaje = emplumar(cuerpo, erguida, LADOS[rutina.clase]);
    return { cantidad, geometrias: DE_AVE.map((parte) => enGeometria(plumaje[parte])) };
  };
  const delCielo = aves.cielo.map((ave) => ({ ave, ...deAve(ave, ave.rutina.cantidad[1]) }));
  const posadas = aves.posadas.map((ave) => ({ ave, ...deAve(ave, cuantas(ave)) }));
  const plumas = [...delCielo, ...posadas].reduce(
    (suma, { cantidad }) => suma + cantidad * DE_AVE.length,
    0,
  );
  if (cuantos + plumas === 0) {
    return { grupo, mover() {}, seVe: () => ({ alguno: false, volando: false }) };
  }

  const geometrias = Object.entries(BICHOS).map(
    ([cual, piezas]) => [cual as Bicho, enGeometria(piezas)] as const,
  );
  const vertices = [
    ...geometrias.map(([, una]) => una),
    ...[...delCielo, ...posadas].flatMap((una) => una.geometrias),
  ].reduce((suma, una) => suma + una.getAttribute('position').count, 0);
  const partes = palomas.length * DE_PALOMA.length + perros.length * PARTES_DE_PERRO + plumas;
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
  const criar = <De extends Cruzan | Posadas>({
    ave,
    cantidad,
    geometrias: suyas,
  }: {
    readonly ave: De;
    readonly cantidad: number;
    readonly geometrias: readonly BufferGeometry[];
  }) => {
    const ids = suyas.map((una) => malla.addGeometry(una));
    for (const una of suyas) una.dispose();
    const partesDe = articulaciones(ave.cuerpo);
    const crias = Array.from({ length: cantidad }, () => ({
      copias: ids.map((id) => {
        const copia = malla.addInstance(id);
        malla.setColorAt(copia, BLANCO);
        malla.setVisibleAt(copia, false);
        return copia;
      }),
      puesta: false,
    }));
    /** Sin postura, o entre las hojas, no se dibuja. */
    const poner = (i: number, postura: PosturaDeAve | undefined) => {
      const cria = crias[i];
      if (!cria) return;
      const puesta = postura !== undefined && postura.tamano > 0;
      if (puesta) {
        for (const [j, parte] of acomodarAve(postura, partesDe).entries()) {
          malla.setMatrixAt(cria.copias[j] ?? 0, parte);
        }
      }
      if (cria.puesta === puesta) return;
      cria.puesta = puesta;
      for (const copia of cria.copias) malla.setVisibleAt(copia, puesta);
    };
    return { ave, cantidad, poner };
  };
  const bandadasDelCielo = delCielo.map(criar);
  const enSusPerchas = posadas.map(criar);
  const enElCielo: Sphere[] = [];
  const posadasEn: { readonly esfera: Sphere; readonly vuela: boolean }[] = [];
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
    mover({ animales: estados, aves: deAves }, ahora) {
      enElCielo.length = 0;
      for (const { ave, cantidad, poner } of bandadasDelCielo) {
        const estado = deAves[ave.id];
        const posturas = estado ? posarCruce(ave, estado) : [];
        for (let i = 0; i < cantidad; i++) {
          const postura = posturas[i];
          poner(i, postura);
          if (postura && postura.tamano > 0) enElCielo.push(esferaDe(postura));
        }
      }
      posadasEn.length = 0;
      for (const { ave, cantidad, poner } of enSusPerchas) {
        const estado = deAves[ave.id];
        if (!estado) continue;
        for (let i = 0; i < cantidad; i++) {
          const postura = posarAve(ave, estado, i, ahora);
          poner(i, postura);
          if (postura.tamano > 0) {
            posadasEn.push({ esfera: esferaDe(postura), vuela: postura.alas > 0 });
          }
        }
      }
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
      const ve = (esfera: Sphere, lejos: number) =>
        esfera.center.distanceTo(camara.position) < lejos && cono.intersectsSphere(esfera);
      const cerca = posadasEn.filter(({ esfera }) => ve(esfera, LEJOS_DE_UNA_POSADA));
      return {
        alguno:
          vistos.includes(true) ||
          cerca.length > 0 ||
          enElCielo.some((esfera) => ve(esfera, LEJOS_EN_EL_CIELO)),
        // Las del cielo van lejos y parejo: no piden más cuadros por segundo.
        volando:
          enElAire.some((vuela, i) => vuela && vistos[i]) || cerca.some(({ vuela }) => vuela),
      };
    },
  };
}

const BLANCO = new Color(0xffffff);
const enGeometria = (piezas: readonly Pieza[]) => aGeometria(armar(piezas));
const esferaDe = ({ x, y, z }: PosturaDeAve) => new Sphere(new Vector3(x, y, z), 0.8);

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

const cola = new Matrix4();
const PARTES_DE_AVE = [cuerpo, cabeza, cola, izquierda, derecha, recogidas];

/** En el orden de `DE_AVE`. Las matrices se vuelven a usar en la siguiente. */
function acomodarAve(
  { x, y, z, rumbo, cabeceo, ladeo, alas, golpe, cuello, cola: mueve, tamano }: PosturaDeAve,
  { cuello: enElCuello, rabadilla, hombro }: ReturnType<typeof articulaciones>,
): readonly Matrix4[] {
  cuerpo.makeRotationY(Math.PI - rumbo).setPosition(x, y, z);
  cuerpo.multiply(giro.makeRotationX(cabeceo)).multiply(giro.makeRotationZ(ladeo));
  cuerpo.multiply(giro.makeScale(tamano, tamano, tamano));
  cabeza.copy(cuerpo).multiply(giro.makeRotationX(-cuello).setPosition(...enElCuello));
  cola
    .copy(cuerpo)
    .multiply(giro.makeRotationY(mueve.lado).setPosition(...rabadilla))
    .multiply(giro.makeRotationX(mueve.arriba));
  recogidas.copy(cuerpo);
  if (alas > 0.5) recogidas.multiply(SIN_DIBUJAR);
  const [ancho, alto, largo] = hombro;
  for (const [ala, cual] of [
    [izquierda, 1],
    [derecha, -1],
  ] as const) {
    giro.makeRotationZ(golpe * cual).setPosition(ancho * cual, alto, largo);
    ala
      .copy(cuerpo)
      .multiply(giro)
      .multiply(giro.makeScale(alas, alas === 0 ? 0 : 1, 1));
  }
  return PARTES_DE_AVE;
}
