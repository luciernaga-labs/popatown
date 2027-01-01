import type { Afluencia, Franja } from '@popatown/core';
import { mezcla } from './mezcla.ts';

/**
 * Cuánta gente y cuántos vehículos hay según la hora. 1 es la ciudad llena, como dicen `gente.ts` y
 * `vehiculos.ts`. Todo es estimado: no hay conteos. Para cambiarlo basta con cambiar estos números.
 */
type Fila = readonly [desde: number, gente: number, vehiculos: number];

const ENTRE_SEMANA: readonly [Fila, ...Fila[]] = [
  [0, 0.03, 0.05],
  [5, 0.15, 0.2],
  [6.5, 0.8, 1],
  [8.5, 1, 0.9],
  [12, 1, 1],
  [14, 0.9, 0.9],
  [17, 1, 1],
  [19, 0.45, 0.45],
  [22, 0.15, 0.2],
];

/** De noche muchos carros se guardan, pero siempre queda alguno en la calle. */
const PARQUEADOS_DE_NOCHE = 0.25;

const comoEntreSemana = ([desde, gente, vehiculos]: Fila): Franja => ({
  desde,
  gente,
  andenes: gente,
  vehiculos,
  parqueados: Math.max(vehiculos, PARQUEADOS_DE_NOCHE),
});

/** Lleno hasta el mediodía. La tarde baja, porque muchos negocios del centro cierran. */
const comoSabado = (fila: Fila): Franja => {
  const [desde, gente, vehiculos] = fila;
  const deTarde = desde >= 12 && desde < 19;
  return comoEntreSemana(deTarde ? [desde, gente * 0.75, vehiculos * 0.75] : fila);
};

/** Cerca de la mitad, y más en el parque que en las calles. */
const comoDomingo = ([desde, gente, vehiculos]: Fila): Franja => ({
  ...comoEntreSemana([desde, gente * 0.6, vehiculos * 0.4]),
  andenes: gente * 0.4,
});

const todasLasFilas = (como: (fila: Fila) => Franja): readonly [Franja, ...Franja[]] => {
  const [primera, ...demas] = ENTRE_SEMANA;
  return [como(primera), ...demas.map(como)];
};
const habil = todasLasFilas(comoEntreSemana);

export const afluencia: Afluencia = {
  cambio: 1,
  dias: {
    lunes: habil,
    martes: habil,
    miercoles: habil,
    jueves: habil,
    viernes: habil,
    sabado: todasLasFilas(comoSabado),
    domingo: todasLasFilas(comoDomingo),
  },
  mezcla,
};
