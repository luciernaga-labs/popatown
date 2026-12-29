export interface Calidad {
  /** Lado del mapa de sombra, en puntos. */
  readonly ladoSombra: number;
  /** Máximo de puntos dibujados por cada punto de la página. */
  readonly densidad: number;
}

/** Un aparato que se maneja con el dedo se trata como celular: menos memoria y menos calor. */
export const elegirCalidad = (tactil: boolean): Calidad =>
  tactil ? { ladoSombra: 1024, densidad: 1.5 } : { ladoSombra: 2048, densidad: 2 };

/** Cuadros por segundo. */
const LENTO = 28;
const RAPIDO = 50;
/** Segundos. */
const ANTES_DE_BAJAR = 1.5;
const ANTES_DE_SUBIR = 4;
/** Un solo cuadro muy largo, como al volver a la pestaña, no debe pesar más que esto. */
const CUADRO_MAXIMO = 0.25;
const PASO = 0.85;
/** Cuánto pesa cada cuadro en el promedio. */
const PESO = 0.1;

/** Qué parte de la densidad se dibuja y lo que hace falta recordar para cambiarla. */
export interface Resolucion {
  /** De 0 a 1. */
  readonly escala: number;
  /** Segundos por cuadro, en promedio. Falta después de cada cambio. */
  readonly promedio?: number;
  readonly lento: number;
  readonly rapido: number;
  /** Segundos que debe ir rápido antes de subir. */
  readonly espera: number;
  /** El último cambio fue una subida que todavía no demuestra que aguanta. */
  readonly subio: boolean;
}

export const RESOLUCION_INICIAL: Resolucion = {
  escala: 1,
  lento: 0,
  rapido: 0,
  espera: ANTES_DE_SUBIR,
  subio: false,
};

/**
 * Baja la resolución si la cámara va a saltos y la sube cuando sobra tiempo. Si una subida no
 * aguanta, espera el doble antes de volver a probar, para no ir y venir.
 */
export function ajustarResolucion(
  antes: Resolucion,
  duracion: number,
  escalaMinima: number,
): Resolucion {
  const segundos = Math.min(duracion, CUADRO_MAXIMO);
  const promedio = antes.promedio ?? segundos;
  const rapido = promedio < 1 / RAPIDO ? antes.rapido + segundos : 0;
  const aguanto = antes.subio && rapido >= ANTES_DE_SUBIR;
  const ahora: Resolucion = {
    ...antes,
    promedio: promedio + (segundos - promedio) * PESO,
    lento: promedio > 1 / LENTO ? antes.lento + segundos : 0,
    rapido,
    espera: aguanto ? ANTES_DE_SUBIR : antes.espera,
    subio: antes.subio && !aguanto,
  };
  if (ahora.lento >= ANTES_DE_BAJAR && ahora.escala > escalaMinima) {
    return {
      ...RESOLUCION_INICIAL,
      escala: Math.max(ahora.escala * PASO, escalaMinima),
      espera: ahora.subio ? ahora.espera * 2 : ahora.espera,
    };
  }
  if (ahora.rapido >= ahora.espera && ahora.escala < 1) {
    return {
      ...RESOLUCION_INICIAL,
      escala: Math.min(ahora.escala / PASO, 1),
      espera: ahora.espera,
      subio: true,
    };
  }
  return ahora;
}

/** Mide los cuadros seguidos y avisa la densidad cuando cambia. */
export function crearDensidad(maxima: number, alCambiar: (densidad: number) => void) {
  let resolucion = RESOLUCION_INICIAL;
  let anterior: number | undefined;
  const tope = () => Math.min(devicePixelRatio, maxima);
  return {
    actual: () => tope() * resolucion.escala,
    /** `sigue` dice si ya se pidió otro cuadro: las pausas con la cámara quieta no son lentitud. */
    medir(instante: number, sigue: boolean): void {
      if (anterior !== undefined) {
        const { escala } = resolucion;
        const minima = Math.min(1 / tope(), 1);
        resolucion = ajustarResolucion(resolucion, (instante - anterior) / 1000, minima);
        if (resolucion.escala !== escala) alCambiar(tope() * resolucion.escala);
      }
      anterior = sigue ? instante : undefined;
    },
  };
}
