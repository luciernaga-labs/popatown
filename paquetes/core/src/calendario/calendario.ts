import type { Dia, Fecha, Festivo } from '../ciudad/contrato.ts';
import { aFecha, deFecha, diaDeLaSemana, pascua } from './fecha.ts';

/** Como qué día de la semana se comporta la ciudad en esa fecha: un festivo es como un domingo. */
export type Calendario = (fecha: Fecha) => Dia;

/** Recuerda los días que ya le preguntaron: el mundo pregunta en cada paso. */
export function crearCalendario(festivos: readonly Festivo[] = []): Calendario {
  const sabidos = new Map<Fecha, Dia>();
  return (fecha) => {
    const sabido = sabidos.get(fecha);
    if (sabido) return sabido;
    const dia = esFestivo(festivos, fecha) ? 'domingo' : diaDeLaSemana(fecha);
    sabidos.set(fecha, dia);
    return dia;
  };
}

export const esFestivo = (festivos: readonly Festivo[], fecha: Fecha): boolean =>
  festivos.some((festivo) => {
    const { ano } = deFecha(fecha);
    if ('trasPascua' in festivo) return fecha === pascua(ano) + festivo.trasPascua;
    // Uno de finales de diciembre se puede correr hasta enero.
    return [ano - 1, ano].some((suyo) => seDescansa(festivo, suyo) === fecha);
  });

function seDescansa(
  {
    mes,
    dia,
    alLunes = false,
    desde = Number.NEGATIVE_INFINITY,
  }: Extract<Festivo, { mes: number }>,
  ano: number,
): Fecha | undefined {
  if (ano < desde) return undefined;
  let fecha = aFecha(ano, mes, dia);
  while (alLunes && diaDeLaSemana(fecha) !== 'lunes') fecha++;
  return fecha;
}
