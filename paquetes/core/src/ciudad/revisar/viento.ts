import type { Ciudad, FuenteDeHumo, Livianas, Viento } from '../contrato.ts';
import { crearRevisor, entre, esHora, type Revision, vanEnOrden } from './revision.ts';

export function revisarAire(
  ciudad: Ciudad,
  { problemas, revisarId, revisarPuntos, revisarSuNegocio }: Revision,
): void {
  if (ciudad.viento) revisarViento(ciudad.viento, problemas);
  for (const fuente of ciudad.humo ?? []) {
    revisarId(fuente.id);
    revisarPuntos(fuente.id, [fuente.en], 1);
    revisarSuNegocio(fuente.id, fuente.negocio);
    revisarHumo(fuente, problemas);
  }
  if (ciudad.livianas) {
    revisarLivianas(ciudad.livianas, problemas);
    for (const { id, en } of ciudad.livianas.regueros) {
      revisarId(id);
      revisarPuntos(id, [en], 1);
    }
  }
}

function revisarViento({ hacia, fuerzas }: Viento, problemas: string[]): void {
  if (!Number.isFinite(hacia)) problemas.push('viento: hacia debe ser un número.');
  const horas = fuerzas.map(({ hora }) => hora);
  if (!horas.every(esHora) || !vanEnOrden(horas)) {
    problemas.push('viento: las fuerzas deben ir en orden, con horas entre 0 y 24.');
  }
  if (!fuerzas.every(({ fuerza }) => entre(fuerza, 0, 1))) {
    problemas.push('viento: la fuerza debe estar entre 0 y 1.');
  }
}

function revisarHumo({ id, altura, radio }: FuenteDeHumo, problemas: string[]): void {
  if (!(altura >= 0)) problemas.push(`${id}: el humo no puede nacer bajo el piso.`);
  crearRevisor(problemas)(id, 'radio del humo', radio);
}

function revisarLivianas({ cosas, regueros }: Livianas, problemas: string[]): void {
  const revisarMedida = crearRevisor(problemas);
  const ids = cosas.map(({ id }) => id);
  if (new Set(ids).size < ids.length) problemas.push('livianas: hay cosas repetidas.');
  for (const { id, radio, vuela, colores, piezas } of cosas) {
    revisarMedida(id, 'radio', radio);
    if (!entre(vuela, 0, 1)) problemas.push(`${id}: vuela debe estar entre 0 y 1.`);
    if (colores.length === 0 || piezas.length === 0) {
      problemas.push(`${id}: necesita piezas y colores.`);
    }
  }
  for (const { id, radio, cuantas } of regueros) {
    revisarMedida(id, 'radio', radio);
    for (const [cual, cantidad] of Object.entries(cuantas)) {
      if (!ids.includes(cual)) problemas.push(`${id}: no existe ${cual}.`);
      if (!Number.isInteger(cantidad) || cantidad < 0) {
        problemas.push(`${id}: la cantidad de ${cual} debe ser un entero.`);
      }
    }
  }
}
