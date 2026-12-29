import type { Pieza } from './contrato.ts';

type Tela = Extract<Pieza, { readonly forma: 'lamina' }>;

/** Lo que mueve el viento. */
export const esTela = (pieza: Pieza): pieza is Tela =>
  pieza.forma === 'lamina' && pieza.alViento === true;
