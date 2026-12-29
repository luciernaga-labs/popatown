// Adaptado de Bogotown (dist/vida.js), © 2026 Julián Núñez y colaboradores. MIT: apps/juego/public/licencias/bogotown.txt
import type { Vector } from '../malla/malla.ts';
import { dondeEsta, type Lugar, type Persona, suavizar } from './persona.ts';

/** Lo que cambia de un cuerpo a otro y se nota al caminar. */
export interface Cuerpo {
  /** En metros. */
  readonly altura: number;
  /** Cuánto se alarga o se acorta el paso: 1 es lo normal. */
  readonly soltura: number;
  /** Cuánto mueve los brazos: 1 es lo normal. */
  readonly braceo: number;
}

/** Una parte rígida del cuerpo. `arriba` y `frente` miden 1, pero no siempre forman un ángulo recto. */
export interface Hueso {
  /** La articulación de la que cuelga o en la que se apoya. */
  readonly origen: Vector;
  readonly arriba: Vector;
  readonly frente: Vector;
}

export type Par = readonly [izquierdo: Hueso, derecho: Hueso];

export interface Postura {
  readonly tronco: Hueso;
  readonly cabeza: Hueso;
  readonly muslos: Par;
  readonly piernas: Par;
  /** El origen es el tobillo. */
  readonly pies: Par;
  readonly brazos: Par;
  readonly antebrazos: Par;
}

/** Proporciones del cuerpo, en partes de la altura. El dibujo usa las mismas. */
export const CUERPO = {
  cadera: 0.485,
  muslo: 0.225,
  pierna: 0.222,
  tobillo: 0.045,
  talon: 0.035,
  punta: 0.11,
  /** Del centro a cada lado. */
  ladoCadera: 0.048,
  hombro: 0.302,
  ladoHombro: 0.112,
  brazo: 0.165,
  cuello: 0.345,
} as const;

/** Parte del ciclo, a cada lado de la mitad de la pisada, en que el pie está en el piso. */
const APOYO = 0.26;
/** Entre un pie y el otro, en partes de la altura y del centro a cada lado. */
const LADO_PIE = 0.036;
/** En radianes: cuánto levanta el talón al despegar y la punta al llegar. */
const DESPEGUE = 0.52;
const LLEGADA = 0.26;
/** Cuánto sube el pie en el aire, en partes de la altura. */
const ALZADA = 0.03;
const GRAVEDAD = 9.8;

/** Metros que avanza en un ciclo: un paso con cada pie. */
export function medirZancada({ altura, soltura }: Cuerpo, velocidad: number): number {
  const pierna = CUERPO.cadera * altura;
  const v = Math.min(1.7, Math.max(0.8, velocidad));
  return 2.63 * pierna * (v / Math.sqrt(GRAVEDAD * pierna)) ** 0.55 * soltura;
}

/** Cómo se ve alguien en ese segundo. Igual que `dondeEsta`, no guarda nada. */
export function caminar(persona: Persona, cuerpo: Cuerpo, segundos: number): Postura {
  const { velocidad, recorrido, fase } = persona;
  const zancada = medirZancada(cuerpo, velocidad);
  const ciclo = (segundos * velocidad + fase * recorrido.largo) / zancada;
  const lugar = dondeEsta(persona, segundos);
  // Cada pisada queda fija donde el cuerpo pasa por encima de ella. Así el pie no resbala ni al girar.
  const pie = (desfase: number): Pie => {
    const u = ciclo - desfase;
    const pisada = Math.round(u);
    const s = u - pisada;
    const pisar = (n: number) => dondeEsta(persona, segundos + ((n - u) * zancada) / velocidad);
    if (Math.abs(s) <= APOYO) return { ...pisar(pisada), alzada: 0, cabeceo: cabecear(s / APOYO) };
    const sale = s > 0 ? pisada : pisada - 1;
    return volar(pisar(sale), pisar(sale + 1), (u - sale - APOYO) / (1 - 2 * APOYO));
  };
  // Lo que debe bajar la cadera para que la pierna de adelante alcance el piso.
  const { cadera, muslo, pierna } = CUERPO;
  const talon = apoyar(-LLEGADA);
  const alcance = APOYO * zancada + talon.avance * cuerpo.altura;
  const estirada = Math.sqrt(((muslo + pierna) * cuerpo.altura) ** 2 - alcance ** 2);
  const caida = Math.max((cadera - talon.alto) * cuerpo.altura - estirada, 0) * lugar.ritmo;
  // Entre un pie y el otro las piernas están más abiertas y el cuerpo baja.
  const bajada = (caida * (1 - Math.cos(4 * Math.PI * ciclo))) / 2;
  const fuerza = (0.19 + velocidad * 0.09) * cuerpo.braceo * (0.55 + 0.45 * lugar.ritmo);
  return armar(cuerpo.altura, lugar, bajada, [pie(0), pie(0.5)], (lado) => {
    const angulo = 2 * Math.PI * ciclo - 0.11;
    return {
      hombro: -lado * Math.sin(angulo) * fuerza + 0.05,
      codo: 0.33 - 0.2 * lado * Math.sin(angulo - 0.48),
    };
  });
}

/** De pie y quieto donde está en ese segundo. */
export function pararse(persona: Persona, { altura }: Cuerpo, segundos: number): Postura {
  const lugar = dondeEsta(persona, segundos);
  const pie: Pie = { ...lugar, alzada: 0, cabeceo: 0 };
  return armar(altura, lugar, 0, [pie, pie], () => ({ hombro: 0.03, codo: 0.2 }));
}

interface Pie extends Lugar {
  /** De 0 a 1. */
  readonly alzada: number;
  /** En radianes: positivo levanta el talón y negativo la punta. */
  readonly cabeceo: number;
}

/** `s` va de -1, cuando toca el piso, a 1, cuando lo suelta. */
function cabecear(s: number): number {
  if (s < 0) return -LLEGADA * suavizar(Math.max(-s * 2 - 1, 0));
  return DESPEGUE * suavizar(Math.max(s * 1.4 - 0.4, 0));
}

function volar(desde: Lugar, hasta: Lugar, parte: number): Pie {
  const avance = suavizar(parte);
  const mezclar = (a: number, b: number) => a + (b - a) * avance;
  const giro = hasta.rumbo - desde.rumbo;
  return {
    x: mezclar(desde.x, hasta.x),
    y: mezclar(desde.y, hasta.y),
    z: mezclar(desde.z, hasta.z),
    // `rumbo` puede traer vueltas completas de más: se toma el giro corto.
    rumbo: desde.rumbo + Math.atan2(Math.sin(giro), Math.cos(giro)) * avance,
    ritmo: mezclar(desde.ritmo, hasta.ritmo),
    alzada: Math.sin(Math.PI * parte),
    cabeceo: mezclar(DESPEGUE, -LLEGADA),
  };
}

function armar(
  altura: number,
  { x, y, z, rumbo }: Lugar,
  bajada: number,
  pies: readonly [Pie, Pie],
  bracear: (lado: number) => { readonly hombro: number; readonly codo: number },
): Postura {
  const frente = mirar(rumbo);
  const derecha = aLaDerecha(rumbo);
  const cadera: Vector = [x, y + CUERPO.cadera * altura - bajada, z];
  const tronco = normalizar(sumar(ARRIBA, frente, 0.035));

  const pierna = (pie: Pie, lado: number) => {
    const inicio = sumar(cadera, derecha, lado * CUERPO.ladoCadera * altura);
    const punta = mirar(pie.rumbo);
    const { avance, alto } = apoyar(pie.cabeceo * pie.ritmo);
    const planta: Vector = [pie.x, pie.y + (alto + ALZADA * pie.alzada) * altura, pie.z];
    const tobillo = sumar(
      sumar(planta, aLaDerecha(pie.rumbo), lado * LADO_PIE * altura),
      punta,
      avance * altura,
    );
    const hacia = normalizar(sumar(frente, punta, 1));
    const { rodilla, fin } = doblar(inicio, tobillo, hacia, altura);
    const inclinado = pie.cabeceo * pie.ritmo;
    return {
      muslo: { origen: inicio, arriba: unir(rodilla, inicio), frente: hacia },
      pierna: { origen: rodilla, arriba: unir(fin, rodilla), frente: hacia },
      pie: {
        origen: fin,
        arriba: sumar(por(ARRIBA, Math.cos(inclinado)), punta, Math.sin(inclinado)),
        frente: sumar(por(punta, Math.cos(inclinado)), ARRIBA, -Math.sin(inclinado)),
      },
    };
  };
  const brazo = (lado: number) => {
    const { hombro, codo } = bracear(lado);
    const origen = sumar(
      sumar(cadera, tronco, CUERPO.hombro * altura),
      derecha,
      lado * CUERPO.ladoHombro * altura,
    );
    // Cuelga un poco abierto para no atravesar la cadera.
    const colgar = (angulo: number, abierto: number) =>
      normalizar(
        sumar(
          sumar(por(ARRIBA, Math.cos(angulo)), frente, -Math.sin(angulo)),
          derecha,
          -lado * abierto,
        ),
      );
    const arriba = colgar(hombro, 0.13);
    return {
      brazo: { origen, arriba, frente },
      antebrazo: {
        origen: sumar(origen, arriba, -CUERPO.brazo * altura),
        arriba: colgar(hombro + codo, 0.03),
        frente,
      },
    };
  };

  const [izquierda, derechaP] = [pierna(pies[0], -1), pierna(pies[1], 1)];
  const [brazoI, brazoD] = [brazo(-1), brazo(1)];
  return {
    tronco: { origen: cadera, arriba: tronco, frente },
    cabeza: { origen: sumar(cadera, tronco, CUERPO.cuello * altura), arriba: ARRIBA, frente },
    muslos: [izquierda.muslo, derechaP.muslo],
    piernas: [izquierda.pierna, derechaP.pierna],
    pies: [izquierda.pie, derechaP.pie],
    brazos: [brazoI.brazo, brazoD.brazo],
    antebrazos: [brazoI.antebrazo, brazoD.antebrazo],
  };
}

/** Dónde queda el tobillo si el pie se inclina sobre la punta o sobre el talón, sin hundirse. */
function apoyar(cabeceo: number): { readonly avance: number; readonly alto: number } {
  const eje = cabeceo > 0 ? CUERPO.punta : -CUERPO.talon;
  const [coseno, seno] = [Math.cos(cabeceo), Math.sin(cabeceo)];
  return {
    avance: eje - eje * coseno + CUERPO.tobillo * seno,
    alto: eje * seno + CUERPO.tobillo * coseno,
  };
}

/** Dobla la rodilla hacia el frente para que el tobillo llegue a su sitio. */
function doblar(cadera: Vector, tobillo: Vector, frente: Vector, altura: number) {
  const [a, b] = [CUERPO.muslo * altura, CUERPO.pierna * altura];
  const abajo = unir(cadera, tobillo);
  const largo = Math.min(distancia(cadera, tobillo), (a + b) * 0.9999);
  const hastaElDoblez = (a * a - b * b + largo * largo) / (2 * largo);
  const salida = Math.sqrt(Math.max(a * a - hastaElDoblez ** 2, 0));
  const afuera = normalizar(sumar(frente, abajo, -punto(frente, abajo)));
  return {
    rodilla: sumar(sumar(cadera, abajo, hastaElDoblez), afuera, salida),
    fin: sumar(cadera, abajo, largo),
  };
}

const ARRIBA: Vector = [0, 1, 0];
const mirar = (rumbo: number): Vector => [Math.sin(rumbo), 0, -Math.cos(rumbo)];
const aLaDerecha = (rumbo: number): Vector => [Math.cos(rumbo), 0, Math.sin(rumbo)];
const por = ([x, y, z]: Vector, k: number): Vector => [x * k, y * k, z * k];
/** `a` más `k` veces `b`. */
const sumar = (a: Vector, b: Vector, k: number): Vector => [
  a[0] + b[0] * k,
  a[1] + b[1] * k,
  a[2] + b[2] * k,
];
const punto = (a: Vector, b: Vector) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const distancia = (a: Vector, b: Vector) => Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
const normalizar = (v: Vector): Vector => por(v, 1 / Math.hypot(...v));
const unir = (desde: Vector, hasta: Vector): Vector => normalizar(sumar(hasta, desde, -1));
