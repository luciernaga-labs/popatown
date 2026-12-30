import { crearProyeccion, crearRelieve, type Punto, rodea } from '@popatown/core';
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

test('la Casa de la Moneda es un lote cercado, sin edificio', () => {
  expect(casas.map(({ id }) => id)).not.toContain('edificio-556809931');
  const [adentro, afuera] = [
    { x: -350, z: -255 },
    { x: -396, z: -240 },
  ];
  // El muro no se pasa: de afuera hacia adentro hay más de dos metros.
  const alturas = Array.from({ length: 200 }, (_, i) =>
    relieve.alturaEn({
      x: afuera.x + ((adentro.x - afuera.x) * i) / 199,
      z: afuera.z + ((adentro.z - afuera.z) * i) / 199,
    }),
  );
  expect(Math.max(...alturas) - relieve.alturaEn(afuera)).toBeGreaterThan(2);
  expect(casas.filter(({ borde }) => rodea(borde, adentro))).toEqual([]);
});
