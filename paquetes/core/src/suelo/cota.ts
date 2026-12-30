import type { Suelo } from '../ciudad/contrato.ts';
import type { Proyeccion, Punto } from '../mapa/proyeccion.ts';

type Cota = NonNullable<Suelo['cota']>;

/** La altura fija de una zona en cada punto, en metros sobre el origen. */
export type CotaPuesta = (punto: Punto) => number;

export function ponerCota(cota: Cota, proyeccion: Proyeccion): CotaPuesta {
  if (typeof cota === 'number') return () => cota;
  const [a, b] = [cota.desde, cota.hasta].map(({ en }) => proyeccion.aMetros(en));
  const { altura } = cota.desde;
  if (!a || !b) return () => altura;
  const [dx, dz] = [b.x - a.x, b.z - a.z];
  const sube = (cota.hasta.altura - altura) / (dx * dx + dz * dz);
  return ({ x, z }) => altura + ((x - a.x) * dx + (z - a.z) * dz) * sube;
}
