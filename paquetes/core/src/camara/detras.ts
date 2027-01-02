// Recogerse de una ante un muro, estirarse despacio y volver sola detrás del carro son ideas de Bogotown.
import type { Choques } from '../choques/choques.ts';
import type { Punto } from '../mapa/proyeccion.ts';
import { girarHacia } from '../mundo/monopatin.ts';

export interface Mirada {
  readonly rumbo: number;
  /** Radianes hacia arriba. */
  readonly inclinacion: number;
}

/** Desde dónde se mira lo que va adelante. */
export interface Encuadre {
  /** Radianes hacia arriba a los que vuelve sola. */
  readonly inclinacion: number;
  /** Metros de la cámara al centro del vehículo, y con cuántos arranca al subirse. */
  readonly distancia: number;
  readonly alSubirse: number;
  /** Metros sobre la calle del punto que mira, y los que sube de más cuando un muro la arrima. */
  readonly alto: number;
  readonly sube: number;
}

/** Desde un poco arriba, para ver la calle por encima del techo. */
export const DE_CARRO: Encuadre = {
  ...{ inclinacion: -0.17, distancia: 6.2, alSubirse: 2.5, alto: 1.5, sube: 1.2 },
};
/** Más cerca y más baja, con el casco justo debajo del horizonte: así el cuerpo no tapa la vía. */
export const DE_MOTO: Encuadre = {
  ...{ inclinacion: -0.15, distancia: 3.7, alSubirse: 1.8, alto: 1.5, sube: 1.2 },
};
/** En una moto se mira desde la silla, casi derecho. */
export const DESDE_LA_SILLA = -0.04;
/** Segundos sin mirar a otro lado para que la cámara vuelva a su sitio. */
const ESPERA = 1.2;
/** Qué tan rápido vuelve y qué tan rápido se estira, por segundo. */
const VUELVE = 4;
const ESTIRA = 2.5;
/** Radianes y metros. Con menos ya llegó. */
const LLEGO = 0.002;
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
  vuelveA = DE_CARRO.inclinacion,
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
    /** Metros que se aleja de más. */
    deMas?: number,
    /** Metros a la derecha a los que va el cuerpo. Arrimada a un muro lo sigue, o se saldría del cuadro. */
    aUnLado?: number,
  ): Punto & { readonly y: number };
  /** Si ya terminó de alejarse. */
  quieta(): boolean;
}

/** La cámara que va detrás del carro o de la moto. Se crea una cada vez que alguien se sube. */
export function crearDetras(
  { alcance }: Pick<Choques, 'alcance'>,
  alturaEn: (punto: Punto) => number,
  { distancia, alSubirse, alto: mira, sube }: Encuadre = DE_CARRO,
): Detras {
  let lejos = alSubirse;
  let quieta = false;
  const correr = (desde: Punto, rumbo: number, metros: number): Punto => {
    if (Math.abs(metros) < LLEGO) return desde;
    const a = (cuanto: number) => ({
      x: desde.x + Math.cos(rumbo) * cuanto,
      z: desde.z + Math.sin(rumbo) * cuanto,
    });
    const cabe = Math.min(alcance(desde, a(metros), AL_MURO), Math.abs(metros));
    return a(Math.sign(metros) * cabe);
  };
  return {
    mover(carro, { rumbo, inclinacion }, segundos, piso = alturaEn(carro), deMas = 0, aUnLado = 0) {
      const quiere = distancia + deMas;
      const aRas = Math.cos(inclinacion);
      const en = (metros: number) => ({
        x: carro.x - Math.sin(rumbo) * aRas * metros,
        z: carro.z + Math.cos(rumbo) * aRas * metros,
      });
      const cabe = Math.min(alcance(carro, en(quiere), AL_MURO) / aRas, quiere);
      const antes = lejos;
      lejos = Math.min(lejos + (quiere - lejos) * (1 - Math.exp(-ESTIRA * segundos)), cabe);
      quieta = Math.abs(lejos - antes) < LLEGO;
      const arrimada = Math.max(1 - lejos / distancia, 0);
      const sitio = correr(en(lejos), rumbo, aUnLado * arrimada);
      const alto = mira - Math.sin(inclinacion) * lejos + sube * arrimada;
      const y = Math.max(piso + alto, alturaEn(sitio) + AL_PISO);
      return { ...sitio, y };
    },
    quieta: () => quieta,
  };
}
