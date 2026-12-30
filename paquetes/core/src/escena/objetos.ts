import { BatchedMesh, Matrix4, Vector3, Vector4 } from 'three';
import { crearAzar } from '../azar/azar.ts';
import type { Ciudad } from '../ciudad/contrato.ts';
import type { Proyeccion } from '../mapa/proyeccion.ts';
import { armar } from '../objetos/modelo.ts';
import { escogerNivel, versionesDe } from '../objetos/niveles.ts';
import { giroDe } from '../objetos/solidos.ts';
import { nivelEn } from '../suelo/nivel.ts';
import type { ParteDeSuelo } from '../suelo/repartir.ts';
import { aGeometria, crearMaterial } from './geometria.ts';

/** Cuánto puede aclararse u oscurecerse una copia, para que no parezcan calcadas. */
const VARIACION = 0.04;
/** La sombra siempre sale de esta versión: así no depende de la cámara. */
const NIVEL_DE_SOMBRA = 1;

export interface ObjetosEnEscena {
  readonly malla: BatchedMesh;
  /** Deja a la vista los objetos de esos negocios y esconde los de los demás. */
  abrir(abiertos: readonly string[]): void;
}

/**
 * Dibuja todos los objetos en una sola llamada. Cada modelo se guarda una vez con sus versiones, y
 * cada copia escoge la suya según la distancia.
 */
export function crearObjetos(
  { objetos = [], modelos = {} }: Ciudad,
  suelo: readonly ParteDeSuelo[],
  proyeccion: Proyeccion,
  tactil: boolean,
): ObjetosEnEscena | undefined {
  const usados = new Set(objetos.map(({ modelo }) => modelo));
  const guardados = Object.entries(modelos)
    .filter(([clave]) => usados.has(clave))
    .map(([clave, modelo]) => ({
      clave,
      modelo,
      versiones: versionesDe(modelo).map((piezas) => aGeometria(armar(piezas))),
    }));
  if (guardados.length === 0) return undefined;
  const todas = guardados.flatMap(({ versiones }) => versiones);
  const vertices = todas.reduce((suma, una) => suma + una.getAttribute('position').count, 0);
  const grupo = new BatchedMesh(objetos.length, vertices, 0, crearMaterial());
  const porClave = new Map(
    guardados.map(({ clave, modelo, versiones }) => [
      clave,
      { modelo, geometrias: versiones.map((una) => grupo.addGeometry(una)) },
    ]),
  );
  for (const una of todas) una.dispose();

  const matriz = new Matrix4();
  const tono = new Vector4();
  const copias = objetos.flatMap(({ id, modelo: clave, en, giro, negocio }) => {
    const guardado = porClave.get(clave);
    if (!guardado) return [];
    const { modelo, geometrias } = guardado;
    const punto = proyeccion.aMetros(en);
    const sitio = new Vector3(punto.x, nivelEn(suelo, punto), punto.z);
    const copia = grupo.addInstance(geometrias[0] ?? 0);
    grupo.setMatrixAt(copia, matriz.makeRotationY(giroDe(giro)).setPosition(sitio));
    tono.setScalar(1 + (crearAzar(0, 'tono', id)() * 2 - 1) * VARIACION);
    // En un material opaco la transparencia no se usa: lo que le falte para 1 es el brillo de noche.
    tono.w = 1 - (modelo.brillo ?? 0);
    grupo.setColorAt(copia, tono);
    return [{ copia, modelo, geometrias, sitio, negocio }];
  });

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
    usarNivel(({ modelo, sitio }) => escogerNivel(modelo, ojo.distanceTo(sitio), tactil));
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
    abrir(abiertos) {
      for (const { copia, negocio } of copias) {
        if (negocio !== undefined) grupo.setVisibleAt(copia, abiertos.includes(negocio));
      }
    },
  };
}
