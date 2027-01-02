import { lugar } from '@popatown/popayan/lugar';
import { leerAeropuerto, pedirReporte } from './aeropuerto.ts';
import { averiguarClima, type Clima, vigente } from './clima.ts';
import { leerModelo, pedirModelo } from './modelo.ts';

/** Lo que da Cloudflare y aquí se usa. */
interface Entorno {
  /** Los archivos del sitio. */
  readonly ARCHIVOS: { fetch(pedido: Request): Promise<Response> };
  /** Si se puede ver a otras personas. Apagado, es como si la sala no existiera. */
  readonly OTROS: boolean;
}
interface Contexto {
  /** Deja terminar algo después de responder. */
  waitUntil(tarea: Promise<unknown>): void;
  /** Lo que sale de `entrada.ts`. */
  readonly exports: {
    readonly Sala: {
      getByName(nombre: string): {
        fetch(pedido: Request): Promise<Response>;
        cuantos(): Promise<number>;
      };
    };
  };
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

/** Segundos que se repite la misma cuenta de personas: así muchas visitas juntas despiertan la sala una sola vez. */
const CUENTA = 15;

/** Una sola para todos. */
const SALA = 'popayan';

/** Responde `/tiempo`, `/sala` y `/cuantos`. A las fuentes les llega siempre la misma pregunta, sin nada de quien visita. */
export default {
  async fetch(
    pedido: Request,
    { ARCHIVOS, OTROS }: Entorno,
    contexto: Contexto,
  ): Promise<Response> {
    const { origin, pathname } = new URL(pedido.url);
    if (pathname === '/sala' && OTROS) return entrarALaSala(pedido, origin, contexto);
    if (pathname === '/cuantos' && OTROS) return contar(pedido, `${origin}/cuantos`, contexto);
    if (pathname === '/sala' || pathname === '/cuantos') return new Response(null, { status: 404 });
    // El resto son direcciones que no existen: que respondan igual que siempre.
    if (pathname !== '/tiempo') return ARCHIVOS.fetch(pedido);
    if (pedido.method !== 'GET') return soloGet();
    return Response.json(await traerClima(`${origin}/tiempo`, contexto), {
      headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' },
    });
  },
};

/** Solo desde la página del juego: otro sitio podría conectar a sus visitantes sin que lo supieran. */
async function entrarALaSala(
  pedido: Request,
  origen: string,
  { exports: { Sala } }: Contexto,
): Promise<Response> {
  if (pedido.headers.get('Upgrade')?.toLowerCase() !== 'websocket') {
    return new Response(null, { status: 426, headers: { Upgrade: 'websocket' } });
  }
  if (pedido.headers.get('Origin') !== origen) return new Response(null, { status: 403 });
  return Sala.getByName(SALA).fetch(pedido);
}

const soloGet = () => new Response(null, { status: 405, headers: { Allow: 'GET' } });

/** Cuántas personas hay en la sala: un número, sin nada de nadie ni de quien pregunta. */
async function contar(pedido: Request, clave: string, contexto: Contexto): Promise<Response> {
  if (pedido.method !== 'GET') return soloGet();
  const cache = await caches.open('cuantos').catch(() => undefined);
  const guardada = await cache?.match(clave).catch(() => undefined);
  if (guardada) return guardada;
  const cuantos = await contexto.exports.Sala.getByName(SALA)
    .cuantos()
    .catch(() => undefined);
  if (cuantos === undefined) return new Response(null, { status: 503 });
  const respuesta = Response.json(cuantos, {
    headers: { 'Cache-Control': `max-age=${CUENTA}`, 'X-Content-Type-Options': 'nosniff' },
  });
  if (cache) contexto.waitUntil(cache.put(clave, respuesta.clone()).catch(() => undefined));
  return respuesta;
}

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
