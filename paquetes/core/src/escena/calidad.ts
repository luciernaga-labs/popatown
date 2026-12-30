import type { Cuadro } from './bucle.ts';

export interface Calidad {
  /** Lado del mapa de sombra, en puntos. */
  readonly ladoSombra: number;
  /** Veces que se calcula la sombra en un día. Debe ser par. */
  readonly paradasDelSol: number;
  /** Máximo de puntos dibujados por cada punto de la página. */
  readonly densidad: number;
  /** Cuadros por segundo cuando la cámara está quieta y solo se mueve la gente. */
  readonly cuadros: number;
  /** Cuadros por segundo al andar. */
  readonly cuadrosAlAndar: number;
  /** Tope al mover la mirada. */
  readonly cuadrosAlMirar: number;
  /** Cuando no hay nadie a la vista, pero sí humo, u hojas o banderas al viento. */
  readonly cuadrosAlViento: number;
  /** Cuando no hay nadie a la vista y solo pasan las nubes y las sombras. */
  readonly cuadrosDelCielo: number;
}

/** Bastan para que nada se vea a saltos. Con menos de 12, `repartirTiempo` perdería pasos. */
const CUADROS_DEL_CIELO = 15;
/**
 * A 15, las hojas más cercanas irían a saltos. En una pantalla de 60 salen 30. Va por debajo de `LENTO`
 * a propósito: con 30, la espera entre cuadros parecería lentitud y bajaría la nitidez estando quieto.
 */
const CUADROS_AL_VIENTO = 27;

/** Un aparato que se maneja con el dedo se trata como celular: menos memoria y menos calor. */
export const elegirCalidad = (tactil: boolean): Calidad =>
  tactil
    ? {
        ladoSombra: 1024,
        paradasDelSol: 360,
        densidad: 1.5,
        cuadros: 30,
        cuadrosAlAndar: 60,
        cuadrosAlMirar: 60,
        cuadrosAlViento: CUADROS_AL_VIENTO,
        cuadrosDelCielo: CUADROS_DEL_CIELO,
      }
    : {
        ladoSombra: 2048,
        paradasDelSol: 720,
        densidad: 2,
        cuadros: 60,
        cuadrosAlAndar: 60,
        cuadrosAlMirar: Number.POSITIVE_INFINITY,
        cuadrosAlViento: CUADROS_AL_VIENTO,
        cuadrosDelCielo: CUADROS_DEL_CIELO,
      };

/** Cuadros por segundo. */
const LENTO = 28;
/**
 * Con tope, cumplirlo es lo más rápido que se puede ir: no se ve cuánto tiempo sobra. Entonces se
 * prueba a subir, y si no aguanta se espera el doble antes de volver a probar.
 */
const rapidoPara = (objetivo: number) => Math.max(objetivo * 0.8, LENTO * 1.01);
/** Segundos. */
const ANTES_DE_BAJAR = 1.5;
const ANTES_DE_SUBIR = 4;
/** Un solo cuadro muy largo, como al volver a la pestaña, no debe pesar más que esto. */
const CUADRO_MAXIMO = 0.25;
/** Rehacer una sombra alarga un cuadro cada tanto: suelto no debe contar como lentitud. */
const VECES_EL_PROMEDIO = 1.5;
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
 * Baja la resolución si la imagen va a saltos y la sube cuando sobra tiempo. Si una subida no
 * aguanta, espera el doble antes de volver a probar, para no ir y venir.
 */
export function ajustarResolucion(
  antes: Resolucion,
  duracion: number,
  escalaMinima: number,
  /** Cuadros por segundo que se buscaban. */
  objetivo: number,
): Resolucion {
  const promedio = antes.promedio ?? Math.min(duracion, CUADRO_MAXIMO);
  const segundos = Math.min(duracion, CUADRO_MAXIMO, promedio * VECES_EL_PROMEDIO);
  const rapido = promedio < 1 / rapidoPara(objetivo) ? antes.rapido + segundos : 0;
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

/** Mira cada cuadro y avisa la densidad cuando cambia. */
export function crearDensidad(maxima: number, alCambiar: (densidad: number) => void) {
  let resolucion = RESOLUCION_INICIAL;
  const tope = () => Math.min(devicePixelRatio, maxima);
  return {
    actual: () => tope() * resolucion.escala,
    medir({ pasaron, objetivo }: Cuadro): void {
      // Quien pinta despacio a propósito no va lento.
      if (pasaron === undefined || objetivo < LENTO) return;
      const { escala } = resolucion;
      const minima = Math.min(1 / tope(), 1);
      resolucion = ajustarResolucion(resolucion, pasaron, minima, objetivo);
      if (resolucion.escala !== escala) alCambiar(tope() * resolucion.escala);
    },
  };
}
