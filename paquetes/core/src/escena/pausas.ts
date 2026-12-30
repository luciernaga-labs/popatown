/** Milisegundos seguidos de trabajo. Un cuadro dura 16,7: queda algo para que la página responda. */
const SEGUIDO = 12;
/** Con la ciudad ya en la pantalla: que quepan una casa más y lo que pida la página. */
export const SEGUIDO_A_LA_VISTA = 3;

/** Lo que se usa del navegador. */
interface Turnos {
  ahora(): number;
  /** Se cumple cuando el navegador ya atendió lo que tenía pendiente. */
  siguiente(): Promise<void>;
}

export interface Pausas {
  /** Le da un respiro a la página, pero solo si ya se trabajó bastante. */
  ceder(): Promise<void>;
  /** Milisegundos de trabajo, sin contar las pausas. */
  trabajado(): number;
}

/** Parte un trabajo largo para que la página no se congele. */
export function crearPausas({ ahora, siguiente }: Turnos = navegador, maximo = SEGUIDO): Pausas {
  let desde = ahora();
  let antes = 0;
  return {
    async ceder() {
      const seguido = ahora() - desde;
      if (seguido < maximo) return;
      antes += seguido;
      await siguiente();
      desde = ahora();
    },
    trabajado: () => antes + ahora() - desde,
  };
}

const navegador: Turnos = {
  ahora: () => performance.now(),
  // En una pestaña oculta, `requestAnimationFrame` se detiene y `setTimeout` se vuelve lento.
  siguiente: () =>
    new Promise((listo) => {
      const { port1, port2 } = new MessageChannel();
      port1.onmessage = () => {
        port1.close();
        listo();
      };
      port2.postMessage(undefined);
    }),
};
