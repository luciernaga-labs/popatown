import { crearAzar } from '../azar/azar.ts';
import { ENTRE_TODOS, PASO_AL_CRUZAR } from '../ciudad/cebras.ts';
import type { Ciudad } from '../ciudad/contrato.ts';
import type { Proyeccion } from '../mapa/proyeccion.ts';
import { type Caminante, escoger } from './persona.ts';

/** Quien espera en el andén y pasa cuando le toca. Un turno sí y otro no: en el que sigue, vuelve. */
export interface Peaton extends Caminante {
  /** Por cuál de las `Ciudad.cebras`, y en segundos, cada cuánto y cuándo. */
  readonly cruza: { readonly cebra: string; readonly ciclo: number; readonly desde: number };
}

export const esPeaton = (persona: object): persona is Peaton => 'cruza' in persona;

/** Metros entre quien va por la orilla y el borde de la cebra. */
const ORILLA = 0.35;

/** La gente de cada cebra, cada quien por su raya para no chocar con los que vienen. */
export function sacarPeatones(
  { cebras = [], gente }: Pick<Ciudad, 'cebras' | 'gente'>,
  proyeccion: Proyeccion,
): Peaton[] {
  if (!gente) return [];
  return cebras.flatMap(({ id, desde, hasta, ancho, turno, gente: cuantos }) => {
    const [a, b] = [proyeccion.aMetros(desde), proyeccion.aMetros(hasta)];
    const largo = Math.hypot(b.x - a.x, b.z - a.z);
    const [ux, uz] = [(b.x - a.x) / largo, (b.z - a.z) / largo];
    return Array.from({ length: cuantos }, (_, i): Peaton => {
      const suId = `${id}-${i + 1}`;
      const parte = cuantos > 1 ? i / (cuantos - 1) - 0.5 : 0;
      const lado = parte * (ancho - ORILLA * 2);
      const alLado = ({ x, z }: typeof a) => ({ x: x - uz * lado, z: z + ux * lado });
      const tarda = crearAzar(gente.semilla, 'tarda', suId)() * ENTRE_TODOS;
      return {
        id: suId,
        personaje: escoger(gente.personajes, gente.semilla, suId),
        recorrido: { tipo: 'ruta', desde: alLado(a), hasta: alLado(b), largo, nivel: 0 },
        velocidad: PASO_AL_CRUZAR,
        fase: 0,
        cruza: {
          cebra: id,
          ciclo: turno.ciclo * 2,
          desde: turno.desde + tarda + (i % 2) * turno.ciclo,
        },
      };
    });
  });
}

/** Cuánto ha caminado a los `reloj` segundos. Mientras espera no cuenta. */
export function segundosCaminando(
  { recorrido: { largo }, velocidad, cruza: { ciclo, desde } }: Peaton,
  reloj: number,
): number {
  const tarda = largo / velocidad;
  const veces = Math.floor((reloj - desde) / ciclo);
  return veces * tarda + Math.min(reloj - desde - veces * ciclo, tarda);
}
