import {
  Color,
  FogExp2,
  type Mesh,
  type MeshLambertMaterial,
  type PerspectiveCamera,
  type Scene,
  type WebGLRenderer,
} from 'three';
import type { EstadoDelTiempo } from '../tiempo/tiempo.ts';
import { crearLluvia } from './lluvia.ts';
import { mojarPiso } from './mojado.ts';
import { crearTechos, type Techos } from './techos.ts';
import type { Brisa } from './viento.ts';

export interface Clima extends Pick<Techos, 'anotar'> {
  readonly gotas: Mesh;
  mojar(pisos: Iterable<MeshLambertMaterial>): void;
  /** Después de la luz y de la brisa, que dicen de qué color es el cielo y hacia dónde caen. Dice si se ven gotas. */
  poner(
    tiempo: EstadoDelTiempo,
    segundos: number,
    quieto: boolean,
    camara: PerspectiveCamera,
  ): boolean;
}

/** Lo que el mal tiempo agrega a la ciudad: las gotas y el piso mojado. */
export function crearClima(
  pintor: WebGLRenderer,
  mundo: Scene,
  brisa: Brisa,
  tactil: boolean,
): Clima {
  const techos = crearTechos(pintor, mundo);
  const { malla: gotas, reloj, poner: ponerGotas } = crearLluvia(pintor, techos, brisa, tactil);
  const datos = {
    mojado: { value: 0 },
    lluvia: { value: 0 },
    reflejado: { value: new Color() },
    reloj,
  };
  let cuadros = 0;
  return {
    gotas,
    anotar: techos.anotar,
    mojar(pisos) {
      for (const piso of pisos) mojarPiso(piso, techos, datos);
    },
    poner({ lluvia, mojado }, segundos, quieto, camara) {
      datos.mojado.value = mojado;
      datos.lluvia.value = quieto ? 0 : lluvia;
      const { fog } = mundo;
      if (fog instanceof FogExp2) {
        // La niebla ya sale como se ve en pantalla, y la luz del piso todavía pasa por la exposición.
        datos.reflejado.value.copy(fog.color).multiplyScalar(1 / pintor.toneMappingExposure);
      }
      // Los dos primeros también en seco: así la tarjeta arma su programa al cargar.
      if (mojado > 0 || cuadros < 2) techos.seguir(camara.position);
      cuadros++;
      return ponerGotas(lluvia, segundos, quieto, camara);
    },
  };
}
