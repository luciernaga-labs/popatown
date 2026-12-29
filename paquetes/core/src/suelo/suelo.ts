import type { Estilo } from '../ciudad/contrato.ts';
import type { Malla } from '../malla/malla.ts';
import { ponerMuros, ponerPlano } from '../malla/planos.ts';
import { unir } from '../malla/poligonos.ts';
import type { ParteDeSuelo } from './repartir.ts';

/** Metros por debajo de lo más hondo. */
const BAJO_EL_SUELO = 0.25;

export function ponerSuelo(
  malla: Malla,
  partes: readonly ParteDeSuelo[],
  { colores }: Estilo,
): void {
  const { superficies = {}, bordillo = colores.piedra } = colores;
  const color: Readonly<Record<ParteDeSuelo['superficie'], number>> = {
    calzada: colores.via,
    anden: colores.suelo,
    piedra: colores.piedra,
    pasto: colores.suelo,
    tierra: colores.suelo,
    ...superficies,
    bordillo,
    base: colores.suelo,
  };
  for (const { superficie, anillos, nivel } of partes) {
    ponerPlano(malla, anillos, nivel, color[superficie]);
  }

  const niveles = [...new Set(partes.map(({ nivel }) => nivel))].sort((a, b) => a - b);
  for (const [i, arriba] of niveles.entries()) {
    const abajo = niveles[i - 1];
    if (abajo === undefined) continue;
    const zona = (cumple: (nivel: number) => boolean) =>
      unir(partes.filter(({ nivel }) => cumple(nivel)).flatMap(({ anillos }) => anillos));
    // Se recorre el lado que no incluye la base, para no levantar un muro en el borde del mundo.
    const borde =
      abajo < 0
        ? zona((nivel) => nivel <= abajo).map((anillo) => anillo.toReversed())
        : zona((nivel) => nivel >= arriba);
    for (const anillo of borde) ponerMuros(malla, anillo, [abajo, arriba], bordillo);
  }

  // Donde se tocan dos partes puede quedar una rendija de menos de un píxel; esto evita que se vea el cielo.
  const base = partes.find(({ superficie }) => superficie === 'base');
  const [contorno] = base?.anillos ?? [];
  if (contorno) {
    ponerPlano(malla, [contorno], Math.min(...niveles) - BAJO_EL_SUELO, color.base);
  }
}
