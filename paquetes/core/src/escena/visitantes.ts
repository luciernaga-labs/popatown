import {
  Frustum,
  Group,
  Matrix4,
  type PerspectiveCamera,
  type Ray,
  Sphere,
  Vector3,
  type Vector3Like,
} from 'three';
import type { Gente } from '../ciudad/contrato.ts';
import { esNino, vestir } from '../gente/aspecto.ts';
import { escoger, type Lugar } from '../gente/persona.ts';
import { type Eleccion, vestirPropio } from '../gente/propio.ts';
import { crearVisitante, type PasoDeVisitante } from '../gente/visitante.ts';
import type { Relieve } from '../suelo/relieve.ts';
import { crearMaterialDeGente } from './copias.ts';
import { acomodar, crearCuerpos } from './cuerpos.ts';
import { ALTO_MANCHA, crearManchas } from './manchas.ts';
import { crearNombres } from './nombres.ts';
import { crearModeloDeCerca } from './piezas.ts';

/** A la vez. */
const CUPO = 30;
/** Metros. Más lejos mide unos seis puntos en pantalla. */
const LEJOS = 200;
/** Metros de los ojos a su cuerpo. Más cerca, la cámara lo vería por dentro. */
const EN_LA_CARA = 0.5;
/** Metros. Lo que ocupa alrededor de la cadera al correr, y lo alto que va ella. */
const ALCANCE = 1.3;
const CADERA = 0.85;
/** Metros: hasta donde se puede tocar a alguien, y qué tan cerca del cuerpo hay que atinar. */
const A_LA_MANO = 8;
const ATINA = 0.45;
/** No se usa: los visitantes no tienen ruta. Solo evita que salgan mirando un celular, como quien descansa. */
const SIN_RUTA = {
  tipo: 'ruta',
  desde: { x: 0, z: 0 },
  hasta: { x: 0, z: 0 },
  largo: 0,
  nivel: 0,
} as const;

export interface ComoEsVisitante {
  /** Se lee de cerca. */
  readonly nombre: string;
  /** Su personaje. Si falta, la ropa sale del nombre: el mismo siempre sale vestido igual. */
  readonly eleccion?: Eleccion | undefined;
}

export interface VisitantesEnEscena {
  readonly grupo: Group;
  /** Lo pone ahí o lo lleva hasta ahí, caminando. Sin paso, lo quita. Cómo es solo cuenta al llegar. */
  poner(id: string, paso: PasoDeVisitante | undefined, ahora: number, como?: ComoEsVisitante): void;
  saludar(id: string, ahora: number): void;
  /** El que está cerca en ese rayo, o el más cercano a la vista. */
  aLaMano(rayo?: Ray): { readonly id: string; readonly en: Lugar } | undefined;
  /** Lleva a todos a ese momento, en segundos. Dice si alguien se mueve a la vista. */
  mover(camara: PerspectiveCamera, ahora: number, quietos: boolean): boolean;
}

/** Las personas de verdad que andan por la ciudad, con los mismos cuerpos de la gente y siempre con detalle. */
export function crearVisitantes(
  gente: Gente,
  { alturaEn }: Pick<Relieve, 'alturaEn'>,
): VisitantesEnEscena {
  const personajes = Object.fromEntries(
    Object.entries(gente.personajes).filter(([, uno]) => uno.peso > 0 && !esNino(uno)),
  );
  const { mallas, armar } = crearCuerpos(crearModeloDeCerca(), crearMaterialDeGente(), () => CUPO);
  const manchas = crearManchas(CUPO);
  manchas.count = 0;
  const grupo = new Group();
  const nombres = crearNombres(CUPO);
  const cuerposYManchas = new Group();
  cuerposYManchas.add(...mallas.map(({ malla }) => malla), manchas);
  grupo.add(cuerposYManchas, nombres.malla);
  const libres = Array.from({ length: CUPO }, (_, i) => i);

  /** Depende solo de cómo es: todos lo ven igual, aunque salga y vuelva. */
  const aspectoDe = ({ nombre, eleccion }: ComoEsVisitante) => {
    if (gente.propio && eleccion) return vestirPropio(gente.propio, eleccion).aspecto;
    const personaje = escoger(personajes, gente.semilla, nombre);
    return vestir(gente, [{ id: nombre, personaje, recorrido: SIN_RUTA }])[0];
  };
  const llegar = (paso: PasoDeVisitante, ahora: number, como: ComoEsVisitante) => {
    const aspecto = aspectoDe(como);
    if (!aspecto) return undefined;
    return {
      aspecto,
      piezas: armar(aspecto),
      camina: crearVisitante(aspecto, paso, ahora, alturaEn),
      puesto: libres.pop() ?? 0,
      seDibuja: false,
    };
  };
  const visitantes = new Map<string, NonNullable<ReturnType<typeof llegar>>>();

  const cono = new Frustum();
  const matriz = new Matrix4();
  const esfera = new Sphere(new Vector3(), ALCANCE);
  const seVe = ({ x, y, z }: Vector3Like, { position }: PerspectiveCamera) => {
    esfera.center.set(x, y + CADERA, z);
    return (
      Math.hypot(x - position.x, z - position.z) > EN_LA_CARA &&
      esfera.center.distanceTo(position) < LEJOS &&
      cono.intersectsSphere(esfera)
    );
  };
  const [pies, coronilla, toca] = [new Vector3(), new Vector3(), new Vector3()];
  let ojos: Vector3Like = pies;
  let cambiaron = false;
  return {
    grupo,
    saludar(id, ahora) {
      visitantes.get(id)?.camina.saludar(ahora);
    },
    aLaMano(rayo) {
      let cual: ReturnType<VisitantesEnEscena['aLaMano']>;
      let menor = A_LA_MANO;
      for (const [id, { camina, aspecto, seDibuja }] of visitantes) {
        if (!seDibuja) continue;
        const { lugar } = camina;
        pies.copy(lugar);
        coronilla.copy(lugar).setY(lugar.y + aspecto.altura);
        if (rayo && rayo.distanceSqToSegment(pies, coronilla, toca) > ATINA ** 2) continue;
        const lejos = Math.hypot(lugar.x - ojos.x, lugar.z - ojos.z);
        if (lejos >= menor) continue;
        menor = lejos;
        cual = { id, en: lugar };
      }
      return cual;
    },
    poner(id, paso, ahora, como = { nombre: id }) {
      const esta = visitantes.get(id);
      if (!paso) {
        if (!esta) return;
        visitantes.delete(id);
        libres.push(esta.puesto);
        cambiaron = true;
      } else if (esta) {
        esta.camina.recibir(paso, ahora);
      } else if (visitantes.size < CUPO) {
        const nuevo = llegar(paso, ahora, como);
        if (!nuevo) return;
        visitantes.set(id, nuevo);
        nombres.escribir(nuevo.puesto, como.nombre);
        cambiaron = true;
      }
    },
    mover(camara, ahora, quietos) {
      camara.updateMatrixWorld();
      cono.setFromProjectionMatrix(
        matriz.multiplyMatrices(camara.projectionMatrix, camara.matrixWorldInverse),
      );
      let alguno = false;
      for (const visitante of visitantes.values()) {
        const { camina } = visitante;
        if (quietos) camina.plantar(ahora);
        const seMueve = !quietos && camina.avanzar(ahora);
        const ve = seVe(camina.lugar, camara);
        if (ve !== visitante.seDibuja) cambiaron = true;
        visitante.seDibuja = ve;
        alguno ||= ve && (seMueve || camina.saludando);
      }
      ojos = camara.position;
      nombres.empezar(camara);
      for (const malla of mallas) malla.empezar();
      manchas.count = 0;
      for (const { aspecto, piezas, camina, seDibuja, puesto } of visitantes.values()) {
        if (!seDibuja) continue;
        const postura = camina.posar();
        for (const { huesos, escala, copias, copia } of piezas) {
          const estirada = escala(aspecto, postura);
          for (const [i, hueso] of huesos(postura).entries()) {
            acomodar(matriz, hueso, aspecto.altura, estirada, SIN_CORRERSE).toArray(
              copia.matrices,
              i * 16,
            );
          }
          copias.agregar(copia, cambiaron);
        }
        const { x, y, z } = camina.lugar;
        manchas.setMatrixAt(manchas.count++, matriz.makeTranslation(x, y + ALTO_MANCHA, z));
        nombres.poner(puesto, { x, y: y + aspecto.altura, z });
      }
      nombres.terminar();
      for (const malla of mallas) malla.terminar(cambiaron);
      cuerposYManchas.visible = manchas.count > 0;
      manchas.instanceMatrix.needsUpdate = true;
      cambiaron = false;
      return alguno;
    },
  };
}

const SIN_CORRERSE = { x: 0, y: 0, z: 0 };
