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
import type { Ciudad } from '../ciudad/contrato.ts';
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

  const camara = new PerspectiveCamera(50, 1, 1, 4000);
  const desde = proyeccion.aMetros(ciudad.vista.desde);
  const hacia = proyeccion.aMetros(ciudad.vista.hacia);
  camara.position.set(desde.x, ciudad.vista.altura, desde.z);
  const pintor = new WebGLRenderer({ canvas: lienzo, antialias: true });
  const pintar = () => pintor.render(mundo, camara);

  const controles = new OrbitControls(camara, lienzo);
  controles.target.set(hacia.x, ALTURA_OBJETIVO, hacia.z);
  controles.update();
  controles.maxPolarAngle = Math.PI / 2;
  controles.minDistance = 10;
  controles.maxDistance = 900;
  controles.addEventListener('change', pintar);

  new ResizeObserver(() => {
    const { clientWidth, clientHeight } = lienzo;
    if (clientWidth === 0 || clientHeight === 0) return;
    camara.aspect = clientWidth / clientHeight;
    camara.updateProjectionMatrix();
    pintor.setPixelRatio(Math.min(devicePixelRatio, DENSIDAD_MAXIMA));
    pintor.setSize(clientWidth, clientHeight, false);
    pintar();
  }).observe(lienzo);
}
