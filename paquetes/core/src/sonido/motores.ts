import { crearAzar } from '../azar/azar.ts';
import { crearOnda, filtrar, MUESTRAS, nivelar, type Onda, ruido, sumarEn } from './ondas.ts';

const VUELTA = Math.PI * 2;

interface Maquina {
  /** Explosiones por segundo con que se fabrica cada bucle: quieto y andando. */
  readonly ralenti: number;
  readonly marcha: number;
  /** Qué tan distinta suena cada explosión: una por cilindro. */
  readonly cilindros: readonly number[];
  /** Dónde resuena el tubo de escape: Hz, qué tan angosto y qué tan fuerte. */
  readonly tubo: readonly (readonly [hz: number, q: number, fuerza: number])[];
  /** Segundos que dura cada explosión. */
  readonly estalla: number;
  /** De 0 a 1: cuánto soplo y cuánto tac-tac de metal lleva. */
  readonly soplo: number;
  /** Metros por segundo en que entra cada cambio. */
  readonly cambios: readonly number[];
}

/** Las medidas son estimadas: las revoluciones salen de lo común en carros pequeños. */
const MAQUINAS: Readonly<Record<'carro' | 'diesel', Maquina>> = {
  carro: {
    ralenti: 27,
    marcha: 70,
    cilindros: [1, 0.86, 0.95, 0.8],
    tubo: [
      [95, 2, 1],
      [240, 2, 0.6],
      [620, 1.5, 0.5],
      [1500, 1.5, 0.2],
    ],
    estalla: 0.004,
    soplo: 0.35,
    cambios: [3.6, 6.8],
  },
  diesel: {
    ralenti: 21,
    marcha: 54,
    cilindros: [1, 0.7, 0.9, 0.62],
    tubo: [
      [85, 2.5, 1],
      [290, 2, 0.9],
      [1150, 2, 0.6],
      [2100, 1.5, 0.35],
    ],
    estalla: 0.003,
    soplo: 0.4,
    cambios: [2.6, 4.8],
  },
};

const EXPLOSIONES = 96;

/** Un motor a revoluciones fijas. El bucle tiene un número entero de vueltas: por eso no se oye la costura. */
export function motor(cual: keyof typeof MAQUINAS, como: 'ralenti' | 'marcha'): Onda {
  const { cilindros, tubo, estalla, soplo, ...bases } = MAQUINAS[cual];
  const azar = crearAzar(1, cual, como);
  const largo = EXPLOSIONES / bases[como];
  const chispas = crearOnda(largo);
  for (let i = 0; i < EXPLOSIONES; i++) {
    const fuerza = (cilindros[i % cilindros.length] ?? 1) * (0.88 + azar() * 0.24);
    const explosion = crearOnda(estalla * 5);
    for (let j = 0; j < explosion.length; j++) {
      const t = j / MUESTRAS;
      explosion[j] = Math.exp(-t / estalla) * (1 + (azar() - 0.5) * 1.1);
    }
    sumarEn(
      chispas,
      explosion,
      ((i + (azar() - 0.5) * 0.03) / bases[como] + largo) % largo,
      fuerza,
      true,
    );
  }
  const onda = crearOnda(largo);
  for (const [hz, q, fuerza] of tubo) {
    sumarEn(onda, filtrar(chispas.slice(), { pasa: 'banda', hz, q }, true), 0, fuerza);
  }
  const aire = filtrar(ruido(largo, azar), { pasa: 'banda', hz: 900, q: 0.5 }, true);
  sumarEn(onda, aire, 0, soplo * 0.25);
  return nivelar(filtrar(onda, { pasa: 'altos', hz: 60 }, true));
}

const RODADURA = 5.3;
/** Las llantas sobre el piso. */
export function rodadura(): Onda {
  const azar = crearAzar(1, 'rodadura', 'llantas');
  const onda = filtrar(ruido(RODADURA, azar), { pasa: 'banda', hz: 480, q: 0.6 }, true);
  return nivelar(filtrar(onda, { pasa: 'bajos', hz: 1700 }, true));
}

const PATINETA = 4.1;
/** Un monopatín eléctrico: ruedas pequeñas, juntas del piso y el zumbido del motor. */
export function monopatin(): Onda {
  const azar = crearAzar(1, 'monopatin', 'ruedas');
  const onda = filtrar(ruido(PATINETA, azar), { pasa: 'banda', hz: 850, q: 0.7 }, true);
  for (let i = 0; i < 9; i++) {
    const junta: Onda = filtrar(ruido(0.03, azar), { pasa: 'banda', hz: 320, q: 1 });
    sumarEn(onda, junta, ((i + azar() * 0.4) / 9) * PATINETA, 1.6, true);
  }
  for (const [hz, fuerza] of [
    [230, 0.13],
    [460, 0.07],
    [1380, 0.03],
  ] as const) {
    const vueltas = Math.round(hz * PATINETA);
    for (let i = 0; i < onda.length; i++) {
      onda[i] = (onda[i] ?? 0) + Math.sin((i / onda.length) * VUELTA * vueltas) * fuerza;
    }
  }
  return nivelar(onda);
}

const PITO = 1;
/** Las dos cornetas de un carro. Un segundo tiene vueltas enteras de las dos: se puede sostener. */
export function pito(): Onda {
  const onda = crearOnda(PITO);
  for (const hz of [415, 523]) {
    for (let i = 0; i < onda.length; i++) {
      const fase = (i / MUESTRAS) * VUELTA * hz;
      onda[i] = (onda[i] ?? 0) + Math.tanh(Math.sin(fase) * 2.5 + 0.4);
    }
  }
  filtrar(onda, { pasa: 'altos', hz: 350 }, true);
  return nivelar(filtrar(onda, { pasa: 'bajos', hz: 2800 }, true));
}

/** Cuánto gira frente a como se fabricó, y qué parte es de motor andando, de 0 a 1. */
export interface Giro {
  readonly ralenti: number;
  readonly marcha: number;
  readonly andando: number;
}

/** Metros por segundo en que pasa de quieto a andando. */
const ARRANCA = 1.6;
/** Lo más bajo y lo más alto que gira en cada cambio. */
const GIROS = [0.72, 1.32] as const;
const A_TODA = 13;

/** De metros por segundo a revoluciones, con sus cambios. */
export function girar(cual: keyof typeof MAQUINAS, rapidez: number): Giro {
  const { cambios } = MAQUINAS[cual];
  const andando = Math.min(rapidez / ARRANCA, 1);
  const parte = (desde: number, hasta: number) =>
    Math.min(Math.max((rapidez - desde) / (hasta - desde), 0), 1);
  const cambio = cambios.filter((desde) => rapidez >= desde).length;
  const [desde, hasta] = [cambios[cambio - 1] ?? 0, cambios[cambio] ?? A_TODA];
  // Al subir de cambio no vuelve hasta abajo.
  const [bajo, alto] = [cambio === 0 ? GIROS[0] : 0.88, GIROS[1]];
  return {
    ralenti: 1 + andando * 0.5,
    marcha: bajo + (alto - bajo) * parte(desde, hasta),
    andando,
  };
}
