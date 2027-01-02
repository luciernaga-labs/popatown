import type { Ciudad, Gente, Opcion, Vestuario } from '../contrato.ts';
import { crearRevisor, metrosEntre, type Revision } from './revision.ts';

export function revisarPoblacion(
  ciudad: Ciudad,
  { problemas, revisarId, revisarPuntos, revisarSuNegocio }: Revision,
): void {
  if (ciudad.gente) {
    revisarGente(ciudad.gente, problemas);
    const conAndenes = ciudad.gente.andenes?.vias ?? [];
    if (new Set(conAndenes).size < conAndenes.length) {
      problemas.push('gente: hay calles repetidas en los andenes.');
    }
    for (const clave of new Set(conAndenes)) {
      if (!ciudad.vias.some(({ id }) => id === clave)) {
        problemas.push(`gente: la calle ${clave} no existe.`);
      }
    }
    for (const { id, en, negocio } of ciudad.gente.puestos ?? []) {
      revisarId(id);
      revisarSuNegocio(id, negocio);
      revisarPuntos(id, [en], 1);
    }
    for (const { id, en, negocio } of ciudad.gente.bailes ?? []) {
      revisarId(id);
      revisarSuNegocio(id, negocio);
      revisarPuntos(id, [en], 1);
    }
    for (const { id, modelo, desde, hasta, negocio } of ciudad.gente.ambulantes ?? []) {
      revisarId(id);
      revisarSuNegocio(id, negocio);
      revisarPuntos(id, [desde, hasta], 2);
      // Arrancar y frenar ocupan dos metros. Con las coordenadas malas ya hay otro aviso.
      if (metrosEntre(desde, hasta) < 2) {
        problemas.push(`${id}: su recorrido debe medir al menos 2 metros.`);
      }
      if (!Object.hasOwn(ciudad.modelos ?? {}, modelo)) {
        problemas.push(`${id}: el modelo ${modelo} no existe.`);
      }
    }
  }
  for (const { id, negocio, vende, vuelta, fila, clientes } of ciudad.gente?.ventas ?? []) {
    revisarId(id);
    revisarSuNegocio(id, negocio);
    revisarPuntos(id, vuelta, 3);
    for (const { descansa } of clientes) revisarPuntos(id, [descansa], 1);
    const venden = [...(ciudad.gente?.puestos ?? []), ...(ciudad.gente?.ambulantes ?? [])];
    if (!venden.some((uno) => uno.id === vende)) problemas.push(`${id}: no existe ${vende}.`);
    if (fila < 1) problemas.push(`${id}: en la fila debe caber alguien.`);
  }
}

function revisarVestuario({ cuerpo, ...rasgos }: Vestuario, problemas: string[]): void {
  crearRevisor(problemas)('gente', 'altura de quien juega', cuerpo.altura);
  for (const [rasgo, opciones] of Object.entries<readonly Opcion<unknown>[]>(rasgos)) {
    if (opciones.length === 0) problemas.push(`gente: no hay de dónde escoger ${rasgo}.`);
    if (new Set(opciones.map(({ clave }) => clave)).size < opciones.length) {
      problemas.push(`gente: hay claves repetidas en ${rasgo}.`);
    }
  }
}

function revisarGente(gente: Gente, problemas: string[]): void {
  const { personajes, densidad, alcance, puestos = [], ambulantes = [], ocupacion = 0 } = gente;
  const queCompran = (gente.ventas ?? []).flatMap(({ id, clientes }) =>
    clientes.map(({ personaje }) => ({ id, personaje })),
  );
  const { bailes = [] } = gente;
  const { andenes, propio } = gente;
  if (propio) revisarVestuario(propio, problemas);
  const revisarMedida = crearRevisor(problemas);
  revisarMedida('gente', 'densidad', densidad);
  revisarMedida('gente', 'alcance', alcance);
  if (andenes) {
    revisarMedida('gente', 'densidad de los andenes', andenes.densidad);
    for (const { trazado, ancho } of andenes.senderos ?? []) {
      revisarMedida('gente', 'ancho de un sendero', ancho);
      if (trazado.length < 2) problemas.push('gente: un sendero necesita al menos dos puntos.');
    }
    if (!(andenes.alcance > alcance)) {
      problemas.push('gente: los andenes deben llegar más lejos que el alcance.');
    }
  }
  if (!(ocupacion >= 0 && ocupacion <= 1)) {
    problemas.push('gente: la ocupación debe estar entre 0 y 1.');
  }
  const todos = Object.entries(personajes);
  if (todos.length === 0) problemas.push('gente: no hay personajes.');
  else if (todos.every(([, { peso }]) => peso === 0)) {
    problemas.push('gente: algún personaje debe tener un peso mayor que cero.');
  }
  for (const [clave, personaje] of todos) {
    const { altura, peso, colores, gorra, morral, bolso, pantaloneta = 0 } = personaje;
    revisarMedida(clave, 'altura', altura);
    if (!(Number.isFinite(peso) && peso >= 0)) {
      problemas.push(`${clave}: el peso no puede ser negativo.`);
    }
    for (const [prenda, opciones] of Object.entries(colores)) {
      if (opciones.length === 0) problemas.push(`${clave}: no tiene colores de ${prenda}.`);
    }
    const esParte = (valor: number) => valor >= 0 && valor <= 1;
    for (const [nombre, prenda] of Object.entries({ gorra, morral, bolso })) {
      if (!prenda) continue;
      if (prenda.colores.length === 0) problemas.push(`${clave}: no tiene colores de ${nombre}.`);
      if (!esParte(prenda.parte)) {
        problemas.push(`${clave}: la parte con ${nombre} debe estar entre 0 y 1.`);
      }
    }
    if (gorra && personaje.sombrero !== undefined) {
      problemas.push(`${clave}: lleva gorra o sombrero, no los dos.`);
    }
    if (pantaloneta > 0 && personaje.falda) {
      problemas.push(`${clave}: lleva falda o pantaloneta, no las dos.`);
    }
    if (!esParte(pantaloneta)) {
      problemas.push(`${clave}: la parte con pantaloneta debe estar entre 0 y 1.`);
    }
  }
  for (const { id, personaje, giro, asiento, rutina } of puestos) {
    if (!Object.hasOwn(personajes, personaje)) {
      problemas.push(`${id}: el personaje ${personaje} no existe.`);
    }
    if (!Number.isFinite(giro)) problemas.push(`${id}: el giro debe ser un número.`);
    revisarMedida(id, 'asiento', asiento);
    if (rutina?.length === 0) problemas.push(`${id}: la rutina no tiene pasos.`);
    for (const { movimiento, segundos } of rutina ?? []) {
      revisarMedida(id, `el tiempo de ${movimiento}`, segundos);
    }
  }
  for (const { id, giro, pulso, figuras, bailarines } of bailes) {
    if (!Number.isFinite(giro)) problemas.push(`${id}: el giro debe ser un número.`);
    revisarMedida(id, 'pulso', pulso);
    if (figuras.length === 0) problemas.push(`${id}: el baile no tiene figuras.`);
    if (bailarines.length === 0) problemas.push(`${id}: no hay quien baile.`);
  }
  const queBailan = bailes.flatMap(({ id, bailarines }) =>
    bailarines.map(({ personaje }) => ({ id, personaje })),
  );
  for (const { id, personaje } of [...ambulantes, ...queBailan, ...queCompran]) {
    if (!Object.hasOwn(personajes, personaje)) {
      problemas.push(`${id}: el personaje ${personaje} no existe.`);
    }
  }
}
