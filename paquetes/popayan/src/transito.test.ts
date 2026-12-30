import {
  avanzarTrafico,
  crearCirculacion,
  crearProyeccion,
  crearRed,
  dondeVa,
  type Pose,
  type Vehiculo,
} from '@popatown/core';
import { expect, test } from 'vitest';
import { popayan } from './index.ts';

const { aMetros } = crearProyeccion(popayan.origen);
const red = crearRed(popayan, crearProyeccion(popayan.origen));

/** Dejan entrar carros, pero no llevan a ninguna parte o nadie puede llegar a ellas. */
const SIN_CARROS = {
  'via-673991252': 'Calle 4, de la carrera 7 a la 8: solo se llega por la zona peatonal.',
  'via-713170435': 'Calle 2, desde la carrera 5: es ciega.',
  'via-51366232': 'Calle 4, junto a la Licorera: es ciega en este mapa.',
  'via-673991253': 'Calle 3, su última punta: sigue por vías sin sentido anotado.',
  'via-833933948': 'Calle 3, más al oriente: lo mismo.',
  'via-36979231': 'Carrera 2, detrás de la Ermita: pide devolverse en una horquilla.',
  'via-1598009215': 'Calle 6, de la carrera 2 a la 3: solo se llega por esa carrera.',
};

test('por las calles del centro pasan carros, y ninguna quedó suelta', () => {
  /** Si algún carro pasa por la mitad de cada pedazo de la calle. */
  const pasan = (trazado: (typeof popayan.vias)[number]['trazado']) =>
    trazado.slice(1).every((punto, i) => {
      const [a, b] = [aMetros(trazado[i] ?? punto), aMetros(punto)];
      const medio = { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 };
      return red.tramos.some(({ desde, rumbo, largo }) => {
        const { x = 0, z = 0 } = red.nodos[desde] ?? {};
        const [dx, dz] = [medio.x - x, medio.z - z];
        const avance = dx * rumbo.x + dz * rumbo.z;
        const lado = Math.abs(dx * rumbo.z - dz * rumbo.x);
        return avance > -4 && avance < largo + 4 && lado < 4;
      });
    });
  const sueltas = popayan.vias.filter(({ transito, trazado }) => transito && !pasan(trazado));
  expect(sueltas.map(({ id }) => id).sort()).toEqual(Object.keys(SIN_CARROS).sort());
});

test('la subida de la Ermita es solo para caminar: la calle 5 sale por la carrera 3', () => {
  const [esquina, codo] = popayan.vias.find(({ id }) => id === 'via-566815061')?.trazado ?? [];
  if (!esquina || !codo) throw new Error('Falta la subida de la Ermita');
  const [a, b] = [aMetros(esquina), aMetros(codo)];
  const cercaDe = (nodo: number, { x, z }: typeof a) => {
    const punto = red.nodos[nodo] ?? { x: 0, z: 0 };
    return Math.hypot(punto.x - x, punto.z - z) < 4;
  };
  const llegan = red.tramos.filter(({ hasta }) => cercaDe(hasta, a));
  expect(llegan.map(({ nombre }) => nombre).sort()).toEqual(['Calle 5', 'Carrera 3']);
  for (const { siguientes } of llegan) {
    expect(siguientes.map((i) => red.tramos[i]?.nombre)).toEqual(['Carrera 3']);
  }
  expect(red.tramos.filter(({ desde, hasta }) => cercaDe(desde, a) && cercaDe(hasta, b))).toEqual(
    [],
  );
});

test('de cualquier calle se puede salir del mapa', () => {
  for (const { siguientes, porSalir } of red.tramos) {
    expect(porSalir).toBeLessThan(3000);
    if (siguientes.length > 0) expect(porSalir).toBeGreaterThan(0);
  }
});

test('nadie entra ni sale del mapa cerca del parque', () => {
  const salidas = red.tramos.filter(({ siguientes }) => siguientes.length === 0);
  const puntas = [
    ...red.entradas.map((i) => red.nodos[red.tramos[i]?.desde ?? -1]),
    ...salidas.map(({ hasta }) => red.nodos[hasta]),
  ];
  expect(puntas.length).toBeGreaterThan(20);
  for (const { x = 0, z = 0 } of puntas.map((punta) => punta ?? { x: 0, z: 0 })) {
    expect(Math.hypot(x, z)).toBeGreaterThan(330);
  }
});

/** Una mezcla supuesta, con muchas motos. */
const vehiculos: Readonly<Record<string, Vehiculo>> = {
  moto: { largo: 2, ancho: 0.8, velocidad: 9, aceleracion: 3.6, frenado: 7.8, peso: 50 },
  carro: { largo: 4, ancho: 1.7, velocidad: 8.3, aceleracion: 3.6, frenado: 7.8, peso: 42 },
  buseta: { largo: 7, ancho: 2.1, velocidad: 7, aceleracion: 2.5, frenado: 7, peso: 4 },
  carga: { largo: 5.5, ancho: 2, velocidad: 7, aceleracion: 2.5, frenado: 7, peso: 4 },
};
const DENSIDAD = 6.7;

test.each([1, 2, 3])(
  'diez minutos sin trancones y sin carros encimados (semilla %i)',
  (semilla) => {
    const problemas = new Set<string>();
    let actual = crearCirculacion(red, vehiculos, { densidad: DENSIDAD, semilla });
    expect(actual.carros.length).toBeGreaterThan(100);
    for (let paso = 0; paso < 10 * 60 * 30; paso++) {
      actual = avanzarTrafico(actual, red, vehiculos, [], 1 / 30);
      for (const { id, quieto } of actual.carros) if (quieto > 30) problemas.add(`${id}: trancado`);
      if (paso % 10 !== 0) continue;
      const enLaCalle = actual.carros
        .filter(({ espera }) => espera <= 0)
        .map((carro) => {
          const { largo = 0, ancho = 0 } = vehiculos[carro.vehiculo] ?? {};
          return { id: carro.id, largo, ancho, ...dondeVa(red, carro.ruta, carro.avance) };
        });
      for (const [i, uno] of enLaCalle.entries()) {
        for (const otro of enLaCalle.slice(i + 1)) {
          if (seTocan(uno, otro)) problemas.add(`${uno.id} y ${otro.id}: encimados`);
        }
      }
    }
    expect([...problemas]).toEqual([]);
    expect(actual.carros.reduce((suma, { viaje }) => suma + viaje, 0)).toBeGreaterThan(300);
  },
);

interface Caja extends Pose {
  readonly largo: number;
  readonly ancho: number;
}

/** Si dos rectángulos girados se montan: no hay ningún eje que los separe. */
function seTocan(a: Caja, b: Caja): boolean {
  if (Math.hypot(a.x - b.x, a.z - b.z) > (a.largo + b.largo) / 2 + 1) return false;
  return [a.rumbo, a.rumbo + Math.PI / 2, b.rumbo, b.rumbo + Math.PI / 2].every((rumbo) => {
    const alcance = (caja: Caja) =>
      (caja.largo * Math.abs(Math.cos(caja.rumbo - rumbo)) +
        caja.ancho * Math.abs(Math.sin(caja.rumbo - rumbo))) /
      2;
    const distancia = (a.x - b.x) * Math.sin(rumbo) - (a.z - b.z) * Math.cos(rumbo);
    return Math.abs(distancia) <= alcance(a) + alcance(b);
  });
}
