import type { Punto } from '../mapa/proyeccion.ts';
import { lejosDelBulto, rodear } from '../transito/esquivar.ts';
import type { Parqueado } from '../transito/parqueados.ts';
import { carrosCerca, type Entorno, type Mundo, RADIO_JUGADOR } from './mundo.ts';

/** Metros del jugador al costado del carro para poder subirse. */
const AL_ALCANCE = 1.8;
/** Metros entre el costado del carro y quien se baja. */
const JUNTO_A_LA_PUERTA = 0.15;
/** Metros a lo largo del carro donde se prueba a bajar: primero frente a la puerta. */
const PUESTOS = [0.3, -0.6, 1.2, -1.5, 2.1, -2.4];
/** Metros. Más desviado que esto, algo se atravesó en el camino. */
const DESVIO = 0.05;

/** El carro parqueado más cercano al que alcanza el jugador, si va a pie o en monopatín por el suelo. */
export function carroAlAlcance(
  { jugador, parqueados }: Mundo,
  { calles, manejo, choques }: Entorno,
): Parqueado | undefined {
  if (!calles || !manejo || jugador.carro || jugador.arriba) return undefined;
  let mejor: { readonly carro: Parqueado; readonly lejos: number } | undefined;
  for (const carro of parqueados) {
    const { largo = 0, ancho = 0 } = calles.vehiculos[carro.vehiculo] ?? {};
    const [dx, dz] = [jugador.x - carro.x, jugador.z - carro.z];
    if (Math.abs(dx) > largo + AL_ALCANCE || Math.abs(dz) > largo + AL_ALCANCE) continue;
    const lejos = lejosDelBulto(jugador, { ...carro, largo, ancho });
    if (lejos > AL_ALCANCE || (mejor && mejor.lejos <= lejos)) continue;
    // Que no sea a través de un muro.
    if (choques.alcance(jugador, carro, 0) < lejos) continue;
    mejor = { carro, lejos };
  }
  return mejor?.carro;
}

/** Sube al jugador al carro que tenga al alcance. Sin ninguno, devuelve el mismo mundo. */
export function subirse(mundo: Mundo, entorno: Entorno): Mundo {
  const carro = carroAlAlcance(mundo, entorno);
  if (!carro) return mundo;
  const { id, vehiculo, tono, x, z, rumbo } = carro;
  return {
    ...mundo,
    jugador: { x, z, rumbo, carro: { id, vehiculo, tono, velocidad: 0, timon: 0 } },
    parqueados: mundo.parqueados.filter((otro) => otro !== carro),
  };
}

/**
 * Deja el carro donde está y al jugador de pie a su lado, primero por la puerta de quien maneja. Si no hay
 * por dónde bajarse, devuelve el mismo mundo.
 */
export function bajarse(mundo: Mundo, { calles, choques }: Entorno): Mundo {
  const { carro, x, z, rumbo } = mundo.jugador;
  const { largo, ancho } = calles?.vehiculos[carro?.vehiculo ?? ''] ?? { largo: 0, ancho: 0 };
  if (!carro || !calles) return mundo;
  const [sen, cos] = [Math.sin(rumbo), Math.cos(rumbo)];
  const en = (adelante: number, derecha: number): Punto => ({
    x: x + sen * adelante + cos * derecha,
    z: z - cos * adelante + sen * derecha,
  });
  const alLado = ancho / 2 + RADIO_JUGADOR + JUNTO_A_LA_PUERTA;
  const alFrente = largo / 2 + RADIO_JUGADOR + JUNTO_A_LA_PUERTA;
  const sitios = [
    ...[-alLado, alLado].flatMap((derecha) =>
      PUESTOS.filter((metros) => Math.abs(metros) < largo / 2).map((metros) => ({
        desde: en(metros, 0),
        hasta: en(metros, derecha),
      })),
    ),
    ...[-alFrente, alFrente].map((metros) => ({ desde: en(0, 0), hasta: en(metros, 0) })),
  ];
  const otros = carrosCerca(mundo, calles, largo);
  const libre = sitios
    .map(({ desde, hasta }) => ({
      desde,
      hasta,
      llega: choques.mover(desde, hasta, RADIO_JUGADOR),
    }))
    .find(
      ({ desde, hasta, llega }) =>
        Math.hypot(llega.x - hasta.x, llega.z - hasta.z) < DESVIO &&
        rodear(desde, llega, RADIO_JUGADOR, otros) === llega,
    );
  if (!libre) return mundo;
  const { id, vehiculo, tono } = carro;
  const dejado: Parqueado = { id, vehiculo, tono, x, z, rumbo, movido: true };
  return {
    ...mundo,
    jugador: { ...libre.llega, rumbo },
    parqueados: [...mundo.parqueados, dejado],
  };
}
