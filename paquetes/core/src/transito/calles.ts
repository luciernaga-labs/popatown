import type { Ciudad, Semaforo } from '../ciudad/contrato.ts';
import { crearMirada, type Mirada } from '../mapa/mirada.ts';
import type { Proyeccion } from '../mapa/proyeccion.ts';
import type { Vehiculos } from './carro.ts';
import type { CebraPuesta } from './cebras.ts';
import { crearRed, type Red } from './red.ts';

/** Lo que hace falta para mover los carros. No cambia al jugar. */
export interface Calles {
  readonly red: Red;
  readonly vehiculos: Vehiculos;
  readonly semaforos?: readonly Semaforo[];
  readonly cebras?: readonly CebraPuesta[];
  /** Si falta, se supone que todo está a la vista. */
  readonly tapa?: Mirada;
}

/** Si la ciudad no tiene tráfico o vehículos, no hay nada que mover. */
export function crearCalles(ciudad: Ciudad, proyeccion: Proyeccion): Calles | undefined {
  const { trafico, vehiculos, edificios, semaforos = [], cebras = [] } = ciudad;
  if (!trafico || !vehiculos) return undefined;
  return {
    red: crearRed(ciudad, proyeccion),
    vehiculos,
    semaforos,
    cebras: cebras.map((cebra) => ({
      ...cebra,
      a: proyeccion.aMetros(cebra.desde),
      b: proyeccion.aMetros(cebra.hasta),
    })),
    tapa: crearMirada(edificios, proyeccion),
  };
}
