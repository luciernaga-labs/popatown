// Adaptado de Bogotown (dist/vida.js), © 2026 Julián Núñez y colaboradores. MIT: apps/juego/public/licencias/bogotown.txt
import { crearAzar } from '../azar/azar.ts';
import type { Ciudad, Gente } from '../ciudad/contrato.ts';
import type { Ruta } from './rutas.ts';
import type { Sitio } from './sitio.ts';

export interface Persona {
  readonly id: string;
  /** Clave en `Gente.personajes`. */
  readonly personaje: string;
  readonly recorrido: Ruta | Sitio;
}

/** Quien va y vuelve por una ruta. */
export interface Caminante extends Persona {
  readonly recorrido: Ruta;
  /** En metros por segundo. */
  readonly velocidad: number;
  /** De 0 a 2: en qué parte de la ida y vuelta arranca. */
  readonly fase: number;
}

export interface Lugar {
  readonly x: number;
  /** Altura de los pies, en metros. */
  readonly y: number;
  readonly z: number;
  /** En radianes: 0 es el norte y crece hacia el oriente. */
  readonly rumbo: number;
  /** De 0 a 1: 0 es quieto y 1 es a su velocidad. */
  readonly ritmo: number;
}

/** En metros por segundo. */
const VELOCIDAD_MINIMA = 1.03;
const VELOCIDAD_MAXIMA = 1.51;
/** Metros antes de cada punta en los que frena para devolverse, y después en los que arranca. Da para unos tres pasos. */
const FRENADO = 1;

/** Reparte gente por las rutas. La misma semilla da siempre las mismas personas. */
export function poblar({ gente }: Ciudad, rutas: readonly Ruta[], semilla: number): Caminante[] {
  if (!gente) return [];
  return rutas.flatMap((ruta) => {
    // El id sale del sitio y no del orden: una ruta nueva no cambia a la gente de las demás.
    const { desde, hasta, largo } = ruta;
    const sitio = [desde.x, desde.z, hasta.x, hasta.z].map((valor) => valor.toFixed(1)).join(',');
    const esperadas = (largo * gente.densidad) / 100;
    const cantidad = Math.floor(esperadas + crearAzar(semilla, 'cantidad', sitio)());
    return Array.from({ length: cantidad }, (_, i): Caminante => {
      const id = `persona-${sitio}-${i}`;
      const rapidez = crearAzar(semilla, 'velocidad', id)();
      return {
        id,
        personaje: escoger(gente.personajes, semilla, id),
        recorrido: ruta,
        velocidad: VELOCIDAD_MINIMA + rapidez * (VELOCIDAD_MAXIMA - VELOCIDAD_MINIMA),
        fase: crearAzar(semilla, 'fase', id)() * 2,
      };
    });
  });
}

/** Deja a lo sumo `tope` personas, siempre las mismas para cada semilla. */
export function limitar<Alguien extends Persona>(
  personas: readonly Alguien[],
  tope: number,
  semilla: number,
): Alguien[] {
  const turnos = new Map(personas.map(({ id }) => [id, crearAzar(semilla, 'turno', id)()]));
  const turnoDe = ({ id }: Persona) => turnos.get(id) ?? 1;
  const elegidas = new Set([...personas].sort((a, b) => turnoDe(a) - turnoDe(b)).slice(0, tope));
  return personas.filter((persona) => elegidas.has(persona));
}

/**
 * Sorteo por peso en el que cada personaje saca su propio número y gana el menor. Así, uno nuevo solo
 * toma a los que le gana: los demás se quedan como estaban.
 */
export function escoger(personajes: Gente['personajes'], semilla: number, id: string): string {
  let ganador = '';
  let menor = Number.POSITIVE_INFINITY;
  for (const [clave, { peso }] of Object.entries(personajes)) {
    const turno = -Math.log(1 - crearAzar(semilla, `personaje ${clave}`, id)()) / peso;
    if (turno < menor) {
      menor = turno;
      ganador = clave;
    }
  }
  return ganador;
}

/** Dónde va alguien en ese segundo. No guarda nada: se puede preguntar por cualquier momento. */
export function dondeEsta({ recorrido, velocidad, fase }: Caminante, segundos: number): Lugar {
  const { desde, hasta, largo, nivel } = recorrido;
  const total = fase + (segundos * velocidad) / largo;
  // También sirve para segundos negativos: el paso pregunta un poco antes y un poco después.
  const vuelta = total - Math.floor(total / 2) * 2;
  // De 0 a 1 es la ida, y de 1 a 2 la vuelta.
  const avance = 1 - Math.abs(1 - vuelta);
  const alInicio = avance < 0.5;
  const hastaLaPunta = Math.min(avance, 1 - avance) * largo;
  const ritmo = Math.min(1, hastaLaPunta / FRENADO);
  // Con este corrimiento la velocidad baja parejo hasta cero en la punta, y nunca salta.
  const freno = ((FRENADO / 2) * (1 - ritmo) ** 2) / largo;
  const parte = avance + (alInicio ? freno : -freno);

  const yendo = vuelta < 1;
  const rumbo = Math.atan2(hasta.x - desde.x, desde.z - hasta.z);
  // Gira mientras frena y arranca: en la punta va por la mitad del giro.
  const llegando = yendo !== alInicio;
  const giro = suavizar(llegando ? (1 - ritmo) / 2 : (1 + ritmo) / 2);
  const antes = alInicio ? Math.PI : 0;
  return {
    x: desde.x + (hasta.x - desde.x) * parte,
    y: nivel,
    z: desde.z + (hasta.z - desde.z) * parte,
    rumbo: rumbo + antes + giro * Math.PI,
    ritmo,
  };
}

export const suavizar = (t: number) => t * t * (3 - 2 * t);
