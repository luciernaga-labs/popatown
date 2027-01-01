import {
  acompanar,
  alAlcance,
  avanzar,
  bajarse,
  circulosDe,
  crearArriba,
  crearAzar,
  crearCalles,
  crearChoques,
  crearChoquesDeCalzada,
  crearFirme,
  crearMundo,
  crearProyeccion,
  crearRelieve,
  dondeVa,
  type Mundo,
  PASO,
  type Parqueado,
  type Punto,
  parquear,
  reunirCompanero,
  reunirEstorbos,
  subirse,
} from '@popatown/core';
import { describe, expect, test } from 'vitest';
import { popayan } from './index.ts';
import { HUMILLADERO } from './suelo/humilladero.ts';

const proyeccion = crearProyeccion(popayan.origen);
const relieve = crearRelieve(popayan, proyeccion);
const estorbos = reunirEstorbos(popayan, relieve, proyeccion);
const choques = crearChoques(estorbos);
const arriba = crearArriba(relieve);
const entorno = {
  choques,
  arriba,
  companero: reunirCompanero(popayan, relieve, choques, arriba),
};
const lejos = (a: Punto, b: Punto) => Math.hypot(a.x - b.x, a.z - b.z);
const sirioDe = ({ companero }: Mundo) => {
  if (!companero) throw new Error('Falta Sirio');
  return companero;
};

const cruza = (a: Punto, b: Punto, [c, d]: readonly [Punto, Punto]) => {
  const lado = (p: Punto, q: Punto, r: Punto) =>
    (q.x - p.x) * (r.z - p.z) - (q.z - p.z) * (r.x - p.x);
  return lado(a, b, c) * lado(a, b, d) < 0 && lado(c, d, a) * lado(c, d, b) < 0;
};
/** Si algún muro le pasa por el cuerpo, de la cadera a la nariz. */
const atraviesa = (perro: ReturnType<typeof sirioDe>) => {
  const [sen, cos] = [Math.sin(perro.rumbo), Math.cos(perro.rumbo)];
  const punta = (largo: number) => ({ x: perro.x + sen * largo, z: perro.z - cos * largo });
  return estorbos.muros.some((muro) => cruza(punta(-0.35), punta(0.55), muro));
};

const salir = (monopatin: boolean) => {
  const mundo = crearMundo(popayan, entorno);
  if (!monopatin) return mundo;
  const suyo = { id: -1, vehiculo: 'monopatin', tono: 0, velocidad: 0 };
  return { ...mundo, jugador: { ...mundo.jugador, monopatin: suyo } };
};

describe.each([
  ['a pie', false],
  ['en monopatín', true],
])('Sirio, %s', (_, monopatin) => {
  test('cinco minutos sin rumbo: no atraviesa muros, no estorba y no se pierde', () => {
    const azar = crearAzar(5, 'paseo', 'con Sirio');
    let mundo = salir(monopatin);
    let rumbo = 0;
    let metido = 0;
    let encima = 0;
    let perdido = 0;
    let saltos = 0;
    const PASOS = 60 * 300;
    for (let i = 1; i <= PASOS; i++) {
      if (i % 90 === 0) rumbo = azar() * Math.PI * 2;
      const antes = sirioDe(mundo);
      const correr = !monopatin && i % 1200 < 600;
      mundo = avanzar(mundo, { adelante: 1, lado: 0, rumbo, correr }, entorno);
      const sirio = sirioDe(mundo);
      if (lejos(antes, sirio) > 0.3) saltos++;
      if (lejos(sirio, mundo.jugador) < 0.6) encima++;
      if (lejos(sirio, mundo.jugador) > 12) perdido++;
      if (i % 20 === 0 && !sirio.arriba && atraviesa(sirio)) metido++;
    }
    expect({ metido, saltos }).toEqual({ metido: 0, saltos: 0 });
    expect(encima / PASOS).toBeLessThan(0.02);
    expect(perdido / PASOS).toBeLessThan(0.01);
    // Al parar llega y se sienta.
    for (let i = 0; i < 6 / PASO; i++) {
      mundo = avanzar(mundo, { adelante: 0, lado: 0, rumbo, correr: false }, entorno);
    }
    expect(sirioDe(mundo).sentado).toBe(1);
    expect(lejos(sirioDe(mundo), mundo.jugador)).toBeLessThan(4.5);
  });

  test('cruza el Puente del Humilladero por encima, detrás del jugador', () => {
    const camino = HUMILLADERO.map(([x, z]) => ({ x, z }));
    const [sale] = camino;
    if (!sale) throw new Error('Falta el puente');
    let mundo = salir(monopatin);
    mundo = { ...mundo, jugador: { ...mundo.jugador, ...sale, rumbo: 0 } };
    let encima = 0;
    for (const parada of camino.slice(1)) {
      while (lejos(parada, mundo.jugador) > 1.2) {
        const { x, z } = mundo.jugador;
        const rumbo = Math.atan2(parada.x - x, z - parada.z);
        mundo = avanzar(mundo, { adelante: 1, lado: 0, rumbo, correr: true }, entorno);
        const sirio = sirioDe(mundo);
        if (sirio.arriba) encima++;
        if (mundo.jugador.arriba && sirio.arriba) {
          expect(Math.abs(sirio.altura - relieve.alturaEn(sirio, true))).toBeLessThan(0.3);
        }
      }
    }
    expect(encima).toBeGreaterThan(600);
    // Con toda en monopatín se queda atrás: hay que darle un momento.
    for (let i = 0; i < 6 / PASO; i++) {
      mundo = avanzar(mundo, { adelante: 0, lado: 0, rumbo: 0, correr: false }, entorno);
    }
    expect(lejos(sirioDe(mundo), mundo.jugador)).toBeLessThan(4.5);
  });

  test('baja y sube las gradas de la plaza de la biblioteca, sin flotar ni hundirse', () => {
    const bajada = [
      { x: 118.5, z: -183 },
      { x: 121.5, z: -192 },
      { x: 111, z: -199 },
      { x: 101, z: -203 },
    ];
    let mundo = salir(monopatin);
    mundo = { ...mundo, jugador: { ...mundo.jugador, x: 118.5, z: -181, rumbo: Math.PI } };
    const alturas: number[] = [];
    for (const parada of [...bajada, ...bajada.toReversed()]) {
      const tope = mundo.paso + 60 * 30;
      while (lejos(parada, mundo.jugador) > 1.2) {
        const { x, z } = mundo.jugador;
        const rumbo = Math.atan2(parada.x - x, z - parada.z);
        mundo = avanzar(mundo, { adelante: 1, lado: 0, rumbo, correr: false }, entorno);
        expect(mundo.paso).toBeLessThan(tope);
        const sirio = sirioDe(mundo);
        // Mientras sube un escalón le falta un pedazo, pero nunca más que el escalón.
        expect(Math.abs(sirio.altura - relieve.alturaEn(sirio))).toBeLessThan(0.27);
        alturas.push(sirio.altura);
      }
    }
    expect(Math.min(...alturas)).toBeLessThan(-0.6);
    expect(alturas.at(-1)).toBeCloseTo(0, 1);
  });
});

test('se puede ir sin Sirio y volver a traerlo donde uno esté', () => {
  const orden = { adelante: 1, lado: 0, rumbo: 1, correr: true };
  let mundo = acompanar(crearMundo(popayan, entorno), entorno, false);
  for (let i = 0; i < 5 / PASO; i++) mundo = avanzar(mundo, orden, entorno);
  expect(mundo.companero).toBeUndefined();
  mundo = acompanar(mundo, entorno, true);
  expect(lejos(sirioDe(mundo), mundo.jugador)).toBeLessThan(4.5);
  expect(acompanar(mundo, entorno, true)).toBe(mundo);
});

test('con Sirio al lado los carros siguen andando', () => {
  const conCarros = { ...entorno, calles: crearCalles(popayan, proyeccion) };
  let mundo = crearMundo(popayan, conCarros);
  for (let i = 0; i < 60 * 60; i++) {
    mundo = avanzar(mundo, { adelante: 1, lado: 0, rumbo: Math.PI, correr: false }, conCarros);
  }
  for (let i = 0; i < 60 * 60; i++) {
    mundo = avanzar(mundo, { adelante: 0, lado: 0, rumbo: Math.PI, correr: false }, conCarros);
  }
  const quietos = mundo.circulacion?.carros.map((carro) => carro.quieto) ?? [];
  expect(Math.max(...quietos)).toBeLessThan(60);
});

describe('en carro', () => {
  const calles = crearCalles(popayan, proyeccion);
  const { trafico } = popayan;
  if (!calles || !trafico) throw new Error('Popayán se quedó sin carros');
  const { red, vehiculos } = calles;
  const deCarro = crearChoquesDeCalzada(relieve, choques);
  const firme = crearFirme(relieve);
  const inicio = parquear(calles, trafico, deCarro);
  const conCarros = { ...entorno, calles, manejo: { firme, inicio } };
  const quieto = { adelante: 0, lado: 0, rumbo: 0, correr: false };
  const montar = (mundo: Mundo, id: number) => {
    const cual = alAlcance(mundo, conCarros).find((uno) => uno.id === id);
    const encima = subirse(mundo, conCarros, cual, 0);
    expect(encima.jugador.carro).toBeDefined();
    return encima;
  };
  const esMoto = ({ vehiculo }: Parqueado) => vehiculos[vehiculo]?.clase === 'moto';
  /** Metros de un punto al borde de un carro. */
  const alCarro = (en: Punto, { vehiculo, ...pose }: Omit<Parqueado, 'id' | 'tono'>) => {
    const { largo = 0, ancho = 0 } = vehiculos[vehiculo] ?? {};
    return Math.min(...circulosDe(pose, largo, ancho).map((uno) => lejos(uno, en))) - ancho / 2;
  };
  const puntasDe = ({ x, z, rumbo }: ReturnType<typeof sirioDe>) =>
    [-0.35, 0, 0.55].map((largo) => ({
      x: x + Math.sin(rumbo) * largo,
      z: z - Math.cos(rumbo) * largo,
    }));

  test('se sube con el jugador y, al bajarse, aparece cerca, en sitio libre y fuera del paso', () => {
    const azar = crearAzar(3, 'paseo', 'Sirio en carro');
    let subidas = 0;
    let bajadas = 0;
    let tarde = 0;
    let lejano = 0;
    for (const carro of inicio.filter((uno) => uno.id % 8 === 0 && !esMoto(uno))) {
      const desde = [-1, 1].map((lado) => ({
        x: carro.x + Math.cos(carro.rumbo) * 1.7 * lado,
        z: carro.z + Math.sin(carro.rumbo) * 1.7 * lado,
        rumbo: carro.rumbo,
      }));
      const parado = desde.find((en) => choques.cabe(en, 0.35));
      if (!parado) continue;
      let mundo = montar({ ...crearMundo(popayan, conCarros), jugador: parado }, carro.id);
      subidas++;
      const maneja = 60 * (2 + Math.floor(azar() * 10));
      for (let i = 0; i < maneja; i++) {
        const lado = i < 40 ? azar() - 0.5 : Math.sin(i / 70) * 0.4;
        mundo = avanzar(mundo, { ...quieto, adelante: i % 300 > 240 ? -1 : 1, lado }, conCarros);
        expect(sirioDe(mundo).subido).toBe(true);
      }
      mundo = bajarse(mundo, conCarros);
      if (mundo.jugador.carro) continue;
      bajadas++;
      const orden = { ...quieto, rumbo: mundo.jugador.rumbo };
      mundo = avanzar(mundo, orden, conCarros);
      const sirio = sirioDe(mundo);
      if (sirio.subido) {
        tarde++;
        continue;
      }
      expect(sirio.sentado).toBe(1);
      lejano = Math.max(lejano, lejos(sirio, mundo.jugador));
      expect(lejos(sirio, mundo.jugador)).toBeGreaterThan(0.85);
      expect(choques.cabe(sirio, 0.34)).toBe(true);
      expect(atraviesa(sirio)).toBe(false);
      for (const punta of puntasDe(sirio)) {
        for (const uno of mundo.parqueados) {
          if (lejos(uno, sirio) < 8) expect(alCarro(punta, uno)).toBeGreaterThan(0);
        }
      }
      // Veinte segundos quieto: ningún carro que pase lo toca.
      for (let i = 0; i < 60 * 20; i++) {
        mundo = avanzar(mundo, orden, conCarros);
        if (i % 6 !== 0) continue;
        for (const { vehiculo, ruta, avance, espera } of mundo.circulacion?.carros ?? []) {
          if (espera > 0) continue;
          const pose = dondeVa(red, ruta, avance, vehiculos[vehiculo]?.adelanta);
          if (lejos(pose, sirio) > 8) continue;
          expect(alCarro(sirioDe(mundo), { ...pose, vehiculo })).toBeGreaterThan(0.2);
        }
      }
    }
    expect(subidas).toBeGreaterThan(30);
    expect(bajadas).toBeGreaterThan(30);
    expect(tarde).toBeLessThan(bajadas * 0.1);
    expect(lejano).toBeLessThan(5);
  });

  test('en moto no se sube: corre detrás y al parar vuelve a estar al lado', () => {
    let paseos = 0;
    let andado = 0;
    for (const moto of inicio.filter(esMoto).filter((_, i) => i % 6 === 0)) {
      const parado = [-1, 1]
        .map((lado) => ({
          x: moto.x + Math.cos(moto.rumbo) * 1.1 * lado,
          z: moto.z + Math.sin(moto.rumbo) * 1.1 * lado,
          rumbo: moto.rumbo,
        }))
        .find((en) => choques.cabe(en, 0.35));
      if (!parado) continue;
      let mundo = montar({ ...crearMundo(popayan, conCarros), jugador: parado }, moto.id);
      paseos++;
      for (let i = 0; i < 60 * 25; i++) {
        const antes = mundo.jugador;
        const lado = Math.sin(i / 50) * 0.5;
        const { rumbo } = antes;
        const orden = { adelante: i % 400 > 330 ? -1 : 1, lado, rumbo, correr: i % 800 < 400 };
        mundo = avanzar(mundo, orden, conCarros);
        andado += lejos(antes, mundo.jugador);
        const sirio = sirioDe(mundo);
        expect(sirio.subido).toBeUndefined();
        if (i % 10 === 0) expect(choques.cabe(sirio, 0.3)).toBe(true);
      }
      const { rumbo } = mundo.jugador;
      for (let i = 0; i < 60 * 12; i++) mundo = avanzar(mundo, { ...quieto, rumbo }, conCarros);
      expect(lejos(sirioDe(mundo), mundo.jugador)).toBeLessThan(5);
    }
    expect(paseos).toBeGreaterThan(3);
    expect(andado / paseos).toBeGreaterThan(40);
  });

  test('a pie rodea los carros parqueados y no se queda atascado', () => {
    let metido = 0;
    let pasos = 0;
    let perdido = 0;
    let peor = 0;
    for (const carro of inicio.filter(({ id }) => id % 5 === 3)) {
      const { circulacion: _, ...sinTrafico } = crearMundo(popayan, conCarros);
      const cos = Math.cos(carro.rumbo);
      const sen = Math.sin(carro.rumbo);
      const en = (adelante: number, derecha: number) => ({
        x: carro.x + sen * adelante + cos * derecha,
        z: carro.z - cos * adelante + sen * derecha,
      });
      const lado = [1, -1].find((l) => choques.cabe(en(-9, 1.7 * l), 0.35));
      if (lado === undefined) continue;
      let mundo: Mundo = { ...sinTrafico, jugador: { ...en(-9, 1.7 * lado), rumbo: 0 } };
      const { jugador } = mundo;
      mundo = {
        ...mundo,
        companero: { ...sirioDe(mundo), ...en(-11, 1.7 * lado), dueno: jugador, sentado: 0 },
      };
      // De largo, le da la vuelta al carro y se devuelve.
      for (const parada of [
        en(5, 1.7 * lado),
        en(5, -1.9 * lado),
        en(-5, -1.9 * lado),
        en(-5, 2 * lado),
      ]) {
        for (let i = 0; i < 60 * 9 && lejos(parada, mundo.jugador) > 0.5; i++) {
          const { x, z } = mundo.jugador;
          const rumbo = Math.atan2(parada.x - x, z - parada.z);
          mundo = avanzar(mundo, { adelante: 1, lado: 0, rumbo, correr: false }, conCarros);
          const sirio = sirioDe(mundo);
          pasos++;
          peor = Math.max(peor, lejos(sirio, mundo.jugador));
          if (lejos(sirio, mundo.jugador) > 8) perdido++;
          if (mundo.parqueados.some((uno) => lejos(uno, sirio) < 6 && alCarro(sirio, uno) < 0.2)) {
            metido++;
          }
        }
      }
    }
    expect(pasos).toBeGreaterThan(10_000);
    expect(metido).toBe(0);
    // En toda la ciudad es el 0,2 %, y casi todo junto a dos carros: los dos caen en esta muestra.
    expect(perdido / pasos).toBeLessThan(0.012);
  });
});
