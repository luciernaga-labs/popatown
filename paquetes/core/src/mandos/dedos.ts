/** Un punto de la pantalla, en puntos de la página. */
export interface Toque {
  readonly x: number;
  readonly y: number;
}

/** La palanca, para dibujarla: dónde está el centro y cuánto se corrió el pulgar. */
export interface Palanca {
  readonly centro: Toque;
  readonly corrida: Toque;
}

/** De -1 a 1, como en una `Orden`. */
export interface Empuje {
  readonly adelante: number;
  readonly lado: number;
  readonly correr: boolean;
}

export interface Dedos {
  /** Un dedo toca la pantalla, que tiene ese ancho. `ahora` va en milisegundos. */
  apoyar(id: number, en: Toque, ancho: number, ahora?: number): void;
  /** Devuelve cuánto giró la mirada, si ese dedo era el de mirar. */
  mover(id: number, en: Toque): Toque | undefined;
  /** Devuelve dónde tocó, si fue un toque corto y no un arrastre. Sin `ahora` el dedo se perdió: no es un toque. */
  soltar(id: number, ahora?: number): Toque | undefined;
  soltarTodos(): void;
  empuje(): Empuje;
  /** Falta si nadie la está usando. */
  palanca(): Palanca | undefined;
}

/** Puntos de la página del centro al borde. */
export const RADIO_PALANCA = 56;
/** Partes del radio. Un pulgar quieto tiembla, y no por eso se camina. */
const MUERTA = 0.15;
/** Desde aquí se camina a paso completo: queda espacio antes de correr. */
const PASO_COMPLETO = 0.6;
const EMPIEZA_A_CORRER = 0.97;
/** Es menor para que en el borde no se corra y se camine a tirones. */
const DEJA_DE_CORRER = 0.8;

/** Milisegundos y puntos de la página: más largo o más corrido ya es caminar o mirar. */
const TOQUE_CORTO = 280;
const SIN_CORRERSE = 10;

const QUIETO: Empuje = { adelante: 0, lado: 0, correr: false };

/**
 * Reparte los dedos: el que se apoya en la mitad izquierda lleva la palanca y el otro mira. Cada uno
 * conserva su oficio aunque cruce la pantalla, así no se estorban.
 */
export function crearDedos(): Dedos {
  let camina: { readonly id: number; centro: Toque; en: Toque } | undefined;
  let mira: { readonly id: number; en: Toque } | undefined;
  let corre = false;
  /** Los que todavía pueden ser un toque corto, aunque no lleven la palanca ni la mirada. */
  const cortos = new Map<number, { readonly en: Toque; readonly desde: number }>();

  const soltarPalanca = () => {
    camina = undefined;
    corre = false;
  };
  return {
    apoyar(id, en, ancho, ahora = 0) {
      cortos.set(id, { en, desde: ahora });
      if (!camina && en.x < ancho / 2) camina = { id, centro: en, en };
      else mira ??= { id, en };
    },
    mover(id, en) {
      const corto = cortos.get(id);
      if (corto && Math.hypot(en.x - corto.en.x, en.y - corto.en.y) > SIN_CORRERSE)
        cortos.delete(id);
      if (mira?.id === id) {
        const giro = { x: en.x - mira.en.x, y: en.y - mira.en.y };
        mira.en = en;
        return giro;
      }
      if (camina?.id !== id) return undefined;
      const { centro } = camina;
      const [x, y] = [en.x - centro.x, en.y - centro.y];
      const lejos = Math.hypot(x, y) / RADIO_PALANCA;
      camina.en = en;
      // El centro sigue al pulgar que se pasa del borde: al devolverse responde de una.
      if (lejos > 1) camina.centro = { x: en.x - x / lejos, y: en.y - y / lejos };
      corre = lejos >= (corre ? DEJA_DE_CORRER : EMPIEZA_A_CORRER);
      return undefined;
    },
    soltar(id, ahora = Number.POSITIVE_INFINITY) {
      if (camina?.id === id) soltarPalanca();
      if (mira?.id === id) mira = undefined;
      const corto = cortos.get(id);
      cortos.delete(id);
      return corto && ahora - corto.desde <= TOQUE_CORTO ? corto.en : undefined;
    },
    soltarTodos() {
      soltarPalanca();
      mira = undefined;
      cortos.clear();
    },
    empuje() {
      if (!camina) return QUIETO;
      const x = camina.en.x - camina.centro.x;
      const y = camina.en.y - camina.centro.y;
      const largo = Math.hypot(x, y);
      const parte = largo / RADIO_PALANCA;
      if (parte <= MUERTA) return QUIETO;
      const fuerza = Math.min((parte - MUERTA) / (PASO_COMPLETO - MUERTA), 1);
      return { adelante: (-y / largo) * fuerza, lado: (x / largo) * fuerza, correr: corre };
    },
    palanca() {
      if (!camina) return undefined;
      const { centro, en } = camina;
      return { centro, corrida: { x: en.x - centro.x, y: en.y - centro.y } };
    },
  };
}
