import {
  Color,
  DirectionalLight,
  HemisphereLight,
  type Mesh,
  NeutralToneMapping,
  PCFShadowMap,
  type Scene,
  type WebGLRenderer,
} from 'three';
import type { Ambiente, Ciudad } from '../ciudad/contrato.ts';
import { ubicarSol } from '../luz/sol.ts';

/** Metros desde el origen de la ciudad hasta donde hay sombras. */
const ALCANCE_SOMBRA = 95;
/** Solo importa la dirección, pero la luz debe quedar por fuera de los edificios. */
const DISTANCIA_SOL = 220;
/** Los márgenes de la sombra se escogieron mirando un mapa de este tamaño. */
const LADO_DE_LOS_MARGENES = 2048;

interface Piezas {
  readonly mundo: Scene;
  readonly pintor: WebGLRenderer;
  readonly suelo: Mesh;
  readonly edificios: Mesh;
  /** Lado del mapa de sombra, en puntos. */
  readonly ladoSombra: number;
}

/** Pone el cielo, el sol y las sombras. */
export function iluminar(ciudad: Ciudad, piezas: Piezas): void {
  const { mundo } = piezas;
  if (ciudad.luz) {
    ponerAmbiente(ciudad, ciudad.luz.ambientes[0], piezas);
    return;
  }
  const { cielo, suelo } = ciudad.estilo.colores;
  const sol = new DirectionalLight(0xffffff, 2);
  sol.position.set(-0.9, 1.5, -1);
  mundo.background = new Color(cielo);
  mundo.add(new HemisphereLight(0xffffff, suelo, 2.1), sol);
}

function ponerAmbiente(
  { origen, luz }: Ciudad,
  { hora, sol, relleno, rebote, cielo, exposicion }: Ambiente,
  { mundo, pintor, suelo, edificios, ladoSombra }: Piezas,
): void {
  if (!luz) return;
  // Una ciudad blanca al sol pasa del blanco de la pantalla; este ajuste la comprime sin quemarla.
  pintor.toneMapping = NeutralToneMapping;
  pintor.toneMappingExposure = exposicion;
  mundo.background = new Color(cielo.medio);
  mundo.add(new HemisphereLight(relleno.cielo, relleno.piso, relleno.intensidad));

  if (rebote) {
    const reflejo = new DirectionalLight(rebote.color, rebote.intensidad);
    reflejo.position.set(...rebote.desde);
    mundo.add(reflejo);
  }

  const { altura, hacia } = ubicarSol(origen, luz, hora);
  if (altura <= 0) return;
  const directa = new DirectionalLight(sol.color, sol.intensidad);
  directa.position.set(...hacia).multiplyScalar(DISTANCIA_SOL);
  directa.castShadow = true;
  const { shadow } = directa;
  shadow.mapSize.set(ladoSombra, ladoSombra);
  shadow.camera.left = shadow.camera.bottom = -ALCANCE_SOMBRA;
  shadow.camera.right = shadow.camera.top = ALCANCE_SOMBRA;
  shadow.camera.near = 20;
  shadow.camera.far = 480;
  // Evitan que un muro se dé sombra a sí mismo. Mientras más grueso el punto, más margen.
  const grosor = LADO_DE_LOS_MARGENES / ladoSombra;
  shadow.bias = -0.0004 * grosor;
  shadow.normalBias = 0.05 * grosor;
  shadow.radius = 1.6;
  mundo.add(directa);

  edificios.castShadow = true;
  edificios.receiveShadow = true;
  suelo.castShadow = true;
  suelo.receiveShadow = true;
  pintor.shadowMap.enabled = true;
  pintor.shadowMap.type = PCFShadowMap;
  // Ni el sol ni la ciudad se mueven: el mapa se calcula una vez y no en cada cuadro.
  pintor.shadowMap.autoUpdate = false;
  pintor.shadowMap.needsUpdate = true;
}
