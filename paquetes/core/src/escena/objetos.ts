import { BatchedMesh, Matrix4, Vector3, Vector4 } from 'three';
import { crearAzar } from '../azar/azar.ts';
import type { Ciudad } from '../ciudad/contrato.ts';
import { giroDeLaHora, type Manecilla } from '../edificio/manecillas.ts';
import { type Macizo, quitarTapadas } from '../malla/macizos.ts';
import type { Proyeccion } from '../mapa/proyeccion.ts';
import { armar } from '../objetos/modelo.ts';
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
  readonly malla: BatchedMesh;
  /** Deja a la vista los objetos de esos negocios y esconde los de los demás. */
  abrir(abiertos: readonly string[]): void;
  /** Gira las agujas de los relojes. */
  ponerHora(hora: number): void;
}

/** Veces por hora de la ciudad que se mueven las agujas. Mover una vuelve a subir el sitio de todos los objetos. */
const VECES_POR_HORA = 60;

/**
 * Dibuja todos los objetos en una sola llamada, con las agujas de los relojes. Cada modelo se guarda una vez con sus versiones, y
 * cada copia escoge la suya según la distancia.
 */
export function crearObjetos(
  { objetos = [], modelos = {} }: Ciudad,
  relieve: Relieve,
  proyeccion: Proyeccion,
  tactil: boolean,
  manecillas: readonly Manecilla[] = [],
): ObjetosEnEscena | undefined {
  const usados = new Set(objetos.map(({ modelo }) => modelo));
  const guardados = Object.entries(modelos)
    .filter(([clave]) => usados.has(clave))
    .map(([clave, modelo]) => ({
      clave,
      modelo,
      versiones: versionesDe(modelo).map((piezas) => {
        const malla = armar(piezas);
        quitarTapadas(malla, 0, [PISO]);
        return compartirPuntas(aGeometria(malla));
      }),
    }));
  if (guardados.length === 0 && manecillas.length === 0) return undefined;
  const agujas = manecillas.map(({ malla }) => compartirPuntas(aGeometria(malla)));
  const todas = [...guardados.flatMap(({ versiones }) => versiones), ...agujas];
  const vertices = todas.reduce((suma, una) => suma + una.getAttribute('position').count, 0);
  const indices = todas.reduce((suma, una) => suma + (una.index?.count ?? 0), 0);
  const material = crearMaterialDeLote({ nieblaPorTamano: true });
  const grupo = new BatchedMesh(objetos.length + agujas.length, vertices, indices, material);
  const porClave = new Map(
    guardados.map(({ clave, modelo, versiones }) => [
      clave,
      { modelo, geometrias: versiones.map((una) => grupo.addGeometry(una)) },
    ]),
  );
  const deAguja = agujas.map((una) => grupo.addGeometry(una));
  for (const una of todas) una.dispose();

  const matriz = new Matrix4();
  const tamano = new Vector3();
  const tono = new Vector4();
  const copias = objetos.flatMap(
    ({ id, modelo: clave, en, giro, escala = 1, enPuente, negocio }) => {
      const guardado = porClave.get(clave);
      if (!guardado) return [];
      const { modelo, geometrias } = guardado;
      const punto = proyeccion.aMetros(en);
      const sitio = new Vector3(punto.x, relieve.alturaEn(punto, enPuente), punto.z);
      const copia = grupo.addInstance(geometrias[0] ?? 0);
      matriz.makeRotationY(giroDe(giro)).scale(tamano.setScalar(escala)).setPosition(sitio);
      grupo.setMatrixAt(copia, matriz);
      tono.setScalar(1 + (crearAzar(0, 'tono', id)() * 2 - 1) * VARIACION);
      // En un material opaco la transparencia no se usa: lo que le falte para 1 es el brillo de noche.
      tono.w = 1 - (modelo.brillo ?? 0);
      grupo.setColorAt(copia, tono);
      return [{ copia, modelo, geometrias, sitio, escala, negocio }];
    },
  );

  tono.setScalar(1);
  const giran = manecillas.map((manecilla, i) => {
    const copia = grupo.addInstance(deAguja[i] ?? 0);
    grupo.setColorAt(copia, tono);
    const { centro, n } = manecilla;
    const puesta = new Matrix4().makeRotationY(Math.atan2(n.x, n.z)).setPosition(...centro);
    return { copia, manecilla, puesta };
  });
  const giro = new Matrix4();
  let minuto: number | undefined;
  const ponerHora = (hora: number) => {
    const ahora = Math.floor(hora * VECES_POR_HORA);
    if (ahora === minuto) return;
    minuto = ahora;
    for (const { copia, manecilla, puesta } of giran) {
      giro.makeRotationZ(-giroDeLaHora(manecilla, ahora / VECES_POR_HORA));
      grupo.setMatrixAt(copia, matriz.multiplyMatrices(puesta, giro));
    }
  };
  ponerHora(0);

  const usarNivel = (nivelDe: (copia: (typeof copias)[number]) => number) => {
    for (const una of copias) {
      const geometria = una.geometrias[Math.min(nivelDe(una), una.geometrias.length - 1)];
      if (geometria !== undefined) grupo.setGeometryIdAt(una.copia, geometria);
    }
  };
  const alPintar = grupo.onBeforeRender.bind(grupo);
  const alDarSombra = grupo.onBeforeShadow.bind(grupo);
  const ojo = new Vector3();
  grupo.onBeforeRender = (...datos) => {
    ojo.setFromMatrixPosition(datos[2].matrixWorld);
    usarNivel(({ modelo, sitio, escala }) =>
      escogerNivel(modelo, ojo.distanceTo(sitio) / escala, tactil),
    );
    alPintar(...datos);
  };
  grupo.onBeforeShadow = (...datos) => {
    usarNivel(() => NIVEL_DE_SOMBRA);
    alDarSombra(...datos);
  };
  // Una sola llamada las dibuja todas: ordenarlas por distancia no ahorra nada.
  grupo.sortObjects = false;
  grupo.castShadow = true;
  grupo.receiveShadow = true;
  return {
    malla: grupo,
    ponerHora,
    abrir(abiertos) {
      for (const { copia, negocio } of copias) {
        if (negocio !== undefined) grupo.setVisibleAt(copia, abiertos.includes(negocio));
      }
    },
  };
}
