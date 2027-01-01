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
import type { Tiempo } from '../tiempo/tiempo.ts';
import { crearCielo } from './cielo.ts';

/** Metros desde el origen de la ciudad hasta donde hay sombras. */
const ALCANCE_SOMBRA = 95;
/** Solo importa la dirección, pero la luz debe quedar por fuera de los edificios. */
const DISTANCIA_SOL = 220;
/** Los márgenes de la sombra se escogieron mirando un mapa de este tamaño. */
const LADO_DE_LOS_MARGENES = 2048;

interface Piezas {
  readonly mundo: Scene;
  readonly pintor: WebGLRenderer;
  readonly suelo: Object3D;
  readonly edificios: Object3D;
  /** Lado del mapa de sombra, en puntos. */
  readonly ladoSombra: number;
  /** Veces que se calcula la sombra en un día. */
  readonly paradasDelSol: number;
}

/** Lleva el cielo, el sol y las sombras a una hora. Sin tiempo, está despejado; sin fecha, no hay luna. */
type PonerLuz = (hora: number, tiempo?: Tiempo, fecha?: Fecha) => void;

/** Pone el cielo, el sol y las sombras. */
export function iluminar(ciudad: Ciudad, piezas: Piezas): PonerLuz {
  if (ciudad.luz) return iluminarPorHoras(ciudad, ciudad.luz, piezas);
  const { mundo } = piezas;
  const { cielo, suelo } = ciudad.estilo.colores;
  const sol = new DirectionalLight(0xffffff, 2);
  sol.position.set(-0.9, 1.5, -1);
  mundo.background = new Color(cielo);
  mundo.add(new HemisphereLight(0xffffff, suelo, 2.1), sol);
  return () => {};
}

function iluminarPorHoras(
  { origen, fecha: entrada }: { readonly origen: Coordenada; readonly fecha?: Fecha },
  luz: Luz,
  { mundo, pintor, suelo, edificios, ladoSombra, paradasDelSol }: Piezas,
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
  mundo.add(cielo.malla, relleno, reflejo, ...soles.map(({ directa }) => directa));

  for (const grupo of [suelo, edificios]) {
    grupo.traverse((malla) => {
      malla.castShadow = true;
      malla.receiveShadow = true;
    });
  }
  pintor.shadowMap.enabled = true;
  pintor.shadowMap.type = PCFShadowMap;
  // La ciudad no se mueve y el sol va por paradas: el mapa no se rehace en cada cuadro.
  pintor.shadowMap.autoUpdate = false;

  // Lo que recibe sombra en la ciudad ya está puesto cuando se crea la luz.
  const conSombra: Object3D[] = [];
  mundo.traverse((cosa) => {
    if (cosa.receiveShadow) conSombra.push(cosa);
  });

  let puesta: number | undefined;
  let tiempoPuesto: Tiempo | undefined;
  let lista = false;
  const haciaElSol = new Vector3();
  return (hora, tiempo, fecha) => {
    if (!lista && puesta !== undefined) {
      // Three.js arma otros programas al rehacer la sombra por primera vez: que sea al cargar y no a mitad del paseo.
      lista = true;
      for (const { directa } of soles) directa.shadow.needsUpdate = true;
      pintor.shadowMap.needsUpdate = true;
    }
    if (hora === puesta && tiempo === tiempoPuesto) return;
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

    for (const [i, parada] of repartirSol(hora, paradasDelSol).entries()) {
      const uno = soles[i];
      if (!uno) continue;
      const { directa } = uno;
      const { altura, hacia } = ubicarSol(origen, luz, parada.hora);
      directa.color.setHex(ambiente.sol.color);
      directa.intensity = ambiente.sol.intensidad * fuerzaDelSol(altura) * parada.parte;
      // De noche no hay sombra que preparar, ni con el cielo cubierto: al despejar se rehace antes de que salga el sol.
      if (altura <= 0 || nublado >= 1 || uno.parada === parada.hora) continue;
      uno.parada = parada.hora;
      directa.position.set(...hacia).multiplyScalar(DISTANCIA_SOL);
      directa.shadow.needsUpdate = true;
      pintor.shadowMap.needsUpdate = true;
    }
    // De noche o nublado no hay sol: leer sus sombras sería un gasto en cada píxel.
    const haySol = soles.some(({ directa }) => directa.intensity > 0);
    for (const cosa of conSombra) cosa.receiveShadow = haySol;
  };
}

interface Sol {
  readonly directa: DirectionalLight;
  /** Hora de la sombra que tiene calculada. */
  parada?: number;
}

function crearSol(ladoSombra: number): Sol {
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
  return { directa };
}
