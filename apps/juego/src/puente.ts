import type { Vista } from './medir.ts';

/** Lo que la mirada se corre a cada lado, en grados de longitud: unos 45 metros. */
const VAIVEN = 4e-4;

/**
 * La llegada al Puente del Humilladero desde la carrera 6, mirando al centro: la vista a pie con más cosas al
 * frente. La mirada va y viene un poco, como la de quien camina.
 */
export const llegadaAlPuente: Vista = {
  nombre: 'La llegada al puente',
  toma: (giro) => ({
    desde: [-76.604961, 2.445032],
    altura: 1.65,
    hacia: [-76.60631 + Math.sin(giro) * VAIVEN, 2.44187],
    alturaHacia: 3,
  }),
};
