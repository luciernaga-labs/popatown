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
  revisarPuntos('vista', [ciudad.vista.desde], 1);
  revisarMedida('vista', 'altura', ciudad.vista.altura);
  revisarMedida('estilo', 'pisosPorDefecto', ciudad.estilo.pisosPorDefecto);
  revisarMedida('estilo', 'alturaPiso', ciudad.estilo.alturaPiso);
  if (ciudad.edificios.length === 0) problemas.push('La ciudad no tiene edificios.');
  for (const { id, contorno, patios = [], altura, pisos, fachada } of ciudad.edificios) {
    revisarId(id);
    for (const anillo of [contorno, ...patios]) revisarPuntos(id, anillo, 3);
    revisarMedida(id, 'altura', altura);
    revisarMedida(id, 'pisos', pisos);
    if (fachada?.cupula) {
      revisarPuntos(id, [fachada.cupula.centro], 1);
      revisarMedida(id, 'radio de la cúpula', fachada.cupula.radio);
      revisarMedida(id, 'arranque de la cúpula', fachada.cupula.arranque);
    }
    for (const frente of fachada?.frentes ?? []) {
      if (frente.pisos.length === 0)
        problemas.push(`${id}: el frente ${frente.mira} no tiene pisos.`);
      for (const { cantidad } of frente.pisos) revisarMedida(id, 'cantidad de vanos', cantidad);
      if (frente.reloj && (frente.pisos.at(-1)?.cantidad ?? 0) % 2 === 1) {
        problemas.push(`${id}: el reloj queda encima del vano del centro.`);
      }
    }
  }
  if (ciudad.vista.encuadre.length === 0) problemas.push('vista: no encuadra ningún edificio.');
  for (const id of ciudad.vista.encuadre) {
    if (!ciudad.edificios.some((edificio) => edificio.id === id)) {
      problemas.push(`vista: encuadra ${id}, que no existe.`);
    }
  }
  for (const { id, trazado, ancho } of ciudad.vias) {
    revisarId(id);
    revisarPuntos(id, trazado, 2);
    revisarMedida(id, 'ancho', ancho);
  }
  for (const { id, contorno, huecos = [], nivel = 0 } of ciudad.suelos ?? []) {
    revisarId(id);
    for (const anillo of [contorno, ...huecos]) revisarPuntos(id, anillo, 3);
    if (!Number.isFinite(nivel)) problemas.push(`${id}: el nivel debe ser un número.`);
  }
  if (ciudad.creditos.length === 0) problemas.push('Faltan los créditos de los datos.');
  return problemas;
}

function esCoordenada([longitud, latitud]: Coordenada): boolean {
  return Math.abs(longitud) <= 180 && Math.abs(latitud) <= 90;
}
