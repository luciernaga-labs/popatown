import type { Llegada } from '@popatown/core/escena';

/** Un número corto y sin adornos: ni `1e9`, ni `Infinity`, ni espacios. */
const NUMERO = /^-?\d{1,3}(?:\.\d{1,8})?$/;
const EN_EL_PUENTE = 'puente';

/**
 * Lee `-76.606393,2.441685,197,5`: longitud, latitud, hacia dónde mira y cuánto hacia arriba, en grados. Si va por encima
 * de un puente, termina en `,puente`. Si algo no se entiende, no hay llegada. Que el sitio exista y esté libre lo revisa
 * la escena.
 */
export function leerAqui(texto: string | null): Llegada | undefined {
  const partes = texto?.split(',') ?? [];
  const sobra = partes.splice(4);
  if (sobra.length > 1 || (sobra[0] ?? EN_EL_PUENTE) !== EN_EL_PUENTE) return undefined;
  if (partes.length !== 4 || !partes.every((parte) => NUMERO.test(parte))) return undefined;
  const [longitud = 0, latitud = 0, giro = 0, inclinacion = 0] = partes.map(Number);
  if (Math.abs(longitud) > 180 || Math.abs(latitud) > 85) return undefined;
  if (Math.abs(giro) > 360 || Math.abs(inclinacion) > 80) return undefined;
  return {
    desde: [longitud, latitud],
    giro,
    inclinacion,
    ...(sobra.length > 0 && { arriba: true }),
  };
}

/** La dirección que abre ahí mismo, mirando igual y a esa hora. No lleva nada más: ni quién la hizo ni de dónde venía. */
export function escribirAqui(
  sitio: string,
  { desde, giro, inclinacion = 0, arriba, hora }: Llegada & { readonly hora: number },
): string {
  const [longitud, latitud] = desde.map((grados) => grados.toFixed(6));
  const mira = ((Math.round(giro) % 360) + 360) % 360;
  const partes = [longitud, latitud, mira, Math.round(inclinacion) || 0];
  const minutos = Math.floor(hora * 60 + 0.001) % 1440;
  const dosCifras = (numero: number) => String(numero).padStart(2, '0');
  const reloj = `${dosCifras(Math.floor(minutos / 60))}:${dosCifras(minutos % 60)}`;
  // A mano y no con URLSearchParams, que volvería %2C cada coma. Todo son números y comas.
  return `${sitio}/?aqui=${partes.join(',')}${arriba ? `,${EN_EL_PUENTE}` : ''}&hora=${reloj}`;
}
