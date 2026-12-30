/** Metros del piso a los ojos. */
const ALTURA = 1.65;
/** Qué tan rápido alcanza un cambio de altura. Un bordillo toma un cuarto de segundo. */
const RAPIDEZ = 14;
/** El vaivén al caminar: metros que sube y baja, y vueltas en radianes por cada metro andado. */
const VAIVEN = 0.025;
const VUELTAS = 4;
/** Metros. Más cerca que esto ya llegó. */
const LLEGO = 0.0005;

export interface Ojos {
  /** Metros del piso a los ojos. */
  readonly alto: number;
  /** Altura de los ojos tras `segundos`, con ese piso debajo y esos metros andados. */
  mover(piso: number, andado: number, segundos: number): number;
  /** Si ya terminó de subir o bajar. */
  quietos(): boolean;
}

/** Los ojos siguen al piso con suavidad: persiguen a un punto que a su vez persigue al piso. */
export function crearOjos(piso: number, conVaiven: boolean): Ojos {
  let meta = piso + ALTURA;
  let guia = meta;
  let altura = meta;
  let fase = 0;
  return {
    alto: ALTURA,
    mover(debajo, andado, segundos) {
      fase += andado * VUELTAS;
      meta = debajo + ALTURA + (conVaiven && andado > 0 ? VAIVEN * Math.sin(fase) : 0);
      const parte = 1 - Math.exp(-RAPIDEZ * segundos);
      guia += (meta - guia) * parte;
      altura += (guia - altura) * parte;
      return altura;
    },
    quietos: () => Math.abs(meta - guia) < LLEGO && Math.abs(meta - altura) < LLEGO,
  };
}
