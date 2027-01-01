import type { Ciudad, Coordenada, DibujoPuesto } from '../contrato.ts';

/** Lo que comparten las revisiones de cada tema. Cada una va anotando lo que encuentra en `problemas`. */
export type Revision = ReturnType<typeof crearRevision>;

export function crearRevision(ciudad: Ciudad) {
  const problemas: string[] = [];
  const ids = new Set<string>();

  const revisarId = (id: string) => {
    if (ids.has(id)) problemas.push(`${id}: el id está repetido.`);
    ids.add(id);
  };
  const revisarPuntos = (id: string, puntos: readonly Coordenada[], minimo: number) => {
    if (puntos.length < minimo) problemas.push(`${id}: necesita al menos ${minimo} puntos.`);
    if (!puntos.every(esCoordenada)) problemas.push(`${id}: tiene coordenadas inválidas.`);
  };
  const revisarMedida = crearRevisor(problemas);
  const revisarDibujo = (id: string, { cual, eje }: DibujoPuesto) => {
    if (!Object.hasOwn(ciudad.dibujos ?? {}, cual)) {
      problemas.push(`${id}: el dibujo ${cual} no existe.`);
    }
    if (!eje) return;
    revisarPuntos(id, eje, 2);
    if (new Set(eje.map(String)).size < 2) problemas.push(`${id}: el eje no va a ninguna parte.`);
  };
  const revisarSuNegocio = (id: string, negocio: string | undefined) => {
    if (negocio !== undefined && !Object.hasOwn(ciudad.negocios ?? {}, negocio)) {
      problemas.push(`${id}: el negocio ${negocio} no existe.`);
    }
  };
  return { problemas, revisarId, revisarPuntos, revisarMedida, revisarDibujo, revisarSuNegocio };
}

export function crearRevisor(problemas: string[]) {
  return (id: string, nombre: string, valor: number | undefined) => {
    if (valor !== undefined && !(Number.isFinite(valor) && valor > 0)) {
      problemas.push(`${id}: ${nombre} debe ser mayor que cero.`);
    }
  };
}

/** Aproximado: `ciudad` no conoce la proyección, y para avisar alcanza. */
export const metrosEntre = ([x1, y1]: Coordenada, [x2, y2]: Coordenada) =>
  Math.hypot((x2 - x1) * Math.cos((y1 * Math.PI) / 180), y2 - y1) * 111_320;

function esCoordenada([longitud, latitud]: Coordenada): boolean {
  return Math.abs(longitud) <= 180 && Math.abs(latitud) <= 90;
}

export const colorMalo = (color: number) =>
  !Number.isInteger(color) || color < 0 || color > 0xffffff;

export const entre = (valor: number, minimo: number, maximo: number) =>
  valor >= minimo && valor <= maximo;

export const esHora = (valor: number) => valor >= 0 && valor < 24;

export const vanEnOrden = (horas: readonly number[]) =>
  horas.every((hora, i) => i === 0 || hora > (horas[i - 1] ?? 0));

export const sonDosHoras = (una: number, otra: number) =>
  una !== otra && [una, otra].every((hora) => hora >= 0 && hora < 24);
