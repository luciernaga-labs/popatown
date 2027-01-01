import type { Punto } from '../mapa/proyeccion.ts';

/** Metros que cada lado del vehículo va por encima del terreno. */
export interface Apoyos {
  readonly delante: number;
  readonly detras: number;
  readonly izquierda: number;
  readonly derecha: number;
}

/** Qué tan rápido sube o baja al pasar un escalón, por segundo: un andén toma un quinto de segundo. */
const RAPIDEZ = 15;
/** Metros. Más que esto no es un escalón: apareció en otro sitio. */
const OTRO_SITIO = 1.5;
/** Metros. Con menos ya llegó. */
const LLEGO = 0.001;

export interface Suspension {
  mover(pose: Punto & { readonly rumbo: number }, segundos: number): Apoyos;
  quieta(): boolean;
}

/** Por delante y por detrás mide a esos metros del centro, y a los lados a `alLado`. */
export function crearSuspension(
  sobreElTerreno: (punto: Punto) => number,
  alFrente: number,
  alLado: number,
): Suspension {
  let van: Apoyos | undefined;
  let quieta = false;
  return {
    mover({ x, z, rumbo }, segundos) {
      const [sen, cos] = [Math.sin(rumbo), Math.cos(rumbo)];
      const en = (adelante: number, derecha: number) =>
        sobreElTerreno({
          x: x + sen * adelante + cos * derecha,
          z: z - cos * adelante + sen * derecha,
        });
      const parte = 1 - Math.exp(-RAPIDEZ * segundos);
      quieta = true;
      const seguir = (va: number | undefined, meta: number) => {
        if (va === undefined || Math.abs(meta - va) > OTRO_SITIO) return meta;
        if (Math.abs(meta - va) < LLEGO) return meta;
        quieta = false;
        return va + (meta - va) * parte;
      };
      van = {
        delante: seguir(van?.delante, en(alFrente, 0)),
        detras: seguir(van?.detras, en(-alFrente, 0)),
        izquierda: seguir(van?.izquierda, en(0, -alLado)),
        derecha: seguir(van?.derecha, en(0, alLado)),
      };
      return van;
    },
    quieta: () => quieta,
  };
}

/** A cuánto va el centro. */
export const enElCentro = ({ delante, detras }: Apoyos) => (delante + detras) / 2;
