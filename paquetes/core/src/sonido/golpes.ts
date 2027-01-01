import { crearAzar } from '../azar/azar.ts';
import type { Canto, Compases, NotaPuesta } from '../ciudad/contrato.ts';
import { silaba, VOCALES } from './fondos.ts';
import {
  crearOnda,
  filtrar,
  golpe,
  MUESTRAS,
  moldear,
  nivelar,
  type Onda,
  rematar,
  ruido,
  sumarEn,
} from './ondas.ts';

const VUELTA = Math.PI * 2;

/** Un tono que se apaga, y que puede bajar mientras suena. */
function tonada(hz: number, dura: number, caida: number, baja = 0): Onda {
  const onda = crearOnda(dura);
  let fase = 0;
  for (let i = 0; i < onda.length; i++) {
    const t = i / MUESTRAS;
    fase += (hz * (1 + baja * Math.exp(-t / 0.025))) / MUESTRAS;
    onda[i] = Math.sin(fase * VUELTA) * golpe(0.002, caida)(t);
  }
  return onda;
}

export type PisoSonoro = 'duro' | 'pasto' | 'tierra';
/** Pasos distintos por cada piso: el mismo repetido suena a máquina. */
export const PISADAS = 4;

export function paso(piso: PisoSonoro, cual: number): Onda {
  const azar = crearAzar(cual, 'paso', piso);
  const onda = crearOnda(0.22);
  const tono = 0.9 + azar() * 0.2;
  if (piso === 'duro') {
    sumarEn(onda, tonada(105 * tono, 0.12, 0.018, 0.5), 0, 0.9);
    const tacon = filtrar(ruido(0.05, azar), { pasa: 'banda', hz: 1500 * tono, q: 1 });
    sumarEn(onda, moldear(tacon, golpe(0.001, 0.008)), 0, 1.5);
    const suela = filtrar(ruido(0.09, azar), { pasa: 'banda', hz: 2600 * tono, q: 0.7 });
    sumarEn(onda, moldear(suela, golpe(0.02, 0.022)), 0.05 + azar() * 0.02, 0.3);
  } else {
    const [hz, fuerza] = piso === 'pasto' ? [2100, 0.7] : [1300, 1];
    const roce = filtrar(ruido(0.17, azar), { pasa: 'banda', hz: hz * tono, q: 0.6 });
    sumarEn(onda, moldear(roce, golpe(0.018, 0.035)), 0, fuerza);
    sumarEn(onda, tonada(80 * tono, 0.1, 0.02), 0, 0.35);
    // Los granos que crujen.
    for (let i = 0; i < (piso === 'tierra' ? 14 : 5); i++) {
      const grano = filtrar(ruido(0.008, azar), { pasa: 'altos', hz: 2500 });
      sumarEn(onda, moldear(grano, golpe(0.001, 0.002)), azar() * 0.12, 0.3 + azar() * 0.5);
    }
  }
  return rematar(onda);
}

/** Las uñas de un perro contra el piso. */
export function unas(): Onda {
  const azar = crearAzar(1, 'unas', 'perro');
  const onda = crearOnda(0.05);
  for (const cuando of [0, 0.006, 0.013]) {
    const una = filtrar(ruido(0.02, azar), { pasa: 'banda', hz: 2900, q: 2 });
    sumarEn(onda, moldear(una, golpe(0.0008, 0.003)), cuando, 0.6 + azar() * 0.4);
  }
  return rematar(onda);
}

/** Un perro con la lengua afuera: toma aire y lo suelta. */
export function jadeo(): Onda {
  const azar = crearAzar(1, 'jadeo', 'perro');
  const onda = crearOnda(2.1);
  for (let i = 0; i < 6; i++) {
    for (const [cuando, hz, fuerza] of [
      [0, 1500, 1],
      [0.17, 2300, 0.55],
    ] as const) {
      const aire = filtrar(ruido(0.15, azar), { pasa: 'banda', hz, q: 1.3 });
      moldear(aire, (t) => Math.sin((t / 0.15) * Math.PI) ** 2);
      sumarEn(onda, aire, i * 0.34 + cuando, fuerza * (1 - i * 0.07));
    }
  }
  return rematar(onda);
}

/** Dos ladridos cortos de un perro grande. */
export function ladrido(): Onda {
  const onda = crearOnda(0.75);
  for (const [cuando, alto] of [
    [0, 1],
    [0.36, 0.93],
  ] as const) {
    const azar = crearAzar(Math.round(alto * 100), 'ladrido', 'perro');
    const garganta = crearOnda(0.24);
    let fase = 0;
    for (let i = 0; i < garganta.length; i++) {
      const t = i / MUESTRAS;
      const hz = alto * (210 + 230 * Math.sin(Math.min(t / 0.2, 1) * Math.PI) ** 0.7);
      fase = (fase + hz / MUESTRAS) % 1;
      garganta[i] = (1 - 2 * fase) * 0.8 + (azar() - 0.5) * 0.9;
    }
    for (const [hz, q, fuerza] of [
      [520, 2.2, 1],
      [1050, 2.5, 0.8],
      [2300, 2, 0.25],
    ] as const) {
      const boca = filtrar(garganta.slice(), { pasa: 'banda', hz, q });
      sumarEn(onda, moldear(boca, golpe(0.012, 0.055)), cuando, fuerza);
    }
  }
  return rematar(onda);
}

/** Un «¡uy!» corto: de la u a la i, subiendo el tono. */
export function uy(): Onda {
  const azar = crearAzar(1, 'uy', 'persona');
  const onda = crearOnda(0.42);
  sumarEn(onda, silaba(250, 0.2, VOCALES[4], azar), 0);
  sumarEn(onda, silaba(310, 0.24, VOCALES[2], azar), 0.13, 1.1);
  return rematar(onda);
}

/** El arrullo de una paloma: tres notas graves que gargarean. */
export function arrullo(): Onda {
  const onda = crearOnda(1.5);
  for (const [cuando, dura, hz] of [
    [0, 0.28, 330],
    [0.36, 0.62, 385],
    [1.06, 0.3, 320],
  ] as const) {
    const nota = crearOnda(dura);
    let fase = 0;
    for (let i = 0; i < nota.length; i++) {
      const t = i / MUESTRAS;
      fase += (hz * (1 + 0.05 * Math.sin((t / dura) * Math.PI))) / MUESTRAS;
      const gargara = 0.72 + 0.28 * Math.sin(VUELTA * 21 * t);
      nota[i] =
        (Math.sin(fase * VUELTA) + 0.18 * Math.sin(fase * VUELTA * 2)) *
        gargara *
        Math.sin((t / dura) * Math.PI) ** 0.8;
    }
    sumarEn(onda, nota, cuando);
  }
  return rematar(onda);
}

/** Una bandada que levanta el vuelo. */
export function aleteo(): Onda {
  const azar = crearAzar(1, 'aleteo', 'bandada');
  const onda = crearOnda(1.9);
  for (let ave = 0; ave < 9; ave++) {
    const ritmo = 8.5 + azar() * 3;
    const sale = azar() * 0.35;
    for (let i = 0; i < 13; i++) {
      const ala = filtrar(ruido(0.05, azar), { pasa: 'banda', hz: 750 + azar() * 900, q: 0.8 });
      sumarEn(onda, moldear(ala, golpe(0.006, 0.012)), sale + i / ritmo, Math.exp(-i / 6));
    }
  }
  return rematar(onda);
}

/** Las partes de una campana fundida, frente al tono que se le oye: cuánto suena cada una y en cuánto se apaga. */
const PARCIALES = [
  [0.5, 0.45, 2.6],
  [1, 0.8, 1.7],
  [1.2, 0.6, 1.35],
  [1.5, 0.3, 0.9],
  [2, 1, 0.95],
  [2.52, 0.35, 0.55],
  [3.01, 0.4, 0.42],
  [4.17, 0.25, 0.25],
  [5.43, 0.15, 0.14],
] as const;

export function campana(tono: number): Onda {
  const onda = crearOnda(6.5);
  for (const [veces, fuerza, caida] of PARCIALES) {
    // Ninguna campana es redonda del todo: cada parte son dos tonos casi iguales, y por eso ondula.
    for (const corre of [-0.45, 0.45]) {
      const hz = (tono * veces + corre) / MUESTRAS;
      if (hz > 0.45) continue;
      for (let i = 0; i < onda.length; i++) {
        const t = i / MUESTRAS;
        onda[i] = (onda[i] ?? 0) + Math.sin(VUELTA * hz * i) * fuerza * golpe(0.003, caida)(t);
      }
    }
  }
  const badajo = filtrar(ruido(0.03, crearAzar(1, 'badajo', 'campana')), {
    pasa: 'banda',
    hz: 2400,
    q: 0.8,
  });
  sumarEn(onda, moldear(badajo, golpe(0.001, 0.006)), 0, 1.6);
  // Las graves siguen sonando al final: se van en silencio.
  return rematar(moldear(onda, (t) => Math.min(1, (6.5 - t) / 2)));
}

export function canto({ notas }: Canto): Onda {
  const largo = notas.reduce((suma, { espera = 0, dura }) => suma + espera + dura, 0);
  const onda = crearOnda(largo + 0.05);
  const azar = crearAzar(1, 'canto', String(largo));
  let cuando = 0;
  for (const { espera = 0, dura, tonos, ronca = 0, trino = 0 } of notas) {
    cuando += espera;
    const nota = crearOnda(dura);
    const [a, b, c] = tonos;
    let fase = 0;
    for (let i = 0; i < nota.length; i++) {
      const t = i / nota.length;
      const hz = t < 0.5 ? a + (b - a) * t * 2 : b + (c - b) * (t * 2 - 1);
      fase += (hz * (1 + ronca * 0.25 * (azar() - 0.5))) / MUESTRAS;
      const tiembla = trino ? 0.55 + 0.45 * Math.sin((i / MUESTRAS) * trino * VUELTA) : 1;
      const voz = Math.sin(fase * VUELTA) + (0.12 + ronca * 0.5) * Math.sin(fase * VUELTA * 2);
      nota[i] = voz * tiembla * Math.sin(t * Math.PI) ** 0.6;
    }
    sumarEn(onda, nota, cuando);
    cuando += dura;
  }
  return rematar(onda);
}

const hzDe = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

export const largoDelRitmo = ({ bombo }: Compases, pulso: number) =>
  (bombo.length * 4 * 60) / pulso;

/** Un parlante portátil con un ritmo hecho para esta ciudad. */
export function ritmo(compases: Compases, pulso: number): Onda {
  const onda = crearOnda(largoDelRitmo(compases, pulso));
  const azar = crearAzar(1, 'ritmo', 'parlante');
  const casilla = 60 / pulso / 4;
  const poner = (filas: readonly string[], suena: Onda, fuerza: number) => {
    for (const [i, marca] of [...filas.join('')].entries()) {
      if (marca === 'x') sumarEn(onda, suena, i * casilla, fuerza * (0.92 + azar() * 0.08), true);
    }
  };
  poner(compases.bombo, tonada(56, 0.3, 0.09, 1.6), 1);
  const palma = filtrar(ruido(0.16, azar), { pasa: 'banda', hz: 1350, q: 1 });
  moldear(
    palma,
    (t) => golpe(0.001, 0.004)(t % 0.011) * (t < 0.033 ? 1 : 0) + golpe(0.034, 0.035)(t),
  );
  poner(compases.palmas, palma, 1.3);
  const semilla = filtrar(ruido(0.07, azar), { pasa: 'altos', hz: 4200 });
  poner(compases.semillas, moldear(semilla, golpe(0.008, 0.014)), 0.3);
  const tocar = (notas: readonly NotaPuesta[], timbre: (hz: number) => Onda, fuerza: number) => {
    for (const [donde, nota] of notas) {
      sumarEn(onda, timbre(hzDe(nota)), donde * casilla, fuerza, true);
    }
  };
  tocar(
    compases.bajo,
    (hz) => sumarEn(tonada(hz, 0.4, 0.16), tonada(hz * 2, 0.4, 0.1), 0, 0.45),
    0.6,
  );
  // Una tabla de madera también suena casi cuatro veces más arriba, y eso se apaga primero.
  tocar(
    compases.marimba,
    (hz) => sumarEn(tonada(hz, 0.5, 0.13), tonada(hz * 3.93, 0.2, 0.025), 0, 0.35),
    0.42,
  );
  // Un parlante pequeño no da los graves más hondos.
  filtrar(onda, { pasa: 'altos', hz: 75 }, true);
  return nivelar(filtrar(onda, { pasa: 'bajos', hz: 7000 }, true));
}
