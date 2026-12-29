import type { Cupula, Edificio, Estilo } from '../ciudad/contrato.ts';
import type { Anillo } from '../malla/poligonos.ts';
import type { Proyeccion } from '../mapa/proyeccion.ts';
import { topeDelAdorno } from './adorno.ts';
import { topeCupula } from './cupula.ts';
import { contornosDe, type Parte, partir, topeDelMuro } from './partes.ts';
import { SUBIDA_TEJA } from './techo.ts';

/** Lo que ocupa un edificio, sin detalles: un contorno que sube recto hasta el tope. */
export interface Volumen {
  readonly contorno: Anillo;
  readonly tope: number;
}

const LADOS_CUPULA = 16;

/** Cada parte y la cúpula van aparte, para que lo bajo no cuente como si fuera igual de alto. */
export function volumenesDe(edificio: Edificio, estilo: Estilo, proyeccion: Proyeccion): Volumen[] {
  const cuerpos = partir(edificio, estilo, proyeccion).flatMap((parte) =>
    contornosDe(parte).map((contorno) => ({ contorno, tope: topeDe(parte) })),
  );
  const cupula = edificio.fachada?.cupula;
  if (!cupula) return cuerpos;

  const { x, z } = proyeccion.aMetros(cupula.centro);
  const radio = radioMayor(cupula) * 1.1;
  const ronda = Array.from({ length: LADOS_CUPULA }, (_, i) => {
    const angulo = (i / LADOS_CUPULA) * Math.PI * 2;
    return { x: x + Math.cos(angulo) * radio, z: z + Math.sin(angulo) * radio };
  });
  return [...cuerpos, { contorno: ronda, tope: topeCupula(cupula) }];
}

const radioMayor = ({ radio, tambor }: Cupula) => Math.max(radio, tambor?.radio ?? 0);

/** Un frontón, un remate o una estatua sube más que el muro. */
function topeDe(parte: Parte): number {
  const { altura, acabado } = parte;
  const escondido = acabado?.antepecho || acabado?.techo === 'plano';
  const remates = (acabado?.frentes ?? [])
    .flatMap(({ detalles = [] }) => detalles)
    .flatMap((uno) => {
      if (uno.tipo === 'adorno') return [topeDelAdorno(uno)];
      return uno.tipo === 'silueta' ? uno.puntos.map(([, alto]) => uno.base + alto) : [];
    });
  return Math.max(escondido ? topeDelMuro(parte) : altura + SUBIDA_TEJA, ...remates);
}
