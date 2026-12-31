import {
  avanzar,
  crearArriba,
  crearChoques,
  crearMundo,
  crearProyeccion,
  crearRelieve,
  type Mundo,
  type Punto,
  reunirEstorbos,
} from '@popatown/core';
import { describe, expect, test } from 'vitest';
import { popayan } from '../index.ts';
import {
  ARCOS,
  CUSTODIA,
  type Eje,
  ESCALERA_ORIENTAL,
  HUMILLADERO,
  medirEje,
  RIO,
} from './humilladero.ts';

const proyeccion = crearProyeccion(popayan.origen);
const relieve = crearRelieve(popayan, proyeccion);
const entorno = {
  choques: crearChoques(reunirEstorbos(popayan, relieve, proyeccion)),
  arriba: crearArriba(relieve),
};
const inicio = crearMundo(popayan);

/** Va derecho de punto en punto, corriendo. Devuelve cada paso hasta llegar o hasta quedarse atascado. */
function caminar([salida, ...paradas]: readonly Punto[]) {
  if (!salida) throw new Error('Falta de dónde sale');
  let mundo: Mundo = { ...inicio, jugador: { ...salida, rumbo: 0 } };
  const pasos = [mundo.jugador];
  for (const parada of paradas) {
    const falta = () => Math.hypot(parada.x - mundo.jugador.x, parada.z - mundo.jugador.z);
    const tope = (falta() / 5.25) * 60 * 1.6 + 120;
    for (let i = 0; i < tope && falta() > 0.4; i++) {
      const { x, z } = mundo.jugador;
      const rumbo = Math.atan2(parada.x - x, z - parada.z);
      mundo = avanzar(mundo, { adelante: 1, lado: 0, rumbo, correr: true }, entorno);
      pasos.push(mundo.jugador);
    }
    if (falta() > 0.4) return { llega: false, pasos };
  }
  return { llega: true, pasos };
}
const pies = (jugador: Mundo['jugador']) => relieve.alturaEn(jugador, jugador.arriba);
const saltoMayor = (pasos: readonly Mundo['jugador'][]) =>
  Math.max(...pasos.slice(1).map((paso, i) => Math.abs(pies(paso) - pies(pasos[i] ?? paso))));
const p = (x: number, z: number): Punto => ({ x, z });

const sobre = (eje: Eje, afuera: readonly [Punto, Punto]) => [
  afuera[0],
  ...eje.map(([x, z]) => p(x, z)),
  afuera[1],
];
const PUENTES = {
  Humilladero: { eje: HUMILLADERO, ruta: sobre(HUMILLADERO, [p(127, -198), p(150, -351)]) },
  Custodia: { eje: CUSTODIA, ruta: sobre(CUSTODIA, [p(153.6, -283), p(154.4, -314)]) },
};

describe.each(Object.entries(PUENTES))('el puente: %s', (_, { eje, ruta }) => {
  test.each([
    ['hacia el norte', ruta],
    ['hacia el sur', ruta.toReversed()],
  ])('se cruza de punta a punta %s', (_, puntos) => {
    const { llega, pasos } = caminar(puntos);
    expect(llega).toBe(true);
    expect(saltoMayor(pasos)).toBeLessThan(0.3);
    const { largo } = medirEje(eje);
    const encima = pasos.filter(({ arriba }) => arriba);
    expect(encima.length / 60).toBeGreaterThan((largo / 5.25) * 0.8);
  });

  test('la baranda no deja caer a nadie', () => {
    const { largo, en } = medirEje(eje);
    for (const parte of [0.25, 0.5, 0.75]) {
      for (const lado of [-15, 15]) {
        const [punta] = ruta;
        const { llega, pasos } = caminar([
          punta ?? p(0, 0),
          ...ruta.slice(1, 2),
          en(largo * parte),
        ]);
        expect(llega).toBe(true);
        expect(pasos.at(-1)?.arriba).toBe(true);
        const afuera = en(largo * parte, lado);
        const salto = caminar([punta ?? p(0, 0), ...ruta.slice(1, 2), en(largo * parte), afuera]);
        expect(salto.llega).toBe(false);
        expect(salto.pasos.at(-1)?.arriba).toBe(true);
      }
    }
  });

  test('sus dos puntas quedan a ras de lo que hay afuera', () => {
    for (const [x, z, altura] of [eje[0], eje.at(-1)].flatMap((punta) => (punta ? [punta] : []))) {
      expect(Math.abs(relieve.alturaEn(p(x, z)) - altura)).toBeLessThan(0.1);
    }
  });
});

describe('por debajo y alrededor', () => {
  test('se pasa por los arcos que dan a los dos lados', () => {
    const { en, enZ } = medirEje(HUMILLADERO);
    // El primero es una plataforma: por el occidente la cierran el ala y un escalón de casi un metro. El octavo es
    // del río. Los dos últimos son tan bajos que nadie cabe.
    const libres = ARCOS.filter((_, i) => ![0, 7, 10, 11].includes(i));
    const cerrados = libres.filter(({ desde, hasta }) => {
      const s = (enZ(desde) + enZ(hasta)) / 2;
      const { llega, pasos } = caminar([en(s, -6), en(s, 6)]);
      return !llega || pasos.some(({ arriba }) => arriba);
    });
    expect(cerrados).toEqual([]);
  });

  test.each([
    [
      'la escalera del oriente',
      [p(136, -211), p(141, -215.4), p(...ESCALERA_ORIENTAL.hasta), p(160, -216)],
    ],
    [
      'la escalera ancha',
      [
        p(126, -200),
        p(101, -203),
        p(101, -215),
        p(89.5, -218),
        p(88.6, -228),
        p(97, -231.5),
        p(103, -234.6),
        p(126, -234.6),
      ],
    ],
    ['las terrazas de pasto', [p(107, -248), p(121, -243), p(124, -240.3), p(128, -239)]],
    [
      'el camino de abajo',
      [p(51, -279.8), p(79, -279.6), p(99, -285), p(112, -283), p(129, -273), p(131.8, -264)],
    ],
    [
      'el Reloj, la terraza y la rampa',
      [
        p(48, -246.2),
        p(60, -241.6),
        p(82.6, -237.6),
        p(88.4, -229.6),
        p(97, -231.5),
        p(104, -234.6),
      ],
    ],
    [
      'el camino de escalones largos',
      [p(62, -241.2), p(79.5, -239), p(82, -258), p(87, -268), p(97, -282), p(112, -283)],
    ],
    [
      'de la plaza al puente de la carrera 7, la calle 1 y la Custodia',
      [
        p(131.7, -262),
        p(129, -273),
        p(112, -283),
        p(99, -285),
        p(79, -279.6),
        p(51, -279.8),
        p(46.8, -281),
        p(58.4, -319.5),
        p(61, -325.4),
        p(108, -318.6),
        p(124, -316.4),
        p(152.5, -319),
        p(154.4, -314),
        p(155.5, -299),
        p(153.6, -283),
        p(141.2, -250),
      ],
    ],
    ['las gradas del primer arco', [p(145, -224), p(137, -224)]],
    ['la plaza de punta a punta', [p(129, -235.5), p(131.8, -243), p(131.8, -264), p(126, -266)]],
    [
      'la calle 2 hasta la Custodia',
      [p(165, -215), p(152, -220), p(143, -227.5), p(141.2, -250), p(148, -274), p(155.6, -289)],
    ],
  ])('se baja y se sube por %s', (_, ruta) => {
    for (const puntos of [ruta, ruta.toReversed()]) {
      const { llega, pasos } = caminar(puntos);
      expect(llega, JSON.stringify(pasos.at(-1))).toBe(true);
      expect(saltoMayor(pasos)).toBeLessThan(0.4);
    }
  });

  test('sobre la plataforma nadie atraviesa el muro ni salta a la plaza', () => {
    for (const afuera of [p(126, -224), p(132.5, -235)]) {
      expect(caminar([p(145, -224), p(137, -224), afuera]).llega).toBe(false);
    }
  });

  test('entre la escalera ancha y el puente el pretil no deja caer a nadie', () => {
    for (const x of [122, 126, 129, 131, 133]) {
      expect(caminar([p(127, -198), p(x, -212), p(x, -226)]).llega, `en ${x}`).toBe(false);
    }
  });

  test('nadie entra al río', () => {
    for (const [x, z] of RIO.slice(2, -3)) {
      expect(caminar([p(x + 4, z + 9), p(x + 4, z - 9)]).llega).toBe(false);
    }
  });
});
