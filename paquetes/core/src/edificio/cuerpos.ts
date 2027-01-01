import { type Caja, cajaDe } from '../malla/cajas.ts';
import type { Macizo } from '../malla/macizos.ts';
import { ladosDe } from '../malla/planos.ts';
import { type Fachada, muradasDe } from './pared.ts';
import type { Parte } from './partes.ts';
import { CAIDA_ALERO, SUBIDA_TEJA } from './techo.ts';
import type { Tramo } from './tramo.ts';

/** Metros. Los costados de un hueco caen justo en su borde, y se ven. */
const BORDE_DEL_HUECO = 0.001;

/**
 * Lo que queda por dentro de los muros y debajo del techo, menos los huecos. Un cuerpo con un vano abierto deja ver un
 * cuarto: no es macizo.
 */
export function cuerposMacizos(partes: readonly Parte[]): Macizo[] {
  const conMuradas = partes.map((parte) => ({ parte, muradas: muradasDe(parte) }));
  const huecos = conMuradas.flatMap(({ muradas }) =>
    muradas.flatMap(({ tramo, huecos }) =>
      huecos.map(({ borde }) => ({ tramo, caja: cajaDe(borde) })),
    ),
  );
  return conMuradas
    .filter(({ muradas }) => !tieneCuarto(muradas))
    .map(({ parte }) => cuerpoMacizo(parte, huecos));
}

/** Por un vano abierto se ve hacia adentro. */
export const tieneCuarto = (muradas: readonly Fachada[]) =>
  muradas.some(({ huecos }) => huecos.some(({ vano }) => vano.abierto));

function cuerpoMacizo(
  { anillos, desde, altura, acabado }: Parte,
  huecos: readonly { readonly tramo: Tramo; readonly caja: Caja }[],
): Macizo {
  const bajo = acabado?.antepecho ? SUBIDA_TEJA + CAIDA_ALERO : CAIDA_ALERO;
  // Números sueltos y no objetos: esto responde varias veces por cada triángulo de la ciudad.
  const bordes = huecos.map(({ tramo: { origen, u }, caja }) => ({
    ...{ ux: u.x, uz: u.z, y0: caja.z0 - BORDE_DEL_HUECO, y1: caja.z1 + BORDE_DEL_HUECO },
    desde: origen.x * u.x + origen.z * u.z + caja.x0 - BORDE_DEL_HUECO,
    hasta: origen.x * u.x + origen.z * u.z + caja.x1 + BORDE_DEL_HUECO,
  }));
  const enHueco = (x: number, y: number, z: number) => {
    for (const borde of bordes) {
      if (y < borde.y0 || y > borde.y1) continue;
      const largo = x * borde.ux + z * borde.uz;
      if (largo > borde.desde && largo < borde.hasta) return true;
    }
    return false;
  };
  const lados = anillos.flatMap(ladosDe).map(([a, b]) => ({
    ...{ x: a.x, desde: a.z, hasta: b.z },
    inclina: (b.x - a.x) / (b.z - a.z),
  }));
  const enCasa = (x: number, z: number) => {
    let adentro = false;
    for (const lado of lados) {
      const cruza = lado.desde > z !== lado.hasta > z;
      if (cruza && x < lado.x + (z - lado.desde) * lado.inclina) adentro = !adentro;
    }
    return adentro;
  };
  return {
    ...cajaDe(anillos.flat()),
    y0: desde,
    y1: acabado?.techo === 'plano' ? altura : altura - bajo,
    contiene: (x, y, z) => enCasa(x, z) && !enHueco(x, y, z),
  };
}
