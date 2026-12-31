import { describe, expect, test } from 'vitest';
import type { Ciudad, Coordenada, Paso, Personaje, Puesto } from '../ciudad/contrato.ts';
import { revisarCiudad } from '../ciudad/revisar.ts';
import type { Vector } from '../malla/malla.ts';
import { crearProyeccion } from '../mapa/proyeccion.ts';
import { repartirSuelo } from '../suelo/repartir.ts';
import { CUERPO, type Cuerpo, type Postura } from './andar.ts';
import { gestoDe } from './gesto.ts';
import { limitar, type Persona, poblar } from './persona.ts';
import { ASIENTO_COMODO, manoDe, quedarse } from './quedarse.ts';
import { trazarRutas } from './rutas.ts';
import { type Ocupante, ocupar } from './sitio.ts';

const proyeccion = crearProyeccion([0, 0]);
const en = (x: number, z: number): Coordenada => proyeccion.aCoordenada({ x, z });
const personaje: Personaje = {
  altura: 1.7,
  colores: { piel: [1], pelo: [2], arriba: [3], abajo: [4] },
  peso: 1,
};
const paso = (movimiento: Paso['movimiento'], segundos: number): Paso => ({ movimiento, segundos });
const TODOS = [
  paso('esperar', 3),
  paso('girar', 5),
  paso('preparar', 4),
  paso('frotar', 5),
  paso('entregar', 3),
];
const puesto = (id: string, x: number, z: number, resto: Partial<Puesto> = {}): Puesto => ({
  id,
  en: en(x, z),
  giro: 90,
  personaje: 'fijo',
  ...resto,
});
const tabla = { forma: 'caja', centro: [0, 0.4, 0], medidas: [2, 0.1, 0.5], color: 0 } as const;
const banca = {
  piezas: [tabla],
  asientos: [-0.5, 0.5].map((x) => [x, 0.45, 0.1] as const),
};
/** Un sendero de 80 m, de occidente a oriente. */
const crearCiudad = (puestos: readonly Puesto[], ocupacion = 0): Ciudad => ({
  id: 'prueba',
  nombre: 'Prueba',
  origen: [0, 0],
  estilo: {
    pisosPorDefecto: 2,
    alturaPiso: 3,
    colores: {
      cielo: 0,
      suelo: 0,
      via: 0,
      muro: 0,
      techo: 0,
      carpinteria: 0,
      hierro: 0,
      piedra: 0,
    },
  },
  edificios: [{ id: 'casa', contorno: [en(-10, 60), en(10, 60), en(10, 80), en(-10, 80)] }],
  vias: [{ id: 'sendero', trazado: [en(-40, 0), en(40, 0)], ancho: 3, superficie: 'piedra' }],
  suelos: [
    {
      id: 'grada',
      superficie: 'piedra',
      nivel: 0.3,
      contorno: [en(-40, 10), en(40, 10), en(40, 20), en(-40, 20)],
    },
  ],
  modelos: { banca },
  objetos: Array.from({ length: 40 }, (_, i) => ({
    id: `banca-${i}`,
    modelo: 'banca',
    en: en(i * 1.9 - 38, 15),
    giro: 180,
  })),
  gente: {
    personajes: { ana: personaje, fijo: { ...personaje, peso: 0 } },
    densidad: 20,
    alcance: 200,
    semilla: 3,
    puestos,
    ocupacion,
  },
  creditos: [{ texto: 'Prueba', enlace: 'https://example.com' }],
});
const ocuparla = (ciudad: Ciudad, semilla = 3) =>
  ocupar(ciudad, repartirSuelo(ciudad, proyeccion), proyeccion, semilla);
const uno = (resto: Partial<Puesto> = {}): Ocupante => {
  const [quien] = ocuparla(crearCiudad([puesto('uno', 2, 15, resto)]));
  if (!quien) throw new Error('Falta la persona del puesto');
  return quien;
};
const lejos = (a: Vector, b: Vector) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const posar = (quien: Ocupante, altura: number, t: number, resto: Partial<Cuerpo> = {}) =>
  quedarse(quien, { altura, ancho: 1, soltura: 1, braceo: 1, ...resto }, gestoDe(quien, t));

describe('ocupar', () => {
  test('un puesto, una persona: en su sitio, a la altura del piso y con su giro', () => {
    const [ana, luis, ...sobran] = ocuparla(
      crearCiudad([puesto('ana', 2, 15), puesto('luis', -4, 0, { giro: 0, asiento: 0.4 })]),
    );
    expect(sobran).toEqual([]);
    expect(ana).toMatchObject({ id: 'ana', personaje: 'fijo', recorrido: { nivel: 0.3 } });
    expect(ana?.recorrido.x).toBeCloseTo(2);
    expect(ana?.recorrido.z).toBeCloseTo(15);
    expect(luis).toMatchObject({ id: 'luis', recorrido: { nivel: 0, rumbo: 0, asiento: 0.4 } });
    if (!ana) throw new Error('Falta ana');
    const { frente } = posar(ana, 1.7, 0).tronco;
    expect(frente[0]).toBeGreaterThan(0.99);
  });

  test('agregar un puesto no mueve ni cambia a los demás', () => {
    const antes = ocuparla(crearCiudad([puesto('ana', 2, 5)], 0.3));
    const despues = ocuparla(crearCiudad([puesto('eva', 30, 5), puesto('ana', 2, 5)], 0.3));
    expect(antes.length).toBeGreaterThan(5);
    expect(despues.filter(({ id }) => id !== 'eva')).toEqual(antes);
  });

  test('la ocupación decide cuántos asientos se llenan, y quien no tiene peso no sale ahí', () => {
    expect(ocuparla(crearCiudad([]))).toEqual([]);
    expect(ocuparla(crearCiudad([], 1))).toHaveLength(80);
    const semillas = Array.from({ length: 60 }, (_, i) => ocuparla(crearCiudad([], 0.2), i));
    const promedio = semillas.flat().length / semillas.length / 80;
    expect(promedio).toBeCloseTo(0.2, 1);
    expect(new Set(semillas.flat().map(({ personaje: quien }) => quien))).toEqual(new Set(['ana']));
  });

  test('nadie se sienta donde ya hay un puesto', () => {
    const [primera] = ocuparla(crearCiudad([], 1));
    if (!primera) throw new Error('Falta quien se sienta');
    const { x, z } = primera.recorrido;
    const juntos = ocuparla(crearCiudad([puesto('ana', x, z, { asiento: 0.45 })], 1));
    expect(juntos).toHaveLength(80);
    expect(juntos.some(({ id }) => id === primera.id)).toBe(false);
  });
});

test('las rutas rodean un puesto', () => {
  const trazar = (puestos: readonly Puesto[]) => {
    const ciudad = crearCiudad(puestos);
    return trazarRutas(ciudad, repartirSuelo(ciudad, proyeccion), proyeccion);
  };
  const aire = (rutas: ReturnType<typeof trazar>) =>
    Math.min(
      ...rutas.map(({ desde, hasta, largo }) => {
        const [dx, dz] = [(hasta.x - desde.x) / largo, (hasta.z - desde.z) / largo];
        const avance = Math.min(Math.max(-desde.x * dx + (1 - desde.z) * dz, 0), largo);
        return Math.hypot(desde.x + dx * avance, desde.z + dz * avance - 1);
      }),
    );
  expect(aire(trazar([]))).toBeLessThan(0.3);
  expect(aire(trazar([puesto('ana', 0, 1)]))).toBeGreaterThan(0.7);
});

test('limitar deja las que caben, siempre las mismas y en su orden', () => {
  const ciudad = crearCiudad([]);
  const rutas = trazarRutas(ciudad, repartirSuelo(ciudad, proyeccion), proyeccion);
  const todas: readonly Persona[] = poblar(ciudad, rutas, 3);
  expect(todas.length).toBeGreaterThan(8);
  const pocas = limitar(todas, 5, 3);
  expect(pocas).toHaveLength(5);
  expect(limitar([...todas].reverse(), 5, 3).reverse()).toEqual(pocas);
  expect(todas.filter((persona) => pocas.includes(persona))).toEqual(pocas);
  expect(limitar(todas, 100, 3)).toEqual(todas);
});

describe('conversar', () => {
  const grupo = [puesto('ana', 0, 5), puesto('luis', 0, 6.2), puesto('eva', 1, 5.6)].map(
    (cada) => ({ ...cada, grupo: 'charla' }),
  );
  const personas = ocuparla(crearCiudad([...grupo, puesto('solo', 5, 5, { grupo: 'nadie' })]));
  const juntas = personas.filter(({ charla }) => charla);

  test('hablan uno a la vez y a todos les toca', () => {
    expect(juntas).toHaveLength(3);
    const hablaron = new Set<string>();
    for (let t = 0; t < 60; t += 0.05) {
      const hablas = juntas.map((quien) => gestoDe(quien, t).habla);
      expect(hablas.reduce((a, b) => a + b, 0)).toBeCloseTo(1);
      expect(hablas.filter((habla) => habla > 0.5).length).toBeLessThanOrEqual(1);
      for (const [i, habla] of hablas.entries()) if (habla === 1) hablaron.add(`${i}`);
    }
    expect(hablaron.size).toBe(3);
  });

  test('miran a quien habla', () => {
    const cara = puesto('ana', 0, 5, { giro: 180, grupo: 'dos' });
    const [ana, luis] = ocuparla(
      crearCiudad([cara, puesto('luis', 1, 6, { giro: 0, grupo: 'dos' })]),
    );
    if (!ana || !luis) throw new Error('Faltan los dos que conversan');
    let vistos = 0;
    for (let t = 0; t < 30; t += 0.5) {
      if (gestoDe(luis, t).habla !== 1) continue;
      vistos++;
      const { frente } = posar(ana, 1.7, t).cabeza;
      expect(frente[0]).toBeCloseTo(Math.SQRT1_2, 1);
      expect(frente[2]).toBeCloseTo(Math.SQRT1_2, 1);
    }
    expect(vistos).toBeGreaterThan(10);
  });

  test('quien está solo en su grupo no conversa', () => {
    expect(personas.find(({ id }) => id === 'solo')?.charla).toBeUndefined();
  });
});

describe('la rutina', () => {
  test('sigue el orden, dura lo que dice y vuelve a empezar', () => {
    const quien = uno({ rutina: TODOS });
    const cuenta = new Map<string, number>();
    for (let t = 0; t < 20; t += 0.01) {
      const { movimiento } = gestoDe(quien, t);
      cuenta.set(movimiento, (cuenta.get(movimiento) ?? 0) + 0.01);
      const despues = gestoDe(quien, t + 20);
      expect(despues.movimiento).toBe(movimiento);
      expect(despues.fuerza).toBeCloseTo(gestoDe(quien, t).fuerza);
    }
    for (const { movimiento, segundos } of TODOS) {
      expect(cuenta.get(movimiento)).toBeCloseTo(segundos, 1);
    }
  });

  test('no depende de lo que se preguntó antes', () => {
    const quien = uno({ rutina: TODOS });
    const directo = gestoDe(quien, 500);
    for (let t = 0; t < 500; t++) gestoDe(quien, t);
    expect(gestoDe(quien, 500)).toEqual(directo);
  });
});

/** Manos, codos, rodillas y cabeza: lo que se movería de golpe si algo saltara. */
const puntosDe = ({ antebrazos, piernas, cabeza }: Postura, altura: number): Vector[] => [
  ...antebrazos.flatMap((hueso) => [hueso.origen, manoDe(hueso, altura)]),
  ...piernas.map(({ origen }) => origen),
  cabeza.origen,
  cabeza.frente,
];

describe.each([
  ['de pie', undefined],
  ['en un banquito', 0.3],
  ['en una banca', 0.45],
  ['en una silla alta', 0.75],
] as const)('%s', (_, asiento) => {
  const resto = asiento === undefined ? {} : { asiento };
  const PASO = 1 / 60;
  describe.each([
    ['trabajando', 1.55, { rutina: TODOS }, {}],
    ['trabajando', 1.78, { rutina: TODOS }, { manera: 1 }],
    ['mirando el celular', 1.7, {}, { celular: true, manera: 0.9 }],
    ['encorvado', 1.55, {}, { encorvado: 1, manera: 0 }],
  ] as const)('%s, con %d m de altura', (_, altura, oficio, cuerpo) => {
    const quien = uno({ ...oficio, ...resto });
    const posturas = Array.from({ length: 45 / PASO }, (_, i) =>
      posar(quien, altura, i * PASO, cuerpo),
    );

    test('los pies quedan en el piso o en su apoyo, y no se mueven', () => {
      const apoyo = 0.3 + Math.max((asiento ?? 0) - ASIENTO_COMODO, 0);
      const [primera] = posturas;
      for (const { pies } of posturas) {
        for (const [lado, { origen, arriba }] of pies.entries()) {
          expect(origen[1] - CUERPO.tobillo * altura).toBeCloseTo(apoyo);
          expect(arriba[1]).toBeCloseTo(1);
          expect(origen).toEqual(primera?.pies[lado]?.origen);
        }
      }
    });

    test('la cadera descansa en el asiento, sin flotar ni hundirse', () => {
      for (const { muslos, sentada } of posturas) {
        expect(sentada).toBe(asiento !== undefined);
        if (asiento === undefined) continue;
        for (const { origen } of muslos) {
          const sobre = origen[1] - 0.3 - asiento;
          expect(sobre).toBeGreaterThan(0.04);
          expect(sobre).toBeLessThan(0.1);
        }
      }
    });

    test('las partes siguen unidas y nada salta, tampoco al volver a empezar', () => {
      let peor = 0;
      for (const [i, postura] of posturas.entries()) {
        const { muslos, piernas, pies, brazos, antebrazos } = postura;
        for (const lado of [0, 1] as const) {
          const muslo = lejos(muslos[lado].origen, piernas[lado].origen);
          const pierna = lejos(piernas[lado].origen, pies[lado].origen);
          expect(muslo).toBeCloseTo(CUERPO.muslo * altura);
          expect(pierna).toBeCloseTo(CUERPO.pierna * altura);
          const brazo = lejos(brazos[lado].origen, antebrazos[lado].origen);
          expect(brazo).toBeCloseTo(CUERPO.brazo * altura);
        }
        const antes = posturas[i - 1];
        if (!antes) continue;
        const previos = puntosDe(antes, altura);
        for (const [n, punto] of puntosDe(postura, altura).entries()) {
          peor = Math.max(peor, lejos(punto, previos[n] ?? punto) / PASO);
        }
      }
      // En metros por segundo.
      expect(peor).toBeLessThan(2);
    });
  });
});

test('la revisión avisa si los puestos traen datos malos', () => {
  const malos = [
    puesto('ana', 0, 0, { personaje: 'nadie', asiento: 0 }),
    puesto('ana', 1, 0, { giro: Number.NaN, rutina: [] }),
    puesto('luis', 2, 0, { rutina: [paso('girar', 0)] }),
  ];
  const problemas = revisarCiudad(crearCiudad(malos, 2));
  expect(problemas).toContain('gente: la ocupación debe estar entre 0 y 1.');
  expect(problemas).toContain('ana: el personaje nadie no existe.');
  expect(problemas).toContain('ana: asiento debe ser mayor que cero.');
  expect(problemas).toContain('ana: el giro debe ser un número.');
  expect(problemas).toContain('ana: la rutina no tiene pasos.');
  expect(problemas).toContain('luis: el tiempo de girar debe ser mayor que cero.');
  expect(problemas).toHaveLength(7);
  expect(revisarCiudad(crearCiudad([puesto('ana', 0, 0)], 0.5))).toEqual([]);
});
