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
  /** Algo cambió, como la mirada: pinta apenas lo deje `topeAlPedir`. */
  pedir(): void;
  /** Deja de pintar hasta que alguien pida. */
  parar(): void;
}

/** Los que se buscan cuando alguien pide, aunque la pantalla dé más. */
const AL_PEDIR = 60;

/**
 * Pinta cuando se lo piden. `pintar` responde a cuántos cuadros por segundo hay que seguir, o cero si
 * ya nada se mueve.
 */
export function crearBucle(
  topeAlPedir: number,
  pintar: (cuadro: Cuadro) => number,
  reloj: Reloj = globalThis,
): Bucle {
  let turno: number | undefined;
  let pedido = false;
  let tope = 0;
  let anterior: number | undefined;
  let seguido = false;

  const esperar = () => {
    turno ??= reloj.requestAnimationFrame(avanzar);
  };
  const avanzar = (instante: number) => {
    turno = undefined;
    const limite = pedido ? topeAlPedir : tope;
    const desde = anterior === undefined ? Number.POSITIVE_INFINITY : (instante - anterior) / 1000;
    if (desde < (1 - MARGEN) / limite) return esperar();
    const objetivo = pedido ? AL_PEDIR : tope;
    pedido = false;
    anterior = instante;
    tope = pintar({ objetivo, ...(seguido ? { pasaron: desde } : {}) });
    // Quedarse quieto no es ir lento: tras una pausa el cuadro no dice cuánto pasó.
    seguido = tope > 0 || pedido;
    if (seguido) esperar();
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
      seguido = false;
    },
  };
}
