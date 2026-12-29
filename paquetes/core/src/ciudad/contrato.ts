/** Longitud y latitud en grados, en el mismo orden que GeoJSON. */
export type Coordenada = readonly [longitud: number, latitud: number];

export interface Edificio {
  readonly id: string;
  /** Puntos del contorno, sin repetir el primero al final. */
  readonly contorno: readonly Coordenada[];
  readonly nombre?: string;
  /** Huecos del edificio, con el mismo formato del contorno. */
  readonly patios?: readonly (readonly Coordenada[])[];
  /** En metros. Si falta, se calcula con los pisos o con el estilo de la ciudad. */
  readonly altura?: number;
  readonly pisos?: number;
  readonly fachada?: Fachada;
}

export type Rumbo = 'norte' | 'sur' | 'oriente' | 'occidente';
export type Vano = 'puerta' | 'ventana' | 'balcon' | 'arco';

/** Los vanos de un piso, repartidos a la misma distancia por todo el frente. */
export interface Piso {
  readonly vano: Vano;
  readonly cantidad: number;
}

/** Un lado del edificio, visto desde la calle. */
export interface Frente {
  readonly mira: Rumbo;
  /** De abajo hacia arriba. */
  readonly pisos: readonly Piso[];
  /** Columnas desde el suelo que cubren uno o varios pisos. */
  readonly columnas?: { readonly cantidad: number; readonly pisos: number };
  /** Pone un reloj en el centro del último piso. */
  readonly reloj?: boolean;
}

export interface Cupula {
  readonly centro: Coordenada;
  readonly radio: number;
  /** Altura en metros donde empieza la curva. */
  readonly arranque: number;
}

/** La receta para dibujar un edificio como es. */
export interface Fachada {
  readonly techo: 'teja' | 'plano';
  readonly frentes: readonly Frente[];
  readonly cupula?: Cupula;
}

export type Superficie = 'calzada' | 'anden' | 'piedra' | 'pasto' | 'tierra';

/** Una zona del piso con borde propio: un parque, una plaza, un prado. */
export interface Suelo {
  readonly id: string;
  readonly superficie: Superficie;
  readonly contorno: readonly Coordenada[];
  readonly huecos?: readonly (readonly Coordenada[])[];
  /** Altura en metros respecto al andén, que está en cero. Negativa para una calle hundida, positiva para una grada. */
  readonly nivel?: number;
  /** sRGB. Si falta, usa el de su superficie. Los costados de una zona elevada son del mismo color. */
  readonly color?: number;
}

export interface Via {
  readonly id: string;
  readonly nombre?: string;
  readonly trazado: readonly Coordenada[];
  /** En metros. */
  readonly ancho: number;
  /** Si falta, es calzada: va hundida y con bordillo. Con otra superficie queda a ras del andén. */
  readonly superficie?: Superficie;
}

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
  readonly peloLargo?: boolean;
  /** Color del sombrero, si lleva. */
  readonly sombrero?: number;
  /** Qué tan seguido aparece frente a los demás. */
  readonly peso: number;
}

export interface Gente {
  readonly personajes: Readonly<Record<string, Personaje>>;
  /** Personas por cada 100 m de ruta. */
  readonly densidad: number;
  /** Metros desde el origen de la ciudad. Más allá no se pone gente. */
  readonly alcance: number;
  /** Decide cuánta gente sale, por dónde va y cómo se viste. */
  readonly semilla: number;
}

/** Lo que se usa cuando un edificio no trae su propio dato. */
export interface Estilo {
  readonly pisosPorDefecto: number;
  readonly alturaPiso: number;
  readonly colores: {
    readonly cielo: number;
    readonly suelo: number;
    readonly via: number;
    readonly muro: number;
    readonly techo: number;
    readonly carpinteria: number;
    readonly hierro: number;
    readonly piedra: number;
    /** Si falta, usa el color de la piedra. */
    readonly bordillo?: number;
    /** El color de cada piso. Las que falten usan el de la vía, la piedra o el suelo. */
    readonly superficies?: Readonly<Partial<Record<Superficie, number>>>;
  };
}

/** Cómo se ve la ciudad a una hora. Los colores son sRGB. */
export interface Ambiente {
  /** De 0 a 24. La posición del sol se calcula con ella. */
  readonly hora: number;
  readonly sol: { readonly color: number; readonly intensidad: number };
  /** Luz que llega de todas partes: del cielo y rebotada del piso. */
  readonly relleno: { readonly cielo: number; readonly piso: number; readonly intensidad: number };
  /** Luz suave y sin sombra que devuelven las fachadas al sol. */
  readonly rebote?: {
    readonly color: number;
    readonly intensidad: number;
    /** De qué lado llega: x al oriente, y arriba, z al sur. */
    readonly desde: readonly [x: number, y: number, z: number];
  };
  /** Por ahora el cielo es liso y solo se dibuja `medio`. */
  readonly cielo: { readonly alto: number; readonly medio: number; readonly horizonte: number };
  /** Todavía no se dibuja: llega con el cielo completo. */
  readonly niebla: { readonly color: number; readonly densidad: number };
  readonly exposicion: number;
}

export interface Luz {
  /** Diferencia con la hora universal, en horas. */
  readonly utc: number;
  /** De 1 a 366. */
  readonly diaDelAno: number;
  /** El primero es el de entrada. */
  readonly ambientes: readonly [Ambiente, ...Ambiente[]];
}

export interface Credito {
  readonly texto: string;
  readonly enlace: string;
}

/** Todo lo que el core necesita saber de una ciudad. */
export interface Ciudad {
  readonly id: string;
  readonly nombre: string;
  /** Punto cero del mundo. Cambiarlo mueve toda la ciudad. */
  readonly origen: Coordenada;
  /** Desde dónde se ve la ciudad al entrar, y los `id` de los edificios que deben caber en pantalla. La altura es en metros. */
  readonly vista: {
    readonly desde: Coordenada;
    readonly altura: number;
    readonly encuadre: readonly string[];
  };
  readonly estilo: Estilo;
  /** Si falta, hay una luz pareja y sin sombras. */
  readonly luz?: Luz;
  readonly edificios: readonly Edificio[];
  readonly vias: readonly Via[];
  /**
   * Si dos se cruzan, gana la que tiene nivel propio y luego la última. Las vías a ras quedan debajo
   * de un piso duro y encima del pasto y la tierra.
   */
  readonly suelos?: readonly Suelo[];
  readonly especies?: Readonly<Record<string, Especie>>;
  readonly arboles?: readonly Arbol[];
  /** Quién camina por las calles peatonales y los senderos. */
  readonly gente?: Gente;
  readonly creditos: readonly Credito[];
}
