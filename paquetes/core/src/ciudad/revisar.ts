import type { Ciudad } from './contrato.ts';
import { revisarFauna } from './revisar/animales.ts';
import { revisarCalendario } from './revisar/calendario.ts';
import { revisarTrafico, revisarVias } from './revisar/calles.ts';
import { revisarDesgaste, revisarEdificios } from './revisar/edificio.ts';
import { revisarPoblacion } from './revisar/gente.ts';
import { revisarIluminacion } from './revisar/luz.ts';
import { revisarArboles, revisarObjetos } from './revisar/objetos.ts';
import { crearRevision, type Revision } from './revisar/revision.ts';
import { revisarDibujos, revisarSuelos, revisarTerreno } from './revisar/suelo.ts';
import { revisarAire } from './revisar/viento.ts';

function revisarLugares(
  { lugares = [], edificios, suelos = [], puentes = [] }: Ciudad,
  { problemas, revisarMedida }: Revision,
): void {
  const hay = new Set([...edificios, ...suelos, ...puentes].map(({ id }) => id));
  const nombres = new Set<string>();
  for (const { nombre, partes, alcance } of lugares) {
    if (nombre.trim() === '') problemas.push(`lugar de ${partes[0]}: no tiene nombre.`);
    if (nombres.has(nombre)) problemas.push(`${nombre}: el lugar está repetido.`);
    nombres.add(nombre);
    revisarMedida(nombre, 'alcance', alcance);
    for (const id of partes) {
      if (!hay.has(id)) problemas.push(`${nombre}: no existe ${id}.`);
    }
  }
}

/** Busca datos que romperían el mundo. Devuelve los problemas encontrados. */
export function revisarCiudad(ciudad: Ciudad): string[] {
  const revision = crearRevision(ciudad);
  const { problemas, revisarPuntos, revisarMedida } = revision;

  revisarPuntos('origen', [ciudad.origen], 1);
  if (ciudad.paseo) {
    const { desde, giro, inclinacion = 0, limite } = ciudad.paseo;
    revisarPuntos('paseo', [desde], 1);
    if (limite) revisarPuntos('paseo', limite, 3);
    if (!Number.isFinite(giro)) problemas.push('paseo: el giro debe ser un número.');
    if (!(Math.abs(inclinacion) <= 90)) problemas.push('paseo: la inclinación va de -90 a 90.');
  }
  revisarLugares(ciudad, revision);
  revisarMedida('estilo', 'pisosPorDefecto', ciudad.estilo.pisosPorDefecto);
  revisarMedida('estilo', 'alturaPiso', ciudad.estilo.alturaPiso);
  if (ciudad.terreno) {
    revisarPuntos('terreno', [ciudad.terreno.esquina], 1);
    revisarTerreno(ciudad.terreno, problemas);
  }
  revisarDesgaste(ciudad, revision);
  revisarTrafico(ciudad, revision);
  revisarDibujos(ciudad, revision);
  revisarEdificios(ciudad, revision);
  revisarVias(ciudad, revision);
  revisarSuelos(ciudad, revision);
  revisarArboles(ciudad, revision);
  revisarObjetos(ciudad, revision);
  revisarIluminacion(ciudad, revision);
  revisarAire(ciudad, revision);
  revisarPoblacion(ciudad, revision);
  revisarCalendario(ciudad, revision);
  revisarFauna(ciudad, revision);
  if (ciudad.creditos.length === 0) problemas.push('Faltan los créditos de los datos.');
  return problemas;
}
