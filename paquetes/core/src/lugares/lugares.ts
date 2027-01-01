import type { Ciudad } from '../ciudad/contrato.ts';
import { rodea } from '../malla/poligonos.ts';
import { type Linea, metrosALinea } from '../mapa/medir.ts';
import type { Proyeccion, Punto } from '../mapa/proyeccion.ts';
import { partirCuadras } from './cuadras.ts';

/** En qué lugar conocido se está o, si no hay ninguno, en qué calle. */
export interface Donde {
  readonly nombre: string;
  /** Solo en una calle: las que cierran la cuadra. Puede faltar una, o las dos. */
  readonly entre?: readonly string[];
}

/**
 * Dice dónde queda un punto. `antes` es lo que respondió la última vez: para cambiar hay que alejarse un poco, y así
 * no cambia a cada paso de quien camina por un borde. Mientras no cambie, devuelve el mismo objeto.
 */
export type Ubicar = (en: Punto, antes?: Donde) => Donde | undefined;

/** Metros a los que ya se está en un lugar: la calle que le pasa al frente, con sus dos andenes. */
const AL_FRENTE = 9;
/** Metros del eje de una calle a los que todavía se está en ella. */
const EN_LA_CALLE = 18;
/** Metros de más que hay que alejarse para salir. */
const PARA_SALIR = 6;
/** Metros que tiene que ganar otro lugar para quitarle el puesto al de antes. */
const PARA_CAMBIAR = 5;
/** Lo mismo entre calles. Es más, para que al pasar una esquina por el andén no alcance a ganar la que se cruza. */
const PARA_DOBLAR = 8;

interface Sitio {
  readonly donde: Donde;
  readonly alcance: number;
  /** Metros desde su borde. Adentro es cero. */
  lejos(en: Punto): number;
}

export function crearUbicar(
  ciudad: Pick<Ciudad, 'lugares' | 'edificios' | 'suelos' | 'puentes' | 'vias'>,
  proyeccion: Proyeccion,
): Ubicar {
  const conocidos = reunirConocidos(ciudad, proyeccion);
  const calles = partirCuadras(ciudad, proyeccion).map(
    ({ nombre, entre, lineas }): Sitio => ({
      donde: { nombre, entre },
      alcance: EN_LA_CALLE,
      lejos: (en) => Math.min(...lineas.map((linea) => metrosALinea(en, linea))),
    }),
  );
  return (en, antes) =>
    elegir(conocidos, en, antes, PARA_CAMBIAR) ?? elegir(calles, en, antes, PARA_DOBLAR);
}

function elegir(
  sitios: readonly Sitio[],
  en: Punto,
  antes: Donde | undefined,
  ventaja: number,
): Donde | undefined {
  let mejor: Donde | undefined;
  let menor = Number.POSITIVE_INFINITY;
  for (const { donde, alcance, lejos } of sitios) {
    const sigue = donde === antes;
    const metros = lejos(en);
    if (metros > alcance + (sigue ? PARA_SALIR : 0)) continue;
    const puntos = metros - (sigue ? ventaja : 0);
    if (puntos >= menor) continue;
    menor = puntos;
    mejor = donde;
  }
  return mejor;
}

function reunirConocidos(
  {
    lugares = [],
    edificios,
    suelos = [],
    puentes = [],
  }: Pick<Ciudad, 'lugares' | 'edificios' | 'suelos' | 'puentes'>,
  { aMetros }: Proyeccion,
): Sitio[] {
  const contornos = new Map(
    [...edificios, ...suelos].map(({ id, contorno }) => [id, contorno] as const),
  );
  const ejes = new Map(puentes.map((puente) => [puente.id, puente] as const));
  return lugares.map(({ nombre, partes, alcance = AL_FRENTE }) => {
    const medidas = partes.flatMap((id) => {
      const contorno = contornos.get(id)?.map(aMetros);
      if (contorno) return [(en: Punto) => metrosAContorno(en, contorno)];
      const puente = ejes.get(id);
      if (!puente) return [];
      const eje = puente.eje.map((punta) => aMetros(punta.en));
      return [(en: Punto) => Math.max(metrosALinea(en, eje) - puente.ancho / 2, 0)];
    });
    return {
      donde: { nombre },
      alcance,
      lejos: (en) => Math.min(...medidas.map((medir) => medir(en))),
    };
  });
}

function metrosAContorno(en: Punto, contorno: Linea): number {
  if (rodea(contorno, en)) return 0;
  const [primero] = contorno;
  return metrosALinea(en, primero ? [...contorno, primero] : contorno);
}
