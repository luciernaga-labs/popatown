import type { Baile } from '../ciudad/contrato.ts';
import type { Proyeccion, Punto } from '../mapa/proyeccion.ts';

/** Metros que alguien se aleja de su lugar al bailar, sin contar el cuerpo. */
export const AL_BAILAR = 0.36;

/** Un punto medido desde otro: a la derecha y adelante de quien mira hacia `rumbo`, en radianes. */
export const correr = (
  desde: Punto,
  rumbo: number,
  [lado, adelante]: readonly [lado: number, adelante: number],
): Punto => ({
  x: desde.x + Math.cos(rumbo) * lado + Math.sin(rumbo) * adelante,
  z: desde.z + Math.sin(rumbo) * lado - Math.cos(rumbo) * adelante,
});

/** El lugar de cada uno en la formación. */
export function formar({ id, en, giro, bailarines }: Baile, proyeccion: Proyeccion) {
  const centro = proyeccion.aMetros(en);
  const rumbo = (giro * Math.PI) / 180;
  return bailarines.map(({ personaje, lugar }, i) => ({
    id: `${id}-${i + 1}`,
    personaje,
    rumbo,
    ...correr(centro, rumbo, lugar),
  }));
}
