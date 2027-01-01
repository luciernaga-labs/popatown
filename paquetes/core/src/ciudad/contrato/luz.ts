import type { Coordenada } from './medidas.ts';

/** Cómo se ve la ciudad a una hora. Los colores son sRGB. */
export interface Ambiente {
  /** De 0 a 24. La posición del sol se calcula con ella. */
  readonly hora: number;
  readonly sol: { readonly color: number; readonly intensidad: number };
  /** Luz que llega de todas partes: del cielo y rebotada del piso. */
  readonly relleno: { readonly cielo: number; readonly piso: number; readonly intensidad: number };
  /** Luz suave y sin sombra: la que devuelven las fachadas al sol o, de noche, la de la luna. */
  readonly rebote?: {
    readonly color: number;
    readonly intensidad: number;
    /** De qué lado llega: x al oriente, y arriba, z al sur. */
    readonly desde: readonly [x: number, y: number, z: number];
  };
  /** El horizonte es una franja baja; lo que hay detrás de los edificios es casi siempre `medio`. */
  readonly cielo: { readonly alto: number; readonly medio: number; readonly horizonte: number };
  readonly nubes: {
    /** Donde son delgadas. */
    readonly borde: number;
    /** Donde son gruesas y pasa menos luz. */
    readonly centro: number;
    /** Más o menos qué parte del cielo tapan, de 0 a 1. */
    readonly cantidad: number;
  };
  readonly niebla: { readonly color: number; readonly densidad: number };
  readonly exposicion: number;
}

/** Desde esa hora, cada hora de la ciudad dura estos segundos reales. */
export interface Ritmo {
  readonly desde: number;
  readonly segundosPorHora: number;
}

export interface Luz {
  /** Diferencia con la hora universal, en horas. */
  readonly utc: number;
  /** De 1 a 366. */
  readonly diaDelAno: number;
  /** Hora a la que se entra. */
  readonly entrada: number;
  /** Qué tan rápido pasa el día, en orden. El último sigue hasta el primero del otro día. */
  readonly ritmo: readonly [Ritmo, ...Ritmo[]];
  readonly nubes: {
    /** Vueltas que dan en un día, al oriente y al sur. Enteras, para que a medianoche no salten. */
    readonly vueltas: readonly [oriente: number, sur: number];
    /** De dónde salen a medianoche, en partes de vuelta. Escoge qué nubes se ven a cada hora. */
    readonly inicio: readonly [oriente: number, sur: number];
  };
  /** En orden de hora. Entre uno y otro se pasa poco a poco, también a medianoche. */
  readonly ambientes: readonly [Ambiente, ...Ambiente[]];
  /** Las luces eléctricas. Si falta, de noche no prende ninguna. */
  readonly alumbrado?: Alumbrado;
}

export interface Alumbrado {
  /** Máximo cuatro. */
  readonly grupos: Readonly<Record<string, GrupoDeFocos>>;
  /** Los que no son de un modelo ni de una fachada: reflectores, la luz de un portal. */
  readonly focos?: readonly FocoSuelto[];
  readonly ventanas?: {
    /** sRGB. */
    readonly color: number;
    /** Qué parte de las ventanas prende, de 0 a 1. */
    readonly parte: number;
    readonly horario: Horario;
    /** Los edificios donde hay alguien de noche. Solo cuentan las ventanas puestas como detalle. */
    readonly edificios: readonly string[];
  };
}

/** Las horas van de 0 a 24 y la noche puede cruzar las 24. */
export interface Horario {
  /** Cuando prende el primero. */
  readonly prende: number;
  /** Cuando se apaga el primero. */
  readonly apaga: number;
  /** Horas desde el primero hasta el último: no todos van al tiempo. */
  readonly demora: number;
}

/** Focos del mismo color, que alumbran a las mismas alturas. */
export interface GrupoDeFocos {
  /** sRGB. */
  readonly color: number;
  readonly intensidad: number;
  readonly horario: Horario;
  /** Metros desde el piso: donde nace la luz, donde ya es plena, donde empieza a bajar y donde se acaba. */
  readonly alturas: readonly [desde: number, lleno: number, baja: number, hasta: number];
}

export interface Foco {
  /** Clave en `Alumbrado.grupos`. */
  readonly grupo: string;
  /** Metros hasta donde llega en el piso. */
  readonly radio: number;
  /** Si falta, es 1. Con 0 se ve la lámpara, pero no alumbra: para una muy alta. */
  readonly fuerza?: number;
  /** La bombilla o el globo, si se ve. La altura va desde el pie de lo que la lleva. */
  readonly lampara?: { readonly altura: number; readonly radio: number };
}

export interface FocoDeModelo extends Foco {
  /** Metros desde el pie, si no está sobre él: al final de un brazo. */
  readonly en?: readonly [x: number, z: number];
}

export interface FocoSuelto extends Foco {
  readonly id: string;
  readonly en: Coordenada;
}
