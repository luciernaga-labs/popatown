import { type Ciudad, crearMundo, crearProyeccion, pasarHora } from '@popatown/core';
import type { Escena, Toma } from '@popatown/core/escena';
import { explicar, type Llegada, type Medicion, type Muestra, redactar } from './resumen.ts';

const SEGUNDOS_POR_VISTA = 25;
/** Al final se repite el comienzo de la primera vista, para comparar lo mismo en frío y en caliente. */
const SEGUNDOS_DE_CALOR = 15;
/** Lo primero de cada vista no cuenta: el navegador todavía está subiendo datos. */
const ESPERA = 1000;

export interface Vista {
  readonly nombre: string;
  /** `giro` va de 0 a una vuelta completa, en radianes. */
  readonly toma: (giro: number) => Toma;
  /** Si falta, es siempre la de entrada: así se compara con medidas viejas. Recibe los segundos que van. */
  readonly hora?: (segundos: number) => number;
}

/** Tres vueltas alrededor del origen del mapa: así sirve para cualquier ciudad. */
function crearRecorrido(ciudad: Ciudad): readonly [Vista, ...Vista[]] {
  const { aCoordenada } = crearProyeccion(ciudad.origen);
  const alrededor = (radio: number, giro: number) =>
    aCoordenada({ x: Math.cos(giro) * radio, z: Math.sin(giro) * radio });
  return [
    {
      nombre: 'El parque',
      toma: (giro) => ({
        desde: alrededor(30, giro),
        altura: 17,
        hacia: ciudad.origen,
        alturaHacia: 5,
      }),
    },
    {
      nombre: 'Todo el centro',
      toma: (giro) => ({
        desde: alrededor(450, giro),
        altura: 300,
        hacia: ciudad.origen,
        alturaHacia: 0,
      }),
    },
    {
      nombre: 'Las fachadas',
      toma: (giro) => ({
        desde: alrededor(8, giro),
        altura: 1.65,
        hacia: alrededor(50, giro),
        alturaHacia: 6,
      }),
    },
  ];
}

/** Una vuelta sobre sí mismo desde donde se empieza a caminar. */
function crearArranque(ciudad: Ciudad): Vista {
  const { aCoordenada } = crearProyeccion(ciudad.origen);
  const { x, z, rumbo } = crearMundo(ciudad).jugador;
  return {
    nombre: 'El arranque',
    toma: (giro) => ({
      desde: aCoordenada({ x, z }),
      altura: 1.65,
      hacia: aCoordenada({
        x: x + Math.sin(rumbo + giro) * 40,
        z: z - Math.cos(rumbo + giro) * 40,
      }),
      alturaHacia: 1.65,
    }),
  };
}

/** Lo mismo que el arranque, pero con el día andando: muestra lo que cuesta rehacer las sombras. */
function crearDia(ciudad: Ciudad): Vista {
  const { ritmo } = ciudad.luz ?? {};
  const { hora } = crearMundo(ciudad);
  return {
    ...crearArranque(ciudad),
    nombre: 'El paso del día',
    ...(ritmo ? { hora: (segundos) => pasarHora(hora, segundos, ritmo) } : {}),
  };
}

/**
 * Modo escondido para medir en un equipo real. Nada sale del navegador. `evaluado` es el momento en que
 * terminaron de correr los módulos, y `aparecio`, cuando la ciudad se vio. `propias` son las vistas pesadas
 * que solo tiene esta ciudad.
 */
export function medir(
  escena: Escena,
  ciudad: Ciudad,
  lienzo: HTMLCanvasElement,
  { evaluado, aparecio }: { readonly evaluado: number; readonly aparecio: number },
  propias: readonly Vista[],
): void {
  const bloqueo = observarBloqueo();
  const llegada = leerLlegada(evaluado);
  escena.fijarHora();
  const panel = document.createElement('section');
  panel.id = 'medidor';
  panel.setAttribute('aria-live', 'polite');
  document.body.append(panel);
  // Sin esto, un toque o un clic contaría como caminar.
  lienzo.style.pointerEvents = 'none';

  const ofrecer = (...contenido: Node[]) => {
    panel.className = '';
    panel.replaceChildren(...contenido);
  };
  const empezar = async () => {
    const aviso = parrafo('');
    // La cuenta cambia cada segundo: leerla en voz alta sería puro ruido.
    aviso.setAttribute('aria-live', 'off');
    panel.className = 'midiendo';
    panel.replaceChildren(aviso);
    const fin = new AbortController();
    const interrumpir = (motivo: string) => () => fin.abort(new Interrupcion(motivo));
    const { signal } = fin;
    document.addEventListener(
      'visibilitychange',
      interrumpir('La página dejó de verse durante la prueba.'),
      { signal },
    );
    lienzo.addEventListener(
      'webglcontextlost',
      interrumpir('El equipo se quedó sin memoria gráfica durante la prueba.'),
      { signal },
    );
    const pantalla = await mantenerPantalla();
    try {
      const datos = await recorrer(escena, ciudad, propias, signal, (faltan) => {
        aviso.textContent = `Midiendo, no toques la pantalla. Faltan ${faltan} segundos.`;
      });
      const medicion: Medicion = {
        ...datos,
        ...bloqueo(),
        llegada,
        primerDibujo: aparecio,
        navegador: navigator.userAgent,
      };
      ofrecer(...mostrarResultado(medicion), boton('Repetir', empezar));
    } catch (error) {
      if (!(error instanceof Interrupcion)) throw error;
      ofrecer(titulo('La prueba se cortó'), parrafo(error.message), boton('Repetir', empezar));
    } finally {
      fin.abort();
      await pantalla?.release();
      escena.soltar();
    }
  };

  ofrecer(
    titulo('Prueba de fluidez'),
    parrafo(
      'La cámara recorre la ciudad sola durante casi tres minutos y al final verás el resultado. Nada se envía.',
    ),
    parrafo(
      'Antes de empezar, quita el ahorro de batería, cierra las otras aplicaciones y no toques la pantalla.',
    ),
    boton('Empezar', empezar),
  );
}

class Interrupcion extends Error {}

async function recorrer(
  escena: Escena,
  ciudad: Ciudad,
  propias: readonly Vista[],
  signal: AbortSignal,
  avisar: (faltan: number) => void,
): Promise<Pick<Medicion, 'vistas' | 'calor'>> {
  const recorrido = crearRecorrido(ciudad);
  let faltan = (recorrido.length + propias.length + 2) * SEGUNDOS_POR_VISTA + SEGUNDOS_DE_CALOR;
  const { hora } = crearMundo(ciudad);
  const pasar = async (vista: Vista, segundos: number) => {
    escena.fijarHora(hora);
    const alEmpezar = faltan;
    const muestra = await mostrarVista(escena, vista, segundos, signal, (pasaron) => {
      const quedan = alEmpezar - pasaron;
      if (quedan !== faltan) avisar(quedan);
      faltan = quedan;
    });
    faltan = alEmpezar - segundos;
    return muestra;
  };

  avisar(faltan);
  const vistas: Muestra[] = [];
  for (const vista of recorrido) vistas.push(await pasar(vista, SEGUNDOS_POR_VISTA));
  const final = await pasar(recorrido[0], SEGUNDOS_DE_CALOR);
  // Va después del calor: así lo demás se compara con las medidas de antes.
  const arranque = await pasar(crearArranque(ciudad), SEGUNDOS_POR_VISTA);
  const pesadas: Muestra[] = [];
  for (const vista of propias) pesadas.push(await pasar(vista, SEGUNDOS_POR_VISTA));
  const dia = await pasar(crearDia(ciudad), SEGUNDOS_POR_VISTA);
  return {
    vistas: [...vistas, arranque, ...pesadas, dia],
    calor: {
      antes: primeros(vistas[0]?.intervalos ?? [], SEGUNDOS_DE_CALOR * 1000 - ESPERA),
      despues: final.intervalos,
    },
  };
}

/** Pinta sin parar. La cámara va según el reloj, para que todos los equipos vean lo mismo. */
function mostrarVista(
  escena: Escena,
  { nombre, toma, hora }: Vista,
  segundos: number,
  signal: AbortSignal,
  avanzar: (pasaron: number) => void,
): Promise<Muestra> {
  const intervalos: number[] = [];
  const trabajo: number[] = [];
  return new Promise((listo, cortar) => {
    let inicio: number | undefined;
    let anterior = 0;
    const cuadro = (ahora: number) => {
      if (signal.aborted) return cortar(signal.reason);
      inicio ??= ahora;
      const paso = ahora - inicio;
      if (paso > ESPERA) intervalos.push(ahora - anterior);
      anterior = ahora;
      if (paso >= segundos * 1000) {
        return listo({ nombre, intervalos, trabajo, contadores: escena.contar() });
      }
      const antes = performance.now();
      if (hora) escena.fijarHora(hora(paso / 1000));
      escena.mover(toma((paso / (SEGUNDOS_POR_VISTA * 1000)) * Math.PI * 2));
      if (paso > ESPERA) trabajo.push(performance.now() - antes);
      avanzar(Math.floor(paso / 1000));
      requestAnimationFrame(cuadro);
    };
    requestAnimationFrame(cuadro);
  });
}

/** Los cuadros que caben en los primeros `ms`. */
function primeros(intervalos: readonly number[], ms: number): number[] {
  let suma = 0;
  return intervalos.filter((intervalo) => {
    suma += intervalo;
    return suma <= ms;
  });
}

/** Lo que pasó antes de empezar a armar la ciudad. */
function leerLlegada(evaluado: number): Llegada {
  const [pagina] = performance.getEntriesByType('navigation');
  const codigo = performance
    .getEntriesByType('resource')
    .filter((recurso) => recurso instanceof PerformanceResourceTiming)
    .filter(({ name }) => name.includes('.js') || name.includes('.ts'));
  const bajado = Math.max(...codigo.map(({ responseEnd }) => responseEnd), 0);
  return {
    pagina: pagina instanceof PerformanceNavigationTiming ? pagina.responseEnd : 0,
    bajado,
    evaluado,
    kilobytes: codigo.reduce((suma, { transferSize }) => suma + transferSize, 0) / 1024,
  };
}

/** Mira la carga desde ya y entrega lo que alcanzó a ver. */
function observarBloqueo(): () => Pick<Medicion, 'bloqueo'> {
  let bloqueo: number | undefined;
  if (PerformanceObserver.supportedEntryTypes.includes('longtask')) {
    bloqueo = 0;
    const vigia = new PerformanceObserver((lista) => {
      for (const { duration } of lista.getEntries()) bloqueo = Math.max(bloqueo ?? 0, duration);
    });
    vigia.observe({ type: 'longtask', buffered: true });
  }
  return () => (bloqueo === undefined ? {} : { bloqueo });
}

/** Sin esto, muchos celulares apagan la pantalla a los 30 segundos. Si no se puede, se mide igual. */
async function mantenerPantalla(): Promise<WakeLockSentinel | undefined> {
  try {
    return await navigator.wakeLock.request('screen');
  } catch {
    return undefined;
  }
}

function mostrarResultado(medicion: Medicion): Node[] {
  const texto = document.createElement('textarea');
  texto.readOnly = true;
  texto.value = redactar(medicion);
  texto.setAttribute('aria-label', 'Resultado completo');
  const [fluidez = '', ...detalles] = explicar(medicion);
  const copiar = boton('Copiar resultado', async () => {
    try {
      await navigator.clipboard.writeText(texto.value);
      copiar.textContent = 'Copiado';
    } catch {
      texto.select();
      copiar.textContent = 'Cópialo a mano: ya está seleccionado';
    }
  });
  return [
    titulo(fluidez),
    parrafo(detalles.join(' ')),
    parrafo('Copia el resultado y pégalo en el chat. Escribe también qué celular es.'),
    copiar,
    texto,
  ];
}

function titulo(texto: string): HTMLElement {
  const h1 = document.createElement('h1');
  h1.textContent = texto;
  return h1;
}

function parrafo(texto: string): HTMLElement {
  const p = document.createElement('p');
  p.textContent = texto;
  return p;
}

function boton(texto: string, accion: () => void): HTMLButtonElement {
  const elemento = document.createElement('button');
  elemento.type = 'button';
  elemento.textContent = texto;
  elemento.addEventListener('click', accion);
  return elemento;
}
