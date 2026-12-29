import { alturaDe } from '../ciudad/altura.ts';
import type { Cupula, Edificio, Estilo } from '../ciudad/contrato.ts';
import type { Anillo } from '../malla/poligonos.ts';
import type { Proyeccion } from '../mapa/proyeccion.ts';
import { SUBIDA_TEJA } from './techo.ts';

/** Lo que ocupa un edificio, sin detalles: un contorno que sube recto hasta el tope. */
export interface Volumen {
  readonly contorno: Anillo;
  readonly tope: number;
}

const LADOS_CUPULA = 16;

/** Altura de la curva y del remate, en radios. */
export const CURVA_CUPULA = 1.05;
const REMATE_CUPULA = 0.8;

export const topeCupula = ({ radio, arranque }: Cupula) =>
  arranque + radio * (CURVA_CUPULA + REMATE_CUPULA);

/** El cuerpo y la cúpula van aparte, para que el cuerpo no cuente como si fuera igual de alto. */
export function volumenesDe(edificio: Edificio, estilo: Estilo, proyeccion: Proyeccion): Volumen[] {
  const { contorno, fachada } = edificio;
  const subida = fachada?.techo === 'plano' ? 0 : SUBIDA_TEJA;
  const cuerpo = {
    contorno: contorno.map(proyeccion.aMetros),
    tope: alturaDe(edificio, estilo) + subida,
  };
  if (!fachada?.cupula) return [cuerpo];

  const { cupula } = fachada;
  const { x, z } = proyeccion.aMetros(cupula.centro);
  const radio = cupula.radio * 1.1;
  const ronda = Array.from({ length: LADOS_CUPULA }, (_, i) => {
    const angulo = (i / LADOS_CUPULA) * Math.PI * 2;
    return { x: x + Math.cos(angulo) * radio, z: z + Math.sin(angulo) * radio };
  });
  return [cuerpo, { contorno: ronda, tope: topeCupula(cupula) }];
}
