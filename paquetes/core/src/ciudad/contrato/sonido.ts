import type { Coordenada, Rango } from './medidas.ts';

/**
 * Lo que se oye. Todo se fabrica por código, sin grabaciones: aquí solo va qué suena, dónde y a qué hora. El viento
 * en las hojas, el rumor de la calle, los pasos y los animales salen solos de lo demás de la ciudad.
 */
export interface Sonidos {
  readonly fondos?: readonly FondoSonoro[];
  /** Cantan alrededor de los árboles. Si falta, no hay. */
  readonly grillos?: Fuerzas;
  readonly campanas?: readonly Campana[];
  /** Por clave en `Ciudad.vehiculos`. Al que le falte, no suena. */
  readonly motores?: Readonly<Record<string, Motor>>;
  /** Por id en `Ciudad.aves`. */
  readonly cantos?: Readonly<Record<string, Canto>>;
  /** Por id en `Gente.bailes`. El pulso y el horario son los del baile. */
  readonly ritmos?: Readonly<Record<string, Compases>>;
}

/** En orden de hora, de 0, callado, a 1. Entre una y otra se pasa poco a poco, también a medianoche. */
export type Fuerzas = readonly [FuerzaALaHora, ...FuerzaALaHora[]];

export interface FuerzaALaHora {
  readonly hora: number;
  readonly fuerza: number;
}

/** Algo que suena parejo desde un sitio, o a lo largo de una línea. */
export interface FondoSonoro {
  readonly id: string;
  readonly suena: 'murmullo' | 'agua';
  /** Un punto, o el camino de un río. */
  readonly trazado: readonly Coordenada[];
  /** Metros hasta donde se oye completo, y desde donde ya no se oye. */
  readonly cerca: number;
  readonly alcance: number;
  /** A cuáles de `Ciudad.afluencia` se les oye: con poca gente se conversa menos. Si falta, siempre suena completo. */
  readonly segun?: 'gente' | 'andenes';
}

export type Motor = 'moto' | 'automatica' | 'carro' | 'diesel';

/** Suena cuando el reloj de la ciudad pasa por sus horas. */
export interface Campana {
  readonly id: string;
  readonly en: Coordenada;
  /** En Hz: el tono que se le oye. */
  readonly tono: number;
  readonly alcance: number;
  /** Metros a los que las palomas levantan vuelo al oírla. Si falta, no se espantan. */
  readonly espanta?: number;
  readonly toques: readonly {
    /** De 0 a 23. */
    readonly horas: readonly number[];
    /** Cuántas veces suena, y los segundos entre una y otra. */
    readonly golpes: number;
    readonly cada: number;
  }[];
}

/** Lo que canta un ave, y cada cuántos segundos. Solo canta en el horario de `Ciudad.aves`. */
export interface Canto {
  readonly notas: readonly NotaDeAve[];
  readonly cada: Rango;
}

export interface NotaDeAve {
  /** Segundos de silencio antes. */
  readonly espera?: number;
  readonly dura: number;
  /** En Hz: dónde empieza, y a dónde llega en la mitad y al final. */
  readonly tonos: readonly [comienza: number, mitad: number, termina: number];
  /** De 0, un silbido limpio, a 1, ronco. */
  readonly ronca?: number;
  /** Veces por segundo que tiembla. */
  readonly trino?: number;
}

/**
 * Un ritmo propio, de cualquier número de compases de cuatro golpes. Cada compás son 16 casillas: `x` suena y `.`
 * calla. En la melodía y el bajo, cada casilla con nota lleva su número MIDI.
 */
export interface Compases {
  readonly bombo: readonly string[];
  readonly palmas: readonly string[];
  readonly semillas: readonly string[];
  readonly bajo: readonly NotaPuesta[];
  readonly marimba: readonly NotaPuesta[];
}

/** La casilla, contando desde 0 en el primer compás, y la nota MIDI. */
export type NotaPuesta = readonly [casilla: number, nota: number];
