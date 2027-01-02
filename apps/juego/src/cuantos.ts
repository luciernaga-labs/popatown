/** Milisegundos que se espera la cuenta. Es un adorno: si tarda, no se muestra. */
const PACIENCIA = 4000;

/** Antes de entrar: cuántas personas hay, sin contar a quien mira. Si no hay, o no se sabe, no dice nada. */
export function decirCuantos(personas: unknown): string {
  if (typeof personas !== 'number' || !Number.isInteger(personas) || personas < 1) return '';
  return personas === 1 ? '1 persona caminando ahora' : `${personas} caminando ahora`;
}

/** Ya adentro: uno y los demás. */
export const decirConmigo = (otros: number): string => (otros > 0 ? `Tú y ${otros} más` : '');

/** Le pregunta al sitio cuántas personas hay. Si falla, nada. */
export const pedirCuantos = (): Promise<unknown> =>
  fetch('/cuantos', { credentials: 'omit', signal: AbortSignal.timeout(PACIENCIA) })
    .then((respuesta) => (respuesta.ok ? respuesta.json() : undefined))
    .catch(() => undefined);
