import { campo, lista, numero } from './campo.ts';
import type { Lectura } from './clima.ts';

/** Qué parte del cielo tapa cada clase de nube. Las que no están, como `CLR`, no tapan nada. */
const TAPA = new Map([
  ['FEW', 0.2],
  ['SCT', 0.45],
  ['BKN', 0.75],
  ['OVC', 1],
  // Niebla tan cerrada que no se ve el cielo.
  ['OVX', 1],
  ['VV', 1],
]);
/** Cuánto llueve según la intensidad con que se anota: suave, sin marca o fuerte. */
const LLUEVE = { suave: 0.35, normal: 0.65, fuerte: 1 } as const;
const LLOVIZNA = 0.25;
/** Una tormenta moderada ya es un aguacero. */
const TORMENTA = 0.85;
/** Nudos con que el viento del juego llega a 1. */
const VENDAVAL = 25;

export const pedirReporte = (estacion: string): string =>
  `https://aviationweather.gov/api/data/metar?ids=${estacion}&format=json&hours=2`;

/** Traduce el reporte más reciente. No sirve si salió solo: el equipo no informa la lluvia, y parecería seco. */
export function leerAeropuerto(respuesta: unknown): Lectura | undefined {
  const [ultimo] = lista(respuesta)
    .flatMap((reporte) => {
      const hora = numero(campo(reporte, 'obsTime'));
      return hora === undefined ? [] : [{ reporte, hora: hora * 1000 }];
    })
    .sort((a, b) => b.hora - a.hora);
  if (!ultimo) return undefined;
  const { reporte, hora } = ultimo;
  const crudo = campo(reporte, 'rawOb');
  if (typeof crudo !== 'string' || /\bAUTO\b/.test(crudo)) return undefined;
  const lluvia = leerLluvia(campo(reporte, 'wxString'));
  const viento = Math.min((numero(campo(reporte, 'wspd')) ?? 0) / VENDAVAL, 1);
  return { hora, tiempo: { nublado: lluvia > 0 ? 1 : leerNubes(reporte), lluvia, viento } };
}

function leerNubes(reporte: unknown): number {
  const capas = lista(campo(reporte, 'clouds')).map((capa) => campo(capa, 'cover'));
  return Math.max(
    0,
    ...[campo(reporte, 'cover'), ...capas].map((nube) => TAPA.get(String(nube)) ?? 0),
  );
}

/** Lee lo que cae, escrito como `-RA`, `+TSRA` o `DZ BR`. */
function leerLluvia(texto: unknown): number {
  if (typeof texto !== 'string') return 0;
  const fuerzas = texto.split(' ').map((fenomeno) => {
    // `VC` es en los alrededores y `RE` es que ya pasó.
    if (/^(VC|RE)/.test(fenomeno)) return 0;
    const llueve = /RA|SH|GR|GS|UP/.test(fenomeno);
    if (!llueve) return fenomeno.includes('DZ') ? LLOVIZNA : 0;
    if (fenomeno.startsWith('+')) return LLUEVE.fuerte;
    if (fenomeno.startsWith('-')) return LLUEVE.suave;
    return fenomeno.includes('TS') ? TORMENTA : LLUEVE.normal;
  });
  return Math.max(...fuerzas);
}
