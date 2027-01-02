import { DurableObject } from 'cloudflare:workers';
import { crearReunion, redDe } from './reunion.ts';

/**
 * Le cuenta a cada quien por dónde van los demás. No guarda nada: lo de cada persona va pegado a su conexión, para que
 * la sala pueda dormirse cuando todos están quietos, y se borra cuando se va.
 */
export class Sala extends DurableObject {
  private readonly reunion = crearReunion(() => this.ctx.getWebSockets());

  override fetch(pedido: Request): Response {
    const ahora = Date.now();
    const red = redDe(pedido.headers.get('CF-Connecting-IP') ?? '');
    if (!this.reunion.cabe(ahora, red)) return new Response('La sala está llena', { status: 503 });
    const { 0: suya, 1: nuestra } = new WebSocketPair();
    this.ctx.acceptWebSocket(nuestra);
    this.reunion.recibir(nuestra, ahora, red);
    return new Response(null, { status: 101, webSocket: suya });
  }

  cuantos(): number {
    return this.reunion.cuantos();
  }

  override webSocketMessage(suya: WebSocket, texto: string | ArrayBuffer): void {
    this.reunion.oir(suya, texto, Date.now());
  }

  override webSocketClose(suya: WebSocket): void {
    this.reunion.despedir(suya);
  }

  override webSocketError(suya: WebSocket): void {
    this.reunion.despedir(suya);
  }
}
