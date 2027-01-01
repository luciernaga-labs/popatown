import type { Ambiente } from '../ciudad/contrato.ts';
import { mezclarColor } from './dia.ts';

/** La niebla que suman las nubes bajas y un aguacero, por metro. Con todo, a 300 m casi no se ve. */
const NIEBLA = { nublado: 0.0006, lluvia: 0.0055 } as const;

/**
 * El mismo momento con el cielo cubierto. Sale de los colores de la ciudad y no de otros propios: así una tarde
 * nublada sigue siendo tarde. Con el cielo del todo cubierto el sol queda en cero exacto, y ahí nadie paga sus sombras.
 */
export function nublar(ambiente: Ambiente, nublado: number, lluvia: number): Ambiente {
  if (nublado <= 0) return ambiente;
  const { sol, relleno, rebote, cielo, nubes, niebla } = ambiente;
  const claridad = (luzDe(cielo.medio) + luzDe(cielo.horizonte)) / 2;
  const azul = Math.min(Math.max((0.69 - claridad) / 0.11, 0), 1);
  const gris = (parte: number) => grisDe(claridad * parte * (1 - 0.14 * lluvia), azul);
  const hacia = (color: number, meta: number, parte = nublado) => mezclarColor(color, meta, parte);
  const sinSol = 1 - nublado;
  return {
    ...ambiente,
    sol: { ...sol, intensidad: sol.intensidad * sinSol },
    relleno: {
      cielo: hacia(relleno.cielo, grisDe(luzDe(relleno.cielo), azul * 0.5), nublado * 0.7),
      piso: hacia(relleno.piso, grisDe(luzDe(relleno.piso)), nublado * 0.4),
      // Lo que las nubes le quitan al sol llega en parte desde todo el cielo.
      intensidad: relleno.intensidad * (1 - 0.1 * lluvia) + sol.intensidad * 0.12 * nublado,
    },
    ...(rebote && { rebote: { ...rebote, intensidad: rebote.intensidad * (1 - 0.6 * nublado) } }),
    cielo: {
      alto: hacia(cielo.alto, gris(0.95)),
      medio: hacia(cielo.medio, gris(1.08)),
      horizonte: hacia(cielo.horizonte, gris(1.14 + 0.2 * azul)),
    },
    nubes: {
      borde: hacia(nubes.borde, gris(1.2)),
      centro: hacia(nubes.centro, gris(0.84 - 0.1 * azul)),
      cantidad: nubes.cantidad + (Math.max(nubes.cantidad, 0.97) - nubes.cantidad) * nublado,
    },
    niebla: {
      color: hacia(niebla.color, gris(1.08)),
      densidad: niebla.densidad + NIEBLA.nublado * nublado + NIEBLA.lluvia * lluvia,
    },
  };
}

/** Qué tan claro se ve un color, de 0 a 1. */
const luzDe = (color: number) =>
  (((color >> 16) & 255) * 0.3 + ((color >> 8) & 255) * 0.59 + (color & 255) * 0.11) / 255;

/** Un gris de nube: apenas azulado de día y, con `azul` en 1, el azul grisáceo de cuando ya no hay sol. */
const grisDe = (luz: number, azul = 0): number => {
  const canal = (veces: number) => Math.round(Math.min(luz * veces, 1) * 255);
  return (canal(0.97 - 0.19 * azul) << 16) | (canal(1) << 8) | canal(1.05 + 0.25 * azul);
};
