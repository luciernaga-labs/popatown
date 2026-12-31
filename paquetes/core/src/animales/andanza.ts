import { crearAzar } from '../azar/azar.ts';
import { suavizar } from '../gente/persona.ts';
import type { Punto } from '../mapa/proyeccion.ts';

/** Alguien que da vueltas por un círculo: va a un punto, se queda un rato y sale para otro. */
export interface Andanza {
  readonly id: string;
  readonly centro: Punto;
  /** Metros. Nunca se sale de ahí. */
  readonly radio: number;
  /** Metros por segundo. */
  readonly velocidad: number;
  /** Segundos entre una salida y la siguiente. */
  readonly turno: number;
  /** Cada cuántos turnos se repite el ciclo y en cuántos de ellos sale. En los demás no se mueve. */
  readonly ciclo: readonly [turnos: number, andando: number];
  /** Radianes: hacia dónde queda mirando al terminar de andar. Si falta, hacia cualquier lado. */
  readonly mira?: number;
}

export interface Andar extends Punto {
  /** En radianes: 0 es el norte y crece hacia el oriente. */
  readonly rumbo: number;
  /** De 0, quieto, a 1, a su velocidad. */
  readonly ritmo: number;
  /** Metros que han recorrido sus patas en este turno, también al girar. */
  readonly andado: number;
  readonly turno: number;
  /** Segundos desde que empezó el turno. */
  readonly va: number;
}

/** Segundos que tarda en tomar su velocidad y en frenar. */
const ARRANQUE = 0.3;
/** Radianes por segundo al girar antes de salir. */
const GIRO = 3.6;
/** Metros que recorren las patas por cada radián. */
const PASO_AL_GIRAR = 0.12;

/** Dónde va en ese segundo. No guarda nada: se puede preguntar por cualquier momento. */
export function andar(andanza: Andanza, segundos: number): Andar {
  const turno = Math.floor(segundos / andanza.turno);
  const va = segundos - turno * andanza.turno;
  const [desde, hasta] = [puntoDe(andanza, turno), puntoDe(andanza, turno + 1)];
  const antes = rumboDe(andanza, turno - 1);
  const vuelta = giroCorto(rumboDe(andanza, turno) - antes);
  const girando = Math.abs(vuelta) / GIRO;
  const girado = girando > 0 ? suavizar(Math.min(va / girando, 1)) : 1;
  const largo = Math.hypot(hasta.x - desde.x, hasta.z - desde.z);
  const { metros, ritmo } = avanzar(largo, andanza.velocidad, va - girando);
  const parte = largo > 0 ? metros / largo : 0;
  return {
    x: desde.x + (hasta.x - desde.x) * parte,
    z: desde.z + (hasta.z - desde.z) * parte,
    rumbo: antes + vuelta * girado,
    ritmo: va < girando ? 0.4 * Math.sin(Math.PI * girado) : ritmo,
    andado: Math.abs(vuelta) * girado * PASO_AL_GIRAR + metros,
    turno,
    va,
  };
}

/** En qué turno del ciclo va. Desde `andando` en adelante se queda quieto. */
export const lugarEnElCiclo = ({ ciclo: [turnos] }: Andanza, turno: number) =>
  ((turno % turnos) + turnos) % turnos;

export const giroCorto = (angulo: number) => Math.atan2(Math.sin(angulo), Math.cos(angulo));

/** El último turno en que salió. */
const salidaDe = (andanza: Andanza, turno: number) =>
  turno - Math.max(lugarEnElCiclo(andanza, turno) - andanza.ciclo[1] + 1, 0);

/** De dónde sale en ese turno. */
function puntoDe(andanza: Andanza, turno: number): Punto {
  const { id, centro, radio, mira, ciclo } = andanza;
  const salida = salidaDe(andanza, turno - 1);
  const faltan = ciclo[1] - 1 - lugarEnElCiclo(andanza, salida);
  if (mira !== undefined && faltan < 2) {
    // El último pedazo va derecho hacia donde debe quedar mirando.
    const lejos = (faltan === 0 ? 0.7 : -0.7) * radio;
    return { x: centro.x + Math.sin(mira) * lejos, z: centro.z - Math.cos(mira) * lejos };
  }
  const azar = crearAzar(salida, 'punto', id);
  const [angulo, lejos] = [azar() * Math.PI * 2, Math.sqrt(azar()) * radio];
  return { x: centro.x + Math.cos(angulo) * lejos, z: centro.z + Math.sin(angulo) * lejos };
}

function rumboDe(andanza: Andanza, turno: number): number {
  const salida = salidaDe(andanza, turno);
  const [desde, hasta] = [puntoDe(andanza, salida), puntoDe(andanza, salida + 1)];
  return Math.atan2(hasta.x - desde.x, desde.z - hasta.z);
}

/** Metros recorridos si arranca y frena parejo. */
function avanzar(largo: number, velocidad: number, segundos: number) {
  const maxima = Math.min(velocidad, largo / ARRANQUE);
  const total = maxima > 0 ? largo / maxima + ARRANQUE : 0;
  if (segundos <= 0) return { metros: 0, ritmo: 0 };
  if (segundos >= total) return { metros: largo, ritmo: 0 };
  const falta = total - segundos;
  const ritmo = Math.min(segundos, falta, ARRANQUE) / ARRANQUE;
  if (segundos < ARRANQUE) return { metros: (maxima * segundos * ritmo) / 2, ritmo };
  if (falta < ARRANQUE) return { metros: largo - (maxima * falta * ritmo) / 2, ritmo };
  return { metros: maxima * (segundos - ARRANQUE / 2), ritmo };
}
