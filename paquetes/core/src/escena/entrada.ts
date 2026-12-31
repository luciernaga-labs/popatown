import type { Mirada } from '../camara/detras.ts';
import { crearDedos, type Palanca } from '../mandos/dedos.ts';
import { crearGirador } from '../mandos/giro.ts';
import type { Orden } from '../mundo/mundo.ts';

/** Radianes por cada punto que se mueve el ratón, como en Bogotown. */
const SENSIBILIDAD = 0.00215;
/** Lo mismo para el pulgar, que tiene menos espacio: de lado a lado de un celular gira unos 130°. */
const SENSIBILIDAD_DEDO = 0.006;
/** Radianes. Un poco antes de la vertical, para que la vista no se voltee. */
const MIRAR_ARRIBA = 1.45;
const MIRAR_ABAJO = -1.28;
/** Por el sitio en el teclado, como las demás: sube y baja del carro que esté al alcance o, si no hay, del monopatín. */
const MONTAR = 'KeyE';

type Tecla =
  | 'adelante'
  | 'atras'
  | 'izquierda'
  | 'derecha'
  | 'correr'
  | 'mirarArriba'
  | 'mirarAbajo'
  | 'mirarIzquierda'
  | 'mirarDerecha';

/** Por el sitio en el teclado y no por la letra: en un teclado francés también son las cuatro de siempre. */
const TECLAS: Readonly<Record<string, Tecla>> = {
  KeyW: 'adelante',
  KeyS: 'atras',
  KeyA: 'izquierda',
  KeyD: 'derecha',
  ShiftLeft: 'correr',
  ShiftRight: 'correr',
  ArrowUp: 'mirarArriba',
  ArrowDown: 'mirarAbajo',
  ArrowLeft: 'mirarIzquierda',
  ArrowRight: 'mirarDerecha',
};

export interface Entrada {
  /** Empieza a oír teclas, ratón y dedos. Se llama una sola vez. */
  escuchar(): void;
  /** Pasa el tiempo, para girar con las teclas. Dice si la mirada se sigue moviendo. */
  girar(segundos: number): boolean;
  orden(): Orden;
  /** Radianes hacia arriba. */
  inclinacion(): number;
  /** Se sube al monopatín, o se baja. En carro no hace nada. */
  montar(): void;
  /** Se sube al carro que tenga al alcance, o se baja. Dice si se pudo. */
  usarCarro(): boolean;
  /** Cambia hacia dónde mira, como cuando la cámara sigue al carro. */
  ponerMirada(mirada: Mirada): void;
  /** Segundos desde que la persona movió la mirada. */
  sinMirar(): number;
}

interface AvisosDeEntrada {
  readonly alCambiar: () => void;
  readonly alMoverPalanca?: ((palanca: Palanca | undefined) => void) | undefined;
  readonly alMontar?: ((montado: boolean) => void) | undefined;
  /** Sube a la persona al carro que tenga al alcance, y dice si se subió. */
  readonly subirse: () => boolean;
  /** La baja del carro, y dice si se bajó. */
  readonly bajarse: () => boolean;
}

/** Vuelve teclas, ratón y dedos una `Orden`. Avisa cuando algo cambia. */
export function crearEntrada(
  lienzo: HTMLCanvasElement,
  rumboInicial: number,
  { alCambiar, alMoverPalanca, alMontar, subirse, bajarse }: AvisosDeEntrada,
): Entrada {
  let rumbo = rumboInicial;
  let inclinacion = 0;
  let arrastra = false;
  let modo: 'pie' | 'monopatin' | 'carro' = 'pie';
  let sinMirar = 0;
  const abajo = new Set<string>();
  const { ownerDocument: pagina } = lienzo;

  const dedos = crearDedos();
  const girador = crearGirador();

  /** En radianes, a la derecha y hacia arriba. */
  const mirar = (derecha: number, arriba: number) => {
    if (derecha !== 0 || arriba !== 0) sinMirar = 0;
    rumbo += derecha;
    inclinacion = Math.min(Math.max(inclinacion + arriba, MIRAR_ABAJO), MIRAR_ARRIBA);
  };
  const avisarDedos = () => {
    alMoverPalanca?.(dedos.palanca());
    alCambiar();
  };
  const montar = () => {
    if (modo === 'carro') return;
    modo = modo === 'monopatin' ? 'pie' : 'monopatin';
    alMontar?.(modo === 'monopatin');
    alCambiar();
  };
  const usarCarro = () => {
    const enCarro = modo === 'carro';
    if (!(enCarro ? bajarse() : subirse())) return false;
    // El monopatín se guarda: al bajarse queda a pie.
    if (modo === 'monopatin') alMontar?.(false);
    modo = enCarro ? 'pie' : 'carro';
    sinMirar = Number.POSITIVE_INFINITY;
    girador.parar();
    alCambiar();
    return true;
  };
  const soltarTodo = () => {
    abajo.clear();
    arrastra = false;
    dedos.soltarTodos();
    girador.parar();
    alMoverPalanca?.(undefined);
  };
  const tomar = () => {
    if (pagina.pointerLockElement === lienzo) return;
    // Sin permiso o justo después de Esc el navegador se niega. Ahí queda arrastrar.
    const pedido: Promise<void> | undefined = lienzo.requestPointerLock?.();
    pedido?.catch(() => undefined);
  };

  const escuchar = () => {
    addEventListener('keydown', (evento) => {
      const { code, metaKey, ctrlKey, altKey, repeat } = evento;
      if (metaKey || ctrlKey || altKey) return;
      if (code === MONTAR && !repeat && !usarCarro()) montar();
      if (!(code in TECLAS)) return;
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
    addEventListener('blur', soltarTodo);
    pagina.addEventListener('visibilitychange', soltarTodo);

    // Un portátil o un tablet puede tener las dos cosas: manda lo que se use en cada toque.
    lienzo.addEventListener(
      'pointerdown',
      ({ button, pointerId, pointerType, clientX, clientY }) => {
        if (button !== 0) return;
        if (pointerType === 'mouse') {
          arrastra = true;
          tomar();
          return;
        }
        dedos.apoyar(pointerId, { x: clientX, y: clientY }, lienzo.clientWidth);
        avisarDedos();
      },
    );
    for (const tipo of ['pointerup', 'pointercancel'] as const) {
      addEventListener(tipo, ({ pointerId, pointerType }) => {
        if (pointerType === 'mouse') {
          arrastra = false;
          return;
        }
        dedos.soltar(pointerId);
        avisarDedos();
      });
    }
    addEventListener('pointermove', (evento) => {
      const { pointerId, pointerType, clientX, clientY, movementX, movementY } = evento;
      if (pointerType === 'mouse') {
        if (!arrastra && pagina.pointerLockElement !== lienzo) return;
        mirar(movementX * SENSIBILIDAD, -movementY * SENSIBILIDAD);
        alCambiar();
        return;
      }
      // Un lápiz también avisa cuando pasa por encima sin tocar.
      if (evento.buttons === 0) return;
      const giro = dedos.mover(pointerId, { x: clientX, y: clientY });
      if (giro) mirar(giro.x * SENSIBILIDAD_DEDO, -giro.y * SENSIBILIDAD_DEDO);
      avisarDedos();
    });
    // Sin esto, en iPhone un toque largo abre la lupa y arrastrar desde el borde cambia de página.
    lienzo.addEventListener('touchstart', (evento) => evento.preventDefault(), { passive: false });
  };

  const oprimida = (cual: Tecla) => [...abajo].some((code) => TECLAS[code] === cual);
  const eje = (mas: Tecla, menos: Tecla) => Number(oprimida(mas)) - Number(oprimida(menos));
  const haciaElLado = (pulgar: number) => {
    if (modo === 'monopatin') return 0;
    return eje('derecha', 'izquierda') + pulgar * (modo === 'carro' ? TIMON_DEL_PULGAR : 1);
  };
  return {
    escuchar,
    girar(segundos) {
      // En monopatín, ir de lado es doblar: la mirada gira y él la sigue.
      const dobla =
        modo === 'monopatin' ? eje('derecha', 'izquierda') + suavizar(dedos.empuje().lado) : 0;
      const pide = {
        x: Math.min(Math.max(eje('mirarDerecha', 'mirarIzquierda') + dobla, -1), 1),
        y: eje('mirarArriba', 'mirarAbajo'),
      };
      const { x, y } = girador.avanzar(pide, segundos);
      sinMirar += segundos;
      mirar(x, y);
      return pide.x !== 0 || pide.y !== 0 || !girador.quieto();
    },
    orden: () => {
      const empuje = dedos.empuje();
      return {
        adelante: eje('adelante', 'atras') + empuje.adelante,
        lado: haciaElLado(empuje.lado),
        rumbo,
        correr: oprimida('correr') || empuje.correr,
        monopatin: modo === 'monopatin',
      };
    },
    inclinacion: () => inclinacion,
    montar,
    usarCarro,
    ponerMirada(mirada) {
      ({ rumbo, inclinacion } = mirada);
    },
    sinMirar: () => sinMirar,
  };
}

/** Para torcer del todo no hay que llegar al borde: ahí el pulgar ya no empujaría hacia adelante. */
const TIMON_DEL_PULGAR = 1.6;

/** Un pulgar nunca empuja derecho del todo: cerca del centro casi no dobla. */
const suavizar = (lado: number) => lado * Math.abs(lado);
