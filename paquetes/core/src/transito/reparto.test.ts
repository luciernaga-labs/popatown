import { expect, test } from 'vitest';
import type { Via } from '../ciudad/contrato.ts';
import { crearProyeccion, type Punto } from '../mapa/proyeccion.ts';
import { type Alrededor, avanzarTrafico, crearCirculacion } from './avanzar.ts';
import { dondeVa } from './carro.ts';
import { carrosCercanos } from './cercanos.ts';
import { crearRed } from './red.ts';
import { ALCANCE } from './reparto.ts';

const proyeccion = crearProyeccion([10, 45]);
const EN = [-400, -300, -200, -100, 0, 100, 200, 300, 400];
/** Las puntas se salen de la última esquina: por ahí se entra y se sale. */
const PUNTOS = [-450, ...EN, 450];
const calle = (id: string, puntos: readonly Punto[]): Via => ({
  id,
  ancho: 6,
  trazado: puntos.map(proyeccion.aCoordenada),
  transito: { sentido: 'ida', velocidad: 8 },
});
/** Una cuadrícula de 800 m, con calles que van y vienen. */
const red = crearRed(
  {
    vias: EN.flatMap((en, i) => {
      const lado = i % 2 === 0 ? 1 : -1;
      return [
        calle(
          `calle ${en}`,
          PUNTOS.map((a) => ({ x: a * lado, z: en })),
        ),
        calle(
          `carrera ${en}`,
          PUNTOS.map((a) => ({ x: en, z: a * lado })),
        ),
      ];
    }),
  },
  proyeccion,
);
const vehiculos = {
  carro: { largo: 4, ancho: 1.7, velocidad: 9, aceleracion: 3.6, frenado: 7.8, peso: 1 },
};
/** Las manzanas tapan: solo se ve a lo largo de la propia calle. */
const tapa = (desde: Punto, hacia: Punto) =>
  Math.abs(desde.x - hacia.x) > 6 && Math.abs(desde.z - hacia.z) > 6;
const calles = { red, vehiculos, tapa };
const lejosDe = (foco: Punto, ruta: readonly number[], avance: number) => {
  const { x, z } = dondeVa(red, ruta, avance);
  return { x, z, lejos: Math.hypot(x - foco.x, z - foco.z) };
};
/** Mira cada paso: cuántos hay, cuántos cambian de sitio y cuántos lo hacen a la vista. */
const caminar = (en: (segundos: number) => Punto, alrededor: Partial<Alrededor> = {}) => {
  let actual = crearCirculacion(calles, { densidad: 15, semilla: 2 }, en(0));
  let [nuevos, saltan] = [0, 0];
  for (let paso = 1; paso < 60 * 30; paso++) {
    const foco = en(paso / 30);
    const antes = actual;
    actual = avanzarTrafico(antes, calles, { foco, ...alrededor }, 1 / 30);
    for (const [i, { viaje, espera, ruta, avance }] of actual.carros.entries()) {
      const viejo = antes.carros[i];
      if (!viejo) continue;
      const llega = espera <= 0 && viaje !== viejo.viaje;
      const sale = espera > 0 && viejo.espera <= 0;
      if (!llega && !sale) continue;
      if (llega) nuevos++;
      const { lejos, ...sitio } = llega
        ? lejosDe(foco, ruta, avance)
        : lejosDe(foco, viejo.ruta, viejo.avance);
      if (lejos < ALCANCE && !tapa(foco, sitio)) saltan++;
    }
  }
  const lejos = actual.carros
    .filter(({ espera }) => espera <= 0)
    .map(({ ruta, avance }) => lejosDe(en(60), ruta, avance).lejos);
  return { nuevos, saltan, lejos };
};

test('van con quien camina, y ninguno aparece ni desaparece a la vista', () => {
  const { nuevos, saltan, lejos } = caminar((segundos) => ({ x: 3, z: -150 + segundos * 5 }));
  expect(nuevos).toBeGreaterThan(20);
  expect(saltan).toBe(0);
  expect(lejos.length).toBeGreaterThan(25);
  expect(Math.max(...lejos)).toBeLessThan(ALCANCE + 20);
});

test('con todo quieto también se reparten, sin moverse a la vista', () => {
  const camino = (segundos: number) => ({ x: 3, z: -150 + segundos * 5 });
  const { nuevos, saltan } = caminar(camino, { quietos: true });
  expect(nuevos).toBeGreaterThan(5);
  expect(saltan).toBe(0);
});

test('si el foco salta a otro lado, se reparten todos de una vez', () => {
  const inicio = crearCirculacion(calles, { densidad: 15, semilla: 2 }, { x: -350, z: -350 });
  const foco = { x: 100, z: 100 };
  const { carros } = avanzarTrafico(inicio, calles, { foco }, 1 / 30);
  const puestos = carros.filter(({ espera }) => espera <= 0);
  expect(puestos.length).toBeGreaterThan(25);
  for (const { ruta, avance } of puestos) {
    expect(lejosDe(foco, ruta, avance).lejos).toBeLessThan(ALCANCE + 20);
  }
});

test('en la orilla del mapa siguen llegando, por la punta de la calle y creciendo', () => {
  const foco = { x: -400, z: 5 };
  // Ningún edificio tapa: el único escondite es la punta.
  const orilla = { red, vehiculos, tapa: () => false };
  let actual = crearCirculacion(orilla, { densidad: 15, semilla: 2 }, foco);
  let vacio = 0;
  let porLaPunta = 0;
  for (let paso = 0; paso < 180 * 30; paso++) {
    const antes = actual;
    actual = avanzarTrafico(antes, orilla, { foco }, 1 / 30);
    const seVen = carrosCercanos(antes, actual, 1, orilla, foco);
    if (seVen.length === 0) vacio++;
    for (const { id, viaje, escala } of seVen) {
      if (antes.carros[id]?.viaje === viaje) continue;
      porLaPunta++;
      expect(escala).toBeLessThan(0.05);
    }
  }
  expect(vacio).toBe(0);
  expect(porLaPunta).toBeGreaterThan(10);
});

test('de madrugada quedan pocos y al mediodía vuelven, sin aparecer ni irse a la vista', () => {
  const foco = { x: 3, z: -150 };
  const andan = ({ carros }: ReturnType<typeof crearCirculacion>) =>
    carros.filter(({ espera }) => espera <= 0).length;
  const trafico = { densidad: 15, semilla: 2 };
  const llena = crearCirculacion(calles, trafico, foco);
  let actual = llena;
  const seguir = (parte: number, segundos: number) => {
    for (let paso = 0; paso < segundos * 30; paso++) {
      const antes = actual;
      actual = avanzarTrafico(antes, calles, { foco, parte }, 1 / 30);
      for (const [i, { espera, viaje, ruta, avance }] of actual.carros.entries()) {
        const viejo = antes.carros[i];
        if (!viejo) continue;
        const sale = viejo.espera <= 0 && (espera > 0 || viaje !== viejo.viaje);
        const llega = espera <= 0 && (viejo.espera > 0 || viaje !== viejo.viaje);
        for (const sitio of [
          ...(sale ? [lejosDe(foco, viejo.ruta, viejo.avance)] : []),
          ...(llega ? [lejosDe(foco, ruta, avance)] : []),
        ]) {
          expect(sitio.lejos >= ALCANCE || tapa(foco, sitio)).toBe(true);
        }
      }
    }
    return andan(actual);
  };
  const pocos = seguir(0.1, 120);
  expect(pocos).toBeLessThan(andan(llena) * 0.25);
  expect(seguir(1, 120)).toBeGreaterThan(andan(llena) * 0.7);
  expect(andan(crearCirculacion(calles, trafico, foco, 0.1))).toBeLessThan(andan(llena) * 0.15);
});
