import type { DibujoPuesto, OrigenDeParte, Suelo } from '../ciudad/contrato.ts';
import type { Anillo } from '../malla/poligonos.ts';
import type { Proyeccion, Punto } from '../mapa/proyeccion.ts';
import { type CotaPuesta, ponerCota } from './cota.ts';

export interface ParteDeSuelo {
  readonly superficie: Suelo['superficie'] | 'bordillo' | 'base';
  /** Contornos y huecos, como los devuelve `malla/poligonos.ts`. */
  readonly anillos: readonly Anillo[];
  /** Metros sobre el terreno. Cero si tiene `cota`. */
  readonly nivel: number;
  /** Si está, manda sobre el terreno y el nivel. */
  readonly cota?: CotaPuesta;
  /** Si falta, es el de su superficie. */
  readonly color?: number;
  readonly dibujo?: Omit<DibujoPuesto, 'eje'> & { readonly eje: readonly Punto[] };
}

/** Recuerda de dónde salió, para poder guardarla sin lo que ya dice la ciudad. */
export interface ParteRepartida extends ParteDeSuelo {
  readonly de: OrigenDeParte;
}

/** Una zona de la ciudad con la altura y el dibujo como llegan en los datos. */
export type Zona = Omit<ParteRepartida, 'dibujo' | 'cota'> & Pick<Suelo, 'cota' | 'dibujo'>;

/** Lo que una zona dice de sí misma, sin sus formas. */
export const aspectoDe = ({ superficie, nivel = 0, cota, color, dibujo }: Suelo) => ({
  superficie,
  nivel,
  ...(cota === undefined ? {} : { cota }),
  ...(color === undefined ? {} : { color }),
  ...(dibujo ? { dibujo } : {}),
});

const HACIA_EL_ORIENTE: readonly Punto[] = [
  { x: 0, z: 0 },
  { x: 1, z: 0 },
];

/** Pone en metros la altura y el dibujo de una zona. */
export const ubicar = (
  { dibujo, cota, ...zona }: Zona,
  proyeccion: Proyeccion,
): ParteRepartida => ({
  ...zona,
  ...(cota === undefined ? {} : { cota: ponerCota(cota, proyeccion) }),
  ...(dibujo
    ? { dibujo: { ...dibujo, eje: dibujo.eje?.map(proyeccion.aMetros) ?? HACIA_EL_ORIENTE } }
    : {}),
});

/** Medidas en metros, todas estimadas. */
export const NIVEL_CALZADA = -0.15;
export const ANCHO_BORDILLO = 0.15;
export const ANCHO_ANDEN = 1.5;
const RADIO_BASE = 1500;
const LADOS_BASE = 48;
/** Hasta donde llega el piso. */
export const HORIZONTE: Anillo = Array.from({ length: LADOS_BASE }, (_, i) => {
  const angulo = (i / LADOS_BASE) * Math.PI * 2;
  return { x: Math.cos(angulo) * RADIO_BASE, z: Math.sin(angulo) * RADIO_BASE };
});
