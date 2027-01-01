import {
  crearChoques,
  crearProyeccion,
  crearRelieve,
  type Punto,
  RADIO_JUGADOR,
  reunirEstorbos,
  rodea,
} from '@popatown/core';
import { expect, test } from 'vitest';
import centro from '../datos/centro.json' with { type: 'json' };
import norte from '../datos/norte.json' with { type: 'json' };
import mapa from '../datos/occidente.json' with { type: 'json' };
import oriente from '../datos/oriente.json' with { type: 'json' };
import { popayan } from './index.ts';

const proyeccion = crearProyeccion(popayan.origen);
const { aMetros } = proyeccion;
const casas = popayan.edificios.map(({ id, contorno }) => ({ id, borde: contorno.map(aMetros) }));
const bordeDelPaseo = (popayan.paseo?.limite ?? []).map(aMetros);
const relieve = crearRelieve(popayan, proyeccion);

/** De la carrera 9 por la calle 6, la carrera 11 y la calle 1 hasta la Lotería, por el eje de cada calle. */
const RECORRIDO = [
  { nombre: 'Calle 6', de: { x: -296, z: 63 }, a: { x: -562, z: -28 } },
  { nombre: 'Carrera 11', de: { x: -562, z: -28 }, a: { x: -303, z: -492 } },
  { nombre: 'Calle 1', de: { x: -303, z: -492 }, a: { x: 30, z: -443 } },
];
const lejos = (a: Punto, b: Punto) => Math.hypot(a.x - b.x, a.z - b.z);

/** Puntos cada metro por las cuadras de esa calle que quedan entre las dos esquinas. */
function pasos({ nombre, de, a }: (typeof RECORRIDO)[number]): Punto[] {
  const entre = (p: Punto) =>
    p.x > Math.min(de.x, a.x) - 2 &&
    p.x < Math.max(de.x, a.x) + 2 &&
    p.z > Math.min(de.z, a.z) - 2 &&
    p.z < Math.max(de.z, a.z) + 2;
  return popayan.vias
    .filter((via) => via.nombre === nombre)
    .flatMap(({ trazado }) => {
      const eje = trazado.map(aMetros);
      return eje.slice(1).flatMap((hasta, i) => {
        const desde = eje[i] ?? hasta;
        const largo = lejos(desde, hasta);
        return Array.from({ length: Math.floor(largo) + 1 }, (_, k) => ({
          x: desde.x + ((hasta.x - desde.x) * k) / largo,
          z: desde.z + ((hasta.z - desde.z) * k) / largo,
        }));
      });
    })
    .filter(entre);
}

test('la zona nueva no repite nada de las otras', () => {
  for (const lista of ['edificios', 'vias', 'suelos'] as const) {
    const ids = popayan[lista]?.map(({ id }) => id) ?? [];
    expect(ids.filter((id, i) => ids.indexOf(id) !== i)).toEqual([]);
    const viejos = new Set(
      [centro, oriente, norte].flatMap((zona) => zona[lista].map(({ id }) => id)),
    );
    expect(mapa[lista].filter(({ id }) => viejos.has(id))).toEqual([]);
  }
});

test('se camina sin cortes de la carrera 9 a la Lotería, por la calle 6, la carrera 11 y la calle 1', () => {
  for (const tramo of RECORRIDO) {
    const puntos = pasos(tramo);
    // Desde una punta se llega a la otra saltando de un punto al vecino.
    const pendientes = new Set(puntos);
    const alcanzados = puntos.filter((p) => lejos(p, tramo.de) < 3);
    for (const p of alcanzados) pendientes.delete(p);
    for (const p of alcanzados) {
      for (const otro of pendientes) {
        if (lejos(p, otro) > 1.5) continue;
        pendientes.delete(otro);
        alcanzados.push(otro);
      }
    }
    expect(alcanzados.some((p) => lejos(p, tramo.a) < 3)).toBe(true);
    expect(puntos.filter((p) => !rodea(bordeDelPaseo, p))).toEqual([]);
    expect(puntos.filter((p) => casas.some(({ borde }) => rodea(borde, p)))).toEqual([]);
    const saltos = puntos.slice(1).filter((p, i) => {
      const antes = puntos[i] ?? p;
      return lejos(p, antes) < 1.5 && Math.abs(relieve.alturaEn(p) - relieve.alturaEn(antes)) > 0.2;
    });
    expect(saltos).toEqual([]);
  }
});

test('junto a las calles del recorrido no queda piso pelado, y la Casa de la Moneda tiene su baldosa', () => {
  const parteEn = (p: Punto) =>
    relieve.partes.find(
      ({ anillos }) => anillos.filter((anillo) => rodea(anillo, p)).length % 2 === 1,
    );
  const vueltas = [0, 1, 2, 3].map((i) => (i * Math.PI) / 2);
  const alrededor = RECORRIDO.flatMap(pasos).flatMap((p) =>
    vueltas.map((giro) => ({ x: p.x + Math.cos(giro) * 9, z: p.z + Math.sin(giro) * 9 })),
  );
  const pelados = alrededor.filter(
    (p) => parteEn(p)?.superficie === 'base' && !casas.some(({ borde }) => rodea(borde, p)),
  );
  expect(pelados).toEqual([]);
  for (const en of [
    { x: -381.9, z: -252 },
    { x: -398.2, z: -211 },
  ]) {
    expect(parteEn(en)?.dibujo?.cual).toBe('baldosa-de-surcos');
  }
});

test('el lote de la calle 4 está cercado y la Casa de la Moneda, en pie', () => {
  const choques = crearChoques(reunirEstorbos(popayan, relieve, proyeccion));
  const llega = (de: Punto, a: Punto) => lejos(choques.mover(de, a, RADIO_JUGADOR), a) < 0.5;
  const lote = { x: -375, z: -210 };
  const moneda = casas.find(({ id }) => id === 'edificio-556809931')?.borde ?? [];
  const adentro = { x: -350, z: -255 };
  expect(rodea(moneda, adentro)).toBe(true);
  expect(casas.filter(({ borde }) => rodea(borde, lote))).toEqual([]);

  const andenDeLaCarrera11 = Array.from({ length: 106 }, (_, i) => ({
    x: -404.5 + i * 0.3459,
    z: -200 - i,
  }));
  const andenDeLaCalle4 = Array.from({ length: 38 }, (_, i) => ({
    x: -399.6 + i,
    z: -191 + i * 0.3264,
  }));
  for (const anden of [andenDeLaCarrera11, andenDeLaCalle4]) {
    for (const [i, p] of anden.entries()) {
      const sigue = anden[i + 1];
      if (sigue) expect(llega(p, sigue)).toBe(true);
      // Ni el muro ni el edificio tienen un hueco por donde colarse.
      expect(llega(p, lote)).toBe(false);
      expect(llega(p, adentro)).toBe(false);
    }
  }
});
