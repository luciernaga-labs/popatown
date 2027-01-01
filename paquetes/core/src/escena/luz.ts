import {
  Color,
  DirectionalLight,
  FogExp2,
  HemisphereLight,
  NeutralToneMapping,
  type Object3D,
  PCFShadowMap,
  type Scene,
  Vector3,
  type WebGLRenderer,
} from 'three';
import type { Ciudad, Coordenada, Fecha, Luz } from '../ciudad/contrato.ts';
import { fuerzaDelSol, mezclarAmbientes, repartirSol } from '../luz/dia.ts';
import { ubicarLuna } from '../luz/luna.ts';
import { nublar } from '../luz/nublar.ts';
import { ubicarSol } from '../luz/sol.ts';
import type { Punto } from '../mapa/proyeccion.ts';
import type { Tiempo } from '../tiempo/tiempo.ts';
import { crearCielo } from './cielo.ts';
import { centrarSombra, type Puesta, type Relevo, relevar } from './sombra.ts';

/** Metros alrededor de quien mira hasta donde hay sombras. */
const ALCANCE_SOMBRA = 95;
/** Solo importa la dirección, pero la luz debe quedar por fuera de los edificios. */
const DISTANCIA_SOL = 220;
/** Los márgenes de la sombra se escogieron mirando un mapa de este tamaño. */
const LADO_DE_LOS_MARGENES = 2048;

interface Piezas {
  readonly mundo: Scene;
  readonly pintor: WebGLRenderer;
  /** Lado del mapa de sombra, en puntos. */
  readonly ladoSombra: number;
  /** Veces que se calcula la sombra en un día. */
  readonly paradasDelSol: number;
  readonly terrenoEn: (punto: Punto) => number;
}

interface Momento {
  readonly hora: number;
  /** Si falta, está despejado. */
  readonly tiempo: Tiempo | undefined;
  /** Si falta, no hay luna. */
  readonly fecha: Fecha | undefined;
  /** Dónde está quien mira: las sombras lo siguen. */
  readonly donde: Punto;
  /** Segundos desde la vez anterior. */
  readonly avance: number;
}

/** Lleva el cielo, el sol y las sombras a ese momento. Dice si le falta terminar de correr la sombra. */
type PonerLuz = (momento: Momento) => boolean;

/** Pone el cielo, el sol y las sombras. */
export function iluminar(ciudad: Ciudad, piezas: Piezas): PonerLuz {
  if (ciudad.luz) return iluminarPorHoras(ciudad, ciudad.luz, piezas);
  const { mundo } = piezas;
  const { cielo, suelo } = ciudad.estilo.colores;
  const sol = new DirectionalLight(0xffffff, 2);
  sol.position.set(-0.9, 1.5, -1);
  mundo.background = new Color(cielo);
  mundo.add(new HemisphereLight(0xffffff, suelo, 2.1), sol);
  return () => false;
}

function iluminarPorHoras(
  { origen, fecha: entrada }: { readonly origen: Coordenada; readonly fecha?: Fecha },
  luz: Luz,
  { mundo, pintor, ladoSombra, paradasDelSol, terrenoEn }: Piezas,
): PonerLuz {
  // Una ciudad blanca al sol pasa del blanco de la pantalla; este ajuste la comprime sin quemarla.
  pintor.toneMapping = NeutralToneMapping;
  const relleno = new HemisphereLight();
  const reflejo = new DirectionalLight(0xffffff, 0);
  const niebla = new FogExp2(0xffffff);
  const cielo = crearCielo(luz.nubes, entrada !== undefined);
  // Dos soles seguidos se reparten la luz: mientras uno alumbra, el otro prepara la sombra que sigue.
  const soles = [crearSol(ladoSombra), crearSol(ladoSombra)] as const;
  mundo.fog = niebla;
  mundo.add(cielo.malla, relleno, reflejo, ...soles);

  pintor.shadowMap.enabled = true;
  pintor.shadowMap.type = PCFShadowMap;
  // La ciudad no se mueve y el sol va por paradas: el mapa no se rehace en cada cuadro.
  pintor.shadowMap.autoUpdate = false;

  const conSombra: Object3D[] = [];

  let puesta: number | undefined;
  let tiempoPuesto: Tiempo | undefined;
  let lista = false;
  let relevo: Relevo | undefined;
  let centro: Punto = { x: 0, z: 0 };
  const correrSombra = (directa: DirectionalLight, puesta: Puesta) => {
    const { x, z } = puesta.centro;
    const { position } = directa.target;
    position.set(x, terrenoEn(puesta.centro), z);
    // No está en la escena: nadie más la pone al día.
    directa.target.updateMatrixWorld();
    const { hacia } = ubicarSol(origen, luz, puesta.hora);
    directa.position
      .set(...hacia)
      .multiplyScalar(DISTANCIA_SOL)
      .add(position);
    directa.shadow.needsUpdate = true;
    pintor.shadowMap.needsUpdate = true;
  };
  const haciaElSol = new Vector3();
  return ({ hora, tiempo, fecha, donde, avance }) => {
    if (puesta === undefined) {
      // Lo que recibe sombra en la ciudad ya está puesto la primera vez que se pide una hora.
      mundo.traverse((cosa) => {
        if (cosa.receiveShadow) conSombra.push(cosa);
      });
    }
    if (!lista && puesta !== undefined) {
      // Three.js arma otros programas al rehacer la sombra por primera vez: que sea al cargar y no a mitad del paseo.
      lista = true;
      for (const directa of soles) directa.shadow.needsUpdate = true;
      pintor.shadowMap.needsUpdate = true;
    }
    const antes = centro;
    centro = centrarSombra(antes, donde);
    if (hora === puesta && tiempo === tiempoPuesto && centro === antes && !relevo?.sigue) {
      return false;
    }
    puesta = hora;
    tiempoPuesto = tiempo;
    const { nublado = 0, lluvia = 0 } = tiempo ?? {};
    const ambiente = nublar(mezclarAmbientes(luz, hora), nublado, lluvia);
    pintor.toneMappingExposure = ambiente.exposicion;
    relleno.color.setHex(ambiente.relleno.cielo);
    relleno.groundColor.setHex(ambiente.relleno.piso);
    relleno.intensity = ambiente.relleno.intensidad;
    reflejo.intensity = ambiente.rebote?.intensidad ?? 0;
    if (ambiente.rebote) {
      reflejo.color.setHex(ambiente.rebote.color);
      reflejo.position.set(...ambiente.rebote.desde);
    }
    niebla.color.setHex(ambiente.niebla.color);
    niebla.density = ambiente.niebla.densidad;
    const sol = ubicarSol(origen, luz, hora);
    const [deDia, despejado] = [fuerzaDelSol(sol.altura), 1 - nublado];
    const luna = fecha !== undefined && {
      ...ubicarLuna(origen, luz.utc, fecha, hora),
      deDia,
      despejado,
    };
    cielo.poner(ambiente, haciaElSol.set(...sol.hacia), deDia * despejado, luna || undefined);

    const paradas = repartirSol(hora, paradasDelSol);
    const alturas = paradas.map((parada) => ubicarSol(origen, luz, parada.hora).altura);
    // De noche no hay sombra que preparar, ni con el cielo cubierto: al despejar se rehace antes de que salga el sol.
    const sirve = nublado < 1 && alturas.some((altura) => altura > 0);
    const anterior = relevo;
    relevo = sirve ? relevar(anterior, paradas, centro, avance) : undefined;
    const primera = relevo?.parte ?? paradas[0].parte;
    for (const [i, directa] of soles.entries()) {
      directa.color.setHex(ambiente.sol.color);
      directa.intensity =
        ambiente.sol.intensidad * fuerzaDelSol(alturas[i] ?? 0) * (i === 0 ? primera : 1 - primera);
      const suya = relevo?.puestas[i];
      if (suya && suya !== anterior?.puestas[i]) correrSombra(directa, suya);
    }
    // De noche o nublado no hay sol: leer sus sombras sería un gasto en cada píxel.
    const haySol = soles.some(({ intensity }) => intensity > 0);
    for (const cosa of conSombra) cosa.receiveShadow = haySol;
    return relevo?.sigue ?? false;
  };
}

function crearSol(ladoSombra: number): DirectionalLight {
  const directa = new DirectionalLight(0xffffff, 0);
  directa.castShadow = true;
  const { shadow } = directa;
  shadow.autoUpdate = false;
  shadow.mapSize.set(ladoSombra, ladoSombra);
  shadow.camera.left = shadow.camera.bottom = -ALCANCE_SOMBRA;
  shadow.camera.right = shadow.camera.top = ALCANCE_SOMBRA;
  shadow.camera.near = 20;
  shadow.camera.far = 480;
  // Evitan que un muro se dé sombra a sí mismo. Mientras más grueso el punto, más margen.
  const grosor = LADO_DE_LOS_MARGENES / ladoSombra;
  shadow.bias = -0.0004 * grosor;
  shadow.normalBias = 0.12 * grosor;
  shadow.radius = 1.6;
  return directa;
}
