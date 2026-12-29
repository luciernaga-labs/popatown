/** De -1 a 1 hacia dónde se pide girar, o radianes ya girados: `x` a la derecha, `y` hacia arriba. */
export interface Giro {
  readonly x: number;
  readonly y: number;
}

export interface Girador {
  /** Pasa el tiempo y devuelve cuánto girar. */
  avanzar(pide: Giro, segundos: number): Giro;
  quieto(): boolean;
  /** Frena en seco, como al salir de la página. */
  parar(): void;
}

/** Radianes por segundo. */
const DE_LADO = (110 * Math.PI) / 180;
const DE_ALTO = (60 * Math.PI) / 180;
/**
 * Segundos. Arranca más despacio de lo que frena: así un toque corto corrige unos pocos grados y al
 * soltar no resbala.
 */
const ARRANQUE = 0.1;
const FRENADO = 0.04;
/** Radianes por segundo. Más lento ya no se nota. */
const CASI_QUIETO = 0.01;

/** Gira con teclas: solo dicen sí o no, y aquí se vuelven un movimiento suave. */
export function crearGirador(): Girador {
  const x = crearEje(DE_LADO);
  const y = crearEje(DE_ALTO);
  return {
    avanzar: (pide, segundos) => ({
      x: x.avanzar(pide.x, segundos),
      y: y.avanzar(pide.y, segundos),
    }),
    quieto: () => x.quieto() && y.quieto(),
    parar() {
      x.parar();
      y.parar();
    },
  };
}

function crearEje(maxima: number) {
  let velocidad = 0;
  return {
    /** Suma el giro exacto de la curva y no el de cada cuadro: da igual a 30, 60 o 120. */
    avanzar(pide: number, segundos: number): number {
      const meta = pide * maxima;
      const demora = pide === 0 ? FRENADO : ARRANQUE;
      const falta = velocidad - meta;
      const queda = falta * Math.exp(-segundos / demora);
      velocidad = meta + queda;
      const girado = meta * segundos + (falta - queda) * demora;
      if (pide !== 0 || Math.abs(velocidad) > CASI_QUIETO) return girado;
      const resto = velocidad * demora;
      velocidad = 0;
      return girado + resto;
    },
    quieto: () => velocidad === 0,
    parar() {
      velocidad = 0;
    },
  };
}
