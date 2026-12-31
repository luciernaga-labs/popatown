import {
  avanzar,
  crearArriba,
  crearAzar,
  crearCalles,
  crearChoques,
  crearMundo,
  crearProyeccion,
  crearRelieve,
  type Estorbos,
  type Mundo,
  type Punto,
  RADIO_JUGADOR,
  reunirEstorbos,
} from '@popatown/core';
import { describe, expect, test } from 'vitest';
import { popayan } from './index.ts';
import { EN } from './oriente.ts';
import { ESCALERA_ORIENTAL, HUMILLADERO } from './suelo/humilladero.ts';

const proyeccion = crearProyeccion(popayan.origen);
const relieve = crearRelieve(popayan, proyeccion);
const { muros, postes, personas, negocios } = reunirEstorbos(popayan, relieve, proyeccion);
/** Con todos los negocios abiertos y toda la gente: es cuando más estorba la ciudad. */
const estorbos: Estorbos = {
  muros,
  postes: [...postes, ...personas, ...negocios.flatMap((negocio) => negocio.postes)],
};
const choques = crearChoques(estorbos);
const aPie = crearMundo(popayan);
const p = (x: number, z: number): Punto => ({ x, z });
const conToda = { adelante: 1, lado: 0, correr: true };
const monopatin = { id: -1, vehiculo: 'monopatin', tono: 0, velocidad: 0 };

const inicio: Mundo = { ...aPie, jugador: { ...aPie.jugador, monopatin } };

const metidoEn = ({ x, z }: Punto, { muros, postes }: Estorbos) =>
  Math.max(
    ...muros.map(([a, b]) => {
      const [dx, dz] = [b.x - a.x, b.z - a.z];
      const parte = ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz || 1);
      const t = Math.min(Math.max(parte, 0), 1);
      return RADIO_JUGADOR - Math.hypot(a.x + dx * t - x, a.z + dz * t - z);
    }),
    ...postes.map(
      ({ centro, radio }) => RADIO_JUGADOR + radio - Math.hypot(centro.x - x, centro.z - z),
    ),
  );

const PUENTE = [p(127, -198), ...HUMILLADERO.map(([x, z]) => p(x, z)), p(150, -351)];
const SUBIDA = [EN.calle5k3, EN.calle5k2].map(proyeccion.aMetros);
const ESCALERA = [p(136, -211), p(141, -215.4), p(...ESCALERA_ORIENTAL.hasta), p(160, -216)];
// De la plaza de la biblioteca al puente, y del Reloj a la plaza baja.
const TERRAZA = [
  p(101, -200),
  p(101, -215),
  p(89.5, -218),
  p(88.6, -228),
  p(97, -231.5),
  p(126, -234.6),
];
// De la carrera 6 al puente por las gradas atravesadas, y por las largas al empedrado.
const PLAZA = [
  p(118.5, -183),
  p(121.5, -192),
  p(111, -199),
  p(121, -206),
  p(125, -200),
  p(136, -212),
];
const CARRERA_7_Y_CALLE_1 = [
  p(112, -283),
  p(99, -285),
  p(79, -279.6),
  p(51, -279.8),
  p(46.8, -281),
  p(58.4, -319.5),
  p(61, -325.4),
  p(108, -318.6),
  p(124, -316.4),
];
const BAJADA = [p(62, -241.2), p(79.5, -239), p(82, -258), p(87, -268), p(97, -282), p(112, -283)];

describe('en monopatín, a toda', () => {
  test.each([
    ['el Puente del Humilladero', PUENTE, 0.03, true],
    ['la subida de la Ermita', SUBIDA, 0.03, false],
    ['la escalera del puente', ESCALERA, 0.4, false],
    ['las gradas de la plaza de la biblioteca', PLAZA, 0.4, false],
    ['la terraza del Colegio Mayor', TERRAZA, 0.41, false],
    ['el camino de escalones largos', BAJADA, 0.4, false],
    ['el puente de la carrera 7 y la calle 1', CARRERA_7_Y_CALLE_1, 0.4, false],
  ])('cruza %s de ida y vuelta sin caerse ni saltar', (_, ida, salto, porEncima) => {
    for (const [sale, ...paradas] of [ida, ida.toReversed()]) {
      if (!sale) throw new Error('Falta de dónde sale');
      let mundo: Mundo = { ...inicio, jugador: { ...sale, rumbo: 0, monopatin } };
      let pies = relieve.alturaEn(sale);
      let encima = 0;
      for (const parada of paradas) {
        const falta = () => Math.hypot(parada.x - mundo.jugador.x, parada.z - mundo.jugador.z);
        const tope = mundo.paso + (falta() / 6) * 60 + 180;
        while (falta() > 1.2) {
          const { x, z } = mundo.jugador;
          const rumbo = Math.atan2(parada.x - x, z - parada.z);
          mundo = avanzar(mundo, { ...conToda, rumbo }, { choques, arriba: crearArriba(relieve) });
          const ahora = relieve.alturaEn(mundo.jugador, mundo.jugador.arriba);
          expect(Math.abs(ahora - pies)).toBeLessThan(salto);
          pies = ahora;
          if (mundo.jugador.arriba) encima++;
          expect(mundo.paso).toBeLessThan(tope);
        }
      }
      if (porEncima) expect(encima).toBeGreaterThan(600);
    }
  });

  test('diez minutos sin rumbo, nunca se mete en nada ni queda atrapado', () => {
    const azar = crearAzar(5, 'paseo', 'monopatín');
    let mundo = inicio;
    let rumbo = 0;
    let desde: Punto = mundo.jugador;
    const visitados = new Set<string>();
    for (let i = 1; i <= 36_000; i++) {
      if (i % 60 === 0) rumbo = azar() * Math.PI * 2;
      mundo = avanzar(mundo, { ...conToda, rumbo }, { choques });
      const { x, z } = mundo.jugador;
      visitados.add(`${Math.round(x / 10)},${Math.round(z / 10)}`);
      if (i % 100 === 0) expect(metidoEn(mundo.jugador, estorbos)).toBeLessThan(0.01);
      if (i % 1200 !== 0) continue;
      expect(Math.hypot(x - desde.x, z - desde.z)).toBeGreaterThan(0.5);
      desde = mundo.jugador;
    }
    expect(visitados.size).toBeGreaterThan(40);
  });

  test('entre los carros nunca queda atrapado, y al irse la calle se despeja', () => {
    const entorno = { choques, calles: crearCalles(popayan, proyeccion) };
    const azar = crearAzar(3, 'paseo', 'monopatín entre carros');
    const esquina = p(164, -4);
    let mundo = crearMundo(popayan, entorno);
    mundo = { ...mundo, jugador: { ...esquina, rumbo: 0, monopatin } };
    let rumbo = 0;
    let pegado = 0;
    let peor = 0;
    for (let paso = 0; paso < 60 * 60 * 5; paso++) {
      const { x, z } = mundo.jugador;
      if (paso % 40 === 0) {
        const lejos = Math.hypot(esquina.x - x, esquina.z - z) > 15;
        // Frenado contra un carro prueba otro rumbo, como haría cualquiera: empujar siempre igual no es estar atrapado.
        rumbo =
          lejos && pegado === 0 ? Math.atan2(esquina.x - x, z - esquina.z) : azar() * Math.PI * 2;
      }
      mundo = avanzar(mundo, { ...conToda, rumbo }, entorno);
      const andado = Math.hypot(mundo.jugador.x - x, mundo.jugador.z - z);
      expect(andado).toBeLessThan(0.3);
      pegado = andado < 0.005 ? pegado + 1 : 0;
      peor = Math.max(peor, pegado);
    }
    // Cambia de rumbo cada 40 pasos: con unos pocos ya encuentra por dónde salir.
    expect(peor).toBeLessThan(400);
    mundo = { ...mundo, jugador: { x: 0, z: 0, rumbo: 0, monopatin } };
    const quieto = { ...conToda, adelante: 0, rumbo: 0 };
    for (let paso = 0; paso < 60 * 90; paso++) mundo = avanzar(mundo, quieto, entorno);
    const quietos = mundo.circulacion?.carros.map((carro) => carro.quieto) ?? [];
    expect(Math.max(...quietos)).toBeLessThan(30);
  }, 60_000);
});
