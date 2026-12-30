import {
  armar,
  avanzar,
  avanzarTrafico,
  crearAzar,
  crearChoques,
  crearCirculacion,
  crearMundo,
  crearProyeccion,
  crearRed,
  crearRelieve,
  dondeVa,
  type Pose,
  reunirEstorbos,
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

const { vehiculos = {}, trafico = { densidad: 0, semilla: 0 } } = popayan;

test.each([1, 2, 3])(
  'diez minutos sin trancones y sin carros encimados (semilla %i)',
  (semilla) => {
    const problemas = new Set<string>();
    let actual = crearCirculacion(red, vehiculos, { ...trafico, semilla });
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

const proyeccion = crearProyeccion(popayan.origen);
const relieve = crearRelieve(popayan, proyeccion);

test('todas las calles con carros van a ras de la calzada, menos la punta de la calle 7', () => {
  // El dibujo pone los carros en el terreno menos el escalón: mirar cada zona sería lento.
  const altos = red.tramos.flatMap(({ nombre, desde, rumbo, largo }) => {
    const { x = 0, z = 0 } = red.nodos[desde] ?? {};
    return Array.from({ length: Math.ceil(largo / 5) }, (_, i) => {
      const punto = { x: x + rumbo.x * i * 5, z: z + rumbo.z * i * 5 };
      return { nombre, alto: relieve.alturaEn(punto) - relieve.terrenoEn(punto) };
    }).filter(({ alto }) => Math.abs(alto + 0.15) > 0.01);
  });
  expect(new Set(altos.map(({ nombre }) => nombre))).toEqual(new Set(['Calle 7']));
  expect(altos.length).toBeLessThan(3);
});

test('los modelos caben en el presupuesto y en sus medidas', () => {
  const entradas = Object.entries(vehiculos);
  const pesoDe = (moto: boolean) =>
    entradas
      .filter(([, { ancho }]) => ancho < 1 === moto)
      .reduce((suma, [, { peso }]) => suma + peso, 0);
  expect(pesoDe(true)).toBe(pesoDe(false));
  for (const [clave, { largo, ancho, modelo }] of entradas) {
    for (const [version, tope] of [
      [modelo.cerca, 1900],
      [modelo.lejos, 400],
    ] as const) {
      const { posiciones } = armar([...version.fijas, ...version.pintadas, ...version.luces]);
      expect(posiciones.length / 9, clave).toBeLessThanOrEqual(tope);
      const xs = posiciones.filter((_, i) => i % 3 === 0);
      const ys = posiciones.filter((_, i) => i % 3 === 1);
      const zs = posiciones.filter((_, i) => i % 3 === 2);
      expect(Math.min(...ys), clave).toBeGreaterThan(-0.02);
      expect(Math.min(...ys), clave).toBeLessThan(0.04);
      // Los espejos se salen un poco del ancho.
      expect(Math.max(...xs.map(Math.abs)) * 2, clave).toBeLessThan(ancho + 0.45);
      expect(Math.max(...zs.map(Math.abs)) * 2, clave).toBeLessThan(largo + 0.15);
    }
  }
});

test('quien corre entre los carros nunca queda atrapado, y al irse la calle se despeja', () => {
  const calles = { red, vehiculos };
  const choques = crearChoques(reunirEstorbos(popayan, relieve, proyeccion));
  const azar = crearAzar(3, 'paseo', 'entre carros');
  let mundo = crearMundo(popayan, undefined, [], calles);
  // En la carrera 5 con calle 4, la esquina con más tránsito.
  mundo = { ...mundo, jugador: { x: 164, z: -4, rumbo: 0 } };
  const andar = (de: typeof mundo, rumbo: number, adelante = 1) =>
    avanzar(
      de,
      { adelante, lado: 0, rumbo, correr: true },
      choques,
      undefined,
      undefined,
      [],
      calles,
    );
  let rumbo = 0;
  let pegado = 0;
  for (let paso = 0; paso < 60 * 60 * 5; paso++) {
    if (paso % 40 === 0) {
      // Vuelve siempre a la esquina para no salirse del tránsito.
      const { x, z } = mundo.jugador;
      const lejos = Math.hypot(164 - x, -4 - z) > 12;
      rumbo = lejos ? Math.atan2(164 - x, z + 4) : azar() * Math.PI * 2;
    }
    const antes = mundo.jugador;
    const quieto = paso % 200 > 120;
    mundo = andar(mundo, rumbo, quieto ? 0 : 1);
    const andado = Math.hypot(mundo.jugador.x - antes.x, mundo.jugador.z - antes.z);
    if (quieto) expect(andado).toBe(0);
    expect(andado).toBeLessThan(0.2);
    if (quieto || andado > 0.01) continue;
    pegado++;
    const sale = [0, 1, 2, 3, 4, 5, 6, 7].some((i) => {
      const { x, z } = andar(mundo, (i * Math.PI) / 4).jugador;
      return Math.hypot(x - mundo.jugador.x, z - mundo.jugador.z) > 0.03;
    });
    expect(sale).toBe(true);
  }
  expect(pegado).toBeGreaterThan(0);
  mundo = { ...mundo, jugador: { x: 0, z: 0, rumbo: 0 } };
  for (let paso = 0; paso < 60 * 90; paso++) mundo = andar(mundo, 0, 0);
  const quietos = mundo.circulacion?.carros.map(({ quieto }) => quieto) ?? [];
  expect(Math.max(...quietos)).toBeLessThan(30);
}, 60_000);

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
