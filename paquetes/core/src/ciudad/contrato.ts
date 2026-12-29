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
  readonly edificios: readonly Edificio[];
  readonly vias: readonly Via[];
  /** Si dos se cruzan, gana la que tiene nivel propio y luego la última. */
  readonly suelos?: readonly Suelo[];
  readonly creditos: readonly Credito[];
}
