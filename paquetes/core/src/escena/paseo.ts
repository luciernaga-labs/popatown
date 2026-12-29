import type { PerspectiveCamera } from 'three';
import { crearOjos } from '../camara/ojos.ts';
import type { Choques } from '../choques/choques.ts';
import type { Ciudad, Ritmo } from '../ciudad/contrato.ts';
import type { Punto } from '../mapa/proyeccion.ts';
import { avanzar, crearMundo, PASO, repartirTiempo } from '../mundo/mundo.ts';
import { nivelEn } from '../suelo/nivel.ts';
import type { ParteDeSuelo } from '../suelo/repartir.ts';
import type { Entrada } from './entrada.ts';

/** Metros. Así ni la esquina de la imagen alcanza el muro en el que uno se recuesta. */
export const CERCA_A_PIE = 0.1;

export interface Paseo {
  /** Dónde se dibuja al jugador en este cuadro. */
  readonly en: Punto;
  /** Qué hora es en la ciudad. */
  readonly hora: number;
  ponerHora(hora: number): void;
  /** Pasa el tiempo y dice si quien camina sigue moviéndose. Sin `ritmo`, la hora no cambia. */
  seguir(segundos: number, ritmo?: readonly Ritmo[]): boolean;
  ponerCamara(camara: PerspectiveCamera): void;
}

/** Un paseo a pie: junta lo que pide la persona, las reglas del mundo y los ojos. */
export function crearPaseo(
  ciudad: Ciudad,
  suelo: readonly ParteDeSuelo[],
  choques: Choques,
  entrada: Entrada,
  conVaiven: boolean,
  alArrancar?: () => void,
): Paseo {
  let mundo = crearMundo(ciudad);
  let antes = mundo;
  let guardado = 0;
  let arranco = false;
  let en: Punto = mundo.jugador;
  const ojos = crearOjos(nivelEn(suelo, en), conVaiven);
  let altura = ojos.mover(nivelEn(suelo, en), 0, 0);

  return {
    get en() {
      return en;
    },
    get hora() {
      return mundo.hora;
    },
    ponerHora(hora) {
      mundo = { ...mundo, hora };
    },
    seguir(segundos, ritmo) {
      const gira = entrada.girar(segundos);
      const orden = entrada.orden();
      const reparto = repartirTiempo(guardado, segundos);
      guardado = reparto.guardado;
      for (let i = 0; i < reparto.pasos; i++) {
        antes = mundo;
        mundo = avanzar(mundo, orden, choques, ritmo);
      }
      const parado = orden.adelante === 0 && orden.lado === 0;
      // Al parar se dibuja donde quedó de verdad: entre dos pasos se vería un temblor al volver a arrancar.
      if (parado) antes = mundo;
      const parte = guardado / PASO;
      const [a, b] = [antes.jugador, mundo.jugador];
      const nueva = { x: a.x + (b.x - a.x) * parte, z: a.z + (b.z - a.z) * parte };
      const andado = Math.hypot(nueva.x - en.x, nueva.z - en.z);
      if (andado > 0 && !arranco) {
        arranco = true;
        alArrancar?.();
      }
      en = nueva;
      altura = ojos.mover(nivelEn(suelo, en), andado, segundos);
      return gira || !parado || !ojos.quietos();
    },
    ponerCamara(camara) {
      camara.position.set(en.x, altura, en.z);
      camara.rotation.set(entrada.inclinacion(), -entrada.orden().rumbo, 0, 'YXZ');
    },
  };
}
