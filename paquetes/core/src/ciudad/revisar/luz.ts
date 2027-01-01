import type { Alumbrado, Ciudad, Detalle, Foco, Horario, Luz } from '../contrato.ts';
import { MAXIMO_DE_GRUPOS } from '../limites.ts';
import {
  colorMalo,
  crearRevisor,
  entre,
  esHora,
  type Revision,
  sonDosHoras,
  vanEnOrden,
} from './revision.ts';

export function revisarIluminacion(
  ciudad: Ciudad,
  { problemas, revisarId, revisarPuntos }: Revision,
): void {
  if (ciudad.luz) revisarLuz(ciudad.luz, problemas);
  for (const { id, en } of ciudad.luz?.alumbrado?.focos ?? []) {
    revisarId(id);
    revisarPuntos(id, [en], 1);
  }
  revisarAlumbrado(ciudad, problemas);
}

function revisarLuz(luz: Luz, problemas: string[]): void {
  const { utc, diaDelAno, entrada, ritmo, nubes: viaje, ambientes } = luz;
  if (!entre(utc, -12, 14)) problemas.push('luz: utc debe estar entre -12 y 14.');
  if (!entre(diaDelAno, 1, 366)) problemas.push('luz: el día del año debe estar entre 1 y 366.');
  if (!esHora(entrada)) problemas.push('luz: la hora de entrada debe estar entre 0 y 24.');
  if (!ritmo.every(({ desde }) => esHora(desde)) || !vanEnOrden(ritmo.map(({ desde }) => desde))) {
    problemas.push('luz: el ritmo debe ir en orden, con horas entre 0 y 24.');
  }
  if (!ritmo.every(({ segundosPorHora }) => segundosPorHora > 0)) {
    problemas.push('luz: una hora debe durar más de cero segundos.');
  }
  if (!viaje.vueltas.every(Number.isInteger)) {
    problemas.push('luz: las nubes deben dar vueltas enteras.');
  }
  if (!vanEnOrden(ambientes.map(({ hora }) => hora))) {
    problemas.push('luz: los ambientes deben ir en orden de hora.');
  }
  for (const { hora, sol, relleno, rebote, nubes, exposicion } of ambientes) {
    const id = `luz de las ${hora}`;
    if (!esHora(hora)) problemas.push(`${id}: la hora debe estar entre 0 y 24.`);
    const intensidades = [sol.intensidad, relleno.intensidad, rebote?.intensidad ?? 0];
    if (!intensidades.every((valor) => valor >= 0)) {
      problemas.push(`${id}: una intensidad es negativa.`);
    }
    if (rebote && !(Math.hypot(...rebote.desde) > 0)) {
      problemas.push(`${id}: el rebote no tiene dirección.`);
    }
    if (!entre(nubes.cantidad, 0, 1)) {
      problemas.push(`${id}: la cantidad de nubes debe estar entre 0 y 1.`);
    }
    if (!(exposicion > 0)) {
      problemas.push(`${id}: la exposición debe ser mayor que cero.`);
    }
  }
}

function revisarAlumbrado(ciudad: Ciudad, problemas: string[]): void {
  const alumbrado = ciudad.luz?.alumbrado;
  const revisarMedida = crearRevisor(problemas);
  for (const [id, foco] of focosDe(ciudad)) {
    revisarMedida(id, 'radio del foco', foco.radio);
    if (!((foco.fuerza ?? 1) >= 0)) problemas.push(`${id}: la fuerza del foco es negativa.`);
    revisarMedida(id, 'altura de la lámpara', foco.lampara?.altura);
    revisarMedida(id, 'radio de la lámpara', foco.lampara?.radio);
    if (alumbrado && !Object.hasOwn(alumbrado.grupos, foco.grupo)) {
      problemas.push(`${id}: el grupo de focos ${foco.grupo} no existe.`);
    }
  }
  if (alumbrado) revisarGrupos(alumbrado, ciudad, problemas);
}

function revisarGrupos({ grupos, ventanas }: Alumbrado, ciudad: Ciudad, problemas: string[]): void {
  const revisarMedida = crearRevisor(problemas);
  if (Object.keys(grupos).length > MAXIMO_DE_GRUPOS) {
    problemas.push(`alumbrado: caben máximo ${MAXIMO_DE_GRUPOS} grupos.`);
  }
  for (const [clave, { color, intensidad, horario, alturas }] of Object.entries(grupos)) {
    if (colorMalo(color)) problemas.push(`${clave}: el color debe estar entre 0 y 0xffffff.`);
    revisarMedida(clave, 'intensidad', intensidad);
    revisarHorario(clave, horario, problemas);
    const [desde, lleno, baja, hasta] = alturas;
    if (!(desde < lleno && lleno <= baja && baja < hasta)) {
      problemas.push(`${clave}: las alturas de la luz no van de abajo hacia arriba.`);
    }
  }
  if (!ventanas) return;
  const { color, parte, horario, edificios } = ventanas;
  if (colorMalo(color)) problemas.push('ventanas: el color debe estar entre 0 y 0xffffff.');
  if (!(parte >= 0 && parte <= 1)) problemas.push('ventanas: la parte debe estar entre 0 y 1.');
  revisarHorario('ventanas', horario, problemas);
  const conocidos = new Set(ciudad.edificios.map(({ id }) => id));
  for (const id of edificios) {
    if (!conocidos.has(id)) problemas.push(`ventanas: el edificio ${id} no existe.`);
  }
}

function revisarHorario(id: string, { prende, apaga, demora }: Horario, problemas: string[]): void {
  if (!sonDosHoras(prende, apaga)) {
    problemas.push(`${id}: prende y apaga deben ser dos horas distintas, entre 0 y 24.`);
  }
  if (!(demora >= 0 && demora < (apaga - prende + 24) % 24)) {
    problemas.push(`${id}: la demora debe ser menor que lo que dura encendido.`);
  }
}

function focosDe({ modelos = {}, edificios, luz }: Ciudad): (readonly [string, Foco])[] {
  const deDetalles = (id: string, detalles: readonly Detalle[]): (readonly [string, Foco])[] =>
    detalles.flatMap((detalle) => {
      if (detalle.tipo === 'vano') return deDetalles(id, detalle.dentro ?? []);
      return detalle.tipo === 'adorno' && detalle.foco ? [[id, detalle.foco] as const] : [];
    });
  return [
    ...Object.entries(modelos).flatMap(([clave, { focos = [] }]) =>
      focos.map((foco) => [clave, foco] as const),
    ),
    ...edificios.flatMap(({ id, fachada }) =>
      (fachada ? [fachada, ...(fachada.cuerpos ?? [])] : [])
        .flatMap(({ frentes }) => frentes)
        .flatMap(({ detalles = [] }) => deDetalles(id, detalles)),
    ),
    ...(luz?.alumbrado?.focos ?? []).map((foco) => [foco.id, foco] as const),
  ];
}
