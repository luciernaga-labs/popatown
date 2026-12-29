import type { Ciudad, Coordenada } from './contrato.ts';

/** Busca datos que romperían el mundo. Devuelve los problemas encontrados. */
export function revisarCiudad(ciudad: Ciudad): string[] {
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
  const revisarMedida = (id: string, nombre: string, valor: number | undefined) => {
    if (valor !== undefined && !(Number.isFinite(valor) && valor > 0)) {
      problemas.push(`${id}: ${nombre} debe ser mayor que cero.`);
    }
  };

  revisarPuntos('origen', [ciudad.origen], 1);
  revisarMedida('estilo', 'pisosPorDefecto', ciudad.estilo.pisosPorDefecto);
  revisarMedida('estilo', 'alturaPiso', ciudad.estilo.alturaPiso);
  if (ciudad.edificios.length === 0) problemas.push('La ciudad no tiene edificios.');
  for (const { id, contorno, altura, pisos } of ciudad.edificios) {
    revisarId(id);
    revisarPuntos(id, contorno, 3);
    revisarMedida(id, 'altura', altura);
    revisarMedida(id, 'pisos', pisos);
  }
  for (const { id, trazado, ancho } of ciudad.vias) {
    revisarId(id);
    revisarPuntos(id, trazado, 2);
    revisarMedida(id, 'ancho', ancho);
  }
  if (ciudad.creditos.length === 0) problemas.push('Faltan los créditos de los datos.');
  return problemas;
}

function esCoordenada([longitud, latitud]: Coordenada): boolean {
  return Math.abs(longitud) <= 180 && Math.abs(latitud) <= 90;
}
