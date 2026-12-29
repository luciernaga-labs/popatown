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
  /** Un dedo toca la pantalla, que tiene ese ancho. */
  apoyar(id: number, en: Toque, ancho: number): void;
  /** Devuelve cuánto giró la mirada, si ese dedo era el de mirar. */
  mover(id: number, en: Toque): Toque | undefined;
  soltar(id: number): void;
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

const QUIETO: Empuje = { adelante: 0, lado: 0, correr: false };

/**
 * Reparte los dedos: el que se apoya en la mitad izquierda lleva la palanca y el otro mira. Cada uno
 * conserva su oficio aunque cruce la pantalla, así no se estorban.
 */
export function crearDedos(): Dedos {
  let camina: { readonly id: number; centro: Toque; en: Toque } | undefined;
  let mira: { readonly id: number; en: Toque } | undefined;
  let corre = false;

  const soltarPalanca = () => {
    camina = undefined;
    corre = false;
  };
  return {
    apoyar(id, en, ancho) {
      if (!camina && en.x < ancho / 2) camina = { id, centro: en, en };
      else mira ??= { id, en };
    },
    mover(id, en) {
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
    soltar(id) {
      if (camina?.id === id) soltarPalanca();
      if (mira?.id === id) mira = undefined;
    },
    soltarTodos() {
      soltarPalanca();
      mira = undefined;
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
