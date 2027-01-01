import type { Coordenada } from './medidas.ts';
import type { Pieza } from './objetos.ts';

export interface Viento {
  /** Hacia dónde sopla, en grados: 0 es el norte y 90 el oriente. */
  readonly hacia: number;
  /** En orden de hora, de 0, sin viento, a 1. Entre una y otra se pasa poco a poco, también a medianoche. */
  readonly fuerzas: readonly [FuerzaDelViento, ...FuerzaDelViento[]];
}

export interface FuerzaDelViento {
  readonly hora: number;
  readonly fuerza: number;
}

/** Un hilo de humo suave, como el de una parrilla. Lo lleva el viento y se deshace a unos 2 m de donde nace. */
export interface FuenteDeHumo {
  readonly id: string;
  readonly en: Coordenada;
  /** Metros desde el piso hasta donde nace. */
  readonly altura: number;
  /** Metros del centro al borde de lo que echa humo. */
  readonly radio: number;
  /** Clave en `Ciudad.negocios`: solo echa humo mientras abre. Si falta, siempre. */
  readonly negocio?: string;
}

/** Lo que el viento arrastra por el piso y se junta contra andenes y muros. */
export interface Livianas {
  readonly cosas: readonly CosaLiviana[];
  readonly regueros: readonly Reguero[];
}

/** Algo liviano, como una hoja seca. */
export interface CosaLiviana {
  readonly id: string;
  /** Alrededor de su centro. Lo plano, acostado; lo que rueda, a lo largo de x. */
  readonly piezas: readonly Pieza[];
  /** A cada una le toca uno, y se multiplica por el de las piezas. */
  readonly colores: readonly number[];
  /** Metros del centro al borde. */
  readonly radio: number;
  /** De 0 a 1: qué tan fácil se la lleva el viento. */
  readonly vuela: number;
  /** Rueda como un vaso. Si falta, da tumbos y al parar cae acostada. */
  readonly rueda?: boolean;
}

/** Un pedazo de piso con cosas livianas regadas. */
export interface Reguero {
  readonly id: string;
  /** Un sitio despejado. */
  readonly en: Coordenada;
  readonly radio: number;
  /** Cuántas de cada una, por su id. */
  readonly cuantas: Readonly<Record<string, number>>;
}
