import type { Viento } from '@popatown/core';

/**
 * El horario y el rumbo salen de los reportes de 2025 del aeropuerto: casi calma al amanecer y 10 a
 * 11 km/h del suroccidente entre las 13:00 y las 15:00. Lo que hay entre esas horas es estimado.
 */
export const viento: Viento = {
  hacia: 45,
  fuerzas: [
    { hora: 5, fuerza: 0.08 },
    { hora: 9, fuerza: 0.15 },
    { hora: 13, fuerza: 1 },
    { hora: 15, fuerza: 1 },
    { hora: 18, fuerza: 0.5 },
    { hora: 21, fuerza: 0.2 },
  ],
};
