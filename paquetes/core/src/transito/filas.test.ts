import { expect, test } from 'vitest';
import type { Cebra, Via } from '../ciudad/contrato.ts';
import { dondeEsta } from '../gente/caminata.ts';
import { type Peaton, sacarPeatones, segundosCaminando } from '../gente/cruzar.ts';
import { crearProyeccion, type Punto } from '../mapa/proyeccion.ts';
import { avanzarTrafico, type Circulacion, crearCirculacion, type Estorbo } from './avanzar.ts';
import type { Calles } from './calles.ts';
import { dondeVa, trazarViaje } from './carro.ts';
import { vaPorLaIzquierda } from './filas.ts';
import { crearRed } from './red.ts';

const proyeccion = crearProyeccion([10, 45]);
const en = (x: number, z: number) => proyeccion.aCoordenada({ x, z });
const calle = (id: string, puntos: readonly (readonly [number, number])[], ancho = 6): Via => ({
  id,
  nombre: id,
  ancho,
  trazado: puntos.map(([x, z]) => en(x, z)),
  transito: { sentido: 'ida', velocidad: 8, ...(ancho >= 8 && { filas: 2 as const }) },
});
const vehiculos = {
  carro: { largo: 4, ancho: 1.7, velocidad: 9, aceleracion: 3.6, frenado: 7.8, peso: 5 },
  moto: {
    largo: 2,
    ancho: 0.8,
    velocidad: 10,
    aceleracion: 4,
    frenado: 7.8,
    peso: 2,
    adelanta: true,
  },
  bus: { largo: 9, ancho: 2.4, velocidad: 8, aceleracion: 2, frenado: 6, peso: 1 },
};
const foco = { x: 0, z: 0 };

function seguir(
  calles: Calles,
  segundos: number,
  mirar: (actual: Circulacion, antes: Circulacion) => void,
  densidad = 40,
  estorbos: readonly Estorbo[] = [],
): Circulacion {
  let actual = crearCirculacion(calles, { densidad, semilla: 3 }, foco);
  for (let paso = 0; paso < segundos * 30; paso++) {
    const antes = actual;
    actual = avanzarTrafico(actual, calles, { foco, estorbos }, 1 / 30);
    mirar(actual, antes);
  }
  return actual;
}

/** Una avenida de dos filas que cruza dos calles. */
const avenida = {
  vias: [
    calle(
      'avenida',
      [
        [-190, 0],
        [-60, 0],
        [60, 0],
        [130, 0],
      ],
      8,
    ),
    // Al final se abren varias: de la ruta sale la fila de quien sigue derecho.
    calle('sigue', [
      [130, 0],
      [170, 0],
      [210, 0],
    ]),
    calle('sale-1', [
      [170, 0],
      [170, 150],
    ]),
    calle('sale-2', [
      [170, 0],
      [170, -150],
    ]),
    calle('sur', [
      [-60, -150],
      [-60, 0],
      [-60, 150],
    ]),
    calle('norte', [
      [60, 150],
      [60, 0],
      [60, -150],
    ]),
  ],
};

test('quien va a doblar se hace al lado para donde dobla, y nadie cambia de fila a mitad de camino', () => {
  const red = crearRed(avenida, proyeccion);
  const desde = red.tramos.findIndex(({ nombre }) => nombre === 'avenida');
  const filas = new Set<boolean>();
  for (let id = 0; id < 60; id++) {
    const ruta = trazarViaje(red, 1, id, 0, desde);
    const suyas = ruta.flatMap((tramo, i) =>
      red.tramos[tramo]?.nombre === 'avenida' ? [vaPorLaIzquierda(red, ruta, i, false)] : [],
    );
    expect(new Set(suyas).size).toBe(1);
    const sale = red.tramos[ruta.at(-1) ?? -1]?.nombre;
    if (sale === 'sur') expect(suyas[0]).toBe(false);
    else if (sale === 'norte') expect(suyas[0]).toBe(true);
    else filas.add(suyas[0] ?? false);
  }
  expect(filas.size).toBe(2);
});

test('por las dos filas pasan carros, sin montarse unos sobre otros ni trancarse', () => {
  const red = crearRed(avenida, proyeccion);
  const lados = { izquierda: 0, derecha: 0 };
  let cerca = Number.POSITIVE_INFINITY;
  seguir({ red, vehiculos }, 240, ({ carros }, antes) => {
    for (const [i, { viaje, ruta, avance, espera, vehiculo }] of carros.entries()) {
      const previo = antes.carros[i];
      if (espera > 0 || !previo || previo.espera > 0 || previo.viaje !== viaje) continue;
      const [a, b] = [previo, { ruta, avance }].map((uno) =>
        dondeVa(red, uno.ruta, uno.avance, vehiculo === 'moto'),
      );
      // Ni siquiera al tomar un desvío salta de una fila a la otra.
      if (a && b) expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeLessThan(1);
    }
    const enLaCalle = carros.filter(({ espera }) => espera <= 0);
    const puestos = enLaCalle.map(({ ruta, avance, vehiculo }) =>
      dondeVa(red, ruta, avance, vehiculo === 'moto'),
    );
    for (const { quieto } of enLaCalle) expect(quieto).toBeLessThan(40);
    for (const [i, a] of puestos.entries()) {
      if (Math.abs(a.x) < 40 && Math.abs(a.z) < 4) lados[a.z < 0 ? 'izquierda' : 'derecha']++;
      for (const b of puestos.slice(i + 1))
        cerca = Math.min(cerca, Math.hypot(a.x - b.x, a.z - b.z));
    }
  });
  expect(lados.izquierda).toBeGreaterThan(200);
  expect(lados.derecha).toBeGreaterThan(200);
  expect(cerca).toBeGreaterThan(1.7);
});

const cebra: Cebra = {
  id: 'cebra',
  desde: en(0, 6),
  hasta: en(0, -6),
  ancho: 3,
  turno: { ciclo: 25, desde: 5 },
  gente: 4,
};
const gente = {
  semilla: 1,
  densidad: 0,
  alcance: 0,
  personajes: { alguien: { peso: 1 } },
} as unknown as Parameters<typeof sacarPeatones>[0]['gente'];
const pieDe = (peaton: Peaton, reloj: number): Punto =>
  dondeEsta(peaton, segundosCaminando(peaton, reloj));

test('la gente cruza completa en cada turno y espera en el andén', () => {
  const peatones = sacarPeatones({ cebras: [cebra], ...(gente && { gente }) }, proyeccion);
  expect(peatones).toHaveLength(4);
  for (const peaton of peatones) {
    const lados = [0, 25, 50, 75, 100].map((reloj) => pieDe(peaton, reloj + 4).z);
    expect(new Set(lados.map(Math.sign)).size).toBe(2);
    for (const lado of lados) expect(Math.abs(lado)).toBeGreaterThan(5.4);
  }
});

test('los carros frenan ante la cebra: nadie le pasa por encima a quien cruza ni se queda parado en ella', () => {
  const ciudad = { vias: avenida.vias, cebras: [cebra] };
  const red = crearRed(ciudad, proyeccion);
  const peatones = sacarPeatones({ cebras: [cebra], ...(gente && { gente }) }, proyeccion);
  let [pasaron, atropella, encima] = [0, 0, 0];
  const puesta = { ...cebra, a: { x: 0, z: 6 }, b: { x: 0, z: -6 } };
  seguir({ red, vehiculos, cebras: [puesta] }, 300, ({ carros, reloj }, antes) => {
    const pies = peatones.map((peaton) => pieDe(peaton, reloj)).filter(({ z }) => Math.abs(z) < 4);
    for (const [i, { espera, ruta, avance, vehiculo, marcha }] of carros.entries()) {
      if (espera > 0 || (vehiculo !== 'carro' && vehiculo !== 'moto' && vehiculo !== 'bus'))
        continue;
      const { x, z } = dondeVa(red, ruta, avance, vehiculo === 'moto');
      if (Math.abs(z) > 4 || Math.abs(x) > 12) continue;
      const { largo, ancho } = vehiculos[vehiculo];
      if (x > 0 && (antes.carros[i]?.avance ?? 0) < avance && x < 0.3) pasaron++;
      if (marcha < 0.1 && Math.abs(x) < largo / 2 + 1) encima++;
      for (const pie of pies) {
        if (Math.abs(pie.x - x) < largo / 2 + 0.2 && Math.abs(pie.z - z) < ancho / 2 + 0.2)
          atropella++;
      }
    }
  });
  expect(pasaron).toBeGreaterThan(20);
  expect(atropella).toBe(0);
  expect(encima).toBe(0);
});

/** Un anillo con prioridad al que entran dos calles y del que salen otras dos. */
function crearGlorieta() {
  const vueltas = Array.from({ length: 13 }, (_, i) => {
    const angulo = (-i / 12) * Math.PI * 2;
    return i === 12
      ? ([20, 0] as const)
      : ([Math.cos(angulo) * 20, Math.sin(angulo) * 20] as const);
  });
  return crearRed(
    {
      vias: [
        {
          ...calle('anillo', vueltas),
          transito: { sentido: 'ida', velocidad: 8, prioridad: true },
        },
        calle('entra-1', [
          [-150, 0],
          [-20, 0],
        ]),
        calle('sale-1', [
          [Math.cos(Math.PI * 1.5) * 20, -20],
          [0, -150],
        ]),
        calle('entra-2', [
          [150, 0],
          [20, 0],
        ]),
        calle('sale-2', [
          [0, 20],
          [0, 150],
        ]),
      ],
    },
    proyeccion,
  );
}

test('quien entra a una glorieta deja pasar a quien ya va por ella', () => {
  const red = crearGlorieta();
  expect(red.tramos.filter(({ prioridad }) => prioridad).length).toBeGreaterThan(8);
  const paran = { adentro: 0, afuera: 0 };
  seguir(
    { red, vehiculos },
    240,
    ({ carros }) => {
      for (const { espera, quieto, ruta, avance } of carros) {
        if (espera > 0) continue;
        expect(quieto).toBeLessThan(40);
        if (quieto === 0) continue;
        const { x, z } = dondeVa(red, ruta, avance);
        paran[Math.hypot(x, z) < 21 ? 'adentro' : 'afuera']++;
      }
    },
    15,
  );
  expect(paran.afuera).toBeGreaterThan(paran.adentro * 3);
});

test('también cede el paso a quien da la vuelta sin ser del tráfico, si va andando', () => {
  const red = crearGlorieta();
  /** Pasos que esperan, entre todos, los que llegan por el occidente. */
  const esperan = (marcha: number) => {
    let quietos = 0;
    // Sin borde no estorba: solo cuenta que viene.
    const viene = { x: -17.3, z: -10, borde: [], marcha };
    const mirar = ({ carros }: Circulacion) => {
      for (const { ruta, avance, espera, quieto } of carros) {
        if (espera > 0 || quieto === 0) continue;
        const { x, z } = dondeVa(red, ruta, avance);
        if (x < -22 && Math.abs(z) < 6) quietos++;
      }
    };
    seguir({ red, vehiculos }, 240, mirar, 15, [viene]);
    return quietos;
  };
  expect(esperan(6)).toBeGreaterThan(esperan(0) * 1.25);
});

test('si por el cruce pasa una calle de dos filas, los que vienen de frente pasan el cruce a la vez', () => {
  // Por las puntas entran y salen calles de un sentido: por una ciega no andaría nadie.
  const deLado = (id: string, x: number, ancho = 6) =>
    calle(
      id,
      [
        [x, -150],
        [x, 0],
        [x, 150],
      ],
      ancho,
    );
  const doble: Via = {
    ...calle('doble', [
      [-60, 0],
      [0, 0],
      [60, 0],
    ]),
    ancho: 7,
    transito: { sentido: 'ambos', velocidad: 8 },
  };
  const vias = [doble, deLado('occidente', -60), deLado('centro', 0, 8), deLado('oriente', 60)];
  const red = crearRed({ vias }, proyeccion);
  let juntos = 0;
  seguir({ red, vehiculos }, 240, ({ carros }) => {
    const enElCruce = carros
      .filter(({ espera }) => espera <= 0)
      .map(({ ruta, avance, vehiculo }) => dondeVa(red, ruta, avance, vehiculo === 'moto'))
      .filter(({ x, z }) => Math.abs(x) < 6 && Math.abs(z) < 6);
    for (const [i, a] of enElCruce.entries())
      for (const b of enElCruce.slice(i + 1)) {
        if (Math.cos(a.rumbo - b.rumbo) < -0.9) juntos++;
        // De lado no se cruzan nunca.
        expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(1.5);
      }
  });
  expect(juntos).toBeGreaterThan(0);
});
