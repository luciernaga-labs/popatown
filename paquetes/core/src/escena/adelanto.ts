import { type Object3D, PerspectiveCamera, Scene, WebGLRenderer } from 'three';
import type { Ciudad, Dibujo } from '../ciudad/contrato.ts';
import { apoyarCasas } from '../edificio/apoyo.ts';
import { crearProyeccion } from '../mapa/proyeccion.ts';
import { crearRelieve } from '../suelo/relieve.ts';
import { crearLucesDeNoche, materialesConLuz } from './alumbrado.ts';
import { crearArboles } from './arboles.ts';
import { elegirCalidad } from './calidad.ts';
import { crearClima } from './clima.ts';
import { crearEdificios } from './edificios.ts';
import { conUnoDeCada, type Muestra } from './ensayo.ts';
import { pedirSombra } from './estreno.ts';
import { crearGente } from './gente.ts';
import { crearLetreros } from './letreros.ts';
import { iluminar } from './luz.ts';
import { crearObjetos } from './objetos.ts';
import { crearPausas } from './pausas.ts';
import { crearPisos, type PisosPintados } from './pisos.ts';
import { crearSuelo } from './suelo.ts';
import { crearTelas } from './telas.ts';
import { crearBrisa } from './viento.ts';

/** Lo que se alcanzó a hacer antes de tener la ciudad. Sirve para una sola `crearEscena`, en el mismo lienzo. */
export interface Adelanto {
  readonly pintor: WebGLRenderer;
  /** Cuántos programas se pidieron. */
  readonly programas: number;
  /** Deja de trabajar y entrega los dibujos del piso, con los que ya estén pintados. */
  entregar(dibujos: Ciudad['dibujos']): PisosPintados | undefined;
}

export const crearPintor = (lienzo: HTMLCanvasElement) =>
  new WebGLRenderer({ canvas: lienzo, antialias: true });

/**
 * Aprovecha el tiempo en que la ciudad todavía se está bajando: le pide a la tarjeta los programas, que es lo que más
 * demora, y pinta los dibujos del piso. `conClima` debe ser lo mismo que después diga `Avisos.tiempo`.
 */
export function adelantarEscena(
  lienzo: HTMLCanvasElement,
  muestra: Muestra,
  conClima: boolean,
): Adelanto {
  const pintor = crearPintor(lienzo);
  const pisos = crearPisos(Object.values(muestra.dibujos ?? {}));
  let llego = false;
  pedirProgramas(pintor, muestra, conClima);
  pintarMientras(pisos, Object.values(muestra.dibujos ?? {}), () => !llego);
  return {
    pintor,
    programas: contarProgramas(pintor),
    entregar(dibujos) {
      llego = true;
      return dibujos === muestra.dibujos ? pisos : crearPisos(Object.values(dibujos ?? {}));
    },
  };
}

export const contarProgramas = ({ info }: WebGLRenderer) => info.programs?.length ?? 0;

async function pintarMientras(
  pisos: PisosPintados | undefined,
  dibujos: readonly Dibujo[],
  siga: () => boolean,
): Promise<void> {
  const { ceder } = crearPausas();
  for (const capa of dibujos.keys()) {
    await ceder();
    if (!siga()) return;
    await pisos?.pintar(ceder, new Set([capa]));
  }
}

/**
 * Levanta un pedacito de ciudad con una cosa de cada clase y pide sus programas. Three.js reconoce un programa por su
 * texto: cuando llega la ciudad de verdad, encuentra hechos los suyos. Si alguno no coincide, se arma en ese momento.
 */
function pedirProgramas(pintor: WebGLRenderer, muestra: Muestra, conClima: boolean): void {
  const ciudad = conUnoDeCada(muestra);
  const tactil = matchMedia('(pointer: coarse)').matches;
  const proyeccion = crearProyeccion(ciudad.origen);
  const [mundo, camara, brisa] = [new Scene(), new PerspectiveCamera(), crearBrisa(ciudad.viento)];
  const relieve = crearRelieve(ciudad, proyeccion);
  const { terrenoEn } = relieve;
  const apoyos = apoyarCasas(ciudad, proyeccion, terrenoEn);
  const clima = conClima ? crearClima(pintor, mundo, brisa, tactil) : undefined;
  const luces = crearLucesDeNoche(ciudad, relieve, proyeccion, apoyos);
  iluminar(ciudad, { mundo, pintor, ...elegirCalidad(tactil), terrenoEn });
  const suelo = crearSuelo(relieve, ciudad, proyeccion);
  clima?.mojar(materialesConLuz([suelo.grupo, suelo.calzada]));
  const conLuz: readonly (Object3D | undefined)[] = [
    suelo.grupo,
    suelo.calzada,
    crearEdificios(ciudad, proyeccion, relieve, apoyos).grupo,
    crearTelas(ciudad, proyeccion, brisa, apoyos)?.malla,
    crearArboles(ciudad, relieve, proyeccion, tactil, brisa).grupo,
    ...(crearObjetos(ciudad, relieve, proyeccion, tactil)?.mallas ?? []),
    crearGente(ciudad, relieve, proyeccion, tactil, undefined, conClima).grupo,
  ];
  const cosas = conLuz.filter((cosa) => cosa !== undefined);
  for (const material of materialesConLuz(cosas)) luces?.alumbrar(material);
  // Todavía solo tiene el cielo y las luces.
  pintor.compile(mundo, camara);
  for (const cosa of [...cosas, crearLetreros(ciudad, proyeccion, apoyos)]) {
    if (!cosa) continue;
    mundo.add(cosa);
    pintor.compile(cosa, camara, mundo);
    pedirSombra(pintor, mundo, camara, cosa);
  }
}
