import { crearAzar } from '../azar/azar.ts';
import type { Paso } from '../ciudad/contrato.ts';
import type { Punto } from '../mapa/proyeccion.ts';
import { suavizar } from './persona.ts';
import type { Charla, Ocupante } from './sitio.ts';

/** Qué hace alguien quieto en un momento. */
export interface Gesto {
  /** El mismo segundo por el que se preguntó. */
  readonly segundos: number;
  readonly movimiento: Paso['movimiento'];
  /** Segundos desde que empezó este movimiento. */
  readonly pasaron: number;
  /** De 0 a 1. Empieza y termina en 0, con las manos en reposo: así un paso sigue a otro sin salto. */
  readonly fuerza: number;
  /** De 0, callado, a 1, hablando. */
  readonly habla: number;
  /** Hacia dónde gira la cabeza frente al cuerpo, en radianes. */
  readonly mirada: number;
}

export const EN_REPOSO: Gesto = {
  segundos: 0,
  movimiento: 'esperar',
  pasaron: 0,
  fuerza: 0,
  habla: 0,
  mirada: 0,
};

/** Segundos que habla cada uno. */
const TURNO = 4;
/** Segundos que toma empezar o terminar un movimiento, y girar la cabeza. */
const CAMBIO = 0.6;
/** Radianes: más allá habría que girar también el cuerpo. */
const GIRO_MAXIMO = 1.1;

/** Qué hace en ese segundo. Igual que `dondeEsta`, no guarda nada. */
export function gestoDe({ id, recorrido, rutina, charla }: Ocupante, segundos: number): Gesto {
  const paso = rutina ? pasoEn(rutina, segundos + desfaseDe(id, 60)) : EN_REPOSO;
  if (!charla) {
    const t = segundos + desfaseDe(id, 100);
    // Dos vaivenes que no coinciden: mira a un lado y al otro sin que se note que se repite.
    const mirada = 0.3 * Math.sin(t * 0.37) + 0.18 * Math.sin(t * 0.83);
    return { ...paso, segundos, mirada };
  }
  const turno = (segundos + desfaseDe(charla.grupo, 60)) / TURNO;
  const actual = Math.floor(turno);
  const parte = suavizar(Math.min(((turno - actual) * TURNO) / CAMBIO, 1));
  const mezclar = (a: number, b: number) => a + (b - a) * parte;
  const hablando = (n: number) => (quienHabla(charla, n) === charla.propio ? 1 : 0);
  const mirar = (n: number) => haciaDonde(recorrido, recorrido.rumbo, aQuienMira(charla, n));
  return {
    ...paso,
    segundos,
    habla: mezclar(hablando(actual - 1), hablando(actual)),
    mirada: mezclar(mirar(actual - 1), mirar(actual)),
  };
}

/** A quién le toca hablar en ese turno. Todos pasan por orden, así que hablan lo mismo. */
export const quienHabla = ({ lugares }: Charla, turno: number): number =>
  ((turno % lugares.length) + lugares.length) % lugares.length;

function aQuienMira(charla: Charla, turno: number): Punto | undefined {
  const habla = quienHabla(charla, turno);
  const { lugares, propio } = charla;
  if (habla !== propio) return lugares[habla];
  // Quien habla se dirige cada vez a otro.
  const vuelta = Math.floor(turno / lugares.length);
  const otros = lugares.filter((_, i) => i !== propio);
  return otros[((vuelta % otros.length) + otros.length) % otros.length];
}

function haciaDonde(desde: Punto, rumbo: number, hasta: Punto | undefined): number {
  if (!hasta) return 0;
  const giro = Math.atan2(hasta.x - desde.x, desde.z - hasta.z) - rumbo;
  const corto = Math.atan2(Math.sin(giro), Math.cos(giro));
  return Math.max(-GIRO_MAXIMO, Math.min(GIRO_MAXIMO, corto));
}

function pasoEn(rutina: readonly Paso[], segundos: number): Gesto {
  const total = rutina.reduce((suma, { segundos: dura }) => suma + dura, 0);
  let pasaron = segundos - Math.floor(segundos / total) * total;
  for (const { movimiento, segundos: dura } of rutina) {
    if (pasaron < dura) {
      const cambio = Math.min(CAMBIO, dura / 2);
      const fuerza = suavizar(Math.min(pasaron / cambio, (dura - pasaron) / cambio, 1));
      return { ...EN_REPOSO, movimiento, pasaron, fuerza };
    }
    pasaron -= dura;
  }
  return EN_REPOSO;
}

/** Para que dos personas con la misma rutina no se muevan a la vez. */
const desfaseDe = (id: string, tope: number) => crearAzar(0, 'desfase', id)() * tope;
