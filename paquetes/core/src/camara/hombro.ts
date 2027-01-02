import type { Choques } from '../choques/choques.ts';
import type { Punto } from '../mapa/proyeccion.ts';
import type { Detras } from './detras.ts';

export interface Hombro extends Detras {
  /** Si quedó tan cerca que es mejor no dibujar el cuerpo. */
  tapa(): boolean;
}

/** Metros detrás de quien camina, sobre el piso, y lo que sube cuando un muro la arrima. */
export const A_LA_ESPALDA = 3;
const ALTO = 1.55;
const SUBE = 0.9;
/** Metros. Más cerca el cuerpo saldría cortado: mejor que no se vea, y mirar casi desde sus ojos. */
export const NO_CABE = 1.25;
/** Metros que tiene que recuperar de más para que vuelva a verse: así no aparece y desaparece. */
const DE_VUELTA = 0.2;
/** Radianes a los que se abre hacia el hombro derecho. Junto a un muro se pasa al izquierdo, y hasta ahí se ve entero. */
const AL_HOMBRO = 0.165;
const SE_ABRE = 0.24;
/** Radianes entre un rayo y otro al buscar muros, y hasta dónde busca más allá de donde puede ponerse. */
const ENTRE_RAYOS = 0.08;
const RAYOS = 11;
/** Metros que puede acercarse por cada radián que falta para que un muro le estorbe: así llega a tiempo. */
const POR_RADIAN = 4.5;
/** Metros de campo que tiene que ganar por cada radián para dejar el hombro derecho, y para moverse de donde va. */
const CUESTA = 1.5;
const CUESTA_MOVERSE = 1;
/** Por segundo: qué tan pronto cambia de hombro, se aleja y se acerca. Metros por segundo, lo más que se acerca. */
const CAMBIA = 4;
const SE_ALEJA = 2.5;
const SE_ACERCA = 20;
const DE_AFAN = 8;
/** Por segundo: lo que tarda en subir por encima del piso que tiene detrás. Con los escalones no salta. */
const SE_ALZA = 8;
/** Metros entre la cámara y un muro, y entre la cámara y el piso: siempre, y mientras sube. */
const AL_MURO = 0.25;
const AL_PISO = 0.5;
const A_RAS_DEL_PISO = 0.2;
/** Con menos ya llegó. */
const LLEGO = 0.002;

/**
 * La cámara que va sobre el hombro de quien camina. En un andén se va pegado al muro: en vez de chocar contra él
 * y quedar en la nuca, se corre hacia donde hay campo, y se arrima antes de que una esquina le estorbe.
 */
export function crearHombro(
  { alcance }: Pick<Choques, 'alcance'>,
  alturaEn: (punto: Punto) => number,
): Hombro {
  let lejos = A_LA_ESPALDA;
  let abierta = AL_HOMBRO;
  let alzada: number | undefined;
  let quieta = false;
  let tapa = false;
  let empezo = false;
  return {
    mover(en, { rumbo, inclinacion }, pasan, piso = alturaEn(en)) {
      // La primera vez aparece donde debe.
      const segundos = empezo ? pasan : Number.POSITIVE_INFINITY;
      empezo = true;
      const aRas = Math.cos(inclinacion);
      const ir = (abre: number, metros: number) => ({
        x: en.x + Math.sin(abre - rumbo) * metros * aRas,
        z: en.z + Math.cos(abre - rumbo) * metros * aRas,
      });
      const cabe = (abre: number) =>
        Math.min(alcance(en, ir(abre, A_LA_ESPALDA), AL_MURO) / aRas, A_LA_ESPALDA);
      const rayos: (readonly [number, number])[] = [];
      for (let i = -RAYOS; i <= RAYOS; i++) rayos.push([i * ENTRE_RAYOS, cabe(i * ENTRE_RAYOS)]);
      /** Hasta dónde conviene ir por ahí, contando los muros que le quedan a los lados. */
      const conviene = (abre: number) =>
        rayos.reduce(
          (menos, [otro, hay]) => Math.min(menos, hay + Math.abs(abre - otro) * POR_RADIAN),
          A_LA_ESPALDA,
        );
      let [mejor, gana] = [AL_HOMBRO, Number.NEGATIVE_INFINITY];
      for (let i = -3; i <= 3; i++) {
        const abre = (i / 3) * SE_ABRE;
        const vale =
          conviene(abre) -
          Math.abs(abre - AL_HOMBRO) * CUESTA -
          Math.abs(abre - abierta) * CUESTA_MOVERSE;
        if (vale > gana) [mejor, gana] = [abre, vale];
      }
      const antes = [lejos, abierta, alzada ?? 0] as const;
      abierta += (mejor - abierta) * (1 - Math.exp(-CAMBIA * segundos));
      const quiere = conviene(abierta);
      const parte = 1 - Math.exp(-(quiere < lejos ? SE_ACERCA : SE_ALEJA) * segundos);
      lejos += Math.max((quiere - lejos) * parte, -DE_AFAN * segundos);
      lejos = Math.min(lejos, cabe(abierta));
      tapa = lejos < NO_CABE + (tapa ? DE_VUELTA : 0);
      const sitio = ir(abierta, lejos);
      const arrimada = 1 - lejos / A_LA_ESPALDA;
      const alto =
        ALTO - Math.sin(inclinacion) * lejos + SUBE * Math.min(arrimada, (1 - arrimada) * 1.4);
      const debajo = alturaEn(sitio);
      const falta = Math.max(debajo + AL_PISO - piso - alto, 0);
      alzada ??= falta;
      alzada += (falta - alzada) * (1 - Math.exp(-SE_ALZA * segundos));
      const ahora = [lejos, abierta, alzada];
      quieta = ahora.every((uno, i) => Math.abs(uno - (antes[i] ?? 0)) < LLEGO);
      return { ...sitio, y: Math.max(piso + alto + alzada, debajo + A_RAS_DEL_PISO) };
    },
    quieta: () => quieta,
    tapa: () => tapa,
  };
}
