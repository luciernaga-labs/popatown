import type { Coordenada, Entre } from './medidas.ts';

export type Superficie = 'calzada' | 'anden' | 'piedra' | 'pasto' | 'tierra';

/**
 * Una zona del piso con borde propio: un parque, una plaza, un prado. Las calles no pasan por ella,
 * salvo que sea de andén.
 */
export interface Suelo {
  readonly id: string;
  /** El agua necesita una `cota` pareja, y es la única que puede ir por debajo del terreno: sus orillas bajan hasta ella y no se puede entrar. */
  readonly superficie: Superficie | 'agua';
  readonly contorno: readonly Coordenada[];
  readonly huecos?: readonly (readonly Coordenada[])[];
  /** Altura en metros respecto al andén, que va a ras del terreno. Negativa para una calle hundida, positiva para una grada. */
  readonly nivel?: number;
  /**
   * En lugar de `nivel`, para lo que no sigue al terreno, como una grada en una calle inclinada: metros
   * sobre el origen, o una rampa. Sus costados bajan hasta el terreno. Si una casa cabe entera en una
   * zona de altura fija, se para en ella. No va por debajo del terreno: ahí no lleva muro ni choque.
   */
  readonly cota?: number | Rampa;
  /** sRGB. Si falta, usa el de su superficie. Los costados de una zona elevada son del mismo color. */
  readonly color?: number;
  /** Si falta, queda liso. */
  readonly dibujo?: DibujoPuesto;
}

/**
 * Un piso en el aire. Por encima se camina y por debajo sigue la ciudad. Aquí solo va lo que se pisa: sus
 * arcos, muros y barandas son un modelo o unos `Ciudad.revestimientos`.
 */
export interface Puente {
  readonly id: string;
  /** La mitad de su piso, de una punta a la otra. Se entra por las dos puntas, que quedan a ras de lo que hay afuera. */
  readonly eje: readonly PuntaDeRampa[];
  /** Metros entre las dos barandas. */
  readonly ancho: number;
  /** Lo que ocupan sus pilas y estribos en el suelo. Quien va por debajo no los atraviesa. */
  readonly apoyos?: readonly (readonly Coordenada[])[];
  /** sRGB. */
  readonly color: number;
  /** Clave en `Ciudad.dibujos`. Va a lo largo del puente. Si falta, queda liso. */
  readonly dibujo?: string;
}

/**
 * Una cara con dibujo que no se pisa ni detiene a nadie: el muro de un puente, la bóveda de un arco. Se pinta con
 * el piso, así que no suma llamadas de dibujo.
 */
export interface Revestimiento {
  readonly id: string;
  /**
   * Cada fila se une con la siguiente, y todas llevan las mismas puntas. Se ve por un solo lado: desde él, la fila
   * corre de izquierda a derecha y la siguiente queda encima.
   */
  readonly filas: readonly (readonly PuntaDeRevestimiento[])[];
  /** sRGB. */
  readonly color: number;
  /** Clave en `Ciudad.dibujos`. */
  readonly dibujo: string;
}

export interface PuntaDeRevestimiento extends PuntaDeRampa {
  /** Metros en el dibujo, a lo largo de sus piezas y a lo ancho. */
  readonly enDibujo: readonly [largo: number, ancho: number];
}

/** Un plano que sube parejo de una punta a la otra y sigue igual de inclinado más allá. No cambia a lo ancho. */
export interface Rampa {
  readonly desde: PuntaDeRampa;
  readonly hasta: PuntaDeRampa;
}

export interface PuntaDeRampa {
  readonly en: Coordenada;
  /** Metros sobre el origen. */
  readonly altura: number;
}

/** Un dibujo puesto en su sitio. */
export interface DibujoPuesto {
  /** Clave en `Ciudad.dibujos`. */
  readonly cual: string;
  /**
   * El eje del camino: el dibujo empieza en el primer punto, va centrado y dobla en cada quiebre. Para
   * dar la vuelta, termina donde empezó. Si falta, corre hacia el oriente.
   */
  readonly eje?: readonly Coordenada[];
  /** En una zona con `cota`, sigue también por los costados, con las piezas paradas: un muro de piedra, un sardinel. */
  readonly costados?: boolean;
}

/**
 * Lo que se ve en un piso de cerca. Medidas en metros. El color es el del suelo; un dibujo solo lo
 * aclara, lo oscurece o le mezcla el suyo.
 */
export type Dibujo =
  | {
      /** Losas trabadas en hiladas a lo largo. */
      readonly tipo: 'losas';
      /** Ancho de cada hilada, en orden. Después se repiten. */
      readonly hiladas: readonly number[];
      /** En promedio. */
      readonly largo: number;
      readonly junta: number;
      /** De 0 a 1. Cuánto cambia el tono entre una losa y otra. */
      readonly variacion: number;
      /** El tono de la junta frente al de la losa, que es 1. Con más de 1 es mortero claro. 0,5 si no se dice. */
      readonly tonoDeJunta?: number;
      /** De 0 a 1. Qué parte está rajada, y a veces con una esquina perdida. Si falta, todas van enteras. */
      readonly rotas?: number;
    }
  | {
      /** Losetas en relieve entre cintas de otro color. Ocupa su ancho una sola vez. */
      readonly tipo: 'losetas';
      readonly motivo: 'abanico' | 'circulos';
      readonly lado: number;
      /** De un lado al otro: cinta, losetas, cinta, losetas y así. Empieza y termina en cinta. */
      readonly franjas: readonly number[];
      /** La cinta que atraviesa el camino cada tantos metros. */
      readonly cruzada: { readonly cada: number; readonly ancho: number };
      /** sRGB. */
      readonly cinta: number;
    }
  | {
      /** Baldosas cuadradas de andén, iguales, que se repiten hacia todos los lados. */
      readonly tipo: 'baldosas';
      /** Surcos en ondas o derechos, a lo largo del eje, los botones que guían a quien no ve, o sin relieve. */
      readonly motivo: 'ondas' | 'surcos' | 'botones' | 'lisas';
      readonly lado: number;
      readonly junta: number;
      /** De 0 a 1. Qué parte va cortada en dos. Si falta, todas van enteras. */
      readonly partidas?: number;
    }
  | {
      readonly tipo: 'ladrillos';
      readonly ancho: number;
      readonly largo: number;
      readonly junta: number;
      /** Hechos a mano y gastados: cada uno de su tono y de su tamaño, y unos cuantos de otro color. */
      readonly viejos?: {
        /** De 0 a 1. Cuánto cambia el tono entre uno y otro. */
        readonly variacion: number;
        /** sRGB. */
        readonly otro: number;
      };
    }
  | {
      /** Cantos de río puestos a mano, pegados con mortero. */
      readonly tipo: 'empedrado';
      /** De cada piedra, en promedio, a lo largo del eje. */
      readonly largo: number;
      /** De cada piedra, en promedio, a lo ancho. */
      readonly ancho: number;
      readonly junta: number;
      /** sRGB. El de la junta: las piedras llevan el color del suelo. */
      readonly mortero: number;
      /** De 0 a 1. Cuánto cambia el tono entre una piedra y otra. */
      readonly variacion: number;
      /** Piedra partida, de puntas vivas y cara plana, como la de un muro. Si falta, es canto rodado. */
      readonly partida?: boolean;
    }
  | {
      readonly tipo: 'cesped';
      /** sRGB. La tierra de las calvas. */
      readonly tierra: number;
      /** De 0 a 1. Qué parte del césped está pelada. */
      readonly calvas: number;
    }
  | {
      /** Pintura sobre la calzada: rayas a lo largo, seguidas o a trazos. Ocupa su ancho una sola vez. */
      readonly tipo: 'rayas';
      readonly ancho: number;
      /** Cada cuántos metros se repite. */
      readonly cada: number;
      /** Desde y hasta dónde van a lo ancho, y cuántos metros van pintados de cada repetición. */
      readonly rayas: readonly {
        readonly entre: Entre;
        readonly pinta: number;
      }[];
      /** sRGB. */
      readonly pintura: number;
      /** De 0 a 1. Cuánta se ha borrado. */
      readonly gasto: number;
    }
  | {
      /** Va en el costado de una zona elevada: una tapa que sobresale sobre la base. */
      readonly tipo: 'moldura';
      readonly alto: number;
      readonly tapa: number;
      /** sRGB. El del costado: encima queda el color del suelo. */
      readonly color: number;
    };

/** Las alturas del suelo en una cuadrícula alineada con el norte. */
export interface Terreno {
  /** La esquina noroccidental. */
  readonly esquina: Coordenada;
  /** Metros entre un punto y el siguiente. */
  readonly paso: number;
  /**
   * Metros sobre el origen. Filas de norte a sur, cada una de occidente a oriente. El borde va en cero,
   * porque por fuera todo es plano.
   */
  readonly alturas: readonly (readonly number[])[];
}

/**
 * El piso de una ciudad ya repartido, para no repartirlo en cada visita. Lo arma `recortarPiso`: no se escribe a mano.
 * Guarda solo las formas, y las que ya están en la ciudad solo las nombra: el color, la altura y el dibujo de cada zona
 * siguen saliendo de ella.
 */
export interface PisoRecortado {
  /** De dónde sale cada parte y cuántos anillos tiene. Un número es el puesto de la zona en `Ciudad.suelos`. */
  readonly partes: readonly (readonly [de: OrigenDeParte, anillos: number])[];
  /**
   * De cada anillo, cuántas puntas tiene y cuál es cada una: lo que se corre en la lista de puntos desde la anterior,
   * o cero si es la que sigue sin usar. Las partes vecinas comparten puntas. Lo escribe `escribirCifras`.
   */
  readonly anillos: string;
  /**
   * Cada punta nueva puede estar donde hay otra conocida: una de la ciudad, o la orilla de una calle. Dice cuánto se corre
   * en esa lista desde la última que se usó, o cero si no se parece a ninguna y va en `puntos`.
   */
  readonly nuevas: string;
  /** De dos en dos: los milímetros que les faltan a las conocidas para ser la punta exacta. */
  readonly ajustes: string;
  /** De dos en dos: milímetros al oriente y al sur desde la punta de antes. Lo escribe `escribirPartidas`. */
  readonly puntos: readonly [gruesas: string, finas: string];
}

export type OrigenDeParte = number | 'baldios' | Superficie | 'bordillo' | 'base';
