import type { Coordenada } from './medidas.ts';

/** Un tipo de persona. La semilla escoge entre sus colores. */
export interface Personaje {
  /** En metros. */
  readonly altura: number;
  readonly colores: {
    readonly piel: readonly number[];
    readonly pelo: readonly number[];
    readonly arriba: readonly number[];
    readonly abajo: readonly number[];
  };
  readonly falda?: boolean;
  /** Cada quien sale con uno de estos. Si falta, pelo corto. */
  readonly peinados?: readonly Peinado[];
  /** Cada quien sale con una de estas. Si falta, camiseta. */
  readonly ropa?: readonly Ropa[];
  /** Si faltan, zapatos oscuros y medias blancas. Las medias se ven con falda o pantaloneta. */
  readonly zapatos?: readonly number[];
  readonly medias?: readonly number[];
  /** Parte de ellos que las lleva, de 0 a 1. Lo mismo el bigote y la barba. */
  readonly gafas?: number;
  readonly bigote?: number;
  readonly barba?: number;
  /** De 0 a 1: cuánto se angosta la cintura frente a la cadera. */
  readonly curvas?: number;
  /** De 0 a 1: cuánto se inclina la espalda con la edad. */
  readonly encorvado?: number;
  /** Color del sombrero, si lleva. Quien lo lleva no usa gorra. */
  readonly sombrero?: number;
  readonly gorra?: Prenda;
  readonly morral?: Prenda;
  /** Cruzado, con la correa sobre el pecho. */
  readonly bolso?: Prenda;
  /** Quien lo lleva no carga morral ni bolso. */
  readonly delantal?: Prenda;
  /** Parte de ellos que va de pantaloneta, de 0 a 1. Si falta, ninguno. */
  readonly pantaloneta?: number;
  /** Qué tan seguido aparece frente a los demás. Con 0 solo sale en los puestos que lo pidan. */
  readonly peso: number;
}

export type Peinado =
  'corto' | 'copete' | 'crespo' | 'medio' | 'largo' | 'cola' | 'mono' | 'trenzas' | 'calvo';

/** El saco siempre es de manga larga; la camisa, a veces. */
export type Ropa = 'camiseta' | 'rayas' | 'camisa' | 'saco' | 'chaqueta';

/** Algo que solo algunos llevan. */
export interface Prenda {
  /** Parte de ellos que la lleva, de 0 a 1. */
  readonly parte: number;
  /** sRGB. */
  readonly colores: readonly number[];
}

/** Alguien que se queda en un sitio: vende, trabaja, espera o descansa. Su carrito o su silla es un `Objeto`. */
export interface Puesto {
  readonly id: string;
  readonly en: Coordenada;
  /** Hacia dónde mira, en grados: 0 es el norte y 90 el oriente. */
  readonly giro: number;
  /** Clave en `Gente.personajes`. */
  readonly personaje: string;
  /** Metros del piso donde van los pies al asiento. Si falta, está de pie. */
  readonly asiento?: number;
  /** Lo que hace con las manos, en orden y sin parar. Si falta, está tranquilo. */
  readonly rutina?: readonly Paso[];
  /** Quienes tienen el mismo grupo conversan: se miran y hablan por turnos. */
  readonly grupo?: string;
  /** Clave en `Ciudad.negocios`: solo está mientras abre. Si falta, está siempre. */
  readonly negocio?: string;
  /** Trabaja ahí: con `Ciudad.afluencia` está aunque haya poca gente, y los de su grupo también. */
  readonly atiende?: true;
}

/**
 * Alguien que va y vuelve en línea recta empujando un carrito. El pie del modelo queda en los pies de
 * quien lo empuja y el frente, hacia donde va. La manija va a 1 m del piso y 0,42 m adelante, y nada
 * puede salir a más de 1,45 m: es lo que se deja libre para que dé la vuelta.
 */
export interface Ambulante {
  readonly id: string;
  /** Clave en `Gente.personajes`. */
  readonly personaje: string;
  /** Clave en `Ciudad.modelos`. Cada modelo distinto cuesta una llamada de dibujo. */
  readonly modelo: string;
  readonly desde: Coordenada;
  readonly hasta: Coordenada;
  /** Clave en `Ciudad.negocios`: solo sale mientras abre. Si falta, sale a toda hora. */
  readonly negocio?: string;
}

/**
 * Gente que le compra a un puesto: camina hasta él, hace fila, recibe lo suyo y se va con eso en la mano. Los
 * demás caminantes no pasan por su vuelta.
 */
export interface Venta {
  readonly id: string;
  /** Clave en `Ciudad.negocios`: el de quien vende. */
  readonly negocio: string;
  /** El `id` del `Puesto` o del `Ambulante` que vende. Un ambulante se para a atender cada vez que llega a `hasta`. */
  readonly vende: string;
  /** Lo que hace con las manos quien vende mientras prepara. */
  readonly prepara: Paso['movimiento'];
  /**
   * Por dónde caminan, en un solo sentido. El primer punto es la ventana, y la línea vuelve sola a ella: ese
   * último lado es la fila y debe medir más que ella.
   */
  readonly vuelta: readonly Coordenada[];
  /** Cuántos caben en la fila, con el que están atendiendo. */
  readonly fila: number;
  /** Dónde se queda cada uno entre una compra y otra, a un lado de la vuelta. */
  readonly clientes: readonly { readonly personaje: string; readonly descansa: Coordenada }[];
  readonly segundos: {
    /** En preparar uno. */
    readonly prepara: number;
    /** En comérselo o tomárselo. */
    readonly dura: number;
  };
  readonly lleva: {
    /** Si lo que lleva el vaso llega hasta el borde o se sale, como el hielo raspado. */
    readonly forma: 'raso' | 'colmado';
    /** sRGB. */
    readonly vaso: number;
    /** sRGB. A cada cliente le toca uno. */
    readonly contenido: readonly number[];
  };
}

/**
 * Un grupo que ensaya una coreografía: todos dan los mismos pasos al tiempo, en formación. Cada uno se
 * aleja de su lugar hasta 36 cm. El parlante es un `Objeto`, y quienes miran son un `Puesto`.
 */
export interface Baile {
  readonly id: string;
  /** El centro de la formación. */
  readonly en: Coordenada;
  /** Hacia dónde miran, en grados: 0 es el norte y 90 el oriente. */
  readonly giro: number;
  /** Golpes por minuto de la música. */
  readonly pulso: number;
  /** En orden y sin parar. Cada una dura ocho golpes. */
  readonly figuras: readonly Figura[];
  readonly bailarines: readonly {
    /** Clave en `Gente.personajes`. */
    readonly personaje: string;
    /** Metros desde el centro, a la derecha de quien baila y hacia adelante. */
    readonly lugar: readonly [lado: number, adelante: number];
  }[];
  /** Clave en `Ciudad.negocios`: solo ensayan mientras abre. Si falta, no paran. */
  readonly negocio?: string;
}

export type Figura = 'descanso' | 'lados' | 'brazos' | 'ola' | 'adelante' | 'vuelta' | 'salto';

export interface Paso {
  readonly movimiento:
    | 'esperar'
    | 'preparar'
    | 'girar'
    | 'frotar'
    | 'entregar'
    | 'voltear'
    | 'abanicar';
  readonly segundos: number;
}

/** Una franja por donde se camina. No dibuja nada: solo dice por dónde va la gente. */
export interface Sendero {
  readonly trazado: readonly Coordenada[];
  /** Metros. */
  readonly ancho: number;
}

/** Van solos o en pareja, sin cruzar la calzada, y cada vez hay menos a medida que uno se aleja. */
export interface Andenes {
  /** Ids en `Ciudad.vias`. La gente va por los dos lados y, si no hay calzada, también por el centro. */
  readonly vias: readonly string[];
  /** Por dónde más se pasea sin ser una vía, como una plaza. Por los `Ciudad.puentes` la gente cruza sin nombrarlos. */
  readonly senderos?: readonly Sendero[];
  /** Personas solas o parejas por cada 100 m de cada lado, donde termina `Gente.alcance`. Con más de 9 ya no sube casi: no caben más en fila. */
  readonly densidad: number;
  /** Metros en línea recta desde el origen de la ciudad: hasta ahí la gente va bajando parejo a cero. */
  readonly alcance: number;
}

/** Algo que se puede escoger. La clave es lo que se guarda, y no debe cambiar. */
export interface Opcion<Valor = number> {
  readonly clave: string;
  /** Cómo se le dice a quien escoge. */
  readonly nombre: string;
  readonly valor: Valor;
}

/** Con qué se viste quien juega. De cada lista, la primera es la que trae puesta. Los colores son sRGB. */
export interface Vestuario {
  /** Lo que no se escoge. */
  readonly cuerpo: {
    /** En metros. */
    readonly altura: number;
    /** De 0 a 1: cuánto se angosta la cintura frente a la cadera. */
    readonly curvas: number;
    readonly zapatos: number;
    readonly medias: number;
  };
  readonly piel: readonly Opcion[];
  readonly peinado: readonly Opcion<Peinado>[];
  readonly pelo: readonly Opcion[];
  readonly prenda: readonly Opcion<{ readonly ropa: Ropa; readonly mangaLarga: boolean }>[];
  readonly arriba: readonly Opcion[];
  readonly piernas: readonly Opcion<'pantalon' | 'pantaloneta' | 'falda'>[];
  readonly abajo: readonly Opcion[];
  /** Solo se ve en una moto. */
  readonly casco: readonly Opcion[];
}

export interface Gente {
  /** Quien juega, visto desde atrás. Si falta, a pie solo se ve desde los ojos. */
  readonly propio?: Vestuario;
  readonly personajes: Readonly<Record<string, Personaje>>;
  /** Personas por cada 100 m de ruta. Con más de 3 ya no sube casi: hay un grupo por carril y no usan carriles que se crucen. */
  readonly densidad: number;
  /** Metros desde el origen de la ciudad. Más allá no se pone gente. */
  readonly alcance: number;
  /** Gente por los andenes de las calles que salen de ahí. Si falta, no hay. */
  readonly andenes?: Andenes;
  /** Decide cuánta gente sale, por dónde va y cómo se viste. */
  readonly semilla: number;
  readonly puestos?: readonly Puesto[];
  readonly ambulantes?: readonly Ambulante[];
  readonly ventas?: readonly Venta[];
  readonly bailes?: readonly Baile[];
  /** Parte de los asientos de los objetos que tienen a alguien, de 0 a 1. Si falta, es 0. */
  readonly ocupacion?: number;
}
