import type { Orden } from '../mundo/mundo.ts';

/** Radianes por cada punto que se mueve el ratón, como en Bogotown. */
const SENSIBILIDAD = 0.00215;
/** Radianes. Un poco antes de la vertical, para que la vista no se voltee. */
const MIRAR_ARRIBA = 1.45;
const MIRAR_ABAJO = -1.28;

type Tecla = 'adelante' | 'atras' | 'izquierda' | 'derecha' | 'correr';

/** Por el sitio en el teclado y no por la letra: en un teclado francés también son las cuatro de siempre. */
const TECLAS: Readonly<Record<string, Tecla>> = {
  KeyW: 'adelante',
  ArrowUp: 'adelante',
  KeyS: 'atras',
  ArrowDown: 'atras',
  KeyA: 'izquierda',
  ArrowLeft: 'izquierda',
  KeyD: 'derecha',
  ArrowRight: 'derecha',
  ShiftLeft: 'correr',
  ShiftRight: 'correr',
};

export interface Entrada {
  orden(): Orden;
  /** Radianes hacia arriba. */
  inclinacion(): number;
}

/** Vuelve teclas y ratón una `Orden`. Avisa cuando algo cambia. */
export function crearEntrada(
  lienzo: HTMLCanvasElement,
  rumboInicial: number,
  alCambiar: () => void,
): Entrada {
  let rumbo = rumboInicial;
  let inclinacion = 0;
  let arrastra = false;
  const abajo = new Set<string>();
  const { ownerDocument: pagina } = lienzo;

  const soltarTeclas = () => {
    abajo.clear();
    arrastra = false;
  };
  const tomar = () => {
    if (pagina.pointerLockElement === lienzo) return;
    // Sin permiso o justo después de Esc el navegador se niega. Ahí queda arrastrar.
    const pedido: Promise<void> | undefined = lienzo.requestPointerLock?.();
    pedido?.catch(() => undefined);
  };

  addEventListener('keydown', (evento) => {
    const { code, metaKey, ctrlKey, altKey } = evento;
    if (!(code in TECLAS) || metaKey || ctrlKey || altKey) return;
    evento.preventDefault();
    if (abajo.has(code)) return;
    abajo.add(code);
    alCambiar();
  });
  addEventListener('keyup', ({ code, key }) => {
    // Mac no avisa que se soltó una tecla si Cmd estaba oprimida.
    if (key === 'Meta') abajo.clear();
    abajo.delete(code);
  });
  addEventListener('blur', soltarTeclas);
  pagina.addEventListener('visibilitychange', soltarTeclas);

  lienzo.addEventListener('pointerdown', ({ button, pointerId, pointerType }) => {
    if (button !== 0) return;
    arrastra = true;
    if (pointerType === 'mouse') tomar();
    else lienzo.setPointerCapture(pointerId);
  });
  const terminar = () => {
    arrastra = false;
  };
  for (const tipo of ['pointerup', 'pointercancel'] as const) {
    addEventListener(tipo, terminar);
  }
  addEventListener('pointermove', ({ movementX, movementY }) => {
    if (!arrastra && pagina.pointerLockElement !== lienzo) return;
    rumbo += movementX * SENSIBILIDAD;
    const alto = inclinacion - movementY * SENSIBILIDAD;
    inclinacion = Math.min(Math.max(alto, MIRAR_ABAJO), MIRAR_ARRIBA);
    alCambiar();
  });

  const oprimida = (cual: Tecla) => [...abajo].some((code) => TECLAS[code] === cual);
  const eje = (mas: Tecla, menos: Tecla) => Number(oprimida(mas)) - Number(oprimida(menos));
  return {
    orden: () => ({
      adelante: eje('adelante', 'atras'),
      lado: eje('derecha', 'izquierda'),
      rumbo,
      correr: oprimida('correr'),
    }),
    inclinacion: () => inclinacion,
  };
}
