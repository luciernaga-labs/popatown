import type { Punto } from '../mapa/proyeccion.ts';
import { giroCorto, type Lugar, suavizar } from './persona.ts';

/** Una línea por la que se camina, con las esquinas redondeadas. */
export interface Trayecto {
  readonly puntos: readonly Punto[];
  /** Metros desde el comienzo hasta cada punto. */
  readonly metros: readonly number[];
  readonly largo: number;
}

/** Un trecho que alguien camina una vez, de quieto a quieto. Todo se sabe desde que arranca. */
export interface Tramo {
  readonly trayecto: Trayecto;
  readonly nivel: number;
  /** El segundo en que arranca, y cuántos dura. */
  readonly empieza: number;
  readonly dura: number;
  /** En metros por segundo, cuando ya va a su paso. */
  readonly velocidad: number;
  /** Hacia dónde mira antes de arrancar y después de llegar, en radianes. */
  readonly rumbos: readonly [alSalir: number, alLlegar: number];
  /** Segundos que se queda girando en cada punta. */
  readonly giros: readonly [alSalir: number, alLlegar: number];
}

/** Veces que se corta cada esquina. */
const CORTES = 3;
/** Metros en los que toma su paso, y en los que se detiene. */
const FRENADO = 0.6;
/** Segundos por radián al girar en el sitio, y los que sigue girando ya en marcha. */
const AL_GIRAR = 0.3;
const SIGUE_GIRANDO = 0.5;
/** Metros a cada lado con los que se sabe hacia dónde va la línea. */
const MIRA = 0.2;

const distancia = (a: Punto, b: Punto) => Math.hypot(b.x - a.x, b.z - a.z);
const entre = (a: Punto, b: Punto, parte: number): Punto => ({
  x: a.x + (b.x - a.x) * parte,
  z: a.z + (b.z - a.z) * parte,
});

export function crearTrayecto(linea: readonly Punto[]): Trayecto {
  let puntos = linea;
  for (let i = 0; i < CORTES && puntos.length > 2; i++) {
    const ultimo = puntos.length - 1;
    puntos = puntos.flatMap((punto, j) => {
      const [antes, despues] = [puntos[j - 1], puntos[j + 1]];
      if (!antes || !despues || j === 0 || j === ultimo) return [punto];
      return [entre(antes, punto, 0.75), entre(punto, despues, 0.25)];
    });
  }
  let largo = 0;
  const metros = puntos.map((punto, i) => {
    largo += distancia(puntos[i - 1] ?? punto, punto);
    return largo;
  });
  return { puntos, metros, largo };
}

/** El punto que queda a esos metros del comienzo. */
export function enTrayecto({ puntos, metros, largo }: Trayecto, recorridos: number): Punto {
  const s = Math.min(Math.max(recorridos, 0), largo);
  const i = Math.max(
    metros.findIndex((hasta) => hasta >= s),
    1,
  );
  const [a, b] = [puntos[i - 1], puntos[i]];
  if (!a || !b) return puntos[0] ?? { x: 0, z: 0 };
  const [desde = 0, hasta = 0] = [metros[i - 1], metros[i]];
  return entre(a, b, hasta > desde ? (s - desde) / (hasta - desde) : 0);
}

export function rumboEn(trayecto: Trayecto, recorridos: number): number {
  const s = Math.min(Math.max(recorridos, 0), trayecto.largo);
  const [a, b] = [enTrayecto(trayecto, s - MIRA), enTrayecto(trayecto, s + MIRA)];
  return Math.atan2(b.x - a.x, a.z - b.z);
}

/** El pedazo de una línea entre dos distancias, con sus esquinas. */
export function pedazoDe(linea: readonly Punto[], desde: number, hasta: number): Punto[] {
  let largo = 0;
  const metros = linea.map((punto, i) => {
    largo += distancia(linea[i - 1] ?? punto, punto);
    return largo;
  });
  const recta = { puntos: linea, metros, largo };
  return [
    enTrayecto(recta, desde),
    ...linea.filter((_, i) => (metros[i] ?? 0) > desde && (metros[i] ?? 0) < hasta),
    enTrayecto(recta, hasta),
  ];
}

export function emprender(
  trayecto: Trayecto,
  datos: Pick<Tramo, 'nivel' | 'empieza' | 'velocidad' | 'rumbos'>,
): Tramo {
  const [alSalir, alLlegar] = datos.rumbos;
  const { largo } = trayecto;
  const giros = [
    Math.abs(giroCorto(rumboEn(trayecto, 0) - alSalir)) * AL_GIRAR,
    Math.abs(giroCorto(alLlegar - rumboEn(trayecto, largo))) * AL_GIRAR,
  ] as const;
  return {
    ...datos,
    trayecto,
    giros,
    dura: giros[0] + andando(largo, datos.velocidad) + giros[1],
  };
}

/** Segundos en caminar eso, contando que arranca y frena. */
function andando(largo: number, velocidad: number): number {
  const frenado = Math.min(FRENADO, largo / 2);
  const punta = velocidad * Math.sqrt(frenado / FRENADO);
  return (4 * frenado) / punta + (largo - 2 * frenado) / punta;
}

/** Dónde va en ese segundo. Antes de arrancar está en una punta, y después de llegar, en la otra. */
export function enTramo(tramo: Tramo, segundos: number): Lugar {
  const { trayecto, nivel, empieza, dura, velocidad, rumbos, giros } = tramo;
  const { largo } = trayecto;
  const t = Math.min(Math.max(segundos - empieza, 0), dura);
  const camina = dura - giros[0] - giros[1];
  const frenado = Math.min(FRENADO, largo / 2);
  const punta = velocidad * Math.sqrt(frenado / FRENADO);
  const arrancando = (2 * frenado) / punta;
  const va = Math.min(Math.max(t - giros[0], 0), camina);
  const alBorde = Math.min(va, camina - va);
  const ritmo = Math.min(alBorde / arrancando, 1);
  const desdeElBorde = ritmo < 1 ? frenado * ritmo ** 2 : frenado + (alBorde - arrancando) * punta;
  const s = va <= camina / 2 ? desdeElBorde : largo - desdeElBorde;
  const { x, z } = enTrayecto(trayecto, s);
  const deCamino = rumboEn(trayecto, s);
  const [sale, llega] = [
    suavizar(Math.min(t / (giros[0] + SIGUE_GIRANDO), 1)),
    suavizar(Math.min((dura - t) / (giros[1] + SIGUE_GIRANDO), 1)),
  ];
  const conSalida = rumbos[0] + giroCorto(deCamino - rumbos[0]) * sale;
  const rumbo = rumbos[1] + giroCorto(conSalida - rumbos[1]) * llega;
  return { x, y: nivel, z, rumbo, ritmo: (ritmo * punta) / velocidad };
}
