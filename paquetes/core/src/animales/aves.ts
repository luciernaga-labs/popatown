import { crearAzar } from '../azar/azar.ts';
import type { Ciudad } from '../ciudad/contrato.ts';
import { enHoras } from '../ciudad/horario.ts';
import type { Proyeccion, Punto } from '../mapa/proyeccion.ts';
import type { Relieve } from '../suelo/relieve.ts';
import { type Cruzan, duracionDelCruce } from './cruce.ts';
import { duracionDelSalto, hayAlguien, type Posadas, seEsconden } from './posarse.ts';

/** Lo único que se guarda de un grupo de aves. Con el número se saca al azar todo lo demás. */
export interface EstadoAve {
  /** Cuántas veces han pasado, o cuántas han cambiado de parada. */
  readonly numero: number;
  /** Segundos de vuelo. Negativo, los que faltan para el que sigue. */
  readonly reloj: number;
  /** Sobre cuál de sus sitios pasan. */
  readonly sitio: number;
}

export type EstadoDeAves = Readonly<Record<string, EstadoAve>>;

export interface Aves {
  readonly cielo: readonly Cruzan[];
  readonly posadas: readonly Posadas[];
  readonly inicio: EstadoDeAves;
}

export const SIN_AVES: Aves = { cielo: [], posadas: [], inicio: {} };

/** Segundos que alcanza a estar posada antes de volver a asustarse. */
const RESPIRO = 1;
/** La primera pasada llega antes, para que quien entra alcance a verla. */
const PRIMERA = 0.4;

const esperar = (id: string, numero: number, [desde, hasta]: readonly [number, number]) =>
  desde + crearAzar(numero, 'pausa', id)() * (hasta - desde);

export function reunirAves(
  { aves = [] }: Pick<Ciudad, 'aves'>,
  { aMetros }: Proyeccion,
  { alturaEn }: Pick<Relieve, 'alturaEn'>,
): Aves {
  const cielo: Cruzan[] = [];
  const posadas: Posadas[] = [];
  for (const { rutina, ...ave } of aves) {
    if (rutina.clase === 'cruza') {
      cielo.push({ ...ave, rutina: { ...rutina, sitios: rutina.sitios.map(aMetros) } });
      continue;
    }
    const paradas = rutina.paradas.map((parada) => ({
      ...parada,
      puestos: parada.puestos.map(({ en, altura, giro }) => {
        const punto = aMetros(en);
        return { ...punto, y: alturaEn(punto) + altura, rumbo: (giro * Math.PI) / 180 };
      }),
    }));
    posadas.push({ ...ave, rutina: { ...rutina, paradas } });
  }
  const primeras = [
    ...cielo.map(({ id, rutina }) => [id, rutina.cada] as const),
    ...posadas.map((uno) => [uno.id, pausaDe(uno, 0)] as const),
  ];
  return {
    cielo,
    posadas,
    inicio: Object.fromEntries(
      primeras.map(([id, cada]) => [
        id,
        { numero: 0, reloj: -esperar(id, 0, cada) * PRIMERA, sitio: 0 },
      ]),
    ),
  };
}

const pausaDe = (posadas: Posadas, numero: number) =>
  seEsconden(posadas, numero) ? posadas.rutina.escondida : posadas.rutina.cada;

interface Visita {
  readonly ahora: Punto;
  /** Metros por segundo de quien juega. */
  readonly rapidez?: number;
  readonly hora: number;
  readonly segundos: number;
  readonly quietos: boolean;
}

export function moverAves(
  { cielo, posadas }: Aves,
  estados: EstadoDeAves,
  visita: Visita,
): EstadoDeAves {
  const nuevos: Record<string, EstadoAve> = { ...estados };
  for (const grupo of cielo) {
    const estado = estados[grupo.id];
    if (estado) nuevos[grupo.id] = moverCruce(grupo, estado, visita);
  }
  for (const grupo of posadas) {
    const estado = estados[grupo.id];
    if (estado) nuevos[grupo.id] = moverPosadas(grupo, estado, visita);
  }
  return nuevos;
}

function moverCruce(
  grupo: Cruzan,
  estado: EstadoAve,
  { ahora, hora, segundos, quietos }: Visita,
): EstadoAve {
  const { id, horario } = grupo;
  const { cada, sitios } = grupo.rutina;
  const { numero, reloj } = estado;
  const seguir = () => ({ ...estado, numero: numero + 1, reloj: -esperar(id, numero + 1, cada) });
  if (quietos) return reloj < 0 ? estado : seguir();
  const va = reloj + segundos;
  if (reloj >= 0) return va < duracionDelCruce(grupo, numero) ? { ...estado, reloj: va } : seguir();
  // La espera solo corre en su horario. La pasada que ya empezó termina, aunque se acabe.
  if (!enHoras(horario, hora)) return estado;
  if (va < 0) return { ...estado, reloj: va };
  const lejos = sitios.map(({ x, z }) => Math.hypot(x - ahora.x, z - ahora.z));
  return { ...estado, reloj: 0, sitio: lejos.indexOf(Math.min(...lejos)) };
}

function moverPosadas(
  grupo: Posadas,
  estado: EstadoAve,
  { ahora, rapidez, hora, segundos, quietos }: Visita,
): EstadoAve {
  const { id, horario } = grupo;
  const { numero, reloj } = estado;
  const seguir = () => ({
    ...estado,
    numero: numero + 1,
    reloj: -esperar(id, numero + 1, pausaDe(grupo, numero + 1)),
  });
  // Con menos movimiento se quedan entre las hojas.
  if (quietos) return reloj >= 0 || !seEsconden(grupo, numero) ? seguir() : estado;
  const va = reloj + segundos;
  if (reloj >= 0) return va < duracionDelSalto(grupo, numero) ? { ...estado, reloj: va } : seguir();
  const deDia = enHoras(horario, hora);
  if (seEsconden(grupo, numero)) {
    if (!deDia) return estado;
    return { ...estado, reloj: Math.min(va, 0) };
  }
  const posada = esperar(id, numero, pausaDe(grupo, numero)) + reloj;
  const asusta = !deDia || hayAlguien(grupo, numero, ahora, rapidez);
  return { ...estado, reloj: va >= 0 || (asusta && posada > RESPIRO) ? 0 : va };
}

/** Entre dos pasos, para dibujar sin tirones. */
export function entreAves(a: EstadoDeAves, b: EstadoDeAves, parte: number): EstadoDeAves {
  return Object.fromEntries(
    Object.entries(b).map(([id, hasta]) => {
      const desde = a[id];
      if (desde?.numero !== hasta.numero || desde.reloj < 0) return [id, hasta];
      return [id, { ...hasta, reloj: desde.reloj + (hasta.reloj - desde.reloj) * parte }];
    }),
  );
}
