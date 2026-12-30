import { describe, expect, test } from 'vitest';
import type { Via } from '../ciudad/contrato.ts';
import { crearProyeccion, type Punto } from '../mapa/proyeccion.ts';
import { avanzarTrafico, type Circulacion, crearCirculacion } from './avanzar.ts';
import { type Carro, dondeVa, largoDe } from './carro.ts';
import { crearRed } from './red.ts';

const proyeccion = crearProyeccion([10, 45]);
const calle = (nombre: string, puntos: readonly (readonly [x: number, z: number])[]): Via => ({
  id: nombre,
  nombre,
  ancho: 6,
  trazado: puntos.map(([x, z]) => proyeccion.aCoordenada({ x, z })),
  transito: { sentido: 'ida', velocidad: 8 },
});
const LEJOS = [-200, -100, 0, 100, 200];
/** Cuatro cuadras de 100 m. Se puede dar la vuelta a una manzana. */
const red = crearRed(
  {
    vias: [
      calle(
        'oriente-1',
        LEJOS.map((x) => [x, -100] as const),
      ),
      calle(
        'occidente',
        LEJOS.map((x) => [-x, 0] as const),
      ),
      calle(
        'oriente-2',
        LEJOS.map((x) => [x, 100] as const),
      ),
      calle(
        'norte-1',
        LEJOS.map((z) => [-100, -z] as const),
      ),
      calle(
        'sur',
        LEJOS.map((z) => [0, z] as const),
      ),
      calle(
        'norte-2',
        LEJOS.map((z) => [100, -z] as const),
      ),
    ],
  },
  proyeccion,
);
const vehiculos = {
  carro: { largo: 4, ancho: 1.7, velocidad: 9, aceleracion: 3.6, frenado: 7.8, peso: 1 },
};
const DT = 1 / 30;

/** El tramo que va de un punto a otro. */
const tramoDe = (de: readonly [number, number], a: readonly [number, number]) => {
  const esta = (nodo: number, [x, z]: readonly [number, number]) => {
    const punto = red.nodos[nodo];
    return punto !== undefined && Math.hypot(punto.x - x, punto.z - z) < 1;
  };
  const cual = red.tramos.findIndex(({ desde, hasta }) => esta(desde, de) && esta(hasta, a));
  if (cual === -1) throw new Error(`No hay tramo de ${de} a ${a}`);
  return cual;
};
const ruta = (...puntos: readonly (readonly [number, number])[]) =>
  puntos.slice(1).map((a, i) => tramoDe(puntos[i] ?? a, a));
const carro = (id: number, cambios: Partial<Carro>): Carro => ({
  id,
  vehiculo: 'carro',
  viaje: 0,
  ruta: [],
  avance: 0,
  marcha: 0,
  quieto: 0,
  espera: 0,
  ...cambios,
});
const con = (...carros: Carro[]): Circulacion => ({ semilla: 1, carros, cruces: {} });
const seguir = (
  inicio: Circulacion,
  segundos: number,
  estorbos: readonly Punto[] = [],
  alPaso: (actual: Circulacion) => void = () => {},
) => {
  let actual = inicio;
  for (let i = 0; i < segundos / DT; i++) {
    actual = avanzarTrafico(actual, red, vehiculos, estorbos, DT);
    alPaso(actual);
  }
  return actual;
};
const elPrimero = ({ carros: [primero] }: Circulacion) => {
  if (!primero) throw new Error('No hay carros');
  return primero;
};
const nodoEn = (x: number, z: number) =>
  red.nodos.findIndex((nodo) => Math.hypot(nodo.x - x, nodo.z - z) < 1);

const derecho = ruta([-200, -100], [-100, -100], [0, -100], [100, -100], [200, -100]);

test('un carro solo cruza el mapa y vuelve a entrar por otro viaje', () => {
  const final = elPrimero(seguir(con(carro(0, { ruta: derecho })), 400 / 8 + 12));
  expect(final.viaje).toBe(1);
  expect(final.espera).toBeGreaterThan(0);
  expect(elPrimero(seguir(con(final), 14)).espera).toBe(0);
});

test('dobla sin saltar: se mueve parejo y gira de a poco', () => {
  const vuelta = ruta([-200, -100], [-100, -100], [0, -100], [0, 0], [-100, 0]);
  let antes = dondeVa(red, vuelta, 0);
  for (let avance = 0.1; avance < largoDe(red, vuelta); avance += 0.1) {
    const ahora = dondeVa(red, vuelta, avance);
    expect(Math.hypot(ahora.x - antes.x, ahora.z - antes.z)).toBeLessThan(0.11);
    const giro = Math.atan2(
      Math.sin(ahora.rumbo - antes.rumbo),
      Math.cos(ahora.rumbo - antes.rumbo),
    );
    expect(Math.abs(giro)).toBeLessThan(0.05);
    antes = ahora;
  }
});

describe('ante quien va a pie', () => {
  const jugador = { x: -140, z: -100 };

  test('frena a más de un metro, espera y sigue cuando se quita', () => {
    const inicio = con(carro(0, { ruta: derecho, avance: 10, marcha: 8 }));
    const parado = elPrimero(seguir(inicio, 20, [jugador]));
    expect(parado.marcha).toBeCloseTo(0, 1);
    const trompa = dondeVa(red, derecho, parado.avance).x + 2;
    expect(jugador.x - trompa).toBeGreaterThan(1);
    expect(jugador.x - trompa).toBeLessThan(4);
    expect(elPrimero(seguir(con(parado), 5)).avance).toBeGreaterThan(parado.avance + 20);
  });

  test('si está en el andén, sigue de largo', () => {
    const inicio = con(carro(0, { ruta: derecho, avance: 10, marcha: 8 }));
    const final = elPrimero(seguir(inicio, 10, [{ x: -140, z: -96.5 }]));
    expect(final.avance).toBeGreaterThan(75);
  });

  test('los de atrás hacen fila sin tocarse', () => {
    const fila = con(
      ...[40, 26, 12].map((avance, id) => carro(id, { ruta: derecho, avance, marcha: 8 })),
    );
    const { carros } = seguir(fila, 20, [jugador]);
    const avances = carros.map(({ avance }) => avance);
    expect((avances[0] ?? 0) - (avances[1] ?? 0)).toBeGreaterThan(4 + 1);
    expect((avances[1] ?? 0) - (avances[2] ?? 0)).toBeGreaterThan(4 + 1);
  });
});

// Los dos errores que trancaban toda la ciudad en el prototipo.
describe('los turnos de un cruce', () => {
  test('quien va detrás no lo pide antes que el de adelante, aunque lleve más tiempo quieto', () => {
    const fila = con(
      carro(0, { ruta: derecho, avance: 91, quieto: 1 }),
      carro(1, { ruta: derecho, avance: 84, quieto: 60 }),
    );
    const turno = avanzarTrafico(fila, red, vehiculos, [], DT).cruces[nodoEn(-100, -100)];
    expect(turno?.carro).toBe(0);
    const { carros } = seguir(fila, 15);
    expect(carros.every(({ avance }) => avance > 110)).toBe(true);
  });

  test('una ruta que pasa dos veces por la misma esquina la suelta y la vuelve a pedir', () => {
    const manzana = ruta(
      [-200, -100],
      [-100, -100],
      [0, -100],
      [0, 0],
      [-100, 0],
      [-100, -100],
      [0, -100],
      [100, -100],
      [200, -100],
    );
    const esquina = nodoEn(-100, -100);
    const turnos = new Set<number>();
    const final = seguir(con(carro(0, { ruta: manzana })), 160, [], ({ carros, cruces }) => {
      const turno = cruces[esquina];
      if (turno?.viaje !== 0) return;
      turnos.add(Math.round(turno.hasta));
      // No la deja apartada mientras le da la vuelta a la manzana.
      const falta = turno.hasta - (carros[0]?.avance ?? 0);
      expect(falta).toBeGreaterThan(0);
      expect(falta).toBeLessThan(30);
    });
    expect([...turnos]).toEqual([106, 506]);
    expect(elPrimero(final).viaje).toBeGreaterThan(0);
  });

  test('nadie entra si no cabe al otro lado', () => {
    // Alguien está parado justo después del cruce, y detrás de él hay un carro.
    const estorbo = [{ x: -90, z: -100 }];
    const fila = con(
      carro(0, { ruta: derecho, avance: 104 }),
      carro(1, { ruta: derecho, avance: 80, marcha: 6 }),
    );
    const { carros, cruces } = seguir(fila, 20, estorbo);
    expect(carros[1]?.avance).toBeLessThan(93);
    expect(cruces[nodoEn(-100, -100)]?.carro).not.toBe(1);
  });
});

test('guardar a mitad de camino y seguir da lo mismo', () => {
  const inicio = crearCirculacion(red, vehiculos, { densidad: 7, semilla: 3 });
  const mitad = seguir(inicio, 40);
  const guardado: Circulacion = JSON.parse(JSON.stringify(mitad));
  expect(seguir(guardado, 40)).toEqual(seguir(mitad, 40));
});

test('la densidad dice cuántos carros hay, y sin vehículos ni calles no hay ninguno', () => {
  const kilometros = red.tramos.reduce((suma, { largo }) => suma + largo, 0) / 1000;
  const { carros } = crearCirculacion(red, vehiculos, { densidad: 10, semilla: 1 });
  expect(carros).toHaveLength(Math.round(kilometros * 10));
  const vacia = crearRed({ vias: [] }, proyeccion);
  expect(crearCirculacion(vacia, vehiculos, { densidad: 10, semilla: 1 }).carros).toEqual([]);
});
