import {
  crearProyeccion,
  dondeEsta,
  type Lugar,
  type Punto,
  poblar,
  repartirSuelo,
  trazarRutas,
  vestir,
} from '@popatown/core';
import { describe, expect, test } from 'vitest';
import { popayan } from './index.ts';

const proyeccion = crearProyeccion(popayan.origen);
const suelo = repartirSuelo(popayan, proyeccion);
const rutas = trazarRutas(popayan, suelo, proyeccion);
/** Medio cuerpo, en metros. */
const CUERPO = 0.15;
const CADA = 0.5;
const DIEZ_MINUTOS = 600;

interface Contorno {
  readonly puntos: readonly Punto[];
  readonly x: readonly [number, number];
  readonly z: readonly [number, number];
}

/** Con su caja, para descartar rápido lo que está lejos. */
const medir = (puntos: readonly Punto[]): Contorno => {
  const xs = puntos.map(({ x }) => x);
  const zs = puntos.map(({ z }) => z);
  return {
    puntos,
    x: [Math.min(...xs), Math.max(...xs)],
    z: [Math.min(...zs), Math.max(...zs)],
  };
};
const calzada = suelo
  .filter(({ superficie }) => superficie === 'calzada')
  .flatMap(({ anillos }) => anillos.map(medir));
const casas = popayan.edificios.map(({ contorno }) => medir(contorno.map(proyeccion.aMetros)));
const niveles = [...new Set(suelo.map(({ nivel }) => nivel))].map((nivel) => ({
  nivel,
  anillos: suelo
    .filter((parte) => parte.nivel === nivel)
    .flatMap(({ anillos }) => anillos.map(medir)),
}));

/** Escrito aparte del core, para no revisar la cuenta con la misma cuenta. */
function adentro({ x, z }: Punto, contornos: readonly Contorno[]): boolean {
  let cruces = 0;
  for (const { puntos, x: enX, z: enZ } of contornos) {
    if (x < enX[0] || x > enX[1] || z < enZ[0] || z > enZ[1]) continue;
    for (const [i, a] of puntos.entries()) {
      const b = puntos[(i + 1) % puntos.length] ?? a;
      if (a.z > z !== b.z > z && x < a.x + ((z - a.z) / (b.z - a.z)) * (b.x - a.x)) cruces++;
    }
  }
  return cruces % 2 === 1;
}

const alrededor = ({ x, z }: Punto): Punto[] => [
  { x, z },
  { x: x + CUERPO, z },
  { x: x - CUERPO, z },
  { x, z: z + CUERPO },
  { x, z: z - CUERPO },
];

test('hay rutas y gente en el parque', () => {
  expect(rutas.reduce((suma, { largo }) => suma + largo, 0)).toBeGreaterThan(1000);
  expect(poblar(popayan, rutas, 1).length).toBeGreaterThan(10);
});

describe('con la semilla de la ciudad', () => {
  const { gente } = popayan;
  if (!gente) throw new Error('Popayán no tiene gente');
  const personas = poblar(popayan, rutas, gente.semilla);

  test('la gente cabe en el celular', () => {
    // El tope es 20.000 triángulos, y cada persona gasta hasta 600. Si una ruta nueva lo pasa, toca
    // cambiar la semilla o bajar la densidad.
    expect(personas.length).toBeGreaterThanOrEqual(15);
    expect(personas.length * 600).toBeLessThanOrEqual(20_000);
  });

  test('en diez minutos no se ven dos iguales a menos de 6 metros', () => {
    const aspectos = vestir(gente, personas);
    const iguales = personas.flatMap((una, i) =>
      personas.slice(i + 1).flatMap((otra, j) => {
        const [a, b] = [aspectos[i], aspectos[i + 1 + j]];
        return a?.arriba === b?.arriba && a?.abajo === b?.abajo ? [[una, otra] as const] : [];
      }),
    );
    const juntas = iguales.filter(([una, otra]) => {
      for (let t = 0; t < DIEZ_MINUTOS; t += CADA) {
        const [a, b] = [dondeEsta(una, t), dondeEsta(otra, t)];
        if (Math.hypot(a.x - b.x, a.z - b.z) < 6) return true;
      }
      return false;
    });
    expect(juntas).toEqual([]);
  });
});

test('la revisión sí reconoce una calzada y una casa', () => {
  // Calle 4 entre carreras 7 y 8, y el centro de la Torre del Reloj.
  const calle = proyeccion.aMetros([-76.60702, 2.44261]);
  const torre = popayan.edificios.find(({ id }) => id === 'edificio-197016016');
  const puntos = (torre?.contorno ?? []).map(proyeccion.aMetros);
  const centro = {
    x: puntos.reduce((suma, { x }) => suma + x, 0) / puntos.length,
    z: puntos.reduce((suma, { z }) => suma + z, 0) / puntos.length,
  };
  expect(adentro(calle, calzada)).toBe(true);
  expect(casas.some((casa) => adentro(centro, [casa]))).toBe(true);
});

describe.each([1, 2, 3])('con la semilla %d, durante diez minutos', (semilla) => {
  const personas = poblar(popayan, rutas, semilla);
  // Cada quien repite su camino muchas veces: basta revisar una vez cada 10 cm.
  const lugares = personas.flatMap((persona) => {
    const vistos = new Map<string, Lugar>();
    for (let t = 0; t < DIEZ_MINUTOS; t += CADA) {
      const lugar = dondeEsta(persona, t);
      vistos.set(`${lugar.x.toFixed(1)},${lugar.z.toFixed(1)}`, lugar);
    }
    return [...vistos.values()];
  });

  test('nadie pisa la calzada', () => {
    const malos = lugares.filter((lugar) => alrededor(lugar).some((p) => adentro(p, calzada)));
    expect(malos).toEqual([]);
  });

  test('nadie entra a un edificio', () => {
    const malos = lugares.filter((lugar) =>
      alrededor(lugar).some((p) => casas.some((casa) => adentro(p, [casa]))),
    );
    expect(malos).toEqual([]);
  });

  test('los pies van a la altura del piso', () => {
    const malos = lugares.filter(
      (lugar) => niveles.find(({ anillos }) => adentro(lugar, anillos))?.nivel !== lugar.y,
    );
    expect(malos).toEqual([]);
  });

  test('nadie pasa de 1,6 metros por segundo', () => {
    for (const { velocidad } of personas) expect(velocidad).toBeLessThan(1.6);
  });
});
