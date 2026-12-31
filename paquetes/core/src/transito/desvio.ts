import { pasosEntre, trazarViaje } from './carro.ts';
import { type Cuerpos, VISTA } from './cuerpos.ts';
import { vaPorLaIzquierda } from './filas.ts';
import type { Red } from './red.ts';
import { crucesDe, type EnLaCalle, enUnaSolaPasada, hayCampo, type Turnos } from './turnos.ts';

/** Segundos quieto ante una calle llena. Después busca otra. */
const SE_CANSA = 8;

/**
 * La ruta nueva de quien lleva rato sin caber en la calle que sigue, si por otra hay campo. Sin esto,
 * cuatro cuadras llenas alrededor de una manzana se esperan en círculo y ninguna vuelve a moverse.
 */
export function buscarDesvio(
  red: Red,
  semilla: number,
  uno: EnLaCalle,
  cuerpos: Cuerpos,
  turnos: Turnos,
): readonly number[] | undefined {
  const { carro, largo, adelanta } = uno;
  const { id, viaje, ruta, avance, quieto } = carro;
  if (quieto < SE_CANSA) return undefined;
  const juntos = enUnaSolaPasada(uno, turnos);
  const ultimo = juntos.at(-1);
  if (!ultimo || hayCampo(red, uno, juntos, cuerpos, turnos) !== 'lleno') return undefined;
  const hastaElCruce = pasosEntre(red, ruta, 0, avance + VISTA).findIndex(
    ({ tramo, fin }) => tramo === ultimo.de && fin > avance,
  );
  if (hastaElCruce === -1) return undefined;
  const comun = ruta.slice(0, hastaElCruce + 1);
  // Su cola puede ir todavía por el tramo de atrás.
  const enEl = pasosEntre(red, ruta, avance - largo, avance)[0]?.indice ?? 0;
  for (const otra of red.tramos[ultimo.de]?.siguientes ?? []) {
    if (otra === ultimo.a) continue;
    const nueva = [...comun, ...trazarViaje(red, semilla, id, viaje, otra)];
    // Entre dos filas de carros ya no alcanza a pasarse a la otra, y la fila depende de toda la ruta.
    const cambiaDeFila = comun.some(
      (_, i) =>
        i >= enEl &&
        vaPorLaIzquierda(red, nueva, i, adelanta) !== vaPorLaIzquierda(red, ruta, i, adelanta),
    );
    if (cambiaDeFila) continue;
    const porAlla = { ...carro, ruta: nueva };
    const cruces = crucesDe(red, porAlla, largo, adelanta);
    const desviado = { carro: porAlla, largo, adelanta, cruces };
    const pasos = enUnaSolaPasada(desviado, turnos);
    if (hayCampo(red, desviado, pasos, cuerpos, turnos) === 'libre') return nueva;
  }
  return undefined;
}
