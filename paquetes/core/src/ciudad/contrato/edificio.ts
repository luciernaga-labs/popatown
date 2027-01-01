import type { Foco } from './luz.ts';
import type { Coordenada, Entre } from './medidas.ts';
import type { Pieza } from './objetos.ts';
import type { Suelo } from './suelo.ts';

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
  /** De abajo hacia arriba. Puede ir vacío si hay detalles. */
  readonly pisos: readonly Piso[];
  /** Lo que va en un sitio exacto del muro. */
  readonly detalles?: readonly Detalle[];
  /**
   * En cuál de los muros que miran a ese rumbo van los detalles, contando desde 0 de derecha a izquierda de quien
   * los mira, como los lista `pnpm fachadas medir`. Si falta, en el más largo. Sirve para un edificio con alas.
   */
  readonly muro?: number;
  /**
   * Nadie lo ha visto: lo repartió `estimadas/estimar.ts` con las reglas de la ciudad. Desaparece cuando ese
   * lado tiene receta. Una receta no lo escribe.
   */
  readonly estimado?: true;
}

/** Metros desde el centro del frente, positivos a la derecha de quien lo mira. Uno por copia. */
export type Puestos = readonly number[];

/** Algo puesto en un sitio exacto del muro. `base` y `alto` son metros; `base` se mide desde el piso. */
export type Detalle =
  | {
      /** Puerta, ventana, arco o portal. */
      readonly tipo: 'vano';
      readonly en: Puestos;
      readonly ancho: number;
      readonly base: number;
      /** Con la curva incluida. */
      readonly alto: number;
      /** Si falta, es recto. */
      readonly forma?: 'recto' | 'arco' | 'rebajado';
      /** Si no trae color, usa el de la piedra. */
      readonly marco?: { readonly ancho: number; readonly color?: number };
      /** Metros hundido en el muro. Si falta, va a ras. Un portal es un vano ancho y hondo. */
      readonly fondo?: number;
      /** Dibuja solo las caras, sin cantos: pesa la quinta parte y de lado no se nota. No va con `fondo`. */
      readonly soloCara?: boolean;
      /** Hueco de verdad: se ve el otro lado. No lleva fondo. */
      readonly abierto?: boolean;
      /** Lo que hay en el muro del fondo, o en la cara de adentro si es abierto. Se mide desde el centro de este vano. */
      readonly dentro?: readonly Detalle[];
      /** El de la hoja o el muro del fondo. Si falta, usa el de la carpintería. */
      readonly color?: number;
      /** Qué dibujo lleva, de `estilo.hojas`. Se estira al tamaño del vano. Si falta, es lisa. */
      readonly hoja?: string;
    }
  | {
      /** Lo que sale recto del muro: cornisa, zócalo, pilastra, recuadro, escalón. */
      readonly tipo: 'relieve';
      /** Sin puestos ni ancho recorre todo el frente y dobla hacia los lados que también tienen receta. */
      readonly en?: Puestos;
      readonly ancho?: number;
      readonly base: number;
      readonly alto: number;
      readonly vuelo: number;
      /** Dibuja solo el borde, con este grosor. Si nace del piso, queda abierto por debajo. */
      readonly borde?: number;
      /** Una fila de dientes por debajo. */
      readonly denticulos?: boolean;
      /** Si falta, usa el del muro. */
      readonly color?: number;
    }
  | {
      /** Una forma libre: frontón, remate en pico, voluta. Tiene cuerpo por detrás del muro. */
      readonly tipo: 'silueta';
      readonly en: Puestos;
      readonly base: number;
      /** De izquierda a derecha, desde el centro de la silueta y desde su base. */
      readonly puntos: readonly (readonly [lado: number, alto: number])[];
      /** Metros que sale del muro. Negativo, queda por detrás: así va un remate en medio del techo. */
      readonly vuelo: number;
      /** Metros que se mete por detrás del muro. Si falta, 0,3. En cero va pegada y no tiene dorso. */
      readonly fondo?: number;
      /** Dibuja la cara y nada más, a `vuelo` del muro: un adorno plano que solo se ve de frente. Ignora `fondo`. */
      readonly soloCara?: boolean;
      /** Si falta, usa el del muro. */
      readonly color?: number;
    }
  | {
      /** Columna con capitel. La cuadrada y los anillos de la redonda usan el color de la piedra. */
      readonly tipo: 'columna';
      readonly en: Puestos;
      /** Si falta, es redonda. */
      readonly forma?: 'redonda' | 'cuadrada';
      /** Diámetro abajo, o lado del pilar. */
      readonly ancho: number;
      readonly base: number;
      /** Con pedestal y capitel. */
      readonly alto: number;
      /** Alto del pedestal. */
      readonly pedestal?: number;
      /** Metros del muro al centro. La redonda en cero es media columna; la cuadrada en negativo queda dentro de un portal. */
      readonly separacion: number;
    }
  | {
      /** Pieza redonda sobre un eje vertical: campana, bola de remate. */
      readonly tipo: 'torneado';
      readonly en: Puestos;
      readonly base: number;
      /** Metros del muro al eje. Negativo, hacia adentro. */
      readonly separacion: number;
      /** De abajo hacia arriba, con las alturas desde la base. */
      readonly perfil: readonly (readonly [radio: number, alto: number])[];
      readonly color: number;
    }
  | {
      /** De balcón, de ventana, de galería o de antepecho. */
      readonly tipo: 'baranda';
      readonly en: Puestos;
      readonly ancho: number;
      /** El piso del balcón o el alféizar. */
      readonly base: number;
      /** Con el pasamanos. */
      readonly alto: number;
      /**
       * `rombos` es la reja de hierro de una ventana: barras cruzadas, sin pasamanos. `ovalos` es la de
       * un balcón con aros alargados al frente, en vez de barrotes.
       */
      readonly material: 'hierro' | 'ovalos' | 'rombos' | 'balaustres';
      /** Si es mayor que cero es un balcón: lleva losa y cierra a los lados. */
      readonly vuelo: number;
      /** Balaustres, óvalos, espacios entre barrotes o rombos a lo ancho, si se contaron. Si falta, salen del ancho. */
      readonly cantidad?: number;
      /** Apoya la losa en molduras escalonadas. */
      readonly mensula?: boolean;
      /** Para un antepecho que ya trae el suyo corrido. */
      readonly sinPasamanos?: boolean;
    }
  | {
      /** Estatua o farol. */
      readonly tipo: 'adorno';
      readonly en: Puestos;
      readonly base: number;
      /** Metros del muro al pie. Si falta, va contra el muro. */
      readonly separacion?: number;
      /** Con el pie en el origen y el frente hacia +z. */
      readonly piezas: readonly Pieza[];
      /** La luz que da de noche. */
      readonly foco?: Foco;
    }
  | {
      /** El nombre de un local, en letras sobre el muro. Se escribe con una letra corriente, sin logos. */
      readonly tipo: 'letrero';
      readonly en: Puestos;
      /** Al pie de las letras. */
      readonly base: number;
      /** El de una mayúscula. */
      readonly alto: number;
      /** Lo más que ocupa. Si el texto no cabe, se achica sin deformarse. */
      readonly ancho: number;
      readonly texto: string;
      readonly color: number;
      /** Metros del muro a lo que lleva detrás, como una placa. Si falta, va sobre el muro. */
      readonly separacion?: number;
    }
  | {
      /** Esfera con números. Sus agujas marcan la hora de la ciudad. */
      readonly tipo: 'reloj';
      readonly en: Puestos;
      /** Altura del centro. */
      readonly base: number;
      readonly radio: number;
      /** Con una sola, la de las horas, unos puntos entre los números marcan las medias. Si falta, son dos. */
      readonly agujas?: 1 | 2;
    };

export interface Cupula {
  readonly centro: Coordenada;
  readonly radio: number;
  /** Altura en metros donde empieza la curva. */
  readonly arranque: number;
  /** Altura en metros donde termina la curva. Si falta, es casi media esfera. */
  readonly tope?: number;
  /** El cilindro de abajo. El radio es el de su cornisa. */
  readonly tambor?: { readonly radio: number; readonly desde: number; readonly ventanas: number };
  readonly costillas?: {
    /** De costillas, o de pares si llevan `par`. */
    readonly cantidad: number;
    readonly color: number;
    /** Metros entre los centros de las dos costillas de cada par, abajo. Si falta, van sueltas. */
    readonly par?: number;
  };
  /** Torrecita con aberturas y cono, desde el tope de la curva. */
  readonly linterna?: { readonly radio: number; readonly lados: number; readonly hasta: number };
}

/** Cómo termina un volumen. Lo comparten el edificio y cada uno de sus cuerpos. */
export interface Acabado {
  readonly techo: 'teja' | 'plano';
  /** Metros que sube el muro por encima de la altura. Tapa el techo y quita el alero de la calle. */
  readonly antepecho?: number;
  readonly frentes: readonly Frente[];
  /** Los que falten salen del estilo de la ciudad. */
  readonly colores?: Readonly<
    Partial<Record<'muro' | 'techo' | 'carpinteria' | 'hierro' | 'piedra', number>>
  >;
}

/** Una parte del edificio con altura propia: una torre, un segundo cuerpo, un ala. */
export interface Cuerpo extends Acabado {
  readonly contorno: readonly Coordenada[];
  /** Si falta, nace del piso y ocupa el lugar del edificio. Si está, va montado encima. */
  readonly desde?: number;
  /** Desde el piso, no desde donde nace. */
  readonly altura: number;
}

/** La receta para dibujar un edificio como es. */
export interface Fachada extends Acabado {
  readonly cupula?: Cupula;
  readonly cuerpos?: readonly Cuerpo[];
  /** Cuánto se nota aquí el desgaste del estilo, de 0 a 2. Si falta, 1. */
  readonly desgaste?: number;
  /**
   * De qué colores son sus vidrios, en todo el edificio: reflejan el cielo. Todo lo suyo que tenga ese color es vidrio.
   * Solo se nota si el estilo tiene `desgaste`, porque comparten el dato de cada vértice.
   */
  readonly vidrios?: readonly number[];
  /** Los lados que de verdad no tienen puertas ni ventanas: ahí no se estima nada. */
  readonly ciegos?: readonly Rumbo[];
}

/** De cada casa sale una cosa de la lista. Lo que se repite sale más. */
export type Muestras = readonly [number, ...number[]];

/**
 * Cómo suelen ser las casas de la ciudad. Con esto se reparten puertas y ventanas en los muros que dan a la
 * calle y que nadie ha diseñado. Es una suposición, no un dato. Medidas en metros; las partes van de 0 a 1.
 */
export interface ReglasDeFachada {
  readonly semilla: number;
  /** Lo más lejos que puede estar la calzada de un muro que da a la calle. */
  readonly retiro: number;
  /** Frente de una casa. Un muro más largo se reparte en varias, porque el mapa suele juntarlas. */
  readonly porCasa: number;
  /** Entre los centros de dos vanos seguidos. */
  readonly paso: Entre;
  /** Muro por cada puerta. */
  readonly porPuerta: number;
  readonly puerta: { readonly ancho: Entre; readonly alto: Entre };
  /** La puerta ancha de algunas casas. */
  readonly porton: { readonly parte: number; readonly ancho: number; readonly alto: number };
  readonly ventana: {
    readonly ancho: Entre;
    readonly base: Entre;
    readonly alto: Entre;
    /** Parte de las casas que les pone reja. */
    readonly conReja: number;
  };
  /** Los pisos de arriba. `base` se cuenta desde el nivel de cada uno. */
  readonly arriba: {
    readonly ancho: Entre;
    readonly base: number;
    readonly alto: number;
    /** Alto de las que no tienen balcón. Terminan a la misma altura. */
    readonly ventana: number;
    /** Parte de las casas con balcones y, en ellas, parte de los vanos que lo tienen. */
    readonly conBalcon: number;
    readonly balcones: number;
  };
  readonly marco: { readonly parte: number; readonly ancho: number; readonly colores: Muestras };
  readonly zocalo: { readonly parte: number; readonly alto: Entre; readonly colores: Muestras };
  /** La moldura entre dos pisos. */
  readonly franja: { readonly parte: number; readonly color: number };
  readonly canal: { readonly parte: number; readonly color: number };
  /** Solo para casas sin receta: las demás ya tienen el suyo. */
  readonly muros: Muestras;
  /** El de puertas y ventanas. */
  readonly carpinteria: Muestras;
  /** Lo que se le puede sumar a un edificio. Al acercarse, pierde rejas y marcos, y luego balcones. */
  readonly triangulos: number;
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
    /** La cara del bordillo que baja a la calle. Si falta, es como el bordillo. */
    readonly caraDeBordillo?: number;
    /** El color de cada piso. Las que falten usan el de la vía, la piedra o el suelo. */
    readonly superficies?: Readonly<Partial<Record<Suelo['superficie'], number>>>;
  };
  /** Cómo envejecen los muros claros. Si falta, quedan lisos. */
  readonly desgaste?: Desgaste;
  /**
   * Los dibujos de puertas y ventanas, por nombre. No suman triángulos ni llamadas. Necesitan `desgaste`, porque
   * comparten el dato de cada vértice.
   */
  readonly hojas?: Readonly<Record<string, Hoja>>;
  /**
   * Cómo se ve la calzada de cerca: su grano, por dónde ruedan las llantas, los parches, las juntas del concreto. El
   * asfalto toma `colores.via`. Si falta, queda lisa.
   */
  readonly pavimento?: { readonly concreto: number };
}

/** El dibujo de una puerta o una ventana, vista de frente. El color de la madera es el de cada vano. */
export interface Hoja {
  /** Metros de la hoja que se dibujó. En un vano de otro tamaño, se estira. */
  readonly ancho: number;
  readonly alto: number;
  /** El segundo color: el de los herrajes, la reja o el vidrio. */
  readonly otro: number;
  /** De 0 a 1. Cuánto refleja el cielo lo del segundo color. Si falta, es mate. */
  readonly refleja?: number;
  /** Se pintan en orden: lo de después tapa lo de antes. */
  readonly piezas: readonly PiezaDeHoja[];
}

export interface PiezaDeHoja {
  /** `tablero` va hundido, con su chaflán; `ranura` es una línea oscura; `otro` lleva el segundo color. */
  readonly tipo: 'tablero' | 'ranura' | 'otro';
  /** Metros desde la esquina de abajo a la izquierda. */
  readonly en: readonly [x: number, y: number, ancho: number, alto: number];
  /** Una argolla o un clavo, en vez de un rectángulo. */
  readonly redonda?: boolean;
}

export interface Desgaste {
  /** sRGB. El que toma un muro blanco con la humedad que sube del piso. */
  readonly color: number;
  /** Metros hasta donde puede subir la humedad. Su borde es irregular. */
  readonly alto: number;
  /** De 0 a 1. Cuánto se notan la humedad y las manchas de la cal. */
  readonly fuerza: number;
}
