import {
  type Caminante,
  crearCercanos,
  crearProyeccion,
  dondeEsta,
  gestoDe,
  type Lugar,
  type Ocupante,
  ocupar,
  type Punto,
  poblar,
  poblarAndenes,
  quedarse,
  repartirSuelo,
  sacarAmbulantes,
  solidosDe,
  trazarAndenes,
  trazarRutas,
  vestir,
} from '@popatown/core';
import { describe, expect, test } from 'vitest';
import { popayan } from './index.ts';

const proyeccion = crearProyeccion(popayan.origen);
const suelo = repartirSuelo(popayan, proyeccion);
const rutas = trazarRutas(popayan, suelo, proyeccion);
const andenes = trazarAndenes(popayan, suelo, proyeccion);
const poblarTodo = (semilla: number) => {
  const enElParque = poblar(popayan, rutas, semilla);
  return { enElParque, enAndenes: poblarAndenes(popayan, andenes, semilla, enElParque) };
};
/** Medio cuerpo, en metros. */
const CUERPO = 0.15;
const CADA = 0.5;
const DIEZ_MINUTOS = 600;
/** Metros del tobillo a la punta. */
const LARGO_PIE = 0.18;
const CUERPO_MEDIO = { altura: 1.68, ancho: 1, soltura: 1, braceo: 1 };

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
// Parte por parte: en el borde de dos partes caben décimas de milímetro que cuentan dos veces.
const niveles = suelo.map(({ nivel, anillos }) => ({ nivel, anillos: anillos.map(medir) }));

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

const pisoEn = (punto: Punto) => niveles.find(({ anillos }) => adentro(punto, anillos))?.nivel;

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
  const { enElParque, enAndenes } = poblarTodo(gente.semilla);
  const caminantes = [...enElParque, ...enAndenes];
  const quietos = ocupar(popayan, suelo, proyeccion, gente.semilla);

  test('el parque está lleno, sin pasarse de lo medido en celular', () => {
    // Desde 140 caminantes el core empieza a dejar gente por fuera en un celular.
    expect(enElParque.length).toBeGreaterThan(110);
    expect(enElParque.length).toBeLessThanOrEqual(140);
    expect(quietos.length).toBeGreaterThan(110);
    expect(quietos.length).toBeLessThan(140);
  });

  test('los andenes de las calles 4 y 5 tienen menos gente que el parque, y se van vaciando', () => {
    // Desde cada carrera hacia el oriente, en metros desde el origen.
    const [cerca = 0, medio = 0, lejos = 0] = [
      [75, 260],
      [260, 445],
      [445, 640],
    ].map(
      ([desde = 0, hasta = 0]) =>
        enAndenes.filter(({ recorrido: { desde: a, hasta: b } }) => {
          const metros = Math.hypot((a.x + b.x) / 2, (a.z + b.z) / 2);
          return metros >= desde && metros < hasta;
        }).length,
    );
    expect(cerca).toBeGreaterThan(medio);
    expect(medio).toBeGreaterThan(lejos);
    expect(lejos).toBeGreaterThan(0);
    expect(cerca).toBeLessThan(enElParque.length / 2);
  });

  test('los cuatro andenes de cada cuadra tienen por dónde caminar', () => {
    const { vias = [] } = gente.andenes ?? {};
    for (const clave of vias) {
      const via = popayan.vias.find(({ id }) => id === clave);
      const puntos = (via?.trazado ?? []).map(proyeccion.aMetros);
      for (const [i, a] of puntos.slice(0, -1).entries()) {
        const b = puntos[i + 1] ?? a;
        const [dx, dz] = [b.x - a.x, b.z - a.z];
        const largo = Math.hypot(dx, dz);
        const lados = andenes.flatMap(({ desde, hasta }) => {
          const [x, z] = [(desde.x + hasta.x) / 2 - a.x, (desde.z + hasta.z) / 2 - a.z];
          const avance = (x * dx + z * dz) / largo;
          const lado = (z * dx - x * dz) / largo;
          return avance > 0 && avance < largo && Math.abs(lado) < 8 ? [Math.sign(lado)] : [];
        });
        expect(new Set(lados), `${clave}, tramo ${i}`).toEqual(new Set([-1, 1]));
      }
    }
  });

  test('en ningún sitio hay más gente de los andenes cerca que la que cabe en el cupo', () => {
    const cercanos = crearCercanos(enAndenes, 200, Number.POSITIVE_INFINITY);
    let mayor = 0;
    for (let x = -100; x <= 800; x += 20) {
      for (let z = -100; z <= 400; z += 20) mayor = Math.max(mayor, cercanos({ x, z }).length);
    }
    // El de `escena/gente.ts`. Con más, a lo lejos empezaría a faltar gente.
    expect(mayor).toBeLessThanOrEqual(60);
  });

  test('hay un puesto de cada oficio, y además gente sentada', () => {
    const { puestos = [] } = gente;
    expect(quietos.slice(0, puestos.length).map(({ id }) => id)).toEqual(
      puestos.map(({ id }) => id),
    );
    const sentados = quietos.slice(puestos.length);
    expect(sentados.length).toBeGreaterThanOrEqual(4);
    expect(sentados.some(({ charla }) => charla)).toBe(true);
    // Los oficios solo salen en su puesto.
    const oficios = ['raspadero', 'lustrabotas', 'vendedora-de-maiz', 'vendedor', 'vendedora'];
    const sueltos = [...caminantes, ...sentados].map(({ personaje }) => personaje);
    expect(sueltos.filter((personaje) => oficios.includes(personaje))).toEqual([]);
  });

  test('nadie flota ni queda en la calzada, en un edificio o encima de otro', () => {
    const pisos = new Map(quietos.map(({ id, recorrido }) => [id, recorrido.nivel]));
    for (const quien of quietos) {
      const { id, recorrido } = quien;
      const { muslos, pies } = quedarse(quien, CUERPO_MEDIO, gestoDe(quien, 0));
      // Con el pie en un apoyo el piso queda más abajo: lo que importa es que haya piso ahí.
      const puntas = pies.map(({ origen: [x, , z], frente }) => ({
        x: x + frente[0] * LARGO_PIE,
        z: z + frente[2] * LARGO_PIE,
      }));
      const partes = [...muslos, ...pies].map(({ origen: [x, , z] }) => ({ x, z }));
      // Sentado en el borde de un jardín, el piso que cuenta es el de los pies.
      const enElBorde = id.startsWith('borde-');
      if (enElBorde) expect(pisoEn(recorrido), id).toBe(recorrido.asiento);
      const apoyos = enElBorde ? puntas : [...partes, ...puntas];
      for (const punto of apoyos) expect(pisoEn(punto), id).toBe(recorrido.nivel);
      for (const punto of [...partes, ...puntas]) {
        expect(adentro(punto, calzada), id).toBe(false);
        expect(
          casas.some((casa) => adentro(punto, [casa])),
          id,
        ).toBe(false);
      }
      for (const otro of quietos) {
        if (otro === quien) continue;
        const { x, z } = otro.recorrido;
        expect(Math.hypot(x - recorrido.x, z - recorrido.z), id).toBeGreaterThan(0.5);
      }
    }
    expect(pisos.get('vende-raspados-1')).toBe(0);
    expect(pisos.get('lustra')).toBe(0);
    expect(pisos.get('vende-maiz')).toBe(0);
  });

  test('en diez minutos nadie que camina toca a quien está en su sitio', () => {
    // El cuerpo de cada quien se calcula una vez: preguntarlo por cada pareja tarda segundos.
    const cuerpos = quietos.map((quien) => {
      const { muslos, pies } = quedarse(quien, CUERPO_MEDIO, gestoDe(quien, 0));
      return {
        id: quien.id,
        centro: quien.recorrido,
        puntos: [...muslos, ...pies].map(({ origen: [x, , z] }) => ({ x, z })),
      };
    });
    const tocan = new Set<string>();
    for (const persona of caminantes) {
      for (let t = 0; t < DIEZ_MINUTOS; t += CADA) {
        const { x, z } = dondeEsta(persona, t);
        for (const { id, centro, puntos } of cuerpos) {
          // Ningún cuerpo llega a dos metros de su sitio.
          if (Math.abs(centro.x - x) > 2 || Math.abs(centro.z - z) > 2) continue;
          const cerca = puntos.some((punto) => Math.hypot(punto.x - x, punto.z - z) < 0.35);
          if (cerca) tocan.add(`${persona.id} y ${id}`);
        }
      }
    }
    expect([...tocan]).toEqual([]);
  });

  test('en diez minutos ningún carrito toca a nadie, ni un objeto, ni se sale del andén', () => {
    const ambulantes = sacarAmbulantes(popayan, suelo, proyeccion);
    expect(ambulantes.length).toBeGreaterThan(0);
    const fijos = [
      ...solidosDe(popayan, proyeccion).map(({ de, centro, radio }) => ({
        id: de,
        ...centro,
        radio,
      })),
      ...quietos.map(({ id, recorrido: { x, z } }) => ({ id, x, z, radio: 0.3 })),
    ];
    const tocan = new Set<string>();
    for (const quien of ambulantes) {
      for (let t = 0; t < DIEZ_MINUTOS; t += CADA) {
        const { x, z, y, rumbo } = dondeEsta(quien, t);
        // Quien empuja y dos círculos que cubren su carrito.
        const bultos = [0, 0.7, 1.05].map((metros) => ({
          x: x + Math.sin(rumbo) * metros,
          z: z - Math.cos(rumbo) * metros,
        }));
        const caminan = caminantes.map((persona) => ({
          id: persona.id,
          ...dondeEsta(persona, t),
          radio: 0.25,
        }));
        for (const bulto of bultos) {
          if (pisoEn(bulto) !== y) tocan.add(`el piso en ${bulto.x}, ${bulto.z}`);
          for (const otro of [...fijos, ...caminan]) {
            const aire = Math.hypot(otro.x - bulto.x, otro.z - bulto.z) - otro.radio;
            if (aire < 0.4) tocan.add(otro.id);
          }
        }
      }
    }
    expect([...tocan]).toEqual([]);
  });

  test('en diez minutos no se ven dos iguales a menos de 6 metros', () => {
    const personas = [...caminantes, ...sacarAmbulantes(popayan, suelo, proyeccion), ...quietos];
    const aspectos = vestir(gente, personas);
    const iguales = personas.flatMap((una, i) =>
      personas.slice(i + 1).flatMap((otra, j) => {
        const [a, b] = [aspectos[i], aspectos[i + 1 + j]];
        return a?.arriba === b?.arriba && a?.abajo === b?.abajo ? [[una, otra] as const] : [];
      }),
    );
    const lugarDe = (quien: Caminante | Ocupante, t: number): Punto =>
      'velocidad' in quien ? dondeEsta(quien, t) : quien.recorrido;
    const juntas = iguales.filter(([una, otra]) => {
      for (let t = 0; t < DIEZ_MINUTOS; t += CADA) {
        const [a, b] = [lugarDe(una, t), lugarDe(otra, t)];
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
  const { enElParque, enAndenes } = poblarTodo(semilla);
  const personas = [...enElParque, ...enAndenes];
  // Cada quien repite su camino muchas veces: basta revisar una vez cada 10 cm.
  const lugares = personas.flatMap((persona) => {
    const vistos = new Map<string, Lugar>();
    for (let t = 0; t < DIEZ_MINUTOS; t += CADA) {
      const lugar = dondeEsta(persona, t);
      vistos.set(`${lugar.x.toFixed(1)},${lugar.z.toFixed(1)}`, lugar);
    }
    return [...vistos.values()];
  });

  test('nadie que camina queda a menos de 80 cm de otro', () => {
    let cerca = Number.POSITIVE_INFINITY;
    for (let t = 0; t < DIEZ_MINUTOS; t += CADA) {
      const ahora = personas.map((persona) => dondeEsta(persona, t));
      for (const [i, a] of ahora.entries()) {
        for (let j = i + 1; j < ahora.length; j++) {
          const b = ahora[j] ?? a;
          cerca = Math.min(cerca, Math.hypot(a.x - b.x, a.z - b.z));
        }
      }
    }
    expect(cerca).toBeGreaterThan(0.8 - 1e-6);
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
    const malos = lugares.filter((lugar) => pisoEn(lugar) !== lugar.y);
    expect(malos).toEqual([]);
  });

  test('nadie pasa de 1,6 metros por segundo', () => {
    for (const { velocidad } of personas) expect(velocidad).toBeLessThan(1.6);
  });
});
