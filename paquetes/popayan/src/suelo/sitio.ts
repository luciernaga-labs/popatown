import { type Coordenada, crearProyeccion, type Punto } from '@popatown/core';
import { ORIGEN } from '../origen.ts';

const { aMetros } = crearProyeccion(ORIGEN);

/** Metros, a partir de una esquina de un edificio: a lo largo de un muro y alejándose de él. */
export type Sitio = (alejado: number, aLoLargo: number) => Punto;

/** `lado` es 1 si lo de afuera queda a la derecha de quien va de la esquina a la otra punta. */
export function desdeElMuro(esquina: Coordenada, hasta: Coordenada, lado: 1 | -1): Sitio {
  const [a, b] = [aMetros(esquina), aMetros(hasta)];
  const largo = Math.hypot(b.x - a.x, b.z - a.z);
  const [x, z] = [(b.x - a.x) / largo, (b.z - a.z) / largo];
  return (alejado, aLoLargo) => ({
    x: a.x + x * aLoLargo - z * alejado * lado,
    z: a.z + z * aLoLargo + x * alejado * lado,
  });
}
