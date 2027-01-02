// Adaptado de Bogotown (dist/vida.js), © 2026 Julián Núñez y colaboradores. MIT: apps/juego/public/licencias/bogotown.txt
import { crearAzar } from '../azar/azar.ts';
import type { Ciudad, Gente, Personaje } from '../ciudad/contrato.ts';
import { alReves, cabenDos, EN_DIAGONAL, ladoDe, recortar } from './linea.ts';
import type { Ruta } from './rutas.ts';
import type { Sitio } from './sitio.ts';

export interface Persona {
  readonly id: string;
  /** Clave en `Gente.personajes`. */
  readonly personaje: string;
  readonly recorrido: Ruta | Sitio;
}

/** Quien camina por una ruta: le da la vuelta a una manzana o, si no hay por dónde seguir, va y vuelve. */
export interface Caminante extends Persona {
  readonly recorrido: Ruta;
  /** En metros por segundo. */
  readonly velocidad: number;
  /** En qué parte de la ruta arranca: de 0 a 1 si da la vuelta, y de 0 a 2 si va y vuelve. */
  readonly fase: number;
  /** Metros que va a la derecha de su línea. */
  readonly lado?: number;
  /** En radianes: cuándo se adelanta y cuándo se atrasa. */
  readonly vaiven?: number;
  /** Quienes tienen el mismo van juntos. */
  readonly grupo?: string;
  /** Clave en `Ciudad.modelos` del carrito que empuja. */
  readonly empuja?: string;
  /** Clave en `Ciudad.negocios`: solo sale mientras abre. */
  readonly negocio?: string;
  /** Trabaja ahí, haya la gente que haya. */
  readonly atiende?: true;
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
const VELOCIDAD_MAXIMA = 1.45;
/** Metros entre una fila y la de atrás, y lo que cada uno puede quedarse frente a su vecino. */
const FILA = 1.35;
const DESFASE = 0.25;
/** Qué parte sale sola, de a dos, de a tres y así. En las fotos van de uno a nueve; es estimado. */
const GRUPOS = [0.42, 0.28, 0.12, 0.1, 0.04, 0.04];
/** En un andén van solos o en pareja. */
const EN_ANDEN = 2;
/** Metros entre un grupo y el que lo sigue por la misma línea. */
const SEGUIDOS = 7;
/** Metros que camina quien tiene que devolverse, a lo menos: con más grupos en fila le tocaría demasiado pronto. */
const PASEO_MINIMO = 42;
/** Parte de la gente que sale donde toca devolverse: entre menos sean, menos raro se ve. */
const DONDE_SE_DEVUELVEN = 0.6;

/** Reparte gente por las rutas de los parques y las plazas. La misma semilla da siempre las mismas personas. */
export const poblar = ({ gente }: Ciudad, rutas: readonly Ruta[], semilla: number): Caminante[] =>
  gente ? repartir(gente, rutas, semilla, () => gente.densidad, GRUPOS.length) : [];

/**
 * Gente sola o en pareja por las rutas de unos andenes: cada vez menos, hasta que `Gente.andenes` dice que
 * ya no hay.
 */
export function poblarAndenes(
  { gente }: Ciudad,
  rutas: readonly Ruta[],
  semilla: number,
): Caminante[] {
  if (!gente?.andenes) return [];
  const { alcance, densidad } = gente.andenes;
  const densidadEn = ({ desde, hasta }: Ruta) => {
    const lejos = Math.hypot((desde.x + hasta.x) / 2, (desde.z + hasta.z) / 2);
    const falta = (alcance - lejos) / (alcance - gente.alcance);
    return densidad * Math.min(Math.max(falta, 0), 1);
  };
  return repartir(gente, rutas, semilla, densidadEn, EN_ANDEN);
}

/**
 * Por cada ruta van varios grupos en fila, todos al mismo paso y hacia el mismo lado: por eso ninguno alcanza al de
 * adelante. Como las rutas tampoco se tocan, nadie atraviesa a nadie.
 */
function repartir(
  gente: Gente,
  rutas: readonly Ruta[],
  semilla: number,
  densidadEn: (ruta: Ruta) => number,
  /** Un grupo más grande sale convertido en una persona sola. */
  maximo: number,
): Caminante[] {
  return rutas.flatMap((ruta) => {
    // El id sale del sitio y no del orden: una ruta nueva solo cambia a la gente que tiene cerca.
    const { x, z } = ruta.desde;
    const id = `persona-${x.toFixed(1)},${z.toFixed(1)}`;
    const suerte = (uso: string, quien = id) => crearAzar(semilla, uso, quien)();
    const densidad = densidadEn(ruta) * (ruta.linea?.cerrada === false ? DONDE_SE_DEVUELVEN : 1);
    const quieren = Math.ceil((ruta.largo * densidad) / 100 - suerte('cantidad'));
    if (quieren <= 0) return [];
    const suya = suerte('sentido') < 0.5 ? ruta : alReves(ruta);
    const { largo, linea } = suya;
    const alLado = linea ? ladoDe(linea) : 0;
    const deAtras = (personas: number) =>
      alLado > 0
        ? (Math.ceil(personas / 2) - 1) * FILA + DESFASE
        : (personas - 1) * EN_DIAGONAL.atras;
    const cabe = linea && !cabenDos(linea) ? 1 : alLado > 0 ? maximo : Math.min(maximo, EN_ANDEN);
    const turno = SEGUIDOS + deAtras(cabe);
    // En una ruta abierta, lo que no ocupa la fila es lo que camina cada quien antes de devolverse.
    const fila = linea?.cerrada ? largo : largo - PASEO_MINIMO + SEGUIDOS;
    const cuantos = Math.min(quieren, Math.max(Math.floor(fila / turno), 1));
    const cada = linea?.cerrada || cuantos > 1 ? Math.max(turno, fila / cuantos) : turno;
    const camina = largo - cuantos * cada + turno - deAtras(cabe);
    const velocidad =
      VELOCIDAD_MINIMA + suerte('velocidad') * (VELOCIDAD_MAXIMA - VELOCIDAD_MINIMA);
    const fase = suerte('fase');
    return Array.from({ length: cuantos }, (_, i) => {
      const grupo = i === 0 ? id : `${id}/${i + 1}`;
      const tamano = escogerTamano(suerte('compañía', grupo));
      const juntos = tamano > cabe ? 1 : tamano;
      const suelto = (cada - turno) * suerte('adelanto', grupo);
      return Array.from({ length: juntos }, (_, j): Caminante => {
        const suId = j === 0 ? grupo : `${grupo}-${j + 1}`;
        const columna = j % 2 === 0 ? 1 : -1;
        const atras =
          alLado > 0
            ? Math.floor(j / 2) * FILA + suerte('desfase', `${grupo}${columna}`) * DESFASE
            : j * EN_DIAGONAL.atras;
        const lado = juntos === 1 ? 0 : columna * (alLado || EN_DIAGONAL.lado);
        const inicio = i * cada + suelto + deAtras(cabe) - atras;
        return {
          id: suId,
          personaje: escoger(gente.personajes, semilla, suId),
          ...(linea?.cerrada
            ? {
                recorrido: suya,
                fase: (fase + (i * cada + suelto - atras) / largo) % 1,
              }
            : { recorrido: recortar(suya, inicio, inicio + camina), fase: fase * 2 }),
          velocidad,
          lado,
          vaiven: suerte('vaivén', grupo) * Math.PI * 2,
          ...(juntos > 1 ? { grupo } : {}),
        };
      });
    }).flat();
  });
}

function escogerTamano(suerte: number): number {
  let suma = 0;
  const i = GRUPOS.findIndex((parte) => {
    suma += parte;
    return suerte < suma;
  });
  return i < 0 ? 1 : i + 1;
}

/** Quien va solo es un grupo de uno. */
export function agrupar<Alguien extends Persona & { readonly grupo?: string }>(
  personas: readonly Alguien[],
): (readonly [Alguien, ...Alguien[]])[] {
  const grupos = new Map<string, [Alguien, ...Alguien[]]>();
  for (const persona of personas) {
    const { id, grupo = id } = persona;
    const juntos = grupos.get(grupo);
    if (juntos) juntos.push(persona);
    else grupos.set(grupo, [persona]);
  }
  return [...grupos.values()];
}

/** Deja a lo sumo `tope` personas, siempre las mismas para cada semilla. Un grupo sale completo o no sale. */
export function limitar<Alguien extends Persona & { readonly grupo?: string }>(
  personas: readonly Alguien[],
  tope: number,
  semilla: number,
): Alguien[] {
  const turnos = agrupar(personas)
    .map((quienes) => {
      const [{ id, grupo = id }] = quienes;
      return { quienes, turno: crearAzar(semilla, 'turno', grupo)() };
    })
    .sort((a, b) => a.turno - b.turno);
  const elegidas = new Set<Alguien>();
  for (const { quienes } of turnos) {
    if (elegidas.size + quienes.length > tope) continue;
    for (const quien of quienes) elegidas.add(quien);
  }
  return personas.filter((persona) => elegidas.has(persona));
}

/**
 * Sorteo por peso en el que cada personaje saca su propio número y gana el menor. Así, uno nuevo solo
 * toma a los que le gana: los demás se quedan como estaban.
 */
export function escoger(
  personajes: Readonly<Record<string, Pick<Personaje, 'peso'>>>,
  semilla: number,
  id: string,
): string {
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

export const suavizar = (t: number) => t * t * (3 - 2 * t);
