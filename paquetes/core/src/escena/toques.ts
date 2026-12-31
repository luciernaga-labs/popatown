import {
  Box3,
  Frustum,
  Matrix4,
  type PerspectiveCamera,
  type Ray,
  Raycaster,
  Sphere,
  Vector2,
  Vector3,
} from 'three';
import type { Ciudad } from '../ciudad/contrato.ts';
import type { Punto } from '../mapa/proyeccion.ts';
import type { Parqueado } from '../transito/parqueados.ts';

/** Metros. Tan alta como un carro: a uno bajito se le puede tocar un poco por encima. */
const ALTO = 1.5;
/** Metros. Un dedo es grueso: ninguno es más angosto que esto. */
const ANCHO_MINIMO = 0.8;

type Quieto = Omit<Parqueado, 'movido' | 'tono'>;

export interface Toques {
  /** El rayo de los ojos a ese punto, en partes de la pantalla de 0 a 1 desde arriba a la izquierda. */
  rayo(en: { readonly x: number; readonly y: number }): Ray;
  /** De esos, el que está debajo del dedo. */
  cual<Uno extends Quieto>(
    en: Parameters<Toques['rayo']>[0],
    cuales: readonly Uno[],
  ): Uno | undefined;
  /** Si alguna parte se alcanza a ver. */
  enPantalla(uno: Quieto): boolean;
}

/** Dice qué vehículo se tocó. Mira una caja por cada uno y no su malla: alcanza y es más fácil atinarle. */
export function crearToques(
  camara: PerspectiveCamera,
  alturaEn: (en: Punto, arriba?: boolean) => number,
  vehiculos: Ciudad['vehiculos'] = {},
): Toques {
  const lanzador = new Raycaster();
  const punta = new Vector2();
  const caja = new Box3();
  const sitio = new Matrix4();
  const centro = new Vector3();
  const medidas = new Vector3();
  const toca = new Vector3();
  const cono = new Frustum();
  const esfera = new Sphere();

  const rayo: Toques['rayo'] = ({ x, y }) => {
    camara.updateMatrixWorld();
    lanzador.setFromCamera(punta.set(x * 2 - 1, 1 - y * 2), camara);
    return lanzador.ray;
  };
  return {
    rayo,
    cual(en, cuales) {
      const suyo = rayo(en);
      const tocados = cuales.flatMap((uno) => {
        const { largo = 0, ancho = 0 } = vehiculos[uno.vehiculo] ?? {};
        caja.setFromCenterAndSize(
          centro.set(0, ALTO / 2, 0),
          medidas.set(Math.max(ancho, ANCHO_MINIMO), ALTO, largo),
        );
        sitio.makeRotationY(-uno.rumbo).setPosition(uno.x, alturaEn(uno, uno.arriba), uno.z);
        const local = suyo.clone().applyMatrix4(sitio.invert());
        const donde = local.intersectBox(caja, toca);
        return donde ? [{ uno, lejos: donde.distanceTo(local.origin) }] : [];
      });
      return tocados.toSorted((a, b) => a.lejos - b.lejos)[0]?.uno;
    },
    enPantalla(uno) {
      camara.updateMatrixWorld();
      cono.setFromProjectionMatrix(
        sitio.multiplyMatrices(camara.projectionMatrix, camara.matrixWorldInverse),
      );
      esfera.set(centro.set(uno.x, alturaEn(uno, uno.arriba) + ALTO / 2, uno.z), 0.3);
      return cono.intersectsSphere(esfera);
    },
  };
}
