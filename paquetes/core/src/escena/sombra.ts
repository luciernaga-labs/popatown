import type { Parada } from '../luz/dia.ts';
import { metrosEntre } from '../mapa/medir.ts';
import type { Punto } from '../mapa/proyeccion.ts';

/** Metros que se aleja quien mira antes de que la sombra lo siga. */
const SALTO = 40;
/** Metros. De más lejos no se llega caminando: no hay de qué pasar poco a poco. */
const OTRO_LADO = 95;
/** Segundos que tarda un sol en pasarle toda la luz al otro. */
const FUNDIDO = 0.5;

/** Alrededor de dónde va la sombra. Cambia de a saltos, y no va y vuelve si alguien se queda en el límite. */
export function centrarSombra(antes: Punto, donde: Punto): Punto {
  if (metrosEntre(antes, donde) <= SALTO) return antes;
  const redondear = (metros: number) => Math.round(metros / SALTO) * SALTO;
  return { x: redondear(donde.x), z: redondear(donde.z) };
}

/** La sombra que tiene calculada uno de los dos soles. */
export interface Puesta {
  readonly hora: number;
  readonly centro: Punto;
}

export interface Relevo {
  /** Cuánto de la luz lleva el primero, de 0 a 1. Lo demás es del segundo. */
  readonly parte: number;
  readonly puestas: readonly [Puesta, Puesta];
  /** Falta rehacer una sombra, o devolver la luz a como va por la hora. */
  readonly sigue: boolean;
}

/**
 * Los dos soles de `repartirSol`, cuando además hay que correr la sombra. El que la tiene vieja le pasa la luz al otro
 * y solo la rehace cuando ya no alumbra: así el borde no salta, y nunca se rehacen las dos en un mismo cuadro.
 * Si cambian de golpe la hora o el sitio, las dos se rehacen de una vez.
 */
export function relevar(
  antes: Relevo | undefined,
  paradas: readonly [Parada, Parada],
  centro: Punto,
  avance: number,
): Relevo {
  const primera = { hora: paradas[0].hora, centro };
  const segunda = { hora: paradas[1].hora, centro };
  const natural = paradas[0].parte;
  if (!antes || deGolpe(antes, [primera, segunda])) {
    return { parte: natural, puestas: [primera, segunda], sigue: false };
  }
  const [una, otra] = antes.puestas;
  const [faltaUna, faltaOtra] = [!esIgual(una, primera), !esIgual(otra, segunda)];
  const paso = avance / FUNDIDO;
  const hacia = meta(antes.parte, natural, faltaUna, faltaOtra);
  const queda = hacia - antes.parte;
  const parte = Math.abs(queda) <= paso ? hacia : antes.parte + Math.sign(queda) * paso;
  const [rehaceUna, rehaceOtra] = [faltaUna && parte === 0, faltaOtra && parte === 1];
  return {
    parte,
    puestas: [rehaceUna ? primera : una, rehaceOtra ? segunda : otra],
    sigue: faltaUna || faltaOtra || parte !== natural,
  };
}

/** Qué parte de la luz busca el primero: nada si va a rehacer su sombra, toda si la va a rehacer el otro. */
function meta(parte: number, natural: number, faltaUna: boolean, faltaOtra: boolean): number {
  if (faltaUna && faltaOtra) return parte <= 0.5 ? 0 : 1;
  if (faltaUna) return 0;
  return faltaOtra ? 1 : natural;
}

/** Cuando el día anda, las horas cambian de a una. */
const deGolpe = ({ puestas: [una, otra] }: Relevo, [primera, segunda]: readonly [Puesta, Puesta]) =>
  (una.hora !== primera.hora && otra.hora !== segunda.hora) ||
  [una, otra].some(({ centro }) => metrosEntre(centro, primera.centro) > OTRO_LADO);

const esIgual = (una: Puesta, otra: Puesta) =>
  una.hora === otra.hora && una.centro.x === otra.centro.x && una.centro.z === otra.centro.z;
