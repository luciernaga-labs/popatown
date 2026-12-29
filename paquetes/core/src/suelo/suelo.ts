import type { Estilo } from '../ciudad/contrato.ts';
import type { Malla } from '../malla/malla.ts';
import { type Lado, ladosDe, ponerMuro, ponerMuros, ponerPlano } from '../malla/planos.ts';
import { unir } from '../malla/poligonos.ts';
import type { ParteDeSuelo } from './repartir.ts';

/** En milímetros, la precisión con que se reparte el suelo. */
const clave = (lado: Lado): string =>
  lado.map(({ x, z }) => `${Math.round(x * 1000)},${Math.round(z * 1000)}`).join(' ');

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
  const alturas = new Map(
    partes.flatMap(({ anillos, nivel }) =>
      anillos.flatMap(ladosDe).map((lado) => [clave(lado), nivel] as const),
    ),
  );
  for (const { superficie, anillos, nivel, color: propio } of partes) {
    ponerPlano(malla, anillos, nivel, propio ?? color[superficie]);
    if (nivel <= 0) continue;
    for (const lado of anillos.flatMap(ladosDe)) {
      const [a, b] = lado;
      // Un vecino igual o más alto tapa este costado.
      if ((alturas.get(clave([b, a])) ?? 0) >= nivel) continue;
      ponerMuro(malla, lado, [0, nivel], propio ?? bordillo);
    }
  }

  // Los bordes de lo hundido. Se recorren desde abajo, para no levantar un muro en el borde del mundo.
  const niveles = [...new Set([...partes.map(({ nivel }) => Math.min(nivel, 0)), 0])].sort(
    (a, b) => a - b,
  );
  for (const [i, arriba] of niveles.entries()) {
    const abajo = niveles[i - 1];
    if (abajo === undefined) continue;
    const hondo = unir(partes.filter(({ nivel }) => nivel <= abajo).flatMap((p) => p.anillos));
    for (const anillo of hondo) ponerMuros(malla, anillo.toReversed(), [abajo, arriba], bordillo);
  }

  // Donde se tocan dos partes puede quedar una rendija de menos de un píxel; esto evita que se vea el cielo.
  const base = partes.find(({ superficie }) => superficie === 'base');
  const [contorno] = base?.anillos ?? [];
  if (contorno) {
    ponerPlano(malla, [contorno], Math.min(...niveles) - BAJO_EL_SUELO, color.base);
  }
}
