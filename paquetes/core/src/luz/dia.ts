import type { Ambiente, Luz, Ritmo } from '../ciudad/contrato.ts';

/** La hora que será después de esos segundos reales. */
export function pasarHora(hora: number, segundos: number, ritmo: readonly Ritmo[]): number {
  // Antes del primero sigue el último, que viene de la noche anterior.
  const { segundosPorHora } =
    ritmo.findLast(({ desde }) => desde <= hora) ?? ritmo.at(-1) ?? QUIETO;
  return (hora + segundos / segundosPorHora) % 24;
}

const QUIETO = { segundosPorHora: Number.POSITIVE_INFINITY };

/** Segundos reales que dura el día completo. */
export const duracionDelDia = (ritmo: readonly Ritmo[]): number =>
  ritmo.reduce((suma, { desde, segundosPorHora }, i) => {
    const hasta = ritmo[i + 1]?.desde ?? (ritmo[0]?.desde ?? 0) + 24;
    return suma + (hasta - desde) * segundosPorHora;
  }, 0);

/** Cómo se ve la ciudad a cualquier hora: mezcla el momento anterior y el siguiente. */
export function mezclarAmbientes({ ambientes }: Pick<Luz, 'ambientes'>, hora: number): Ambiente {
  const ultimo = ambientes.at(-1) ?? ambientes[0];
  const siguiente = ambientes.findIndex((uno) => uno.hora > hora);
  const a = siguiente === -1 ? ultimo : (ambientes[siguiente - 1] ?? ultimo);
  const b = ambientes[siguiente] ?? ambientes[0];
  // La noche cruza las 24.
  const tramo = (b.hora - a.hora + 24) % 24;
  const parte = tramo === 0 ? 0 : ((hora - a.hora + 24) % 24) / tramo;

  const numero = (uno: number, otro: number) => uno + (otro - uno) * parte;
  const color = (uno: number, otro: number) => mezclarColor(uno, otro, parte);
  const rebote = mezclarRebote(a.rebote, b.rebote, numero, color);
  return {
    hora,
    sol: {
      color: color(a.sol.color, b.sol.color),
      intensidad: numero(a.sol.intensidad, b.sol.intensidad),
    },
    relleno: {
      cielo: color(a.relleno.cielo, b.relleno.cielo),
      piso: color(a.relleno.piso, b.relleno.piso),
      intensidad: numero(a.relleno.intensidad, b.relleno.intensidad),
    },
    ...(rebote ? { rebote } : {}),
    cielo: {
      alto: color(a.cielo.alto, b.cielo.alto),
      medio: color(a.cielo.medio, b.cielo.medio),
      horizonte: color(a.cielo.horizonte, b.cielo.horizonte),
    },
    nubes: {
      borde: color(a.nubes.borde, b.nubes.borde),
      centro: color(a.nubes.centro, b.nubes.centro),
      cantidad: numero(a.nubes.cantidad, b.nubes.cantidad),
    },
    niebla: {
      color: color(a.niebla.color, b.niebla.color),
      densidad: numero(a.niebla.densidad, b.niebla.densidad),
    },
    exposicion: numero(a.exposicion, b.exposicion),
  };
}

type Rebote = Ambiente['rebote'];

/** Si uno de los dos no lo tiene, es el del otro que se apaga: así la luz no salta de lado. */
function mezclarRebote(
  a: Rebote,
  b: Rebote,
  numero: (uno: number, otro: number) => number,
  color: (uno: number, otro: number) => number,
): Rebote {
  const [uno, otro] = [a ?? b, b ?? a];
  if (!uno || !otro) return undefined;
  const [[x, y, z], [x2, y2, z2]] = [uno.desde, otro.desde];
  return {
    color: color(uno.color, otro.color),
    intensidad: numero(a?.intensidad ?? 0, b?.intensidad ?? 0),
    desde: [numero(x, x2), numero(y, y2), numero(z, z2)],
  };
}

function mezclarColor(uno: number, otro: number, parte: number): number {
  const canal = (corrido: number) => {
    const [a, b] = [(uno >> corrido) & 255, (otro >> corrido) & 255];
    return Math.round(a + (b - a) * parte) << corrido;
  };
  return canal(16) | canal(8) | canal(0);
}

/** Grados sobre el horizonte desde los que el sol alumbra con toda su fuerza. */
const SOL_PLENO = 6;

/** Cuánto alumbra según su altura, de 0 a 1. Se apaga poco a poco al llegar al horizonte. */
export function fuerzaDelSol(altura: number): number {
  const parte = Math.min(Math.max(altura / SOL_PLENO, 0), 1);
  return parte * parte * (3 - 2 * parte);
}

export interface Parada {
  /** Hora en la que se calcula esta sombra. */
  readonly hora: number;
  /** Cuánto de la luz le toca, de 0 a 1. */
  readonly parte: number;
}

/**
 * El sol avanza de parada en parada y la luz pasa poco a poco de una a la siguiente. Cada puesto
 * cambia de parada solo cuando no alumbra, así que la sombra nunca salta. `paradas`, las que hay en
 * un día, debe ser par: si no, a medianoche el mismo puesto tendría las dos.
 */
export function repartirSol(hora: number, paradas: number): readonly [Parada, Parada] {
  const lugar = (hora / 24) * paradas;
  const anterior = Math.floor(lugar);
  const avance = lugar - anterior;
  const enHoras = (parada: number) => ((parada % paradas) * 24) / paradas;
  const sale = { hora: enHoras(anterior), parte: 1 - avance };
  const entra = { hora: enHoras(anterior + 1), parte: avance };
  return anterior % 2 === 0 ? [sale, entra] : [entra, sale];
}
