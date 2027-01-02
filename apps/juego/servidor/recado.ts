import { leerPresentacion, type Presentacion } from './apodo.ts';
import { campo } from './campo.ts';

/** Lo que se dicen el juego y la sala. Ningún recado se guarda. */

/** Dónde va alguien: longitud, latitud y hacia dónde va, en grados. */
export interface Paso {
  readonly desde: readonly [longitud: number, latitud: number];
  readonly giro: number;
  /** Si va por encima de un puente. */
  readonly arriba?: true;
}

/** Alguien en la sala. El id lo pone ella, y cambia en cada visita. */
export interface Persona extends Presentacion {
  readonly id: string;
}

/** Por dónde va. Sin paso, los demás dejan de verlo: se subió a algo. */
interface Va {
  readonly paso: Paso | null;
}

/** Lo que manda cada quien. Lo primero es presentarse, una sola vez. */
export type DeUno = { readonly presenta: Presentacion } | Va | { readonly saluda: true };

/** Lo que manda la sala. El apodo va una vez, al llegar; después basta el id. */
export type DeLaSala =
  | { readonly tipo: 'estan'; readonly personas: readonly Persona[] }
  | { readonly tipo: 'llega'; readonly persona: Persona }
  | { readonly tipo: 'sale' | 'saluda'; readonly id: string }
  | ({ readonly tipo: 'va'; readonly id: string } & Va);

/** Milisegundos entre un recado y otro de la misma persona. */
export const ENTRE_RECADOS = 500;
/** Milisegundos entre un saludo y otro. */
export const ENTRE_SALUDOS = 3000;
/** Letras. El más largo es presentarse con todo, y no llega a 300. */
const LARGO_MAXIMO = 400;

/** Solo acepta un recado completo, y lo arma de nuevo: lo que traiga de más no les llega a los demás. */
export function leerRecado(texto: unknown): DeUno | undefined {
  if (typeof texto !== 'string' || texto.length > LARGO_MAXIMO) return undefined;
  const recado = abrir(texto);
  if (campo(recado, 'saluda') === true) return { saluda: true };
  const presenta = leerPresentacion(campo(recado, 'presenta'));
  return presenta ? { presenta } : conPaso(recado);
}

/** Nada si no se entiende: lo que llega va directo a la ciudad. */
export function leerDeLaSala(texto: unknown): DeLaSala | undefined {
  const recado = typeof texto === 'string' ? abrir(texto) : undefined;
  const tipo = campo(recado, 'tipo');
  if (tipo === 'estan') {
    const personas = campo(recado, 'personas');
    if (!Array.isArray(personas)) return undefined;
    return { tipo, personas: personas.flatMap((dato) => leerPersona(dato) ?? []) };
  }
  if (tipo === 'llega') {
    const persona = leerPersona(campo(recado, 'persona'));
    return persona && { tipo, persona };
  }
  const id = campo(recado, 'id');
  if (typeof id !== 'string') return undefined;
  if (tipo === 'sale' || tipo === 'saluda') return { tipo, id };
  const va = tipo === 'va' ? conPaso(recado) : undefined;
  return va && { tipo: 'va', id, ...va };
}

function abrir(texto: string): unknown {
  try {
    return JSON.parse(texto);
  } catch {
    return undefined;
  }
}

function leerPersona(dato: unknown): Persona | undefined {
  const [id, presentacion] = [campo(dato, 'id'), leerPresentacion(dato)];
  return typeof id === 'string' && presentacion ? { id, ...presentacion } : undefined;
}

function conPaso(recado: unknown): Va | undefined {
  const dato = campo(recado, 'paso');
  if (dato === null) return { paso: null };
  const paso = leerPaso(dato);
  return paso && { paso };
}

function leerPaso(dato: unknown): Paso | undefined {
  const [desde, giro] = [campo(dato, 'desde'), campo(dato, 'giro')];
  if (!Array.isArray(desde) || !entre(giro, 360)) return undefined;
  const [longitud, latitud, ...sobran]: unknown[] = desde;
  if (!entre(longitud, 180) || !entre(latitud, 85) || sobran.length > 0) return undefined;
  const arriba = campo(dato, 'arriba') === true;
  return { desde: [longitud, latitud], giro, ...(arriba && { arriba }) };
}

const entre = (dato: unknown, tope: number): dato is number =>
  typeof dato === 'number' && Math.abs(dato) <= tope;
