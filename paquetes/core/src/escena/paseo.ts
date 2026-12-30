import type { PerspectiveCamera } from 'three';
import { type EstadoDeAves, entreAves } from '../animales/aves.ts';
import { type EstadoDeAnimales, entreAnimales } from '../animales/manada.ts';
import { crearOjos } from '../camara/ojos.ts';
import type { Ciudad, Ritmo } from '../ciudad/contrato.ts';
import type { Punto } from '../mapa/proyeccion.ts';
import {
  avanzar,
  type Condiciones,
  crearMundo,
  type Entorno,
  type Orden,
  PASO,
  PASOS_POR_CARRO,
  ponerHora,
  repartirTiempo,
} from '../mundo/mundo.ts';
import type { Relieve } from '../suelo/relieve.ts';
import type { Circulacion } from '../transito/avanzar.ts';
import type { Foco } from '../transito/reparto.ts';
import type { Entrada } from './entrada.ts';

/** Metros. Así ni la esquina de la imagen alcanza el muro en el que uno se recuesta. */
export const CERCA_A_PIE = 0.1;

export interface Paseo {
  /** Dónde se dibuja al jugador en este cuadro. */
  readonly en: Punto;
  /** Qué hora es en la ciudad. */
  readonly hora: number;
  ponerHora(hora: number): void;
  /** Cómo se dibujan los animales en este cuadro. */
  readonly animales: EstadoDeAnimales;
  readonly aves: EstadoDeAves;
  /** Claves de los negocios abiertos. Mientras no cambie, es la misma lista. */
  readonly abiertos: readonly string[];
  /** Los carros antes y después de su último paso, y cuánto va de uno a otro, de 0 a 1. */
  readonly circulacion:
    | { readonly antes: Circulacion; readonly ahora: Circulacion; readonly parte: number }
    | undefined;
  /** Segundos de juego. */
  readonly segundos: number;
  /** Pasa el tiempo y dice si quien camina o su mirada siguen moviéndose. Sin `ritmo`, la hora no cambia. */
  seguir(segundos: number, quietos: boolean, ritmo?: readonly Ritmo[]): boolean;
  /** Pasa el tiempo sin que nadie camine ni cambie la hora, como cuando la cámara la lleva una toma. */
  esperar(segundos: number, quietos: boolean, foco: Foco): void;
  ponerCamara(camara: PerspectiveCamera): void;
}

interface Ajustes {
  /** Si la cámara sube y baja un poco con cada paso. */
  readonly conVaiven: boolean;
  /** Una sola vez, cuando la persona empieza a caminar. */
  readonly alArrancar?: (() => void) | undefined;
}

const QUIETO: Orden = { adelante: 0, lado: 0, rumbo: 0, correr: false };

/** Un paseo a pie: junta lo que pide la persona, las reglas del mundo y los ojos. */
export function crearPaseo(
  ciudad: Ciudad,
  { alturaEn }: Pick<Relieve, 'alturaEn'>,
  entorno: Entorno,
  entrada: Entrada,
  { conVaiven, alArrancar }: Ajustes,
): Paseo {
  let mundo = crearMundo(ciudad, entorno);
  let antes = mundo;
  let carrosAntes = mundo.circulacion;
  let guardado = 0;
  let arranco = false;
  let en: Punto = mundo.jugador;
  const ojos = crearOjos(alturaEn(en), conVaiven);
  let altura = ojos.mover(alturaEn(en), 0, 0);

  const pasar = (segundos: number, orden: Orden, condiciones: Condiciones) => {
    const reparto = repartirTiempo(guardado, segundos);
    guardado = reparto.guardado;
    for (let i = 0; i < reparto.pasos; i++) {
      antes = mundo;
      mundo = avanzar(mundo, orden, entorno, condiciones);
      if (mundo.circulacion !== antes.circulacion) carrosAntes = antes.circulacion;
    }
  };

  return {
    get en() {
      return en;
    },
    get hora() {
      return mundo.hora;
    },
    ponerHora(hora) {
      mundo = ponerHora(mundo, hora, entorno.negocios);
    },
    get animales() {
      return entreAnimales(antes.animales, mundo.animales, guardado / PASO);
    },
    get aves() {
      return entreAves(antes.aves, mundo.aves, guardado / PASO);
    },
    get abiertos() {
      return mundo.abiertos;
    },
    get circulacion() {
      const { circulacion: ahora, paso } = mundo;
      if (!ahora || !carrosAntes) return undefined;
      const parte = ((paso % PASOS_POR_CARRO) + guardado / PASO) / PASOS_POR_CARRO;
      return { antes: carrosAntes, ahora, parte: Math.min(parte, 1) };
    },
    get segundos() {
      return mundo.paso * PASO + guardado;
    },
    esperar(segundos, quietos, foco) {
      pasar(segundos, QUIETO, { quietos, foco });
    },
    seguir(segundos, quietos, ritmo) {
      const gira = entrada.girar(segundos);
      const orden = entrada.orden();
      pasar(segundos, orden, { quietos, ritmo });
      const parado = orden.adelante === 0 && orden.lado === 0;
      // Al parar se dibuja donde quedó de verdad: entre dos pasos se vería un temblor al volver a arrancar.
      if (parado) antes = { ...antes, jugador: mundo.jugador };
      const parte = guardado / PASO;
      const [a, b] = [antes.jugador, mundo.jugador];
      const nueva = { x: a.x + (b.x - a.x) * parte, z: a.z + (b.z - a.z) * parte };
      const andado = Math.hypot(nueva.x - en.x, nueva.z - en.z);
      if (andado > 0 && !arranco) {
        arranco = true;
        alArrancar?.();
      }
      en = nueva;
      altura = ojos.mover(alturaEn(en, mundo.jugador.arriba), andado, segundos);
      return gira || !parado || !ojos.quietos();
    },
    ponerCamara(camara) {
      camara.position.set(en.x, altura, en.z);
      camara.rotation.set(entrada.inclinacion(), -entrada.orden().rumbo, 0, 'YXZ');
    },
  };
}
