import { crearAzar } from '../azar/azar.ts';
import {
  crearOnda,
  filtrar,
  golpe,
  MUESTRAS,
  moldear,
  nivelar,
  type Onda,
  ruido,
  sumarEn,
} from './ondas.ts';

const VUELTA = Math.PI * 2;

/** Varias ondas lentas que caben enteras en el bucle: suben y bajan sin que se note que se repiten. */
const vaiven =
  (largo: number, vueltas: readonly number[]) =>
  (t: number): number =>
    vueltas.reduce((suma, veces, i) => suma + Math.sin((t / largo) * VUELTA * veces + i * 2.4), 0) /
    vueltas.length;

/** Las cinco vocales: sus tres resonancias, en Hz. */
export const VOCALES = [
  [730, 1300, 2500],
  [480, 1900, 2550],
  [320, 2300, 3000],
  [500, 950, 2450],
  [340, 800, 2300],
] as const;
/** Segundos. Un número raro, para que no coincida con ningún otro bucle. */
const MURMULLO = 13.3;
const PERSONAS = 16;

/**
 * Gente conversando a lo lejos. Son sílabas al azar de varias gargantas a la vez: no hay ninguna palabra ni
 * se parece a nadie.
 */
export function murmullo(): Onda {
  const onda = crearOnda(MURMULLO);
  for (let persona = 0; persona < PERSONAS; persona++) {
    const azar = crearAzar(persona, 'murmullo', 'garganta');
    const tono = persona % 2 === 0 ? 105 + azar() * 35 : 185 + azar() * 45;
    const lejos = 0.35 + azar() * 0.65;
    let t = azar() * MURMULLO;
    const termina = t + MURMULLO - 1;
    while (t < termina) {
      const silabas = 3 + Math.floor(azar() * 9);
      for (let i = 0; i < silabas; i++) {
        const dura = 0.09 + azar() * 0.13;
        const vocal = VOCALES[Math.floor(azar() * VOCALES.length)] ?? VOCALES[0];
        // Al final de cada frase la voz baja.
        const altura = tono * (1.12 - (0.22 * i) / silabas + azar() * 0.08);
        sumarEn(onda, silaba(altura, dura, vocal, azar), t, lejos * (0.6 + azar() * 0.4), true);
        t += dura * (0.95 + azar() * 0.35);
      }
      t += 0.3 + azar() * 1.6;
    }
  }
  filtrar(onda, { pasa: 'bajos', hz: 2600 }, true);
  return nivelar(filtrar(onda, { pasa: 'altos', hz: 170 }, true));
}

export function silaba(
  hz: number,
  dura: number,
  vocal: (typeof VOCALES)[number],
  azar: () => number,
): Onda {
  const garganta = crearOnda(dura);
  let fase = 0;
  for (let i = 0; i < garganta.length; i++) {
    fase = (fase + hz / MUESTRAS) % 1;
    garganta[i] = (1 - fase) ** 3 - 0.25 + (azar() - 0.5) * 0.12;
  }
  const boca = crearOnda(dura);
  for (const [i, resonancia] of vocal.entries()) {
    const parte = filtrar(garganta.slice(), { pasa: 'banda', hz: resonancia, q: 6 });
    sumarEn(boca, parte, 0, 1 / (i + 1));
  }
  return moldear(boca, (t) => Math.sin((Math.min(t / dura, 1) * Math.PI) ** 0.9) ** 1.4);
}

const AGUA = 9.7;
/** Un río angosto entre piedras: un soplo parejo y muchas burbujas. */
export function agua(): Onda {
  const azar = crearAzar(1, 'agua', 'corriente');
  const corriente = filtrar(ruido(AGUA, azar), { pasa: 'banda', hz: 620, q: 0.5 }, true);
  const espuma = filtrar(ruido(AGUA, azar), { pasa: 'banda', hz: 2400, q: 0.6 }, true);
  const mueve = vaiven(AGUA, [3, 7, 11]);
  moldear(espuma, (t) => 0.4 + 0.18 * mueve(t));
  const onda = sumarEn(corriente, espuma, 0);
  for (let i = 0; i < AGUA * 45; i++) {
    const [hz, dura] = [380 + azar() ** 2 * 1700, 0.02 + azar() * 0.05];
    const burbuja = crearOnda(dura);
    for (let j = 0; j < burbuja.length; j++) {
      const t = j / MUESTRAS;
      // Al reventar se achica, y por eso el tono sube.
      burbuja[j] = Math.sin(VUELTA * hz * t * (1 + t * 5)) * golpe(0.003, dura / 4)(t);
    }
    sumarEn(onda, burbuja, azar() * AGUA, 0.05 + azar() ** 3 * 0.5, true);
  }
  return nivelar(onda);
}

const HOJAS = 11.9;
/** Viento entre las hojas. Las rachas van aquí; qué tan fuerte sopla se decide al mezclar. */
export function hojas(): Onda {
  const azar = crearAzar(1, 'hojas', 'viento');
  const altas = filtrar(ruido(HOJAS, azar), { pasa: 'altos', hz: 1800 }, true);
  filtrar(altas, { pasa: 'bajos', hz: 5200 }, true);
  const [racha, temblor] = [vaiven(HOJAS, [2, 3, 5]), vaiven(HOJAS, [31, 47, 67])];
  moldear(altas, (t) => (0.55 + 0.4 * racha(t)) * (0.85 + 0.25 * temblor(t)));
  const bajas = filtrar(ruido(HOJAS, azar), { pasa: 'banda', hz: 420, q: 0.5 }, true);
  return nivelar(
    sumarEn(
      altas,
      moldear(bajas, (t) => 0.3 + 0.2 * racha(t)),
      0,
    ),
  );
}

const LLUVIA = 14.1;
/** Agua cayendo en techos y calles: un soplo parejo, y encima las gotas que caen cerca. */
export function lluvia(): Onda {
  const azar = crearAzar(1, 'lluvia', 'aguacero');
  const lejos = filtrar(ruido(LLUVIA, azar), { pasa: 'banda', hz: 1100, q: 0.4 }, true);
  const cerca = filtrar(ruido(LLUVIA, azar), { pasa: 'altos', hz: 3200 }, true);
  const racha = vaiven(LLUVIA, [2, 3, 7]);
  moldear(cerca, (t) => 0.34 + 0.1 * racha(t));
  const onda = sumarEn(lejos, cerca, 0);
  for (let i = 0; i < LLUVIA * 60; i++) {
    const [hz, dura] = [900 + azar() ** 2 * 3200, 0.006 + azar() * 0.014];
    const gota = crearOnda(dura);
    for (let j = 0; j < gota.length; j++) {
      const t = j / MUESTRAS;
      gota[j] = Math.sin(VUELTA * hz * t) * golpe(0.001, dura / 4)(t);
    }
    sumarEn(onda, gota, azar() * LLUVIA, 0.05 + azar() ** 4 * 0.55, true);
  }
  return nivelar(filtrar(onda, { pasa: 'altos', hz: 180 }, true));
}

const GRILLOS = 10.9;
/** Tres grillos cerca y un coro parejo al fondo. */
export function grillos(): Onda {
  const onda = crearOnda(GRILLOS);
  const azar = crearAzar(1, 'grillos', 'noche');
  for (const [hz, cada, fuerza] of [
    [4150, 0.62, 1],
    [4480, 0.83, 0.6],
    [3920, 1.07, 0.4],
  ] as const) {
    const chirrido = crearOnda(0.13);
    for (let i = 0; i < chirrido.length; i++) {
      const t = i / MUESTRAS;
      // Tres roces de ala por cada canto.
      const roce = Math.max(0, Math.sin(VUELTA * 23 * t)) ** 1.5;
      chirrido[i] = Math.sin(VUELTA * hz * t) * roce;
    }
    const veces = Math.round(GRILLOS / cada);
    for (let i = 0; i < veces; i++) {
      if (azar() < 0.12) continue;
      const cuando = ((i + azar() * 0.12) * GRILLOS) / veces;
      sumarEn(onda, chirrido, cuando, fuerza * (0.75 + azar() * 0.25), true);
    }
  }
  const coro = filtrar(ruido(GRILLOS, azar), { pasa: 'banda', hz: 4700, q: 14 }, true);
  const [ala, lento] = [vaiven(GRILLOS, [Math.round(GRILLOS * 17)]), vaiven(GRILLOS, [2, 5])];
  moldear(coro, (t) => (0.6 + 0.4 * ala(t)) * (0.8 + 0.2 * lento(t)));
  return nivelar(sumarEn(onda, coro, 0, 1.1));
}

const CALLE = 12.7;
/** Los carros que no alcanzan a distinguirse: un rumor grave que va y viene. */
export function calle(): Onda {
  const azar = crearAzar(1, 'calle', 'rumor');
  const onda = filtrar(ruido(CALLE, azar), { pasa: 'bajos', hz: 260 }, true);
  const llantas = filtrar(ruido(CALLE, azar), { pasa: 'banda', hz: 700, q: 0.6 }, true);
  const [una, otra] = [vaiven(CALLE, [2, 3, 7]), vaiven(CALLE, [3, 5])];
  moldear(onda, (t) => 0.75 + 0.3 * una(t));
  sumarEn(
    onda,
    moldear(llantas, (t) => 0.32 + 0.14 * otra(t)),
    0,
  );
  return nivelar(filtrar(onda, { pasa: 'altos', hz: 70 }, true));
}
