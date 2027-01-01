import type { Coordenada, Rango } from './medidas.ts';

/** Horas del día, de 0 a 24. */
export interface HorasDeAves {
  readonly desde: number;
  readonly hasta: number;
}

/** Las medidas de un ave de verdad, en metros, y sus colores sRGB. Con esto el core la arma. */
export interface CuerpoDeAve {
  /** De la punta del pico a la de la cola, sin las patas. */
  readonly largo: number;
  /** De una punta a la otra con las alas abiertas. */
  readonly envergadura: number;
  /** Radio del pecho, en lo más ancho. */
  readonly grueso: number;
  /** Radio de la cabeza. */
  readonly cabeza: number;
  readonly pico: { readonly largo: number; readonly grueso: number };
  readonly cola: {
    readonly largo: number;
    readonly ancho: number;
    /** `raquetas` son dos plumas largas y peladas que terminan en una paleta. */
    readonly forma: 'recta' | 'horqueta' | 'raquetas';
  };
  readonly ala: {
    /** De adelante a atrás, junto al cuerpo. */
    readonly ancho: number;
    /** De 0, redonda, a 1, en punta y hacia atrás. */
    readonly afilada: number;
  };
  /** Metros de las patas. */
  readonly patas: number;
  readonly colores: {
    readonly lomo: number;
    readonly pecho: number;
    /** Si falta, como el pecho. */
    readonly vientre?: number;
    readonly alas: number;
    /** De la mitad del ala hacia afuera. Si falta, igual a lo demás. */
    readonly puntaDeAlas?: number;
    readonly cola: number;
    /** Solo con raquetas: el de las paletas. */
    readonly raquetas?: number;
    readonly pico: number;
    readonly patas: number;
    /** La cabeza por franjas, de abajo hacia arriba. La que falta va como el lomo. */
    readonly garganta?: number;
    readonly antifaz?: number;
    readonly ceja?: number;
    readonly gorro?: number;
  };
}

/** Cómo mueve las alas. */
export interface Aleteo {
  /** Golpes de ala por segundo. */
  readonly ritmo: number;
  /** En radianes, lo que suben y bajan. */
  readonly fuerza: number;
  /** Cada cuántos segundos empieza una tanda de golpes. */
  readonly tanda: number;
  /** Qué parte de la tanda aletea, de 0 a 1. El resto planea. */
  readonly parte: number;
  /** En radianes: cómo lleva las alas al planear. */
  readonly planeo: number;
}

/** Una bandada que pasa por el cielo, da unas vueltas y se va. */
export interface CruzaElCielo {
  readonly clase: 'cruza';
  /** Cuántas van en cada pasada, contando las dos puntas. */
  readonly cantidad: Rango;
  /** Metros sobre el andén del centro del mapa. Debe pasar por encima de techos y árboles. */
  readonly altura: Rango;
  /** Segundos sin ninguna entre una pasada y otra. */
  readonly cada: Rango;
  /** Hacia dónde van, en grados: 0 es el norte y 90 el oriente. */
  readonly rumbo: number;
  /** Grados que se pueden desviar a cada lado. */
  readonly desvio: number;
  /** Sobre dónde pasan: cada vez, sobre el más cercano a quien juega. */
  readonly sitios: readonly Coordenada[];
  /** Metros en línea recta antes y después de las vueltas. */
  readonly llegada: number;
  /** Vueltas enteras que dan, y los metros de su radio. */
  readonly vueltas: Rango;
  readonly radio: Rango;
  /** Metros en que se riegan: a lo largo, a lo ancho y a lo alto. */
  readonly separacion: readonly [largo: number, ancho: number, alto: number];
  /** Metros que se salen de su camino, como quien caza insectos. */
  readonly quiebro: number;
}

/** Donde se para un ave. */
export interface Posadero {
  readonly en: Coordenada;
  /** Metros desde el piso, sin contar los puentes. */
  readonly altura: number;
  /** Hacia dónde mira y por dónde sale, en grados: 0 es el norte y 90 el oriente. */
  readonly giro: number;
}

export interface Parada {
  /** Un puesto por ave. */
  readonly puestos: readonly Posadero[];
  /** Entre las hojas o detrás de un techo: ahí no se ve, y ahí duerme. */
  readonly escondida?: boolean;
}

/** Va de una parada a la otra, en orden, y vuelve a empezar. */
export interface SePosa {
  readonly clase: 'posa';
  /** La primera debe ser escondida. */
  readonly paradas: readonly Parada[];
  /** Segundos que se queda en cada parada, si nadie se acerca. */
  readonly cada: Rango;
  /** Segundos que pasa escondida antes de volver a salir. */
  readonly escondida: Rango;
  /** Metros a los que se va cuando alguien se acerca, medidos en el piso. */
  readonly susto: number;
  /** Grados que levanta el cuerpo al posarse. */
  readonly erguida: number;
  /** Cómo mueve la cola cuando está posada: de lado a lado, como un péndulo, o de arriba abajo. */
  readonly colea?: {
    readonly hacia: 'lados' | 'arriba';
    readonly grados: number;
    /** Lo que tarda en ir y volver. */
    readonly segundos: number;
  };
}

/** La receta de un ave: cómo es, cómo vuela, a qué horas sale y qué hace. */
export interface Ave {
  readonly id: string;
  readonly cuerpo: CuerpoDeAve;
  /** Cuántas veces su tamaño real. De lejos, de su tamaño algunas serían dos puntos en la pantalla. */
  readonly aumento: number;
  /** Metros por segundo. */
  readonly velocidad: number;
  readonly aleteo: Aleteo;
  /** Fuera de estas horas no salen. */
  readonly horario: HorasDeAves;
  readonly rutina: CruzaElCielo | SePosa;
}

/** Animales que viven en la ciudad. Nadie los puede tocar: las palomas vuelan y el perro espera. */
export type GrupoDeAnimales =
  | {
      readonly especie: 'palomas';
      readonly id: string;
      readonly cantidad: number;
      readonly enCelular: number;
      /** sRGB. Cada una toma uno; repetir un color lo hace más común. */
      readonly colores: readonly number[];
      /** Dónde picotean: un círculo de piso libre. Si falta, no bajan de la cornisa. */
      readonly sitio?: { readonly en: Coordenada; readonly radio: number };
      /** El borde donde se posan, y a donde vuelan si se espantan. */
      readonly cornisa?: {
        readonly desde: Coordenada;
        readonly hasta: Coordenada;
        /** Metros desde el andén. */
        readonly altura: number;
        /** Hacia dónde queda la calle, en grados: 0 es el norte y 90 el oriente. */
        readonly giro: number;
      };
      /** Fuera de estas horas duermen en la cornisa. Si falta, comen a toda hora. */
      readonly horario?: HorasDeAves;
    }
  | {
      readonly especie: 'perro';
      readonly id: string;
      /** Un color sRGB para uno mediano y de pelo corto, o todas sus señas. */
      readonly pelaje: number | Pelaje;
      /** Camina y duerme dentro de este círculo de piso libre. */
      readonly en: Coordenada;
      readonly radio: number;
      /** Se la pasa echado y solo de vez en cuando da una vuelta corta. */
      readonly tranquilo?: boolean;
      /** Hacia dónde queda mirando al echarse, en grados: 0 es el norte y crece hacia el oriente. */
      readonly giro?: number;
      /** Fuera de estas horas está adentro y no se ve. Si falta, vive en la calle. */
      readonly horario?: HorasDeAves;
    };

/** Cómo es un perro. Los colores son sRGB. */
export interface Pelaje {
  /** 1 es uno mediano, de medio metro de alto. */
  readonly talla: number;
  /** De 0, corto, a 1, abundante. Pasado de la mitad lleva melena, antifaz y las orejas paradas. */
  readonly pelo: number;
  readonly cola: 'baja' | 'enroscada';
  /** Las de uno de pelo corto. Si falta, medio caídas. */
  readonly orejas?: 'colgadas';
  readonly colores: {
    readonly lomo: number;
    readonly flanco: number;
    readonly vientre: number;
    readonly patas: number;
    readonly pies: number;
    readonly gorro: number;
    readonly cara: number;
    readonly hocico: number;
    readonly orejas: number;
  };
  readonly arnes?: { readonly color: number; readonly detalle: number };
}

/** Un perro que anda con quien juega. */
export interface Companero {
  readonly id: string;
  readonly pelaje: Pelaje;
}
