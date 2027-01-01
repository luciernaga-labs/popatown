import { BatchedMesh, type Camera, Color, Frustum, Matrix4, Sphere, Vector3 } from 'three';
import type { Ciudad } from '../ciudad/contrato.ts';
import {
  altoDe,
  arrastrar,
  type EstadoLiviano,
  type LivianaPuesta,
  type Piso,
  regar,
  soploEn,
} from '../livianas/livianas.ts';
import type { Proyeccion, Punto } from '../mapa/proyeccion.ts';
import { armar } from '../objetos/modelo.ts';
import { aGeometria } from './geometria.ts';
import { crearMaterialDeLote } from './lotes.ts';
import type { Brisa } from './viento.ts';

/** Metros. Más lejos no se dibujan. Entre los dos están quietas y van creciendo, para que no aparezcan de golpe. */
const LEJOS = 40;
const COMPLETAS = 28;
/** Metros a los que su movimiento pide cuadros. */
const CERCA = 20;
/** Metros. Más lejos basta con darles un paso cada tantos segundos. */
const DE_CERCA = 9;
const ENTRE_PASOS = 1 / 25;
/** Segundos. Tras un descanso arranca sin dar un salto. */
const PASO_MAXIMO = 0.1;
/** Segundos. Las que no se pueden mover son casi todas: buscarles salida en cada cuadro es lo más caro. */
const DESCANSO = 0.3;
/** Metros. Pegadas al piso se confundirían con él. */
const SOBRE_EL_PISO = 0.008;

export interface LivianasEnEscena {
  readonly malla: BatchedMesh;
  /** Pasa el tiempo para las que ve la cámara y dice si alguna se mueve ahí al lado. Las demás esperan. */
  mover(camara: Camera, segundos: number): boolean;
}

/** Todo lo que el viento arrastra, en un dibujo. Si no hay nada cerca, no se dibuja. */
export function crearLivianas(
  ciudad: Pick<Ciudad, 'livianas' | 'viento'>,
  proyeccion: Pick<Proyeccion, 'aMetros'>,
  piso: Piso,
  { uniformes }: Brisa,
): LivianasEnEscena | undefined {
  const puestas = regar(ciudad, proyeccion, piso);
  if (puestas.length === 0) return undefined;
  const geometrias = (ciudad.livianas?.cosas ?? []).map(
    ({ id, piezas }) => [id, aGeometria(armar(piezas))] as const,
  );
  const vertices = geometrias.reduce(
    (suma, [, una]) => suma + una.getAttribute('position').count,
    0,
  );
  const malla = new BatchedMesh(puestas.length, vertices, 0, crearMaterialDeLote());
  const guardadas = new Map(geometrias.map(([id, una]) => [id, malla.addGeometry(una)]));
  for (const [, una] of geometrias) una.dispose();
  // `mover` ya esconde las que no ve la cámara.
  malla.frustumCulled = false;
  malla.perObjectFrustumCulled = false;
  malla.sortObjects = false;
  malla.receiveShadow = true;

  const tono = new Color();
  const todas = puestas.map((puesta) => {
    const copia = malla.addInstance(guardadas.get(puesta.cosa.id) ?? 0);
    malla.setColorAt(copia, tono.setHex(puesta.color));
    malla.setVisibleAt(copia, false);
    const { inicio } = puesta;
    return {
      puesta,
      copia,
      estado: inicio,
      /** El estado con que se puso por última vez. */
      puestaEn: undefined as EstadoLiviano | undefined,
      y: piso.alturaEn(inicio),
      tamano: 0,
      seVe: false,
      /** Segundos desde su último paso, y los que faltan para el otro. */
      lleva: 0,
      espera: 0,
    };
  });

  const cono = new Frustum();
  const vista = new Matrix4();
  const esfera = new Sphere(new Vector3(), 0.3);
  const ve = ({ x, z }: Punto, y: number) => {
    esfera.center.set(x, y, z);
    return cono.intersectsSphere(esfera);
  };
  let reloj = 0;
  return {
    malla,
    mover(camara, segundos) {
      reloj += segundos;
      const { x, y } = uniformes.empuje.value;
      const empuje = { x, z: y };
      const ojo = camara.position;
      camara.updateMatrixWorld();
      cono.setFromProjectionMatrix(
        vista.multiplyMatrices(camara.projectionMatrix, camara.matrixWorldInverse),
      );
      let seMueve = false;
      for (const una of todas) {
        const metros = Math.hypot(una.estado.x - ojo.x, una.y - ojo.y, una.estado.z - ojo.z);
        const tamano = tamanoA(metros);
        const seVe = tamano > 0 && ve(una.estado, una.y);
        if (seVe !== una.seVe) malla.setVisibleAt(una.copia, seVe);
        una.seVe = seVe;
        if (!seVe) {
          // Lejos vuelve a su sitio: si no, todas acabarían en la misma esquina.
          if (tamano === 0) una.estado = una.puesta.inicio;
          continue;
        }
        const antes = una.estado;
        una.lleva += segundos;
        if (metros < COMPLETAS && una.lleva > una.espera) {
          const soplo = soploEn(antes, empuje, reloj);
          una.estado = arrastrar(
            una.puesta.cosa,
            antes,
            soplo,
            Math.min(una.lleva, PASO_MAXIMO),
            piso,
          );
          una.lleva = 0;
          una.espera = una.estado === antes ? DESCANSO : metros < DE_CERCA ? 0 : ENTRE_PASOS;
        }
        const cambio = una.estado !== antes;
        if (metros < CERCA && una.espera < DESCANSO) seMueve = true;
        if (!cambio && una.puestaEn === una.estado && tamano === una.tamano) continue;
        una.puestaEn = una.estado;
        una.tamano = tamano;
        una.y = piso.alturaEn(una.estado);
        malla.setMatrixAt(una.copia, acomodar(una.puesta, una.estado, tamano, una.y));
      }
      return seMueve && segundos > 0;
    },
  };
}

/** A saltos de un metro, para no volver a poner las quietas en cada paso de quien camina. */
const tamanoA = (metros: number) =>
  Math.min(Math.max(Math.ceil(LEJOS - metros) / (LEJOS - COMPLETAS), 0), 1);

const matriz = new Matrix4();
const giro = new Matrix4();
const escala = new Vector3();

function acomodar({ cosa }: LivianaPuesta, estado: EstadoLiviano, tamano: number, piso: number) {
  const y = piso + altoDe(cosa, estado) * tamano + SOBRE_EL_PISO;
  return matriz
    .makeRotationY(-estado.rumbo)
    .multiply(giro.makeRotationX(-estado.rodado))
    .scale(escala.setScalar(tamano))
    .setPosition(estado.x, y, estado.z);
}
