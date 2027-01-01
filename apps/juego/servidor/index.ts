import { lugar } from '@popatown/popayan/lugar';
import { leerAeropuerto, pedirReporte } from './aeropuerto.ts';
import { averiguarClima, type Clima, vigente } from './clima.ts';
import { leerModelo, pedirModelo } from './modelo.ts';

/** Lo que da Cloudflare y aquí se usa. */
interface Entorno {
  /** Los archivos del sitio. */
  readonly ARCHIVOS: { fetch(pedido: Request): Promise<Response> };
}
interface Contexto {
  /** Deja terminar algo después de responder. */
  waitUntil(tarea: Promise<unknown>): void;
}

interface Guardado {
  readonly clima: Clima;
  /** Cuándo se preguntó por última vez, aunque ninguna fuente haya servido. */
  readonly consultado: number;
}

/** Milisegundos antes de volver a preguntarles a las fuentes. */
const REPOSO = 10 * 60_000;
/** Milisegundos que se le esperan a cada fuente. */
const PACIENCIA = 3000;
/** Segundos que dura guardado: más que los 90 minutos en que un dato todavía sirve. */
const SE_GUARDA = 2 * 3600;

/** Solo responde `/tiempo`. A las fuentes les llega siempre la misma pregunta, sin nada de quien visita. */
export default {
  async fetch(pedido: Request, { ARCHIVOS }: Entorno, contexto: Contexto): Promise<Response> {
    const { origin, pathname } = new URL(pedido.url);
    // El resto son direcciones que no existen: que respondan igual que siempre.
    if (pathname !== '/tiempo') return ARCHIVOS.fetch(pedido);
    if (pedido.method !== 'GET') {
      return new Response(null, { status: 405, headers: { Allow: 'GET' } });
    }
    return Response.json(await traerClima(`${origin}/tiempo`, contexto), {
      headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' },
    });
  },
};

async function traerClima(clave: string, contexto: Contexto): Promise<Clima> {
  const ahora = Date.now();
  // Si la caché falla, se pregunta de nuevo.
  const cache = await caches.open('clima').catch(() => undefined);
  const guardado = await cache
    ?.match(clave)
    .then((respuesta) => respuesta?.json() as Promise<Guardado> | undefined)
    .catch(() => undefined);
  if (
    guardado &&
    ahora - guardado.consultado < REPOSO &&
    vigente(Date.parse(guardado.clima.hora), ahora)
  ) {
    return guardado.clima;
  }

  const clima = await averiguarClima(
    ahora,
    lugar.utc,
    {
      aeropuerto: async () => leerAeropuerto(await pedir(pedirReporte(lugar.clima.estacion))),
      'open-meteo': async () =>
        leerModelo(await pedir(pedirModelo(lugar.clima.latitud, lugar.clima.longitud)), ahora),
    },
    guardado?.clima,
  );
  if (cache) {
    const nuevo: Guardado = { clima, consultado: ahora };
    const respuesta = Response.json(nuevo, {
      headers: { 'Cache-Control': `max-age=${SE_GUARDA}` },
    });
    contexto.waitUntil(cache.put(clave, respuesta).catch(() => undefined));
  }
  return clima;
}

async function pedir(direccion: string): Promise<unknown> {
  const respuesta = await fetch(direccion, {
    headers: { Accept: 'application/json' },
    signal: AbortSignal.timeout(PACIENCIA),
  });
  if (!respuesta.ok) throw new Error(`Respondió ${respuesta.status}`);
  return respuesta.json();
}
