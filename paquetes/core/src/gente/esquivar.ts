import type { Punto } from '../mapa/proyeccion.ts';
import type { Ruta } from './rutas.ts';

/** Metros que deja entre su centro y el del jugador. */
const ESPACIO = 0.9;
/** Metros a lo largo de la ruta: desde dónde empieza a correrse y desde dónde ya va corrido del todo. */
const EMPIEZA = 4;
const CORRIDO = 1;
/** Metros por segundo hacia el lado. */
const RAPIDEZ = 1.3;

/**
 * Cuántos metros se aparta de su ruta quien camina para no pasar por encima del jugador. Positivo es
 * a la derecha de la ida. Solo cambia dónde se dibuja: su paseo sigue igual.
 */
export function esquivar(
  { desde, hasta, largo }: Ruta,
  persona: Punto,
  jugador: Punto,
  apartado: number,
  segundos: number,
): number {
  const [ux, uz] = [(hasta.x - desde.x) / largo, (hasta.z - desde.z) / largo];
  const [dx, dz] = [jugador.x - persona.x, jugador.z - persona.z];
  const lejos = Math.abs(dx * ux + dz * uz);
  const lado = dz * ux - dx * uz;
  const ganas = Math.min(Math.max((EMPIEZA - lejos) / (EMPIEZA - CORRIDO), 0), 1);
  const estorba = ganas > 0 && Math.abs(lado) < ESPACIO;
  // Sigue por el lado que ya escogió, salvo que el jugador se lo cierre.
  const [izquierda, derecha] = [lado - ESPACIO, lado + ESPACIO];
  const cerca = Math.abs(izquierda - apartado) < Math.abs(derecha - apartado) ? izquierda : derecha;
  const falta = (estorba ? cerca * ganas : 0) - apartado;
  const tope = RAPIDEZ * segundos;
  return apartado + Math.min(Math.max(falta, -tope), tope);
}
