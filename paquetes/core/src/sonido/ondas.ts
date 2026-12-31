import type { Azar } from '../azar/azar.ts';

/** Muestras por segundo. Alcanza hasta 11 kHz: más arriba casi no hay nada en una calle, y pesa la mitad. */
export const MUESTRAS = 22_050;

/** Una onda mono, de -1 a 1. */
export type Onda = Float32Array<ArrayBuffer>;

export const crearOnda = (segundos: number): Onda =>
  new Float32Array(Math.round(segundos * MUESTRAS));

export function ruido(segundos: number, azar: Azar): Onda {
  const onda = crearOnda(segundos);
  for (let i = 0; i < onda.length; i++) onda[i] = azar() * 2 - 1;
  return onda;
}

export interface Filtro {
  readonly pasa: 'bajos' | 'altos' | 'banda';
  readonly hz: number;
  /** Qué tan angosto. Si falta, 0,7: sin resonar. */
  readonly q?: number;
}

/** Segundos del final con que se calienta un filtro antes de empezar un bucle. */
const CALENTAR = 0.5;

/**
 * Filtra la onda ahí mismo. En un bucle, el filtro llega al comienzo como si ya viniera sonando: por eso la
 * última muestra empata con la primera y no se oye la costura.
 */
export function filtrar(onda: Onda, { pasa, hz, q = 0.7 }: Filtro, enBucle = false): Onda {
  // Las fórmulas son las del recetario de Robert Bristow-Johnson, que también usa Web Audio.
  const w = (2 * Math.PI * Math.min(hz, MUESTRAS * 0.45)) / MUESTRAS;
  const [cos, alfa] = [Math.cos(w), Math.sin(w) / (2 * q)];
  const a0 = 1 + alfa;
  const [b0, b1] = {
    bajos: [(1 - cos) / 2 / a0, (1 - cos) / a0] as const,
    altos: [(1 + cos) / 2 / a0, -(1 + cos) / a0] as const,
    banda: [alfa / a0, 0] as const,
  }[pasa];
  const b2 = pasa === 'banda' ? -b0 : b0;
  const [a1, a2] = [(-2 * cos) / a0, (1 - alfa) / a0];
  let [x1, x2, y1, y2] = [0, 0, 0, 0];
  const pasar = (x: number) => {
    const y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
    x2 = x1;
    x1 = x;
    y2 = y1;
    y1 = y;
    return y;
  };
  if (enBucle) {
    const antes = Math.min(onda.length, Math.round(CALENTAR * MUESTRAS));
    for (let i = onda.length - antes; i < onda.length; i++) pasar(onda[i] ?? 0);
  }
  for (let i = 0; i < onda.length; i++) onda[i] = pasar(onda[i] ?? 0);
  return onda;
}

/** Suma `otra` desde ese segundo. En un bucle, lo que se pasa del final sigue en el comienzo. */
export function sumarEn(
  onda: Onda,
  otra: Onda,
  segundo: number,
  fuerza = 1,
  enBucle = false,
): Onda {
  const desde = Math.round(segundo * MUESTRAS);
  for (let i = 0; i < otra.length; i++) {
    const en = desde + i;
    if (!enBucle && en >= onda.length) break;
    const donde = en % onda.length;
    onda[donde] = (onda[donde] ?? 0) + (otra[i] ?? 0) * fuerza;
  }
  return onda;
}

/** Multiplica cada muestra por lo que diga la curva en ese segundo. */
export function moldear(onda: Onda, curva: (segundo: number) => number): Onda {
  for (let i = 0; i < onda.length; i++) onda[i] = (onda[i] ?? 0) * curva(i / MUESTRAS);
  return onda;
}

export const picoDe = (onda: Onda) =>
  onda.reduce((mayor, valor) => Math.max(mayor, Math.abs(valor)), 0);

/** El valor eficaz: qué tan fuerte se siente. */
export const eficazDe = (onda: Onda) =>
  Math.sqrt(onda.reduce((suma, valor) => suma + valor * valor, 0) / Math.max(onda.length, 1));

/** Lo que sobresale de aquí se redondea, para que nada llegue a saturar. */
const TECHO = 0.9;

function escalar(onda: Onda, veces: number): Onda {
  for (let i = 0; i < onda.length; i++) {
    const valor = (onda[i] ?? 0) * veces;
    onda[i] = TECHO * Math.tanh(valor / TECHO);
  }
  return onda;
}

/** Todos los bucles quedan igual de fuertes: así el volumen de cada uno se decide en un solo sitio. */
export const EFICAZ = 0.12;
export const nivelar = (onda: Onda) => escalar(onda, EFICAZ / (eficazDe(onda) || 1));

/** Lo mismo para lo que suena una vez: se mide por su pico. Las puntas llegan a cero, para que no chasquee. */
export const PICO = 0.7;
const PUNTA = 0.002;
export function rematar(onda: Onda): Onda {
  escalar(onda, PICO / (picoDe(onda) || 1));
  const largo = onda.length / MUESTRAS;
  return moldear(onda, (t) => Math.min(1, t / PUNTA, (largo - t) / (PUNTA * 5)));
}

/** Sube en `ataque` segundos y baja a la tercera parte cada `caida`. */
export const golpe = (ataque: number, caida: number) => (t: number) =>
  t < ataque ? t / ataque : Math.exp(-(t - ataque) / caida);
