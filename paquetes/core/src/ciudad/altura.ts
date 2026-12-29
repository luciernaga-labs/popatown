import type { Edificio, Estilo } from './contrato.ts';

/** Altura en metros: primero el dato real, luego los pisos y al final el estilo de la ciudad. */
export function alturaDe(edificio: Edificio, estilo: Estilo): number {
  return edificio.altura ?? (edificio.pisos ?? estilo.pisosPorDefecto) * estilo.alturaPiso;
}
