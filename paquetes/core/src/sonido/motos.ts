import { crearAzar } from '../azar/azar.ts';
import { crearOnda, filtrar, MUESTRAS, nivelar, type Onda, sumarEn } from './ondas.ts';

/** Quieta, con el acelerador puesto, y rodando con el acelerador suelto. */
export type EstadoDeMoto = 'ralenti' | 'gas' | 'suelta';

export interface Moto {
  /** Vueltas por minuto quieta, y las que alcanza al salir, mientras el embrague patina. */
  readonly quieta: number;
  readonly sale: number;
  /** Metros del tubo de escape: entre más corto, más agudo resuena. */
  readonly tubo: number;
  /** De 0 a 1: cuánto rebota la explosión adentro. */
  readonly rebota: number;
  /** Hz hasta donde deja pasar el silenciador. */
  readonly silenciador: number;
  /** De 0 a 1: cuánto raspa el gas al salir, cuánto suenan las válvulas y cuánto ronca al tomar aire. */
  readonly raspa: number;
  readonly valvulas: number;
  readonly traga: number;
  /** De 0 a 1: explosiones sueltas en el escape al soltar el acelerador. */
  readonly petardea: number;
  /** La correa de una automática, de 0 a 1. Si falta, no tiene. */
  readonly correa?: number;
  readonly caja: Caja;
}

/**
 * De metros por segundo a vueltas por minuto. Con cambios, una relación por cada uno; sin ellos, las vueltas en que
 * anda con el acelerador suelto y a fondo.
 */
type Caja =
  | { readonly porMetro: readonly number[]; readonly sube: number; readonly baja: number }
  | { readonly suave: number; readonly afondo: number };

/** Un motor de cuatro tiempos con un cilindro explota una vez cada dos vueltas. */
export const explosionesPorSegundo = (vueltas: number) => vueltas / 120;

/**
 * La de trabajo es como una de 100 a 125 cc. De la ficha de la Bajaj CT100 salen las vueltas quieta (1450) y cuánto
 * cae al subir de cambio (3,10, 1,73 y 1,23). La automática queda quieta en 1700, como dicen dos manuales de 125.
 * Lo demás es estimado.
 */
export const MOTOS: Readonly<Record<'moto' | 'automatica', Moto>> = {
  moto: {
    ...{ quieta: 1450, sale: 3200, tubo: 0.85, rebota: 0.2, silenciador: 2600 },
    ...{ raspa: 0.6, valvulas: 0.6, traga: 0.5, petardea: 0.25 },
    // Supone 300 vueltas por cada metro por segundo en el último cambio: unos 90 km/h a 7500.
    caja: { porMetro: [930, 520, 368, 300], sube: 4600, baja: 2500 },
  },
  automatica: {
    ...{ quieta: 1700, sale: 3900, tubo: 0.6, rebota: 0.25, silenciador: 2000 },
    ...{ raspa: 0.5, valvulas: 0.45, traga: 0.3, petardea: 0, correa: 0.25 },
    caja: { suave: 3400, afondo: 6200 },
  },
};

/** Vueltas por minuto con que se fabrica cada bucle andando: cerca de las que más se usan, para no estirarlo. */
const FABRICA = { gas: 4200, suelta: 3400 } as const;
/** Cuántas explosiones distintas lleva cada bucle: unos cuatro segundos. */
const EXPLOSIONES = { ralenti: 60, gas: 140, suelta: 112 } as const;
/** Metros por segundo del sonido en el gas caliente del escape. */
const EN_EL_GAS = 480;

/** Cuánto varía una explosión de otra, en fuerza y en momento. Quieta cojea más. */
const VARIA = {
  ralenti: { fuerza: 0.45, momento: 0.07 },
  gas: { fuerza: 0.22, momento: 0.02 },
  suelta: { fuerza: 0.6, momento: 0.03 },
} as const;

/** Un motor de un cilindro a vueltas fijas: cada explosión sale por el tubo, rebota en él y pasa por el silenciador. */
export function sonarMoto(moto: Moto, cual: string, estado: EstadoDeMoto): Onda {
  const azar = crearAzar(1, cual, estado);
  const veces = EXPLOSIONES[estado];
  const cada = 1 / explosionesPorSegundo(estado === 'ralenti' ? moto.quieta : FABRICA[estado]);
  const largo = veces * cada;
  const exosto = crearOnda(largo);
  const soplo = crearOnda(largo);
  const metal = crearOnda(largo);
  const aire = crearOnda(largo);
  const varia = VARIA[estado];
  const alAzar = (cuanto: number) => (azar() - 0.5) * 2 * cuanto;
  /** Una nube corta de ruido: el gas que sale o un golpe de metal. */
  const nube = (dura: number) => {
    const onda = crearOnda(dura * 5);
    for (let i = 0; i < onda.length; i++) onda[i] = alAzar(1) * Math.exp(-i / MUESTRAS / dura);
    return onda;
  };
  const poner = (onda: Onda, otra: Onda, cuando: number, fuerza: number) =>
    sumarEn(onda, otra, (cuando + largo) % largo, fuerza, true);

  for (let i = 0; i < veces; i++) {
    const cuando = (i + alAzar(varia.momento)) * cada;
    const fuerza = 1 + alAzar(varia.fuerza);
    poner(exosto, bocanada(estado === 'suelta' ? 0.0022 : 0.0014), cuando, fuerza);
    poner(soplo, nube(estado === 'gas' ? 0.006 : 0.0035), cuando, fuerza);
    // Las dos válvulas golpean al cerrar, a media vuelta de la explosión y de la siguiente.
    poner(metal, nube(0.0009), cuando + cada * 0.36, 0.8 + alAzar(0.3));
    poner(metal, nube(0.0009), cuando + cada * 0.83, 0.55 + alAzar(0.3));
    poner(aire, nube(cada * 0.12), cuando + cada * 0.5, 1 + alAzar(0.2));
    if (estado === 'suelta' && azar() < moto.petardea) {
      poner(soplo, nube(0.004), cuando + cada * azar(), 3 + azar() * 3);
      poner(exosto, bocanada(0.0012), cuando + cada * azar(), 1.6);
    }
  }

  // Cada parte se mide y se suma en la misma escala: así los números de `MOTOS` se pueden comparar.
  const raspa = moto.raspa * { ralenti: 0.9, gas: 1, suelta: 0.8 }[estado];
  const sale = sumarEn(nivelar(exosto), nivelar(filtrar(soplo, ALTOS_DEL_SOPLO, true)), 0, raspa);
  const mezcla = filtrar(
    rebotar(sale, moto.tubo, moto.rebota),
    { pasa: 'bajos', hz: moto.silenciador, q: 0.6 },
    true,
  );
  nivelar(filtrar(mezcla, { pasa: 'altos', hz: 80, q: 0.7 }, true));
  const suena = { ralenti: 1, gas: 0.6, suelta: 1 }[estado];
  sumarEn(mezcla, nivelar(filtrar(metal, METAL, true)), 0, moto.valvulas * suena * 0.6);
  if (estado === 'gas') {
    sumarEn(
      mezcla,
      nivelar(filtrar(aire, { pasa: 'banda', hz: 640, q: 1.4 }, true)),
      0,
      moto.traga,
    );
  }
  if (moto.correa && estado !== 'ralenti') {
    const roza = nivelar(filtrar(nubeDe(largo, azar), { pasa: 'banda', hz: 1250, q: 5 }, true));
    sumarEn(mezcla, roza, 0, moto.correa);
  }
  return nivelar(mezcla);
}

const ALTOS_DEL_SOPLO = { pasa: 'altos', hz: 500 } as const;
const METAL = { pasa: 'banda', hz: 3300, q: 1.1 } as const;

function nubeDe(largo: number, azar: () => number): Onda {
  const onda = crearOnda(largo);
  for (let i = 0; i < onda.length; i++) onda[i] = azar() * 2 - 1;
  return onda;
}

/** El golpe de presión de una explosión: sube de una y al salir deja un vacío. */
function bocanada(dura: number): Onda {
  const onda = crearOnda(dura * 8);
  for (let i = 0; i < onda.length; i++) {
    const t = i / MUESTRAS / dura;
    onda[i] = (1 - t * 0.55) * Math.exp(-t) * Math.min(1, t * 4);
  }
  return onda;
}

/** Lo que va hasta la punta del tubo vuelve al revés, y en cada viaje pierde agudos. */
function rebotar(onda: Onda, metros: number, rebota: number): Onda {
  const viaje = new Float32Array(Math.round(((2 * metros) / EN_EL_GAS) * MUESTRAS));
  let [i, opaco] = [0, 0];
  const pasar = (x: number) => {
    opaco += ((viaje[i] ?? 0) - opaco) * 0.55;
    const y = x - rebota * opaco;
    viaje[i] = y;
    i = (i + 1) % viaje.length;
    return y;
  };
  // Antes de empezar, el tubo ya trae los rebotes del final del bucle.
  for (let j = Math.max(0, onda.length - MUESTRAS / 2); j < onda.length; j++) pasar(onda[j] ?? 0);
  for (let j = 0; j < onda.length; j++) onda[j] = pasar(onda[j] ?? 0);
  return onda;
}

/** Cómo va el motor de una moto en un instante. */
export interface Andar {
  readonly rapidez: number;
  readonly vueltas: number;
  /** De 0, con el acelerador suelto, a 1, a fondo. */
  readonly gas: number;
  /** Cuál lleva puesto, desde 0. */
  readonly cambio: number;
  /** Segundos que faltan para terminar de pasar el cambio: ahí se suelta el acelerador. */
  readonly pasando: number;
}

/** Metros por segundo por debajo de los que está quieta. */
const QUIETA = 0.3;
/** Cuánto acelera a fondo, y el gas que lleva para mantener la velocidad. */
const A_FONDO = 2.2;
const PAREJO = 0.45;
/** Segundos en que se pasa un cambio, y en que el motor recorre dos tercios de lo que le falta. */
const PASAR = 0.28;
const RESPONDE = 0.13;

/** Lleva el motor de como iba a como va ahora, segundos después. */
export function andarMoto(
  { quieta, sale, caja }: Moto,
  antes: Andar | undefined,
  rapidez: number,
  segundos: number,
): Andar {
  const acelera = antes && segundos > 0 ? (rapidez - antes.rapidez) / segundos : 0;
  const pide = rapidez < QUIETA && acelera <= 0 ? 0 : limitar(PAREJO + acelera / A_FONDO);
  const parte = 1 - Math.exp(-segundos / RESPONDE);
  const acercar = (desde: number, hasta: number) => desde + (hasta - desde) * (antes ? parte : 1);
  const cambio = 'porMetro' in caja ? cambiar(caja, antes?.cambio ?? 0, rapidez) : 0;
  const subio = antes !== undefined && cambio > antes.cambio;
  const pasando = subio ? PASAR : Math.max(0, (antes?.pasando ?? 0) - segundos);
  const gas = acercar(antes?.gas ?? 0, pasando > 0 ? 0 : pide);
  const ruedan =
    'porMetro' in caja
      ? rapidez * (caja.porMetro[cambio] ?? 0)
      : (caja.suave + (caja.afondo - caja.suave) * gas) * limitar(rapidez / 2.5);
  // Al salir el embrague patina: el motor va más rápido que la rueda.
  const patina = cambio === 0 && rapidez >= QUIETA ? quieta + (sale - quieta) * gas : quieta;
  const vueltas = acercar(antes?.vueltas ?? quieta, Math.max(ruedan, patina, quieta));
  return { rapidez, vueltas, gas, cambio, pasando };
}

const limitar = (valor: number) => Math.min(Math.max(valor, 0), 1);

/** Sube o baja de a uno. Entre subir y bajar hay espacio: si no, a la misma velocidad cambiaría a cada rato. */
function cambiar(
  { porMetro, sube, baja }: Extract<Caja, { porMetro: unknown }>,
  puesto: number,
  rapidez: number,
): number {
  const vueltas = rapidez * (porMetro[puesto] ?? 0);
  if (vueltas > sube && puesto < porMetro.length - 1) return puesto + 1;
  return vueltas < baja && puesto > 0 ? puesto - 1 : puesto;
}

/** Qué bucles suenan, con cuánta fuerza y a qué velocidad. */
export function mezclarMoto(
  { quieta }: Moto,
  { vueltas, gas }: Andar,
): readonly { readonly estado: EstadoDeMoto; readonly fuerza: number; readonly tono: number }[] {
  const andando = limitar((vueltas - quieta * 1.1) / 900);
  // Se reparte por energía: así al pasar de uno a otro no baja el volumen.
  const [quieto, anda] = [Math.sqrt(1 - andando), Math.sqrt(andando)];
  const lleva = limitar(gas / PAREJO);
  return [
    { estado: 'ralenti', fuerza: 0.5 * quieto, tono: vueltas / quieta },
    {
      estado: 'gas',
      fuerza: anda * Math.sqrt(lleva) * (0.6 + 0.4 * gas),
      tono: vueltas / FABRICA.gas,
    },
    {
      estado: 'suelta',
      fuerza: anda * Math.sqrt(1 - lleva) * 0.45,
      tono: vueltas / FABRICA.suelta,
    },
  ];
}
