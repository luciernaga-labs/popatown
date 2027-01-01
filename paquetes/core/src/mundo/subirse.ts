import { lejosDelBulto } from '../mapa/bulto.ts';
import { rumboA } from '../mapa/medir.ts';
import type { Punto } from '../mapa/proyeccion.ts';
import { rodear } from '../transito/esquivar.ts';
import type { Parqueado } from '../transito/parqueados.ts';
import { girarHacia } from './monopatin.ts';
import {
  type Condiciones,
  carrosCerca,
  type Entorno,
  estorbosCerca,
  type Jugador,
  type Mundo,
  RADIO_JUGADOR,
} from './mundo.ts';

/** Metros del jugador al costado del vehículo para poder subirse. */
const AL_ALCANCE = 2.2;
/** Metros entre el costado y quien se baja. */
const JUNTO_A_LA_PUERTA = 0.15;
/** Metros a lo largo del carro donde se prueba a bajar: primero frente a la puerta. */
const PUESTOS = [0.3, -0.6, 1.2, -1.5, 2.1, -2.4];
/** Metros. Más desviado que esto, algo se atravesó en el camino. */
const DESVIO = 0.05;
const SIN_MEDIDAS = { largo: 0, ancho: 0, clase: undefined };

/** Lo que hay a la mano para subirse: carros, motos y monopatines quietos. Solo si va a pie. */
export function alAlcance(
  { jugador, parqueados }: Mundo,
  { calles, manejo, choques, arriba }: Entorno,
): readonly Parqueado[] {
  if (!calles || !manejo || jugador.carro || jugador.monopatin) return [];
  const muros = jugador.arriba && arriba ? arriba.choques : choques;
  return parqueados.filter((uno) => {
    if (uno.arriba !== jugador.arriba) return false;
    const { largo = 0, ancho = 0 } = calles.vehiculos[uno.vehiculo] ?? {};
    const [dx, dz] = [jugador.x - uno.x, jugador.z - uno.z];
    if (Math.abs(dx) > largo + AL_ALCANCE || Math.abs(dz) > largo + AL_ALCANCE) return false;
    const lejos = lejosDelBulto(jugador, { ...uno, largo, ancho });
    // Que no sea a través de un muro.
    return lejos <= AL_ALCANCE && muros.alcance(jugador, uno, 0) >= lejos;
  });
}

/** De los que tiene a la mano, el que mira. Así, recién bajado de uno, puede tomar otro que esté al lado. */
export function elQueMira(
  aLaMano: readonly Parqueado[],
  quien: Punto,
  mira: number,
): Parqueado | undefined {
  const desvio = (uno: Parqueado) => Math.abs(girarHacia(mira, rumboA(quien, uno)));
  return aLaMano.toSorted((a, b) => desvio(a) - desvio(b))[0];
}

/** Sube al jugador al que escogió. Al monopatín se sube donde está parado, apuntando a donde mira. */
export function subirse(
  mundo: Mundo,
  { calles }: Entorno,
  cual: Parqueado | undefined,
  mira: number,
): Mundo {
  if (!cual || !mundo.parqueados.includes(cual)) return mundo;
  const { id, vehiculo, tono, x, z, rumbo, arriba } = cual;
  const suyo = { id, vehiculo, tono, velocidad: 0 };
  const jugador: Jugador =
    calles?.vehiculos[vehiculo]?.clase === 'monopatin'
      ? { ...mundo.jugador, rumbo: mira, monopatin: suyo }
      : { x, z, rumbo, ...(arriba && { arriba }), carro: { ...suyo, timon: 0 } };
  return { ...mundo, jugador, parqueados: mundo.parqueados.filter((otro) => otro !== cual) };
}

/**
 * Deja donde está lo que lleva y al jugador de pie a su lado, primero por la puerta de quien maneja. Si de un
 * carro no hay por dónde bajarse, devuelve el mismo mundo. De una moto o un monopatín siempre se puede.
 */
export function bajarse(
  mundo: Mundo,
  entorno: Entorno,
  presentes?: Condiciones['presentes'],
): Mundo {
  const { calles, choques, arriba } = entorno;
  const { carro, monopatin, x, z, rumbo, arriba: encima } = mundo.jugador;
  const suyo = carro ?? monopatin;
  const { largo, ancho, clase } = calles?.vehiculos[suyo?.vehiculo ?? ''] ?? SIN_MEDIDAS;
  if (!suyo || !calles) return mundo;
  const muros = encima && arriba ? arriba.choques : choques;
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
  const otros = encima ? [] : carrosCerca(mundo, calles, largo);
  const estorbos = encima ? [] : estorbosCerca(mundo, entorno, presentes);
  const libre = sitios
    .map(({ desde, hasta }) => ({
      desde,
      hasta,
      llega: muros.mover(desde, hasta, RADIO_JUGADOR, estorbos),
    }))
    .find(
      ({ desde, hasta, llega }) =>
        Math.hypot(llega.x - hasta.x, llega.z - hasta.z) < DESVIO &&
        (encima === undefined || arriba?.quedaArriba(llega, true)) &&
        rodear(desde, llega, RADIO_JUGADOR, otros) === llega,
    );
  if (!libre && carro && clase !== 'moto') return mundo;
  const { id, vehiculo, tono } = suyo;
  const porEncima = encima && { arriba: encima };
  const dejado: Parqueado = { id, vehiculo, tono, x, z, rumbo, movido: true, ...porEncima };
  return {
    ...mundo,
    // Donde no hay campo al lado queda parado en el mismo sitio, y al caminar se sale.
    jugador: { ...(libre?.llega ?? { x, z }), rumbo, ...porEncima },
    parqueados: [...mundo.parqueados, dejado],
  };
}
