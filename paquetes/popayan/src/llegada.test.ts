import {
  buscarLlegada,
  type Coordenada,
  crearArriba,
  crearChoques,
  crearMundo,
  crearProyeccion,
  crearRelieve,
  crearUbicar,
  type Punto,
  RADIO_JUGADOR,
  reunirEstorbos,
} from '@popatown/core';
import { describe, expect, test } from 'vitest';
import { popayan } from './index.ts';

const proyeccion = crearProyeccion(popayan.origen);
const relieve = crearRelieve(popayan, proyeccion);
const choques = crearChoques(reunirEstorbos(popayan, relieve, proyeccion, true));
const arriba = crearArriba(relieve);
const ubicar = crearUbicar(popayan, proyeccion);

const llegar = (desde: Coordenada, giro = 90, porEncima = false) =>
  buscarLlegada(
    { desde, giro, inclinacion: 5, ...(porEncima && { arriba: true }) },
    popayan,
    proyeccion,
    choques,
    arriba,
    RADIO_JUGADOR,
  );
const centroDe = (id: string): Punto => {
  const puntos = popayan.edificios.find((uno) => uno.id === id)?.contorno.map(proyeccion.aMetros);
  if (!puntos) throw new Error(`No existe ${id}`);
  const suma = (eje: 'x' | 'z') => puntos.reduce((total, punto) => total + punto[eje], 0);
  return { x: suma('x') / puntos.length, z: suma('z') / puntos.length };
};
const metros = (a: Coordenada, b: Coordenada) => {
  const [p, q] = [proyeccion.aMetros(a), proyeccion.aMetros(b)];
  return Math.hypot(p.x - q.x, p.z - q.z);
};

describe('entrar por un enlace', () => {
  test('un sitio libre queda igual, con su mirada', () => {
    const { desde } = popayan.paseo ?? { desde: popayan.origen };
    expect(llegar(desde)).toEqual({ desde, giro: 90, inclinacion: 5 });
    const calle4 = proyeccion.aCoordenada({ x: -80, z: -82 });
    expect(llegar(calle4)?.desde).toBe(calle4);
  });

  test.each([
    ['la Catedral', 'edificio-197016003'],
    ['la Alcaldía', 'conjunto-7969079'],
    ['San José', 'edificio-238624950'],
    ['el Colegio Mayor', 'conjunto-7969313'],
    ['la Torre', 'edificio-197016016'],
  ])('de adentro de %s saca a un sitio libre y cercano', (_, id) => {
    const pedido = proyeccion.aCoordenada(centroDe(id));
    const llega = llegar(pedido);
    expect(llega).toBeDefined();
    if (!llega) return;
    expect(choques.cabe(proyeccion.aMetros(llega.desde), RADIO_JUGADOR)).toBe(true);
    expect(metros(pedido, llega.desde)).toBeGreaterThan(1);
    expect(metros(pedido, llega.desde)).toBeLessThan(60);
    // No lo deja en el patio de otra casa: desde ahí se puede volver a entrar.
    expect(llegar(llega.desde)?.desde).toBe(llega.desde);
  });

  test('si lo corrió hasta un muro, no lo deja mirándolo', () => {
    // Diez metros adentro de una casa de la carrera 10, mirando hacia adentro.
    const llega = llegar([-76.60935, 2.4432], 290);
    const en = proyeccion.aMetros(llega?.desde ?? popayan.origen);
    const rumbo = ((llega?.giro ?? 0) * Math.PI) / 180;
    const hacia = { x: en.x + Math.sin(rumbo) * 40, z: en.z - Math.cos(rumbo) * 40 };
    expect(choques.alcance(en, hacia, RADIO_JUGADOR)).toBeGreaterThan(6);
  });

  test.each<[string, Coordenada]>([
    ['el río', proyeccion.aCoordenada({ x: 250, z: -380 })],
    ['otra ciudad', [-74.08, 4.6]],
    ['el otro lado del mundo', [103, -2]],
    ['la esquina del mapa', [180, 85]],
  ])('desde %s entra a la ciudad', (_, pedido) => {
    const llega = llegar(pedido);
    expect(llega).toBeDefined();
    if (llega) expect(choques.cabe(proyeccion.aMetros(llega.desde), RADIO_JUGADOR)).toBe(true);
  });

  test('por encima del puente queda encima, y por debajo no', () => {
    const puente = proyeccion.aCoordenada({ x: 135.5, z: -290 });
    const llega = llegar(puente, 90, true);
    expect(llega?.arriba).toBe(true);
    expect(
      crearMundo({ ...popayan, paseo: llega ?? { desde: puente, giro: 0 } }).jugador.arriba,
    ).toBe(true);
    expect(llegar(puente)?.arriba).toBeUndefined();
    // Decir que es un puente donde no lo hay no cambia nada.
    expect(llegar(proyeccion.aCoordenada({ x: -80, z: -82 }), 90, true)?.arriba).toBeUndefined();
  });
});

describe('los lugares', () => {
  const nombre = (x: number, z: number) => ubicar({ x, z })?.nombre;

  test('se entra por el Parque Caldas', () => {
    const { x, z } = crearMundo(popayan).jugador;
    expect(nombre(x, z)).toBe('Parque Caldas');
  });

  test('a la puerta de cada uno se dice el suyo', () => {
    expect(nombre(-25, 60)).toBe('Catedral');
    expect(nombre(136, -290)).toBe('Puente del Humilladero');
    expect(nombre(383, 178)).toBe('La Ermita');
    expect(nombre(-235, -150)).toBe('Iglesia de San Francisco');
  });

  test('en una cuadra corriente se dicen la calle y las carreras', () => {
    expect(ubicar({ x: -80, z: -82 })).toEqual({
      nombre: 'Calle 4',
      entre: ['Carrera 7', 'Carrera 8'],
    });
  });

  test('todos se alcanzan a oír desde algún sitio de la ciudad', () => {
    const oidos = new Set<string | undefined>();
    for (let x = -440; x <= 800; x += 4) {
      for (let z = -510; z <= 380; z += 4) {
        if (choques.cabe({ x, z }, RADIO_JUGADOR)) oidos.add(nombre(x, z));
      }
    }
    const faltan = (popayan.lugares ?? []).filter((lugar) => !oidos.has(lugar.nombre));
    expect(faltan.map((lugar) => lugar.nombre)).toEqual([]);
  });
});
