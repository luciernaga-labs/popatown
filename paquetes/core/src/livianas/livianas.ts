import { type Azar, crearAzar } from '../azar/azar.ts';
import type { Choques } from '../choques/choques.ts';
import type { Ciudad, CosaLiviana } from '../ciudad/contrato.ts';
import type { Proyeccion, Punto } from '../mapa/proyeccion.ts';
import type { Relieve } from '../suelo/relieve.ts';

/** Metros por segundo de lo más liviano, en lo más fuerte de una racha. */
const RAPIDO = 2.4;
/** De 0 a 1. Con menos viento no se despegan del piso. */
const DESPEGA = 0.12;
/** Metros. Un escalón más alto que esto las detiene. */
const ESCALON = 0.04;
/** Radios de giro con que buscan por dónde resbalar cuando algo las detiene. */
const DESVIOS = [0, 0.7, -0.7, 1.3, -1.3];
/** Metros. Hasta dónde pudo haberlas llevado el viento antes de que alguien llegue. */
const ARRASTRE = 14;
/** Parte de ellas que ya estaba contra algo. */
const ARRIMADAS = 0.65;
/** Metros. Al regarlas se avanza de a mucho: el radio debe pasar de lo que avanzan los choques. */
const RADIO_AL_REGAR = 0.16;
const REBOTES = 8;
/** Metros. Más corto que cualquier andén, para no saltárselo. */
const PASO_LARGO = 0.4;
/** Metros entre rachas, y segundos entre una y otra en un mismo sitio. */
const ENTRE_RACHAS = 26;
const CADA_RACHA = 9;
/** Qué tan rápido toman la velocidad del viento y se acuestan al parar. */
const AGARRE = 2.5;
const SE_ACUESTA = 5;

export interface LivianaPuesta {
  readonly cosa: CosaLiviana;
  readonly color: number;
  readonly inicio: EstadoLiviano;
}

export interface EstadoLiviano extends Punto {
  /** Metros por segundo. */
  readonly vx: number;
  readonly vz: number;
  /** Radianes. Hacia dónde rueda, y cuánto lleva rodado. */
  readonly rumbo: number;
  readonly rodado: number;
}

/** El viento en un sitio: x al oriente y z al sur. Su largo es la fuerza, de 0 a 1. */
export type Soplo = Punto;

/** Por dónde pueden ir. */
export interface Piso {
  readonly choques: Pick<Choques, 'mover'>;
  alturaEn: Relieve['alturaEn'];
}

/** Riega las cosas por la ciudad. Con los mismos datos quedan siempre igual. */
export function regar(
  { livianas, viento }: Pick<Ciudad, 'livianas' | 'viento'>,
  { aMetros }: Pick<Proyeccion, 'aMetros'>,
  piso: Piso,
): LivianaPuesta[] {
  if (!livianas) return [];
  const { cosas, regueros } = livianas;
  const hacia = ((viento?.hacia ?? 0) * Math.PI) / 180;
  return regueros.flatMap(({ id, en, radio, cuantas }) => {
    const centro = aMetros(en);
    const azar = crearAzar(0, 'regar', id);
    return cosas.flatMap((cosa) =>
      Array.from({ length: cuantas[cosa.id] ?? 0 }, () => {
        const color = cosa.colores[Math.floor(azar() * cosa.colores.length)] ?? 0xffffff;
        const libre = soltar(centro, Math.sqrt(azar()) * radio, azar, piso);
        const punto = azar() < ARRIMADAS ? arrimar(libre, hacia, cosa.radio, piso) : libre;
        const inicio = { ...punto, vx: 0, vz: 0, rumbo: azar() * Math.PI * 2, rodado: 0 };
        return { cosa, color, inicio };
      }),
    );
  });
}

/**
 * Desde el centro, que está libre, anda esos metros y cambia de rumbo cada vez que topa con algo: así
 * ninguna cae dentro de una casa ni encima de una jardinera, y en un camino angosto se riegan a lo largo.
 */
function soltar(centro: Punto, metros: number, azar: Azar, piso: Piso): Punto {
  let en = centro;
  let falta = metros;
  for (let i = 0; i < REBOTES && falta > 0; i++) {
    const llega = empujar(en, azar() * Math.PI * 2, falta, PASO_LARGO, RADIO_AL_REGAR, piso).en;
    falta -= Math.hypot(llega.x - en.x, llega.z - en.z);
    en = llega;
  }
  return en;
}

/** La lleva con el viento hasta lo primero que la detenga. Si nada la detiene, se queda donde estaba. */
function arrimar(desde: Punto, hacia: number, radio: number, piso: Piso): Punto {
  const { en, topo } = empujar(desde, hacia, ARRASTRE, PASO_LARGO, RADIO_AL_REGAR, piso);
  // Se acerca a pasos cortos a eso con lo que topó.
  return topo ? empujar(en, hacia, PASO_LARGO * 2, radio * 0.8, radio, piso).en : desde;
}

/** En línea recta hasta completar esos metros o topar con algo. */
function empujar(
  desde: Punto,
  hacia: number,
  metros: number,
  paso: number,
  radio: number,
  piso: Piso,
): { readonly en: Punto; readonly topo: boolean } {
  let en = desde;
  for (let falta = metros; falta > 0; falta -= paso) {
    const largo = Math.min(paso, falta);
    const sigue = { x: en.x + Math.sin(hacia) * largo, z: en.z - Math.cos(hacia) * largo };
    const llega = avanzar(en, sigue, radio, piso);
    if (!llega) return { en, topo: true };
    en = llega;
  }
  return { en, topo: false };
}

/** El viento va por rachas que cruzan la ciudad en el sentido en que sopla, y cambia un poco de rumbo. */
export function soploEn({ x, z }: Punto, empuje: Soplo, reloj: number): Soplo {
  const fuerza = Math.hypot(empuje.x, empuje.z);
  if (fuerza === 0) return { x: 0, z: 0 };
  const [dx, dz] = [empuje.x / fuerza, empuje.z / fuerza];
  const [aLoLargo, aLoAncho] = [x * dx + z * dz, z * dx - x * dz];
  const fase = 2 * Math.PI * (reloj / CADA_RACHA - aLoLargo / ENTRE_RACHAS);
  const racha = 0.55 * Math.sin(fase + aLoAncho / 9) + 0.45 * Math.sin(fase * 0.37 + aLoAncho / 5);
  const sopla = fuerza * Math.max(racha, 0);
  const desvio = 0.6 * Math.sin(reloj / 7 + aLoAncho / 11);
  const [seno, coseno] = [Math.sin(desvio), Math.cos(desvio)];
  return { x: (dx * coseno - dz * seno) * sopla, z: (dx * seno + dz * coseno) * sopla };
}

/** Pasa el tiempo para una. Quieta y sin viento devuelve el mismo estado. */
export function arrastrar(
  { radio, vuela, rueda = false }: Pick<CosaLiviana, 'radio' | 'vuela' | 'rueda'>,
  estado: EstadoLiviano,
  soplo: Soplo,
  segundos: number,
  piso: Piso,
): EstadoLiviano {
  const lleva = Math.hypot(soplo.x, soplo.z) * vuela > DESPEGA ? RAPIDO * vuela : 0;
  const agarre = 1 - Math.exp(-AGARRE * segundos);
  const vx = estado.vx + (soplo.x * lleva - estado.vx) * agarre;
  const vz = estado.vz + (soplo.z * lleva - estado.vz) * agarre;
  const metros = Math.hypot(vx, vz) * segundos;
  if (metros < 1e-5 || Math.hypot(vx, vz) < 0.02) return acostar(estado, segundos, rueda);

  let en: Punto = estado;
  // Pasos más cortos que ella: así no alcanza a pasar al otro lado de un muro.
  const pasos = Math.ceil(metros / (radio * 0.8));
  for (let i = 0; i < pasos; i++) {
    const llega = resbalar(en, (vx * segundos) / pasos, (vz * segundos) / pasos, radio, piso);
    // Atascada: los pasos que faltan darían lo mismo.
    if (llega === en) break;
    en = llega;
  }
  const [dx, dz] = [en.x - estado.x, en.z - estado.z];
  const anduvo = Math.hypot(dx, dz);
  if (anduvo < metros * 0.05) return acostar(estado, segundos, rueda);
  return {
    ...en,
    // Lo que la detuvo también le quita velocidad.
    vx: dx / segundos,
    vz: dz / segundos,
    rumbo: Math.atan2(dx, -dz),
    rodado: (estado.rodado + anduvo / radio) % (2 * Math.PI),
  };
}

/** Al parar, lo plano cae sobre una de sus dos caras. Lo redondo se queda como va. */
function acostar(estado: EstadoLiviano, segundos: number, rueda: boolean): EstadoLiviano {
  const cara = rueda ? estado.rodado : Math.round(estado.rodado / Math.PI) * Math.PI;
  const falta = cara - estado.rodado;
  if (estado.vx === 0 && estado.vz === 0 && falta === 0) return estado;
  const rodado =
    Math.abs(falta) < 0.02 ? cara : estado.rodado + falta * Math.min(SE_ACUESTA * segundos, 1);
  return { ...estado, vx: 0, vz: 0, rodado };
}

/** Sigue derecho o, si algo se atraviesa, por el lado que esté libre. */
function resbalar(desde: Punto, dx: number, dz: number, radio: number, piso: Piso): Punto {
  for (const desvio of DESVIOS) {
    const [seno, coseno] = [Math.sin(desvio), Math.cos(desvio)];
    // Entre más se desvía, menos la empuja el viento.
    const [ax, az] = [(dx * coseno - dz * seno) * coseno, (dx * seno + dz * coseno) * coseno];
    const llega = avanzar(desde, { x: desde.x + ax, z: desde.z + az }, radio, piso);
    if (llega) return llega;
  }
  return desde;
}

/** A dónde llega con un paso corto, o nada si hay un andén más alto adelante. */
function avanzar(desde: Punto, hacia: Punto, radio: number, piso: Piso): Punto | undefined {
  const largo = Math.hypot(hacia.x - desde.x, hacia.z - desde.z);
  if (largo === 0) return undefined;
  const llega = piso.choques.mover(desde, hacia, radio);
  const anduvo = Math.hypot(llega.x - desde.x, llega.z - desde.z);
  // Contra un muro el choque la deja casi donde estaba.
  if (anduvo < largo * 0.2) return undefined;
  const punta = {
    x: llega.x + ((hacia.x - desde.x) / largo) * radio,
    z: llega.z + ((hacia.z - desde.z) / largo) * radio,
  };
  const tope = piso.alturaEn(desde) + ESCALON;
  if (piso.alturaEn(punta) > tope) return undefined;
  // Un muro pudo correrla de lado, y de lado también puede haber un andén.
  const corrida = Math.hypot(llega.x - hacia.x, llega.z - hacia.z) > 1e-6;
  return corrida && piso.alturaEn(llega) > tope ? undefined : llega;
}

/** Metros del piso a su centro. Lo plano sube al pararse de canto. */
export const altoDe = ({ radio, rueda = false }: CosaLiviana, { rodado }: EstadoLiviano): number =>
  rueda ? radio : radio * Math.abs(Math.sin(rodado));
