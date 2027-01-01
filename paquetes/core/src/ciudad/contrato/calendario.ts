/** Un día del calendario: cuántos van desde el 1 de enero de 1970. */
export type Fecha = number;

/** Un día en que casi todo descansa. */
export type Festivo =
  | {
      /** De 1 a 12. */
      readonly mes: number;
      readonly dia: number;
      /** Si no cae lunes, se corre al que sigue. */
      readonly alLunes?: boolean;
      /** El primer año en que lo hay. */
      readonly desde?: number;
    }
  /** Días después del domingo de Pascua, o antes si es negativo. */
  | { readonly trasPascua: number };

export type Dia = 'lunes' | 'martes' | 'miercoles' | 'jueves' | 'viernes' | 'sabado' | 'domingo';

/** Qué parte de lo que dicen `Gente` y `Trafico` hay desde una hora, de 0 a 1. */
export interface Franja {
  /** De 0 a 24. Dura hasta la que sigue. */
  readonly desde: number;
  /** En parques, bancas y puestos. */
  readonly gente: number;
  /** En `Gente.andenes` y en las cebras. */
  readonly andenes: number;
  /** Los que andan. */
  readonly vehiculos: number;
  readonly parqueados: number;
}

/** Qué tan seguido sale cada personaje, en vez de su `Personaje.peso`. Los que no están se quedan con el suyo. */
export type Pesos = Readonly<Record<string, number>>;

/** Quiénes salen desde una hora. */
export interface Mezcla {
  /** De 0 a 24. Dura hasta la que sigue. */
  readonly desde: number;
  /** Un niño solo sale con alguien más grande. */
  readonly pesos: Pesos;
  /** Lo que es distinto en las bancas y entre quienes están quietos. */
  readonly sentados?: Pesos;
}

/**
 * Cuánta gente y cuántos vehículos hay según el día y la hora. Quien llega o se va lo hace donde no lo ven, así
 * que en la calle el cambio toma un poco más.
 */
export interface Afluencia {
  /** Horas que toma pasar de una franja a la otra, la mitad antes y la mitad después. Ninguna dura menos. */
  readonly cambio: number;
  /** En orden de hora. La primera empieza a las 0. Un festivo es como un domingo. */
  readonly dias: Readonly<Record<Dia, readonly [Franja, ...Franja[]]>>;
  /**
   * Quiénes son, en orden de hora y desde las 0. No cambia cuántos hay ni dónde van. Cada cierto rato llega otra
   * persona a cada lugar que nadie ve. Si falta, siempre son los mismos.
   */
  readonly mezcla?: Readonly<Record<Dia, readonly [Mezcla, ...Mezcla[]]>>;
}
