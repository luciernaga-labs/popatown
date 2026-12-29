import { PerspectiveCamera, Scene, WebGLRenderer } from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { apuntar, crearLente } from '../camara/encuadre.ts';
import { crearVuelo } from '../camara/vuelo.ts';
import type { Ciudad, Coordenada } from '../ciudad/contrato.ts';
import { volumenesDe } from '../edificio/volumen.ts';
import type { Vector } from '../malla/malla.ts';
import { crearProyeccion } from '../mapa/proyeccion.ts';
import { crearDensidad, elegirCalidad } from './calidad.ts';
import { crearEdificios } from './edificios.ts';
import { iluminar } from './luz.ts';
import { crearSuelo } from './suelo.ts';

const ALTURA_OBJETIVO = 5;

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

/** Dibuja la ciudad en el lienzo. Solo pinta cuando algo cambia, para no gastar batería. */
export function crearEscena(lienzo: HTMLCanvasElement, ciudad: Ciudad): Escena {
  const proyeccion = crearProyeccion(ciudad.origen);

  const calidad = elegirCalidad(matchMedia('(pointer: coarse)').matches);
  const pintor = new WebGLRenderer({ canvas: lienzo, antialias: true });
  const mundo = new Scene();
  const antes = performance.now();
  const suelo = crearSuelo(ciudad, proyeccion);
  const edificios = crearEdificios(ciudad, proyeccion);
  const generar = performance.now() - antes;
  mundo.add(suelo, edificios);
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
  const pintar = () => {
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
    pintor.render(mundo, camara);
  };

  const densidad = crearDensidad(calidad.densidad, (valor) => pintor.setPixelRatio(valor));
  let pedido = false;
  const pedirCuadro = () => {
    if (pedido) return;
    pedido = true;
    requestAnimationFrame((instante) => {
      pedido = false;
      // Mientras el giro se frena, `update` avisa otro cambio y ese cambio pide el cuadro que sigue.
      controles.update();
      densidad.medir(instante, pedido);
      pintar();
    });
  };
  controles.addEventListener('change', pedirCuadro);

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
    pedirCuadro();
  };
  controles.addEventListener('start', soltarToma);

  new ResizeObserver(() => {
    const { clientWidth, clientHeight } = lienzo;
    if (clientWidth === 0 || clientHeight === 0) return;
    ajustarLente();
    pintor.setPixelRatio(densidad.actual());
    pintor.setSize(clientWidth, clientHeight, false);
    pintar();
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
      pintar();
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
