/** Parte del cuadro que se perdona al contar: las pantallas no avisan en el milisegundo exacto. */
const MARGEN = 0.22;

export interface Cuadro {
  /** Segundos desde el cuadro pintado anterior. Falta si antes hubo una pausa. */
  readonly pasaron?: number;
  /** Cuadros por segundo que se buscaban al pintarlo. */
  readonly objetivo: number;
}

/** Lo que se usa del navegador. */
interface Reloj {
  requestAnimationFrame(aviso: (instante: number) => void): number;
  cancelAnimationFrame(id: number): void;
}

export interface Bucle {
  /** Algo cambió, como la cámara: pinta en el próximo cuadro, sin tope. */
  pedir(): void;
  /** Deja de pintar hasta que alguien pida. */
  parar(): void;
}

/** Los que se buscan mientras la cámara se mueve, para que siga al dedo. */
const SIN_TOPE = 60;

/**
 * Pinta cuando se lo piden y sigue solo mientras `pintar` responda que algo se mueve. Lo que se mueve
 * solo va hasta `tope` cuadros por segundo.
 */
export function crearBucle(
  tope: number,
  pintar: (cuadro: Cuadro) => boolean,
  reloj: Reloj = globalThis,
): Bucle {
  let turno: number | undefined;
  let pedido = false;
  let anterior: number | undefined;

  const esperar = () => {
    turno ??= reloj.requestAnimationFrame(avanzar);
  };
  const avanzar = (instante: number) => {
    turno = undefined;
    const pasaron = anterior === undefined ? undefined : (instante - anterior) / 1000;
    if (!pedido && pasaron !== undefined && pasaron < (1 - MARGEN) / tope) return esperar();
    const objetivo = pedido ? SIN_TOPE : tope;
    pedido = false;
    anterior = instante;
    const sigue = pintar({ objetivo, ...(pasaron === undefined ? {} : { pasaron }) });
    if (sigue || pedido) esperar();
    // Quedarse quieto no es ir lento: el cuadro que siga empieza a contar de nuevo.
    else anterior = undefined;
  };

  return {
    pedir() {
      pedido = true;
      esperar();
    },
    parar() {
      if (turno !== undefined) reloj.cancelAnimationFrame(turno);
      turno = undefined;
      pedido = false;
      anterior = undefined;
    },
  };
}
