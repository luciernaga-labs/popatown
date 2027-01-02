/** Lo que se le nota a la cámara de una moto al andar. */
export interface Curva {
  /** Radianes que le faltan para quedar detrás: llega después que la moto. */
  readonly atraso: number;
  /** Radianes que se ladea el horizonte, positivos en una curva a la derecha. */
  readonly ladeo: number;
  /** De 0 a 1: qué tanto se aleja y se abre por ir rápido. */
  readonly afan: number;
}

export const SIN_CURVA: Curva = { atraso: 0, ladeo: 0, afan: 0 };

/** Con esto la cámara se va hasta un metro más atrás y abre unos grados. Más, y marea. */
export const AL_CORRER = { metros: 0.9, grados: 4 } as const;
/** Parte de lo que se acuesta la moto que se ladea la cámara: como mucho, unos tres grados y medio. */
const LADEO = 0.14;
/** Metros del piso al pecho de quien maneja. */
const AL_PECHO = 1.2;
/** Radianes. */
const TOPE_DEL_ATRASO = 0.2;
/** Qué tan rápido llega cada cosa, por segundo. */
const ALCANZA = 6;
const SE_LADEA = 3;
const SE_ALEJA = 1.2;
/** Con menos, ya no se nota. */
const NADA = 0.0005;

/**
 * Lo que sigue tras esos segundos. `giro` son los radianes que volteó la moto, `acostada` los que va inclinada y
 * `rapidez` la parte de lo más rápido que anda.
 */
export function sentirCurva(
  { atraso, ladeo, afan }: Curva,
  {
    giro,
    acostada,
    rapidez,
  }: { readonly giro: number; readonly acostada: number; readonly rapidez: number },
  segundos: number,
): Curva {
  const llegar = (desde: number, hasta: number, aprisa: number) => {
    const falta = (hasta - desde) * Math.exp(-aprisa * segundos);
    return Math.abs(falta) < NADA ? hasta : hasta - falta;
  };
  const detras = Math.min(Math.max(atraso + giro, -TOPE_DEL_ATRASO), TOPE_DEL_ATRASO);
  return {
    atraso: llegar(detras, 0, ALCANZA),
    ladeo: llegar(ladeo, acostada * LADEO, SE_LADEA),
    afan: llegar(afan, Math.min(rapidez, 1), SE_ALEJA),
  };
}

/** Metros a la derecha de las llantas a los que va el pecho de quien maneja, por ir acostado. */
export const haciaDondeSeEcha = ({ ladeo }: Curva) => Math.sin(ladeo / LADEO) * AL_PECHO;

export const sigueIgual = (a: Curva, b: Curva) =>
  a.atraso === b.atraso && a.ladeo === b.ladeo && a.afan === b.afan;
