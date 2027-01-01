import { crearAzar } from '../azar/azar.ts';
import { suavizar } from '../gente/persona.ts';
import { giroCorto, rumboA } from '../mapa/medir.ts';
import type { Punto } from '../mapa/proyeccion.ts';
import { type Andanza, andar } from './andanza.ts';
import type { EstadoAnimal } from './manada.ts';

/** Un puesto en el borde de un edificio. */
export interface Percha extends Punto {
  readonly y: number;
  /** Hacia dónde queda la calle, en radianes. */
  readonly rumbo: number;
}

export interface Paloma {
  readonly id: string;
  /** Por dónde picotea, dentro del círculo de su grupo. Si falta, se queda en la percha. */
  readonly comida?: { readonly andanza: Andanza; readonly centro: Punto; readonly radio: number };
  readonly nivel: number;
  /** Si falta, no se espanta. */
  readonly percha?: Percha;
}

export interface PosturaDePaloma extends Punto {
  readonly y: number;
  readonly rumbo: number;
  /** En radianes, positivo si el pico baja. */
  readonly cabeceo: number;
  /** Lo mismo, solo la cabeza. */
  readonly cuello: number;
  /** De 0, recogidas, a 1, abiertas. */
  readonly alas: number;
  /** En radianes: cuánto suben las alas. */
  readonly golpe: number;
}

/** Segundos que dura el vuelo de una paloma y lo que puede demorar en salir la última. */
const VUELO = 6.5;
const DEMORA = 0.42;
/** Marcha del vuelo de regreso: bajan más despacio de lo que huyen. */
export const BAJADA = -0.8;
/** Todas en la cornisa. */
export const ARRIBA = VUELO + DEMORA;
/** Metros por segundo a los que se riega el susto: la más cercana sale de una. */
const CONTAGIO = 12;
/** Un salto corto que las aparta de quien las asusta, en segundos y metros. */
const SALTO = { dura: 0.8, alto: 4, lejos: 1.5 };
/** Segundos del salto en que empieza el viaje a la cornisa. */
const SALE = 0.35;
/** Parte del viaje en que toma velocidad, y la misma en que frena. */
const ARRANQUE = 0.3;
/** Metros entre las que van más separadas a mitad del viaje. */
const DISPERSION = 5;
/** Segundos en abrir las alas. */
const ABRIRSE = 0.18;
/** Segundos en tomar el rumbo de la cornisa, y al final el de la calle. */
const GIRAR = 0.7;
const ALETEOS = 7;
/** Segundos entre un picotazo y otro. */
const PICOTAZO = 0.62;

/** Cómo está una paloma según el estado de su grupo. No guarda nada. */
export function posarPaloma(
  { id, comida, nivel, percha }: Paloma,
  { reloj, vuelo, marcha, desde }: EstadoAnimal,
): PosturaDePaloma {
  if (!comida) {
    if (!percha) throw new Error(`${id} no tiene dónde estar`);
    return posada(id, percha, reloj);
  }
  const { andanza, centro, radio } = comida;
  if (!percha || vuelo <= 0) return picotear(andanza, nivel, reloj);
  const susto = desde ?? centro;
  const lejosDe = (en: Punto) => Math.hypot(en.x - susto.x, en.z - susto.z);
  const alBorde = Math.max(lejosDe(centro) - radio, 0);
  const demora = Math.min(Math.max(lejosDe(andanza.centro) - alBorde, 0) / CONTAGIO, DEMORA);
  const va = vuelo - demora;
  if (va <= 0) return picotear(andanza, nivel, reloj);
  if (va >= VUELO) return posada(id, percha, reloj);

  const abajo = picotear(andanza, nivel, reloj);
  const lejos = lejosDe(abajo) || 1;
  const aparta = {
    x: ((abajo.x - susto.x) / lejos) * SALTO.lejos,
    z: ((abajo.z - susto.z) / lejos) * SALTO.lejos,
  };
  const azar = crearAzar(0, 'vuelo', id);
  const [compas, corre, sube] = [azar(), azar() - 0.5, azar() - 0.5];
  const en = (segundos: number) => {
    const salto = suavizar(Math.min(Math.max(segundos, 0) / SALTO.dura, 1));
    const parte = viajar((segundos - SALE) / (VUELO - SALE));
    const queda = salto * (1 - parte);
    // En el medio se abren, para que no vuelen en fila.
    const abre = DISPERSION * 4 * parte * (1 - parte);
    return {
      x: abajo.x + (percha.x - abajo.x) * parte + aparta.x * queda + corre * abre,
      y: nivel + (percha.y - nivel) * parte + SALTO.alto * queda + sube * abre,
      z: abajo.z + (percha.z - abajo.z) * parte + aparta.z * queda - corre * abre,
    };
  };
  const [antes, ahora, despues] = [en(va - 0.05), en(va), en(va + 0.05)];
  const hacia = { x: despues.x - antes.x, y: despues.y - antes.y, z: despues.z - antes.z };

  // Los giros se suman a partir del mismo rumbo: así nunca escogen el otro lado a mitad de camino.
  const afuera = Math.atan2(aparta.x, -aparta.z);
  const recto = rumboA(abajo, percha);
  const alViaje = giroCorto(recto - afuera);
  const enViaje = suavizar(Math.min(Math.max((va - 0.15) / GIRAR, 0), 1));
  // Al devolverse da media vuelta: una parte mientras frena y la otra al arrancar.
  const sentido = Math.max(-1, Math.min(marcha / -BAJADA, 1));
  const yendo = afuera + alViaje * enViaje + (Math.PI * (1 - sentido)) / 2;
  const enLaCornisa = posada(id, percha, reloj);
  const alPosarse =
    afuera +
    alViaje +
    giroCorto(percha.rumbo - afuera - alViaje) +
    enLaCornisa.rumbo -
    percha.rumbo;
  const suelta = Math.min(Math.min(va, VUELO - va) / ABRIRSE, 1);
  const alzada = suavizar(Math.min(va / ABRIRSE, 1));
  const llegando = 1 - suavizar(Math.min((VUELO - va) / GIRAR, 1));
  const rumbo =
    yendo + giroCorto(abajo.rumbo - yendo) * (1 - alzada) + (alPosarse - yendo) * llegando;
  const quieta = va < VUELO / 2 ? abajo : enLaCornisa;
  const subida = Math.atan2(hacia.y, Math.hypot(hacia.x, hacia.z)) * sentido;
  // Al salir y al llegar aletea fuerte; en el medio, menos, y bajando planea.
  const esfuerzo = Math.max(1 - va / 2, 1 - (VUELO - va) / 1.5, marcha > 0 ? 0.55 : 0.2);
  return {
    ...ahora,
    rumbo,
    cabeceo: quieta.cabeceo * (1 - suelta) - subida * 0.6 * suelta,
    cuello: quieta.cuello * (1 - suelta),
    alas: suelta,
    golpe: (0.15 + Math.sin((reloj + compas) * ALETEOS * Math.PI * 2) * 0.95 * esfuerzo) * suelta,
  };
}

function picotear(andanza: Andanza, nivel: number, reloj: number): PosturaDePaloma {
  const { x, z, rumbo, ritmo, andado, turno, va } = andar(andanza, reloj);
  const azar = crearAzar(turno, 'pica', andanza.id);
  const pica = azar() < 0.8;
  const veces = va / PICOTAZO + azar();
  const golpe = Math.max(0, Math.sin(veces * Math.PI * 2));
  // Empieza y termina de picotear sin tirones: al salir y al llegar está derecha.
  const quieta = (1 - ritmo) * Math.min((andanza.turno - va) / 0.25, 1);
  const baja = pica ? golpe * quieta * Math.min(Math.max(va - 1, 0) / 0.3, 1) : 0;
  // La cabeza va y viene con cada paso.
  const cabezazo = Math.sin(andado * 60) * 0.18 * ritmo;
  return {
    x,
    y: nivel,
    z,
    rumbo,
    cabeceo: baja * 0.55,
    cuello: baja * 0.9 + cabezazo,
    alas: 0,
    golpe: 0,
  };
}

/** Quieta en la cornisa: cada tanto mira a otro lado. */
export function posada(id: string, { x, y, z, rumbo }: Percha, reloj: number): PosturaDePaloma {
  const [propio, cada] = [crearAzar(0, 'percha', id), 4];
  const momento = reloj / cada + propio();
  const turno = Math.floor(momento);
  const mira = (cual: number) => (crearAzar(cual, 'mira', id)() - 0.5) * 1.3;
  const parte = Math.min((momento - turno) * cada * 4, 1);
  const base = rumbo + (propio() - 0.5) * 0.8;
  return {
    x,
    y,
    z,
    rumbo: base + mira(turno - 1) + (mira(turno) - mira(turno - 1)) * parte,
    cabeceo: 0,
    cuello: 0,
    alas: 0,
    golpe: 0,
  };
}

/** Cuánto ha avanzado del viaje, de 0 a 1: arranca y frena suave y en el medio va parejo. */
export function viajar(tiempo: number): number {
  const t = Math.min(Math.max(tiempo, 0), 1);
  const maxima = 1 / (1 - ARRANQUE);
  const tomando = (x: number) => maxima * ARRANQUE * (x ** 3 - x ** 4 / 2);
  if (t < ARRANQUE) return tomando(t / ARRANQUE);
  if (t > 1 - ARRANQUE) return 1 - tomando((1 - t) / ARRANQUE);
  return maxima * (t - ARRANQUE / 2);
}
