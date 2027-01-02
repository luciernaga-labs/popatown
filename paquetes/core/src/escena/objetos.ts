import { BatchedMesh, type BufferGeometry, Matrix4, Vector3, Vector4 } from 'three';
import { crearAzar } from '../azar/azar.ts';
import type { Ciudad, Modelo, Pieza } from '../ciudad/contrato.ts';
import { giroDeLaHora, type Manecilla } from '../edificio/manecillas.ts';
import { type Macizo, quitarTapadas } from '../malla/macizos.ts';
import type { Proyeccion } from '../mapa/proyeccion.ts';
import { armar, esHoja } from '../objetos/modelo.ts';
import { escogerNivel, versionesDe } from '../objetos/niveles.ts';
import { giroDe } from '../objetos/solidos.ts';
import type { Relieve } from '../suelo/relieve.ts';
import { aGeometria } from './geometria.ts';
import { crearMaterialDeLote } from './lotes.ts';
import { compartirPuntas } from './puntas.ts';

/** Cuánto puede aclararse u oscurecerse una copia, para que no parezcan calcadas. */
const VARIACION = 0.04;
/** La sombra siempre sale de esta versión: así no depende de la cámara. */
const NIVEL_DE_SOMBRA = 1;
/** Metros. Los asientos de un objeto quedan contra el piso. Es una lámina: lo que baja más puede verse desde una ladera. */
const GROSOR_DEL_PISO = 0.02;
const PISO: Macizo = {
  x0: -50,
  x1: 50,
  z0: -50,
  z1: 50,
  y0: -GROSOR_DEL_PISO,
  y1: 0,
  contiene: () => true,
};

export interface ObjetosEnEscena {
  /** Lo macizo y las hojas, cada uno en su llamada de dibujo. Falta la que quedaría vacía. */
  readonly mallas: readonly BatchedMesh[];
  /** Deja a la vista los objetos de esos negocios y esconde los de los demás. */
  abrir(abiertos: readonly string[]): void;
  /** Gira las agujas de los relojes. */
  ponerHora(hora: number): void;
}

/** Veces por hora de la ciudad que se mueven las agujas. Mover una vuelve a subir el sitio de todos los objetos. */
const VECES_POR_HORA = 60;

/** Las versiones de un modelo, de la completa a la más simple. Una puede quedar vacía. */
type Versiones = readonly BufferGeometry[];

/** Un objeto puesto en la ciudad. */
interface Copia {
  readonly modelo: Modelo;
  readonly clave: string;
  readonly matriz: Matrix4;
  readonly tono: Vector4;
  readonly sitio: Vector3;
  readonly escala: number;
  readonly negocio: string | undefined;
}

/**
 * Dibuja todos los objetos en dos llamadas: lo macizo, con las agujas de los relojes, y las hojas, que son láminas y van
 * de una sola cara con un material que pinta los dos lados. Cada modelo se guarda una vez con sus versiones, y cada copia
 * escoge la suya según la distancia.
 */
export function crearObjetos(
  { objetos = [], modelos = {} }: Ciudad,
  relieve: Relieve,
  proyeccion: Proyeccion,
  tactil: boolean,
  manecillas: readonly Manecilla[] = [],
): ObjetosEnEscena | undefined {
  const usados = new Set(objetos.map(({ modelo }) => modelo));
  const armados = Object.entries(modelos)
    .filter(([clave]) => usados.has(clave))
    .map(([clave, modelo]) => ({ clave, versiones: versionesDe(modelo).map(armarVersion) }));
  const copias = objetos.flatMap(
    ({ id, modelo: clave, en, giro, escala = 1, enPuente, negocio }): Copia[] => {
      const modelo = modelos[clave];
      if (!modelo) return [];
      const punto = proyeccion.aMetros(en);
      const sitio = new Vector3(punto.x, relieve.alturaEn(punto, enPuente), punto.z);
      const matriz = new Matrix4()
        .makeRotationY(giroDe(giro))
        .scale(new Vector3().setScalar(escala))
        .setPosition(sitio);
      const tono = new Vector4().setScalar(1 + (crearAzar(0, 'tono', id)() * 2 - 1) * VARIACION);
      // En un material opaco la transparencia no se usa: lo que le falte para 1 es el brillo de noche.
      tono.w = 1 - (modelo.brillo ?? 0);
      return [{ modelo, clave, matriz, tono, sitio, escala, negocio }];
    },
  );
  const juntar = (cual: 'macizo' | 'hojas') =>
    new Map(
      armados
        .map(({ clave, versiones }) => [clave, versiones.map((una) => una[cual])] as const)
        .filter(([, versiones]) => versiones.some(tieneAlgo)),
    );
  const agujas = manecillas.map(({ malla }) => compartirPuntas(aGeometria(malla)));
  const macizos = crearLote(juntar('macizo'), copias, tactil, false, agujas);
  const hojas = crearLote(juntar('hojas'), copias, tactil, true);
  if (!macizos && !hojas) return undefined;

  const matriz = new Matrix4();
  const giran = manecillas.map((manecilla, i) => {
    const { centro, n } = manecilla;
    const puesta = new Matrix4().makeRotationY(Math.atan2(n.x, n.z)).setPosition(...centro);
    return { copia: macizos?.sueltas[i], manecilla, puesta };
  });
  const giro = new Matrix4();
  let minuto: number | undefined;
  const ponerHora = (hora: number) => {
    const ahora = Math.floor(hora * VECES_POR_HORA);
    if (ahora === minuto) return;
    minuto = ahora;
    for (const { copia, manecilla, puesta } of giran) {
      if (copia === undefined) continue;
      giro.makeRotationZ(-giroDeLaHora(manecilla, ahora / VECES_POR_HORA));
      macizos?.malla.setMatrixAt(copia, matriz.multiplyMatrices(puesta, giro));
    }
  };
  ponerHora(0);

  const lotes = [macizos, hojas].filter((lote) => lote !== undefined);
  return {
    mallas: lotes.map(({ malla }) => malla),
    ponerHora,
    abrir(abiertos) {
      for (const { malla, puestas } of lotes) {
        for (const { copia, negocio } of puestas) {
          if (negocio !== undefined) malla.setVisibleAt(copia, abiertos.includes(negocio));
        }
      }
    },
  };
}

const tieneAlgo = (geometria: BufferGeometry) => (geometria.index?.count ?? 0) > 0;

/** Lo macizo y las hojas de una versión. Una hoja metida en algo macizo no se ve por ningún lado. */
function armarVersion(piezas: readonly Pieza[]): { macizo: BufferGeometry; hojas: BufferGeometry } {
  const macizo = armar(piezas.filter((pieza) => !esHoja(pieza)));
  const hojas = armar(piezas.filter(esHoja), true);
  hojas.bloques.push(...macizo.bloques);
  quitarTapadas(macizo, 0, [PISO]);
  quitarTapadas(hojas, 0, [PISO], true);
  return {
    macizo: compartirPuntas(aGeometria(macizo)),
    hojas: compartirPuntas(aGeometria(hojas)),
  };
}

/** Junta en una sola llamada de dibujo las copias de esos modelos. Las `sueltas` van una sola vez cada una. */
function crearLote(
  modelos: ReadonlyMap<string, Versiones>,
  copias: readonly Copia[],
  tactil: boolean,
  porLosDosLados: boolean,
  sueltas: Versiones = [],
) {
  const todas = [...[...modelos.values()].flat(), ...sueltas];
  if (todas.length === 0) return undefined;
  const suyas = copias.filter(({ clave }) => modelos.has(clave));
  const vertices = todas.reduce((suma, una) => suma + una.getAttribute('position').count, 0);
  const indices = todas.reduce((suma, una) => suma + (una.index?.count ?? 0), 0);
  const malla = new BatchedMesh(
    suyas.length + sueltas.length,
    vertices,
    indices,
    crearMaterialDeLote({ nieblaPorTamano: true, porLosDosLados }),
  );
  const guardadas = new Map(
    [...modelos].map(([clave, versiones]) => [
      clave,
      versiones.map((una) => malla.addGeometry(una)),
    ]),
  );
  const deSuelta = sueltas.map((una) => malla.addGeometry(una));
  for (const una of todas) una.dispose();

  const puestas = suyas.map(({ clave, matriz, tono, ...resto }) => {
    const geometrias = guardadas.get(clave) ?? [];
    const copia = malla.addInstance(geometrias[0] ?? 0);
    malla.setMatrixAt(copia, matriz);
    malla.setColorAt(copia, tono);
    return { ...resto, copia, geometrias };
  });
  const sinTono = new Vector4().setScalar(1);
  const copiasSueltas = deSuelta.map((geometria) => {
    const copia = malla.addInstance(geometria);
    malla.setColorAt(copia, sinTono);
    return copia;
  });

  const usarNivel = (nivelDe: (puesta: (typeof puestas)[number]) => number) => {
    for (const una of puestas) {
      const geometria = una.geometrias[Math.min(nivelDe(una), una.geometrias.length - 1)];
      if (geometria !== undefined) malla.setGeometryIdAt(una.copia, geometria);
    }
  };
  const alPintar = malla.onBeforeRender.bind(malla);
  const alDarSombra = malla.onBeforeShadow.bind(malla);
  const ojo = new Vector3();
  const anterior = new Vector3(Number.NaN);
  malla.onBeforeRender = (...datos) => {
    ojo.setFromMatrixPosition(datos[2].matrixWorld);
    const quieto = ojo.equals(anterior);
    anterior.copy(ojo);
    if (quieto) return alPintar(...datos);
    usarNivel(({ modelo, sitio, escala }) =>
      escogerNivel(modelo, ojo.distanceTo(sitio) / escala, tactil),
    );
    alPintar(...datos);
  };
  malla.onBeforeShadow = (...datos) => {
    usarNivel(() => NIVEL_DE_SOMBRA);
    anterior.setScalar(Number.NaN);
    alDarSombra(...datos);
  };
  // Una sola llamada las dibuja todas: ordenarlas por distancia no ahorra nada.
  malla.sortObjects = false;
  malla.castShadow = true;
  malla.receiveShadow = true;
  return { malla, puestas, sueltas: copiasSueltas };
}
