import { crearAzar } from '../azar/azar.ts';
import type { Gente, Prenda } from '../ciudad/contrato.ts';
import type { Cuerpo } from './andar.ts';
import type { Persona } from './persona.ts';

export interface Aspecto extends Cuerpo {
  /** Cuánto se ensanchan los brazos y las piernas: 1 es lo normal. */
  readonly grosor: number;
  /** De 0 a 1. */
  readonly barriga: number;
  /** Tamaño de la cabeza frente a la de un adulto de esa altura. */
  readonly cabeza: number;
  readonly piel: number;
  readonly pelo: number;
  readonly arriba: number;
  readonly abajo: number;
  readonly peloLargo: boolean;
  readonly falda: boolean;
  readonly pantaloneta: boolean;
  readonly tocado?: { readonly tipo: 'gorra' | 'sombrero'; readonly color: number };
  readonly carga?: { readonly tipo: Carga; readonly color: number };
}

export type Carga = 'morral' | 'bolso' | 'delantal';

type Rango = readonly [minimo: number, maximo: number];

/**
 * Las contexturas y qué tan comunes son. El tronco cambia más que los brazos y las piernas: si todo
 * se ensancha igual, alguien grueso parece inflado. Son estimados.
 */
const CONTEXTURAS: readonly {
  readonly parte: number;
  readonly ancho: Rango;
  readonly grosor: Rango;
  readonly barriga: Rango;
}[] = [
  { parte: 0.28, ancho: [0.86, 0.95], grosor: [0.84, 0.94], barriga: [0, 0] },
  { parte: 0.37, ancho: [0.96, 1.06], grosor: [0.95, 1.05], barriga: [0, 0.2] },
  { parte: 0.2, ancho: [1.08, 1.17], grosor: [1.08, 1.18], barriga: [0.45, 0.75] },
  { parte: 0.15, ancho: [1.03, 1.12], grosor: [1.02, 1.1], barriga: [0.8, 1] },
];

/** Metros. Por debajo es un niño, y su cabeza se ve más grande. */
const ALTO_DE_NINO = 1.4;
const CABEZA_DE_NINO = 1.24;

/** Metros: desde más lejos no se nota que dos personas llevan la misma ropa. */
const CERCA = 6;
const INTENTOS = 24;

interface Vestida {
  readonly persona: Persona;
  readonly aspecto: Aspecto;
}

/** Escoge cuerpo y ropa para cada quien. Quienes pueden cruzarse, entre ellos o con `otras`, no salen vestidos igual. */
export function vestir(
  { personajes, semilla }: Gente,
  personas: readonly Persona[],
  otras: readonly Vestida[] = [],
): Aspecto[] {
  const vestidas = [...otras];
  for (const persona of personas) {
    const personaje = personajes[persona.personaje];
    if (!personaje) throw new Error(`No existe el personaje ${persona.personaje}`);
    const { altura, colores, sombrero, falda = false, peloLargo = false } = personaje;
    const suerte = (uso: string) => crearAzar(semilla, uso, persona.id)();
    const entre = (uso: string, [minimo, maximo]: Rango) =>
      minimo + suerte(uso) * (maximo - minimo);
    const color = (uso: string, opciones: readonly number[]) => {
      const elegido = opciones[Math.floor(suerte(uso) * opciones.length)];
      if (elegido === undefined) throw new Error(`${persona.personaje} no tiene colores de ${uso}`);
      return elegido;
    };
    const lleva = (uso: string, prenda: Prenda | undefined) =>
      prenda && suerte(`lleva ${uso}`) < prenda.parte ? color(uso, prenda.colores) : undefined;

    const contextura = escogerContextura(suerte('contextura'));
    const gorra = sombrero ?? lleva('gorra', personaje.gorra);
    const carga = (['delantal', 'morral', 'bolso'] as const)
      .map((tipo) => ({ tipo, color: lleva(tipo, personaje[tipo]) }))
      .find((una): una is { tipo: Carga; color: number } => una.color !== undefined);
    const cuerpo = {
      altura: altura * entre('altura', [0.96, 1.04]),
      ancho: entre('ancho', contextura.ancho),
      grosor: entre('grosor', contextura.grosor),
      barriga: entre('barriga', contextura.barriga),
      cabeza: altura < ALTO_DE_NINO ? CABEZA_DE_NINO : 1,
      soltura: entre('soltura', [0.95, 1.05]),
      braceo: entre('braceo', [0.88, 1.1]),
      peloLargo,
      falda,
      pantaloneta: suerte('pantaloneta') < (personaje.pantaloneta ?? 0),
      ...(gorra === undefined
        ? {}
        : {
            tocado: { tipo: sombrero === undefined ? 'gorra' : 'sombrero', color: gorra } as const,
          }),
      ...(carga ? { carga } : {}),
    };
    const vecinas = vestidas.filter((otra) => puedenCruzarse(otra.persona, persona));
    const elegir = (intento: number): Aspecto => {
      const de = (uso: keyof typeof colores) => color(`${uso} ${intento}`, colores[uso]);
      return {
        ...cuerpo,
        piel: de('piel'),
        pelo: de('pelo'),
        arriba: de('arriba'),
        abajo: de('abajo'),
      };
    };
    let aspecto = elegir(0);
    for (let i = 1; i < INTENTOS; i++) {
      if (!vecinas.some((otra) => mismaRopa(otra.aspecto, aspecto))) break;
      aspecto = elegir(i);
    }
    vestidas.push({ persona, aspecto });
  }
  return vestidas.slice(otras.length).map(({ aspecto }) => aspecto);
}

function escogerContextura(suerte: number) {
  let suma = 0;
  const elegida = CONTEXTURAS.find(({ parte }) => {
    suma += parte;
    return suerte < suma;
  });
  return elegida ?? { ancho: [1, 1], grosor: [1, 1], barriga: [0, 0] };
}

const mismaRopa = (a: Aspecto, b: Aspecto) => a.arriba === b.arriba && a.abajo === b.abajo;

/** Mira solo el centro y el alcance de cada quien: a veces dice que sí de más, nunca de menos. */
function puedenCruzarse({ recorrido: a }: Persona, { recorrido: b }: Persona): boolean {
  const [una, otra] = [abarcar(a), abarcar(b)];
  return Math.hypot(una.x - otra.x, una.z - otra.z) < una.radio + otra.radio + CERCA;
}

function abarcar(recorrido: Persona['recorrido']) {
  if (recorrido.tipo === 'sitio') return { x: recorrido.x, z: recorrido.z, radio: 0 };
  const { desde, hasta, largo } = recorrido;
  return { x: (desde.x + hasta.x) / 2, z: (desde.z + hasta.z) / 2, radio: largo / 2 };
}
