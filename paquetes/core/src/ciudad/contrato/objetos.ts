import type { FocoDeModelo } from './luz.ts';
import type { Coordenada, Medida } from './medidas.ts';

/** La forma general de un árbol: por pisos, en domo, en candelabro, de palma o de copa ancha. */
export type Porte = 'columnar' | 'domo' | 'candelabro' | 'palma' | 'frondoso';

/** El aspecto que comparten los árboles de un tipo. */
export interface Especie {
  readonly porte: Porte;
  /** sRGB. */
  readonly colores: {
    readonly tronco: number;
    readonly hojas: readonly [oscuro: number, claro: number];
  };
  /** Solo para `frondoso`. Cuántas hojas lleva frente a lo normal, que es 1. */
  readonly densidad?: number;
  /** Solo para `frondoso`. Qué tan torcido va el tronco, de 0 a 1. */
  readonly torcido?: number;
  /** Solo para `frondoso`. Color sRGB del musgo que cuelga, si tiene. */
  readonly musgo?: number;
}

/** Las medidas van en metros. */
export interface Arbol {
  readonly id: string;
  /** Clave en `Ciudad.especies`. */
  readonly especie: string;
  /** Donde nace el tronco. */
  readonly en: Coordenada;
  readonly altura: number;
  readonly radioCopa: number;
  /** Desde el piso hasta donde empieza la copa. */
  readonly alturaLibre: number;
  readonly radioTronco: number;
}

/** Una forma simple con su color sRGB. Con varias se arma un modelo. */
export type Pieza =
  | {
      readonly forma: 'caja';
      readonly centro: Medida;
      readonly medidas: Medida;
      /** Ancho y fondo de la cara de arriba, si se abre o se cierra. */
      readonly tapa?: readonly [ancho: number, fondo: number];
      readonly color: number;
    }
  | {
      /** Un perfil que gira alrededor de un eje vertical. Con 4 lados queda cuadrado y de frente. */
      readonly forma: 'torno';
      readonly pie: Medida;
      /** De abajo hacia arriba. El radio llega a las esquinas. */
      readonly perfil: readonly (readonly [radio: number, y: number])[];
      readonly lados: number;
      readonly color: number;
    }
  | {
      /** Un tubo que pasa por cada punto con su radio: un brazo, una pata curva, una rama. */
      readonly forma: 'tubo';
      readonly puntos: readonly (readonly [en: Medida, radio: number])[];
      readonly lados: number;
      /** Cierra las puntas con media esfera. Con dos puntos en el mismo sitio sale una bola. */
      readonly redondo?: boolean;
      readonly color: number;
      readonly tonos?: Tonos;
    }
  | {
      /** Una tela o un papel sin grosor, que se ve por los dos lados. Todas las filas llevan los mismos puntos. */
      readonly forma: 'lamina';
      readonly filas: readonly (readonly Medida[])[];
      /** Cosida por el primer punto de cada fila; lo demás lo mueve el viento. Solo en un adorno de fachada. */
      readonly alViento?: boolean;
      /** Un punto que le queda por detrás. Con él solo se dibuja la cara de afuera: para lo que va pegado. */
      readonly desde?: Medida;
      readonly color: number;
      readonly tonos?: Tonos;
    }
  | {
      /**
       * Une cortes seguidos con caras planas y tapa las dos puntas: una carrocería, una cabina. Todos
       * los cortes llevan los mismos puntos, en orden alrededor y sin entradas.
       */
      readonly forma: 'casco';
      readonly cortes: readonly (readonly Medida[])[];
      readonly color: number;
    };

/** El color de lo que mira al cielo y de lo que mira al piso, como en un bronce viejo. */
export interface Tonos {
  readonly arriba: number;
  readonly abajo: number;
}

/** Una banca, un farol, un monumento: se arma una vez y se pone en varios sitios. */
export interface Modelo {
  readonly piezas: readonly Pieza[];
  /** Versiones más simples, de cerca a lejos. Cada una se usa a partir de esos metros. */
  readonly lejos?: readonly { readonly desde: number; readonly piezas: readonly Pieza[] }[];
  /** Círculos que no dejan pasar, desde el pie. Si faltan, la gente lo atraviesa. */
  readonly solidos?: readonly {
    readonly en: readonly [x: number, z: number];
    readonly radio: number;
  }[];
  /** Dónde se sienta alguien, a la altura del asiento y mirando hacia el frente del modelo. */
  readonly asientos?: readonly Medida[];
  /** Las luces que da de noche. */
  readonly focos?: readonly FocoDeModelo[];
  /** Cuánto brilla todo el modelo mientras haya focos prendidos, de 0 a 1. No alumbra lo que tiene cerca. */
  readonly brillo?: number;
}

/** Un modelo puesto en un sitio. Queda a la altura del piso que tenga debajo. */
export interface Objeto {
  readonly id: string;
  /** Clave en `Ciudad.modelos`. */
  readonly modelo: string;
  readonly en: Coordenada;
  /** Hacia dónde mira el frente, en grados: 0 es el norte y 90 el oriente. Si falta, es 0. */
  readonly giro?: number;
  /**
   * Cuántas veces más grande que su modelo. La neblina lo tapa como si estuviera esa misma cantidad de veces
   * más cerca: así un cerro que se aleja y crece por igual se ve idéntico desde el origen. Si falta, es 1.
   */
  readonly escala?: number;
  /** Se para en el puente que tenga encima, y no debajo. */
  readonly enPuente?: boolean;
  /** Clave en `Ciudad.negocios`: solo está mientras abre. Si falta, está siempre. */
  readonly negocio?: string;
}

/** Las horas van de 0 a 24 y pueden cruzar las 24. */
export interface HorasDeNegocio {
  readonly abre: number;
  readonly cierra: number;
}

/** Los puestos y objetos que llegan y se van juntos. */
export interface Negocio extends HorasDeNegocio {
  /** Domingos y festivos. Con `false` no abre. Si falta, es como los demás días. */
  readonly domingos?: HorasDeNegocio | false;
  /** No hay mientras llueva fuerte. */
  readonly alDescubierto?: true;
}
