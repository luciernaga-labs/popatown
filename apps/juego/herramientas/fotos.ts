import { spawn } from 'node:child_process';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Toma } from '@popatown/core/escena';

const JUEGO = process.env['JUEGO'] ?? 'http://localhost:5173';
const CHROME =
  process.env['CHROME'] ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
export interface Pantalla {
  readonly nombre: string;
  readonly width: number;
  readonly height: number;
  readonly deviceScaleFactor: number;
  readonly mobile: boolean;
}

const PANTALLAS: readonly Pantalla[] = [
  { nombre: 'computador', width: 1200, height: 800, deviceScaleFactor: 1, mobile: false },
  { nombre: 'celular', width: 375, height: 812, deviceScaleFactor: 2, mobile: true },
];

/** Las mismas piezas que usa el juego, en un lienzo propio: así se puede poner la cámara donde sea. */
const PREPARAR = `(async () => {
  const { crearEscena } = await import('/@id/@popatown/core/escena');
  const { popayan } = await import('/@id/@popatown/popayan');
  const lienzo = document.createElement('canvas');
  lienzo.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;z-index:99';
  document.body.append(lienzo);
  window.escena = await crearEscena(lienzo, popayan);
  // Sin esto el día avanza y dos capturas no se podrían comparar.
  window.escena.fijarHora();
  await new Promise((listo) => setTimeout(listo, 500));
})()`;

/** Toma cada vista en cada pantalla (si no se dicen, computador y celular) con un Chrome sin ventana. El juego debe estar abierto. */
export async function tomarFotos(
  vistas: Readonly<Record<string, Toma>>,
  prefijo: string,
  pantallas = PANTALLAS,
): Promise<string[]> {
  const pagina = await fetch(JUEGO).then(
    (respuesta) => respuesta.text(),
    () => '',
  );
  // En ese puerto puede estar abierto otro proyecto.
  if (!pagina.includes('<title>Popatown')) {
    throw new Error(
      `Popatown no está en ${JUEGO}. Ábrelo con «pnpm dev» y pasa su dirección en JUEGO.`,
    );
  }
  const perfil = await mkdtemp(join(tmpdir(), 'fachadas-'));
  const chrome = spawn(CHROME, [
    '--headless=new',
    '--remote-debugging-port=0',
    '--no-first-run',
    `--user-data-dir=${perfil}`,
    'about:blank',
  ]);
  const cerrado = new Promise((listo) => {
    chrome.once('close', listo);
    chrome.once('error', listo);
  });
  try {
    const puerto = await new Promise<string>((listo, falla) => {
      let salida = '';
      chrome.once('error', falla);
      chrome.stderr.on('data', (parte) => {
        salida += parte;
        const hallado = salida.match(/ws:\/\/([^/\s]+)/)?.[1];
        if (hallado) listo(hallado);
      });
      setTimeout(() => falla(new Error('Chrome no abrió en 20 segundos.')), 20_000).unref();
    });
    const rutas: string[] = [];
    for (const { nombre, ...pantalla } of pantallas) {
      const { pedir, cerrar } = await abrirHoja(puerto);
      await pedir('Emulation.setDeviceMetricsOverride', pantalla);
      await pedir('Emulation.setTouchEmulationEnabled', { enabled: pantalla.mobile });
      // Quietos la gente y el viento, dos capturas de la misma vista se pueden comparar.
      const features = [{ name: 'prefers-reduced-motion', value: 'reduce' }];
      await pedir('Emulation.setEmulatedMedia', { features });
      await pedir('Page.navigate', { url: JUEGO });
      await esperar(3000);
      await pedir('Runtime.evaluate', { expression: PREPARAR, awaitPromise: true });
      for (const [vista, toma] of Object.entries(vistas)) {
        const expression = `window.escena.mover(${JSON.stringify(toma)})`;
        await pedir('Runtime.evaluate', { expression });
        await esperar(400);
        const { data } = await pedir('Page.captureScreenshot', { format: 'jpeg', quality: 82 });
        const ruta = `${prefijo}-${vista}-${nombre}.jpg`;
        await writeFile(ruta, Buffer.from(String(data), 'base64'));
        rutas.push(ruta);
      }
      cerrar();
    }
    return rutas;
  } finally {
    chrome.kill();
    await cerrado;
    await rm(perfil, { recursive: true, force: true, maxRetries: 5 });
  }
}

const esperar = (milisegundos: number) => new Promise((listo) => setTimeout(listo, milisegundos));

interface Respuesta {
  readonly id?: number;
  readonly error?: { readonly message: string };
  readonly result?: Readonly<Record<string, unknown>>;
}

/** Una pestaña que recibe órdenes por el protocolo de depuración de Chrome. */
async function abrirHoja(puerto: string) {
  const hoja = await fetch(`http://${puerto}/json/new?about:blank`, { method: 'PUT' });
  const { webSocketDebuggerUrl } = (await hoja.json()) as { webSocketDebuggerUrl: string };
  const canal = new WebSocket(webSocketDebuggerUrl);
  await new Promise((listo, falla) => {
    canal.addEventListener('open', listo);
    canal.addEventListener('error', falla);
  });
  const pendientes = new Map<number, (respuesta: Respuesta) => void>();
  canal.addEventListener('message', ({ data }) => {
    const respuesta = JSON.parse(String(data)) as Respuesta;
    if (respuesta.id !== undefined) pendientes.get(respuesta.id)?.(respuesta);
  });
  let ultimo = 0;
  const pedir = async (method: string, params: object) => {
    const id = ++ultimo;
    const { error, result = {} } = await new Promise<Respuesta>((listo) => {
      pendientes.set(id, listo);
      canal.send(JSON.stringify({ id, method, params }));
    });
    pendientes.delete(id);
    if (error) throw new Error(`${method}: ${error.message}`);
    if (result['exceptionDetails']) throw new Error(JSON.stringify(result['exceptionDetails']));
    return result;
  };
  return { pedir, cerrar: () => canal.close() };
}
