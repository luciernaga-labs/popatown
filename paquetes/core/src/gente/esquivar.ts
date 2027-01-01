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

/** Metros entre su centro y el costado de un carro. */
const ESPACIO_AL_CARRO = 0.5;

/** De quién se aparta. Con `otraPunta` es un carro: va de una a otra y tiene ese radio. */
export interface Encuentro extends Punto {
  readonly otraPunta?: Punto;
  readonly radio?: number;
}

/**
 * Cuántos metros se aparta de su ruta quien camina para no pasar por encima del jugador. Positivo es
 * a la derecha de la ida. Solo cambia dónde se dibuja: su paseo sigue igual. En un andén angosto se
 * aparta hasta donde puede.
 */
export function esquivar(
  { desde, hasta, largo, margen }: Ruta,
  persona: Punto,
  jugador: Encuentro,
  apartado: number,
  segundos: number,
  /** Metros por segundo del jugador, si va en monopatín o en carro. */
  rapidez = 0,
  /** Ante un carro, si cabe corrido esos metros aunque se salga del andén. */
  cabe?: (metros: number) => boolean,
): number {
  const [ux, uz] = [(hasta.x - desde.x) / largo, (hasta.z - desde.z) / largo];
  const { otraPunta = jugador, radio = 0 } = jugador;
  const desdeLaRuta = ({ x, z }: Punto) => {
    const [dx, dz] = [x - persona.x, z - persona.z];
    return { metros: dx * ux + dz * uz, lado: dz * ux - dx * uz };
  };
  const [a, b] = [desdeLaRuta(jugador), desdeLaRuta(otraPunta)];
  const cruzado = a.metros * b.metros <= 0;
  const lejos = cruzado ? 0 : Math.min(Math.abs(a.metros), Math.abs(b.metros)) - radio;
  const [primero, ultimo] = [Math.min(a.lado, b.lado), Math.max(a.lado, b.lado)];
  const espacio = radio > 0 ? radio + ESPACIO_AL_CARRO : ESPACIO;
  const empieza = Math.max(EMPIEZA, CORRIDO + rapidez * LO_VE_VENIR);
  const ganas = Math.min(Math.max((empieza - lejos) / (empieza - CORRIDO), 0), 1);
  // Sigue por el lado que ya escogió, salvo que el jugador se lo cierre.
  const [izquierda, derecha] = [primero - espacio, ultimo + espacio];
  const estorba = ganas > 0 && izquierda < 0 && derecha > 0;
  const porIzquierda = Math.abs(izquierda - apartado) < Math.abs(derecha - apartado);
  const [prefiere, otro] = porIzquierda ? [izquierda, derecha] : [derecha, izquierda];
  const libre =
    radio > 0 && estorba && cabe ? [prefiere, otro].find((metros) => cabe(metros)) : undefined;
  const cerca = libre ?? alMargen(izquierda, derecha, porIzquierda, espacio, margen);
  const falta = (estorba ? cerca * ganas : 0) - apartado;
  const tope = (empieza > EMPIEZA || radio > 0 ? DE_UN_SALTO : RAPIDEZ) * segundos;
  return apartado + Math.min(Math.max(falta, -tope), tope);
}

/** Hasta donde lo deja el andén, si tiene orilla. */
const alMargen = (
  izquierda: number,
  derecha: number,
  porIzquierda: boolean,
  espacio: number,
  margen: Ruta['margen'],
) =>
  margen
    ? caber(izquierda, derecha, porIzquierda, espacio, margen)
    : porIzquierda
      ? izquierda
      : derecha;

/** Si no cabe por el lado que prefiere, prueba el otro; si no cabe por ninguno, va por donde quede más lejos. */
function caber(
  izquierda: number,
  derecha: number,
  porIzquierda: boolean,
  espacio: number,
  margen: NonNullable<Ruta['margen']>,
): number {
  const [porAca, porAlla] = [
    Math.max(izquierda, -margen.izquierda),
    Math.min(derecha, margen.derecha),
  ];
  const [aireAca, aireAlla] = [izquierda + espacio - porAca, porAlla - derecha + espacio];
  if (Math.abs(aireAca - aireAlla) < 0.01) return porIzquierda ? porAca : porAlla;
  return aireAca > aireAlla ? porAca : porAlla;
}
