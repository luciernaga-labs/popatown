import type { Punto } from '../mapa/proyeccion.ts';
import type { Ruta } from './rutas.ts';

/** Metros que deja entre su centro y el del jugador. */
const ESPACIO = 0.9;
/** Metros a lo largo de la ruta: desde dónde empieza a correrse y desde dónde ya va corrido del todo. */
const EMPIEZA = 4;
const CORRIDO = 1;
/** Metros por segundo hacia el lado. */
const RAPIDEZ = 1.3;
/** Ante un monopatín: segundos de ventaja con que lo ve venir, y metros por segundo del salto. */
const LO_VE_VENIR = 1;
const DE_UN_SALTO = 2.2;

/**
 * Cuántos metros se aparta de su ruta quien camina para no pasar por encima del jugador. Positivo es
 * a la derecha de la ida. Solo cambia dónde se dibuja: su paseo sigue igual. En un andén angosto se
 * aparta hasta donde puede.
 */
export function esquivar(
  { desde, hasta, largo, margen }: Ruta,
  persona: Punto,
  jugador: Punto,
  apartado: number,
  segundos: number,
  /** Metros por segundo del jugador, si va en monopatín. */
  rapidez = 0,
): number {
  const [ux, uz] = [(hasta.x - desde.x) / largo, (hasta.z - desde.z) / largo];
  const [dx, dz] = [jugador.x - persona.x, jugador.z - persona.z];
  const lejos = Math.abs(dx * ux + dz * uz);
  const lado = dz * ux - dx * uz;
  const empieza = Math.max(EMPIEZA, CORRIDO + rapidez * LO_VE_VENIR);
  const ganas = Math.min(Math.max((empieza - lejos) / (empieza - CORRIDO), 0), 1);
  const estorba = ganas > 0 && Math.abs(lado) < ESPACIO;
  // Sigue por el lado que ya escogió, salvo que el jugador se lo cierre.
  const [izquierda, derecha] = [lado - ESPACIO, lado + ESPACIO];
  const porIzquierda = Math.abs(izquierda - apartado) < Math.abs(derecha - apartado);
  const cerca = margen
    ? caber(izquierda, derecha, porIzquierda, lado, margen)
    : porIzquierda
      ? izquierda
      : derecha;
  const falta = (estorba ? cerca * ganas : 0) - apartado;
  const tope = (empieza > EMPIEZA ? DE_UN_SALTO : RAPIDEZ) * segundos;
  return apartado + Math.min(Math.max(falta, -tope), tope);
}

/** Si no cabe por el lado que prefiere, prueba el otro; si no cabe por ninguno, va por donde quede más lejos. */
function caber(
  izquierda: number,
  derecha: number,
  porIzquierda: boolean,
  lado: number,
  margen: NonNullable<Ruta['margen']>,
): number {
  const [porAca, porAlla] = [
    Math.max(izquierda, -margen.izquierda),
    Math.min(derecha, margen.derecha),
  ];
  const [aireAca, aireAlla] = [lado - porAca, porAlla - lado];
  if (Math.abs(aireAca - aireAlla) < 0.01) return porIzquierda ? porAca : porAlla;
  return aireAca > aireAlla ? porAca : porAlla;
}
