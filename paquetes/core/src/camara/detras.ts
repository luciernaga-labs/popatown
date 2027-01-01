// Recogerse de una ante un muro, estirarse despacio y volver sola detrás del carro son ideas de Bogotown.
import type { Choques } from '../choques/choques.ts';
import type { Punto } from '../mapa/proyeccion.ts';
import { girarHacia } from '../mundo/monopatin.ts';

export interface Mirada {
  readonly rumbo: number;
  /** Radianes hacia arriba. */
  readonly inclinacion: number;
}

/** Radianes. Desde un poco arriba, para ver la calle por encima del techo. */
const INCLINACION = -0.17;
/** En una moto se mira desde la silla, casi derecho. */
export const DESDE_LA_SILLA = -0.04;
/** Segundos sin mirar a otro lado para que la cámara vuelva a su sitio. */
const ESPERA = 1.2;
/** Qué tan rápido vuelve y qué tan rápido se estira, por segundo. */
const VUELVE = 4;
const ESTIRA = 2.5;
/** Radianes y metros. Con menos ya llegó. */
const LLEGO = 0.002;
/** Metros de la cámara al centro del carro, y con cuántos arranca al subirse. */
const DISTANCIA = 6.2;
const AL_SUBIRSE = 2.5;
/** Metros sobre la calle del punto que mira, y los que sube de más cuando un muro la arrima al carro. */
const ALTO = 1.5;
const SUBE = 1.2;
/** Metros entre la cámara y un muro, y entre la cámara y el piso. */
const AL_MURO = 0.35;
const AL_PISO = 0.5;

/** Hacia dónde mirar al manejar: gira con el carro y, si nadie mira a otro lado, vuelve a mirar al frente. */
export function seguirAlCarro(
  { rumbo, inclinacion }: Mirada,
  giro: number,
  rumboDelCarro: number,
  sinMirar: number,
  segundos: number,
  vuelveA = INCLINACION,
): Mirada & { readonly llego: boolean } {
  if (sinMirar < ESPERA) return { rumbo: rumbo + giro, inclinacion, llego: false };
  const parte = 1 - Math.exp(-VUELVE * segundos);
  const [aLado, arriba] = [girarHacia(rumbo, rumboDelCarro), vuelveA - inclinacion];
  return {
    rumbo: rumbo + aLado * parte,
    inclinacion: inclinacion + arriba * parte,
    llego: Math.abs(aLado) < LLEGO && Math.abs(arriba) < LLEGO,
  };
}

export interface Detras {
  /** Dónde queda la cámara tras esos segundos. Nunca detrás de un muro ni bajo el piso. */
  mover(
    carro: Punto,
    mirada: Mirada,
    segundos: number,
    /** A qué altura va el carro. Si falta, la del piso. */
    piso?: number,
  ): Punto & { readonly y: number };
  /** Si ya terminó de alejarse. */
  quieta(): boolean;
}

/** La cámara que va detrás del carro. Se crea una cada vez que alguien se sube. */
export function crearDetras(
  { alcance }: Pick<Choques, 'alcance'>,
  alturaEn: (punto: Punto) => number,
): Detras {
  let lejos = AL_SUBIRSE;
  let quieta = false;
  return {
    mover(carro, { rumbo, inclinacion }, segundos, piso = alturaEn(carro)) {
      const aRas = Math.cos(inclinacion);
      const en = (metros: number) => ({
        x: carro.x - Math.sin(rumbo) * aRas * metros,
        z: carro.z + Math.cos(rumbo) * aRas * metros,
      });
      const cabe = Math.min(alcance(carro, en(DISTANCIA), AL_MURO) / aRas, DISTANCIA);
      const antes = lejos;
      lejos = Math.min(lejos + (DISTANCIA - lejos) * (1 - Math.exp(-ESTIRA * segundos)), cabe);
      quieta = Math.abs(lejos - antes) < LLEGO;
      const sitio = en(lejos);
      const alto = ALTO - Math.sin(inclinacion) * lejos + SUBE * (1 - lejos / DISTANCIA);
      const y = Math.max(piso + alto, alturaEn(sitio) + AL_PISO);
      return { ...sitio, y };
    },
    quieta: () => quieta,
  };
}
