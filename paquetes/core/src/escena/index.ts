import { PerspectiveCamera, Scene, WebGLRenderer } from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { apuntar, crearLente } from '../camara/encuadre.ts';
import { crearVuelo } from '../camara/vuelo.ts';
import type { Ciudad, Coordenada } from '../ciudad/contrato.ts';
import { volumenesDe } from '../edificio/volumen.ts';
import type { Vector } from '../malla/malla.ts';
import { crearProyeccion } from '../mapa/proyeccion.ts';
import { repartirSuelo } from '../suelo/repartir.ts';
import { crearArboles } from './arboles.ts';
import { crearBucle } from './bucle.ts';
import { crearDensidad, elegirCalidad } from './calidad.ts';
import { crearEdificios } from './edificios.ts';
import { crearGente } from './gente.ts';
import { iluminar } from './luz.ts';
import { crearObjetos } from './objetos.ts';
import { crearSuelo } from './suelo.ts';

const ALTURA_OBJETIVO = 5;
/** Segundos. Tras una pausa la gente sigue donde iba, sin dar un salto. */
const AVANCE_MAXIMO = 0.1;
/** Metros que debe moverse la cámara para volver a pintar. */
const MOVIMIENTO_MINIMO = 0.001;

/** Una cámara puesta a mano, sin ajustes. */
export interface Toma {
  readonly desde: Coordenada;
  readonly altura: number;
  readonly hacia: Coordenada;
  readonly alturaHacia: number;
}

/** Lo que costó el último cuadro y el tamaño en que se pintó. */
export interface Contadores {
  readonly llamadas: number;
  readonly triangulos: number;
  readonly geometrias: number;
  readonly texturas: number;
  /** Milisegundos que tomó generar la ciudad. */
  readonly generar: number;
  /** Tamaño del lienzo en píxeles reales. */
  readonly ancho: number;
  readonly alto: number;
  readonly densidad: number;
}

export interface Escena {
  /** Regresa a la vista de entrada, con su encuadre. */
  volver(): void;
  /** Pone la cámara y pinta en ese momento. Dura hasta que alguien toque la ciudad. */
  mover(toma: Toma): void;
  contar(): Contadores;
}

/**
 * Dibuja la ciudad en el lienzo. Pinta seguido solo si hay gente a la vista; si no, cuando algo cambia,
 * para no gastar batería.
 */
export function crearEscena(lienzo: HTMLCanvasElement, ciudad: Ciudad): Escena {
  const proyeccion = crearProyeccion(ciudad.origen);

  const tactil = matchMedia('(pointer: coarse)').matches;
  const calidad = elegirCalidad(tactil);
  const pintor = new WebGLRenderer({ canvas: lienzo, antialias: true });
  const mundo = new Scene();
  const antes = performance.now();
  const partes = repartirSuelo(ciudad, proyeccion);
  const suelo = crearSuelo(partes, ciudad.estilo);
  const edificios = crearEdificios(ciudad, proyeccion);
  const arboles = crearArboles(ciudad, proyeccion, tactil);
  const objetos = crearObjetos(ciudad, partes, proyeccion, tactil);
  const gente = crearGente(ciudad, partes, proyeccion, tactil);
  const generar = performance.now() - antes;
  mundo.add(suelo, edificios, arboles, gente.grupo);
  if (objetos) mundo.add(objetos);
  iluminar(ciudad, { mundo, pintor, suelo, edificios, ladoSombra: calidad.ladoSombra });

  const { desde, altura, encuadre } = ciudad.vista;
  const inicio = proyeccion.aMetros(desde);
  const alturaDeVuelo = crearVuelo(
    ciudad.edificios.flatMap((edificio) => volumenesDe(edificio, ciudad.estilo, proyeccion)),
  );
  const partida: Vector = [inicio.x, alturaDeVuelo(inicio, altura), inicio.z];
  const protagonistas = ciudad.edificios
    .filter(({ id }) => encuadre.includes(id))
    .flatMap((edificio) => volumenesDe(edificio, ciudad.estilo, proyeccion))
    .flatMap(({ contorno, tope }) =>
      contorno.flatMap(({ x, z }): Vector[] => [
        [x, 0, z],
        [x, tope, z],
      ]),
    );
  const objetivo = apuntar(partida, protagonistas, ALTURA_OBJETIVO);
  const lentePara = crearLente(partida, objetivo, protagonistas);

  const camara = new PerspectiveCamera();
  camara.near = 1;
  camara.far = 4000;
  // Los controles mueven la guía y la cámara la sigue sin tocar los edificios. Si movieran la
  // cámara, cada subida quedaría sumada y al salir del edificio no volvería a bajar.
  const guia = camara.clone();
  guia.position.set(...partida);
  const controles = new OrbitControls(guia, lienzo);
  controles.target.set(...objetivo);
  controles.maxPolarAngle = Math.PI / 2;
  controles.minDistance = 10;
  controles.maxDistance = 900;
  // Desplazar mueve por el mapa, no hacia arriba o abajo: así no se llega a ver bajo el suelo.
  controles.screenSpacePanning = false;
  controles.enableDamping = true;
  controles.dampingFactor = 0.12;
  controles.update();
  controles.saveState();

  // La toma no pasa por los controles: ellos no dejan mirar hacia arriba desde el suelo.
  let toma: Toma | undefined;
  const ponerCamara = () => {
    if (toma) {
      const ojo = proyeccion.aMetros(toma.desde);
      const mira = proyeccion.aMetros(toma.hacia);
      camara.position.set(ojo.x, toma.altura, ojo.z);
      camara.lookAt(mira.x, toma.alturaHacia, mira.z);
    } else {
      const { x, y, z } = guia.position;
      // Los controles leen esta matriz para desplazar, y Three.js solo actualiza la de la cámara que pinta.
      guia.updateMatrix();
      camara.position.set(x, alturaDeVuelo(guia.position, y), z);
      camara.lookAt(controles.target);
    }
  };

  const menosMovimiento = matchMedia('(prefers-reduced-motion: reduce)');
  let segundos = 0;
  gente.mover(segundos, menosMovimiento.matches);
  /** Pinta y dice si hay alguien caminando a la vista. */
  const pintar = (pasaron = 0): boolean => {
    ponerCamara();
    const camina = !menosMovimiento.matches && gente.seVe(camara);
    if (camina && pasaron > 0) {
      segundos += Math.min(pasaron, AVANCE_MAXIMO);
      gente.mover(segundos, false);
    }
    pintor.render(mundo, camara);
    return camina;
  };

  const densidad = crearDensidad(calidad.densidad, (valor) => pintor.setPixelRatio(valor));
  const bucle = crearBucle(calidad.cuadros, (cuadro) => {
    // Mientras el giro se frena, `update` avisa otro cambio y ese cambio pide el cuadro que sigue.
    controles.update();
    // Con una toma pinta quien la mueve: aquí se pintaría dos veces.
    if (toma) return false;
    densidad.medir(cuadro);
    return pintar(cuadro.pasaron);
  });
  // En la distancia máxima los controles pueden avisar en cada cuadro por un redondeo, y nunca se
  // dejaría de pintar. Girar y desplazar siempre cambian la posición: basta mirar esa.
  const pintada = guia.position.clone();
  controles.addEventListener('change', () => {
    if (guia.position.distanceToSquared(pintada) < MOVIMIENTO_MINIMO ** 2) return;
    pintada.copy(guia.position);
    bucle.pedir();
  });
  menosMovimiento.addEventListener('change', ({ matches }) => {
    gente.mover(segundos, matches);
    bucle.pedir();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) bucle.parar();
    else bucle.pedir();
  });

  let ultimaToma = 0;
  const ajustarLente = () => {
    const { clientWidth, clientHeight } = lienzo;
    if (clientWidth === 0 || clientHeight === 0) return;
    const { campo, corrimiento } = lentePara(clientWidth / clientHeight);
    camara.fov = campo;
    guia.fov = campo;
    camara.aspect = clientWidth / clientHeight;
    // También actualiza la proyección.
    camara.setViewOffset(
      clientWidth,
      clientHeight,
      0,
      // El corrimiento acomoda la vista de entrada; una toma ya dice a dónde mira.
      toma ? 0 : corrimiento * clientHeight,
      clientWidth,
      clientHeight,
    );
  };
  const soltarToma = () => {
    if (!toma) return;
    toma = undefined;
    ajustarLente();
    bucle.pedir();
  };
  controles.addEventListener('start', soltarToma);

  new ResizeObserver(() => {
    const { clientWidth, clientHeight } = lienzo;
    if (clientWidth === 0 || clientHeight === 0) return;
    ajustarLente();
    pintor.setPixelRatio(densidad.actual());
    pintor.setSize(clientWidth, clientHeight, false);
    pintar();
    bucle.pedir();
  }).observe(lienzo);

  return {
    volver() {
      soltarToma();
      controles.reset();
    },
    mover(nueva) {
      const primera = !toma;
      toma = nueva;
      if (primera) ajustarLente();
      const ahora = performance.now();
      pintar(primera ? 0 : (ahora - ultimaToma) / 1000);
      ultimaToma = ahora;
    },
    contar: () => ({
      llamadas: pintor.info.render.calls,
      triangulos: pintor.info.render.triangles,
      geometrias: pintor.info.memory.geometries,
      texturas: pintor.info.memory.textures,
      generar,
      ancho: lienzo.width,
      alto: lienzo.height,
      densidad: pintor.getPixelRatio(),
    }),
  };
}
