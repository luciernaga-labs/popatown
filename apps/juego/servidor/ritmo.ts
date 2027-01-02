import { ENTRE_RECADOS, ENTRE_SALUDOS, type Paso } from './recado.ts';

/** Lo último que se le aceptó a alguien. */
export interface Cuenta {
  /** Milisegundos. */
  readonly cuando: number;
  readonly paso: Paso | null;
  /** Recados que puede mandar de una. */
  readonly saldo: number;
  /** Recados seguidos que no se le aceptaron. */
  readonly sobran: number;
}

/** Recados. Por el camino se juntan: los que salieron a tiempo pueden llegar de un golpe, y ninguno debe perderse. */
const JUNTOS = 4;
/** Milisegundos en que se gana el derecho a otro recado. Un poco menos que lo que espera el juego. */
const SE_RECUPERA = ENTRE_RECADOS * 0.9;
/** Metros por segundo: más de lo que corre cualquiera en el juego. */
const MAS_RAPIDO_QUE_NADIE = 12;
/** Metros que se perdonan, por los recados que se juntan en el camino. */
const DE_GRACIA = 6;
const SOBRAN_MUCHOS = 20;
const METROS_POR_GRADO = 111_320;

/** Decide si un recado les llega a los demás. Falta la cuenta si es el primero. */
export function aceptar(
  antes: Cuenta | undefined,
  paso: Paso | null,
  ahora: number,
): { readonly pasa: boolean; readonly cuenta: Cuenta; readonly afuera: boolean } {
  const saldo = antes
    ? Math.min(antes.saldo + (ahora - antes.cuando) / SE_RECUPERA, JUNTOS)
    : JUNTOS;
  if (!antes || (saldo >= 1 && alcanza(antes, paso, ahora))) {
    const cuenta = { cuando: ahora, paso, saldo: saldo - 1, sobran: 0 };
    return { pasa: true, cuenta, afuera: false };
  }
  const cuenta = { ...antes, sobran: antes.sobran + 1 };
  return { pasa: false, cuenta, afuera: cuenta.sobran > SOBRAN_MUCHOS };
}

/** El último saludo que se le aceptó a alguien. */
export interface Saludo {
  /** Milisegundos. */
  readonly cuando: number;
  readonly sobran: number;
}

/** Lo mismo con un saludo. */
export function aceptarSaludo(
  antes: Saludo | undefined,
  ahora: number,
): { readonly pasa: boolean; readonly saludo: Saludo; readonly afuera: boolean } {
  if (!antes || ahora - antes.cuando >= ENTRE_SALUDOS) {
    return { pasa: true, saludo: { cuando: ahora, sobran: 0 }, afuera: false };
  }
  const saludo = { ...antes, sobran: antes.sobran + 1 };
  return { pasa: false, saludo, afuera: saludo.sobran > SOBRAN_MUCHOS };
}

/** Quien se baja de algo puede salir en cualquier parte. */
function alcanza({ paso: de, cuando }: Cuenta, a: Paso | null, ahora: number): boolean {
  if (!de || !a) return true;
  const alOriente = Math.cos((a.desde[1] * Math.PI) / 180);
  const metros =
    Math.hypot((a.desde[0] - de.desde[0]) * alOriente, a.desde[1] - de.desde[1]) * METROS_POR_GRADO;
  return metros <= DE_GRACIA + (MAS_RAPIDO_QUE_NADIE * (ahora - cuando)) / 1000;
}
