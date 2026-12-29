import {
  CircleGeometry,
  Color,
  DirectionalLight,
  HemisphereLight,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  Scene,
  WebGLRenderer,
} from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { apuntar, crearLente } from '../camara/encuadre.ts';
import { crearVuelo } from '../camara/vuelo.ts';
import type { Ciudad } from '../ciudad/contrato.ts';
import { volumenesDe } from '../edificio/volumen.ts';
import type { Vector } from '../malla/malla.ts';
import { crearProyeccion } from '../mapa/proyeccion.ts';
import { crearEdificios } from './edificios.ts';
import { crearVias } from './vias.ts';

const RADIO_SUELO = 1500;
const ALTURA_OBJETIVO = 5;
const DENSIDAD_MAXIMA = 2;

/** Dibuja la ciudad en el lienzo. Solo pinta cuando algo cambia, para no gastar batería. */
export function crearEscena(lienzo: HTMLCanvasElement, ciudad: Ciudad): void {
  const { colores } = ciudad.estilo;
  const proyeccion = crearProyeccion(ciudad.origen);

  const suelo = new Mesh(
    new CircleGeometry(RADIO_SUELO, 48).rotateX(-Math.PI / 2),
    new MeshBasicMaterial({ color: colores.suelo }),
  );
  const mallas = [suelo, crearVias(ciudad, proyeccion), crearEdificios(ciudad, proyeccion)];

  const sol = new DirectionalLight(0xffffff, 2);
  sol.position.set(-0.9, 1.5, -1);
  const mundo = new Scene();
  mundo.background = new Color(colores.cielo);
  mundo.add(new HemisphereLight(0xffffff, colores.suelo, 2.1), sol, ...mallas);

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

  const pintor = new WebGLRenderer({ canvas: lienzo, antialias: true });
  const pintar = () => {
    const { x, y, z } = guia.position;
    // Los controles leen esta matriz para desplazar, y Three.js solo actualiza la de la cámara que pinta.
    guia.updateMatrix();
    camara.position.set(x, alturaDeVuelo(guia.position, y), z);
    camara.lookAt(controles.target);
    pintor.render(mundo, camara);
  };

  let pedido = false;
  const pedirCuadro = () => {
    if (pedido) return;
    pedido = true;
    requestAnimationFrame(() => {
      pedido = false;
      // Mientras el giro se frena, `update` avisa otro cambio y ese cambio pide el cuadro que sigue.
      controles.update();
      pintar();
    });
  };
  controles.addEventListener('change', pedirCuadro);

  new ResizeObserver(() => {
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
      corrimiento * clientHeight,
      clientWidth,
      clientHeight,
    );
    pintor.setPixelRatio(Math.min(devicePixelRatio, DENSIDAD_MAXIMA));
    pintor.setSize(clientWidth, clientHeight, false);
    pintar();
  }).observe(lienzo);
}
