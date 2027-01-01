import type { Partes } from '../afluencia/afluencia.ts';
import type { Superficie } from '../ciudad/contrato.ts';
import type { Punto } from '../mapa/proyeccion.ts';
import type { Tiempo } from '../tiempo/tiempo.ts';

/** Lo que se necesita saber de la ciudad en un instante para decidir qué se oye. Son solo datos. */
export interface Oido {
  /** Dónde está quien juega. */
  readonly en: Punto;
  /** Hacia dónde mira, en radianes: 0 es el norte y crece hacia el oriente. */
  readonly mira: number;
  readonly hora: number;
  readonly piso: Superficie;
  readonly va: 'pie' | 'monopatin' | 'carro';
  /** Metros por segundo de lo que rueda. A pie es cero: sale de cuánto se movió. */
  readonly rapidez: number;
  /** Clave en `Ciudad.vehiculos` del que maneja. */
  readonly vehiculo?: string;
  /** Qué parte de la gente y de los vehículos hay a esta hora. */
  readonly partes: Partes;
  /** Falta si la ciudad no tiene clima. */
  readonly tiempo?: Tiempo;
  /** Claves de los negocios abiertos. */
  readonly abiertos: readonly string[];
  /** Los que andan por la calle. */
  readonly carros: readonly CarroOido[];
  /** Dónde están las que andan por ahí, por el id de su grupo. */
  readonly aves: readonly (Punto & { readonly id: string })[];
  readonly palomas: readonly (Punto & { readonly id: string; readonly vuelan: boolean })[];
  readonly companero?: Punto & { readonly rapidez: number; readonly subido: boolean };
  /** El último que se asustó de un vehículo. El número cambia con cada susto. */
  readonly susto?: Punto & { readonly numero: number };
  /** Segundos que llevan bailando los grupos. Se detiene cuando nadie los ve. */
  readonly bailando: number;
}

export interface CarroOido extends Punto {
  /** Otra cada vez que entra al mapa. */
  readonly clave: string;
  /** Clave en `Ciudad.vehiculos`. */
  readonly vehiculo: string;
  readonly rapidez: number;
}

/** Si un edificio tapa el camino entre quien juega y ese punto. */
export type Tapado = (hacia: Punto) => boolean;
