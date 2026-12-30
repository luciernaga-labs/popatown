import { describe, expect, test } from 'vitest';
import { crearArriba } from '../choques/arriba.ts';
import { crearChoques } from '../choques/choques.ts';
import { reunirEstorbos } from '../choques/reunir.ts';
import type { Ciudad, Coordenada } from '../ciudad/contrato.ts';
import { revisarCiudad } from '../ciudad/revisar.ts';
import { trazarRutas } from '../gente/rutas.ts';
import { Malla } from '../malla/malla.ts';
import { rodea } from '../malla/poligonos.ts';
import { crearProyeccion, type Punto } from '../mapa/proyeccion.ts';
import { avanzar, crearMundo, type Entorno, type Mundo } from '../mundo/mundo.ts';
import { crearRelieve } from './relieve.ts';
import { ponerSuelo } from './suelo.ts';

const proyeccion = crearProyeccion([0, 0]);
const en = (x: number, z: number): Coordenada => proyeccion.aCoordenada({ x, z });
const cuadro = (x0: number, z0: number, x1: number, z1: number) => [
  en(x0, z0),
  en(x1, z0),
  en(x1, z1),
  en(x0, z1),
];
const PUENTE = 0x112233;
const AGUA = 0x445566;

/** Una hondonada de 4 m con un río en la mitad. Un puente con un quiebre la cruza de norte a sur. */
const ciudad: Ciudad = {
  id: 'prueba',
  nombre: 'Prueba',
  origen: [0, 0],
  estilo: {
    pisosPorDefecto: 1,
    alturaPiso: 3,
    colores: {
      cielo: 0,
      suelo: 1,
      via: 2,
      muro: 0,
      techo: 0,
      carpinteria: 0,
      hierro: 0,
      piedra: 3,
    },
  },
  terreno: {
    esquina: en(-60, -60),
    paso: 20,
    alturas: [
      [0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0],
      [0, -4, -4, -4, -4, -4, 0],
      [0, -4, -4, -4, -4, -4, 0],
      [0, -4, -4, -4, -4, -4, 0],
      [0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0],
    ],
  },
  edificios: [{ id: 'casa', contorno: cuadro(200, 200, 210, 210) }],
  vias: [{ id: 'sendero', trazado: [en(-50, 10), en(50, 10)], ancho: 4, superficie: 'piedra' }],
  suelos: [
    { id: 'rio', superficie: 'agua', contorno: cuadro(-35, -5, 35, 3), cota: -5, color: AGUA },
  ],
  puentes: [
    {
      id: 'puente',
      eje: [
        { en: en(0, 40), altura: 0 },
        { en: en(0, 0), altura: 1 },
        { en: en(5, -41), altura: 0 },
      ],
      ancho: 3,
      apoyos: [cuadro(-2, 18, 2, 39), cuadro(1, -39, 7, -18)],
      color: PUENTE,
    },
  ],
  creditos: [{ texto: 'Prueba', enlace: 'https://example.com' }],
};

const relieve = crearRelieve(ciudad, proyeccion);
const entorno: Entorno = {
  choques: crearChoques(reunirEstorbos(ciudad, relieve, proyeccion)),
  arriba: crearArriba(relieve),
};
const inicio = crearMundo(ciudad);

function caminar(mundo: Mundo, hacia: Punto, segundos = 40) {
  const pasos: Mundo[] = [mundo];
  let actual = mundo;
  for (let i = 0; i < segundos * 60; i++) {
    const { x, z } = actual.jugador;
    if (Math.hypot(hacia.x - x, hacia.z - z) < 0.2) break;
    const rumbo = Math.atan2(hacia.x - x, z - hacia.z);
    actual = avanzar(actual, { adelante: 1, lado: 0, rumbo, correr: true }, entorno);
    pasos.push(actual);
  }
  return pasos;
}
const desde = (x: number, z: number): Mundo => ({ ...inicio, jugador: { x, z, rumbo: 0 } });
const final = (pasos: readonly Mundo[]) => pasos.at(-1)?.jugador ?? inicio.jugador;
const pies = ({ jugador }: Mundo) => relieve.alturaEn(jugador, jugador.arriba);

describe('puentes', () => {
  test('la ciudad de la prueba está bien, y avisa si un puente o el agua no lo están', () => {
    expect(revisarCiudad(ciudad)).toEqual([]);
    const [puente] = ciudad.puentes ?? [];
    const [rio] = ciudad.suelos ?? [];
    if (!puente || !rio) throw new Error('Faltan el puente o el río');
    const { cota: _cota, ...sinCota } = rio;
    const [punta] = puente.eje;
    const mala = {
      ...ciudad,
      suelos: [sinCota],
      puentes: [{ ...puente, ancho: 0, dibujo: 'nada', eje: punta ? [punta, punta] : [] }],
    };
    expect(revisarCiudad(mala)).toHaveLength(4);
  });

  test('se cruza de punta a punta sin saltos', () => {
    const pasos = [...caminar(desde(0, 45), { x: 0, z: 0 })];
    pasos.push(...caminar(pasos.at(-1) ?? inicio, { x: 5, z: -46 }));
    expect(final(pasos).z).toBeLessThan(-45);
    expect(final(pasos).arriba).toBeUndefined();
    const alturas = pasos.map(pies);
    expect(Math.min(...alturas)).toBeGreaterThan(-0.05);
    expect(Math.max(...alturas)).toBeCloseTo(1, 1);
    for (const [i, altura] of alturas.entries()) {
      expect(Math.abs(altura - (alturas[i - 1] ?? altura))).toBeLessThan(0.05);
    }
  });

  test('las barandas no dejan caer', () => {
    const [arriba] = caminar(desde(0, 45), { x: 0, z: 5 }).slice(-1);
    if (!arriba) throw new Error('No llegó');
    expect(arriba.jugador.arriba).toBe(true);
    for (const x of [-20, 20]) {
      const { x: llega, arriba: sigue } = final(caminar(arriba, { x, z: 5 }, 5));
      expect(Math.abs(llega)).toBeCloseTo(1.15, 1);
      expect(sigue).toBe(true);
    }
  });

  test('por debajo se pasa de largo, sin subir', () => {
    const pasos = caminar(desde(-20, 10), { x: 20, z: 10 });
    expect(final(pasos).x).toBeGreaterThan(19);
    expect(Math.max(...pasos.map(pies))).toBeCloseTo(-4);
  });

  test('sus apoyos y el río detienen a quien va por debajo', () => {
    expect(final(caminar(desde(-20, 25), { x: 20, z: 25 }, 10)).x).toBeCloseTo(-2.35, 1);
    expect(final(caminar(desde(-20, 10), { x: -20, z: -20 }, 10)).z).toBeCloseTo(3.35, 1);
  });

  test('guardar a mitad del puente y seguir da lo mismo', () => {
    const [mitad] = caminar(desde(0, 45), { x: 0, z: 5 }).slice(-1);
    const guardado = JSON.parse(JSON.stringify(mitad)) as Mundo;
    const seguido = caminar(mitad ?? inicio, { x: 0, z: 0 }).at(-1);
    expect(caminar(guardado, { x: 0, z: 0 }).at(-1)).toEqual(seguido);
  });

  test('no le quita piso a lo de abajo, y la altura de abajo sigue igual', () => {
    const { puentes: _puentes, ...sinPuente } = ciudad;
    const antes = crearRelieve(sinPuente, proyeccion);
    const pisos = ({ partes }: typeof antes) =>
      partes.map(({ superficie, nivel, anillos }) => ({ superficie, nivel, anillos }));
    expect(pisos(antes)).toEqual(pisos(relieve));
    expect(relieve.alturaEn({ x: 0, z: 10 })).toBe(-4);
    expect(relieve.alturaEn({ x: 0, z: 0 }, true)).toBeCloseTo(1);
    // Por fuera del puente, da igual.
    expect(relieve.alturaEn({ x: 20, z: 10 }, true)).toBe(-4);
  });

  test('el dibujo del puente no se riega a los bordillos', () => {
    const pintados = (vias: Ciudad['vias']) => {
      const conCalle: Ciudad = {
        ...ciudad,
        vias,
        puentes: (ciudad.puentes ?? []).map((puente) => ({ ...puente, dibujo: 'ladrillo' })),
      };
      const { partes, puentes, ...terreno } = crearRelieve(conCalle, proyeccion);
      const dibujos = {
        ladrillo: { tipo: 'ladrillos', ancho: 0.1, largo: 0.2, junta: 0.01 },
      } as const;
      const tendido = ponerSuelo(new Malla(), partes, ciudad.estilo, dibujos, terreno, puentes);
      return tendido.filter((cual, i) => i % 3 === 2 && cual >= 0).length;
    };
    const calle = { id: 'calle', trazado: [en(-50, 50), en(50, 50)], ancho: 6 };
    expect(pintados([])).toBeGreaterThan(0);
    expect(pintados([calle])).toBe(pintados([]));
  });

  test('el agua queda pareja, con sus orillas, sin bordillo y sin que nada la tape', () => {
    const malla = new Malla();
    const { estilo } = ciudad;
    ponerSuelo(malla, relieve.partes, estilo, {}, relieve, relieve.puentes);
    const alturas = (color: number) =>
      malla.posiciones.filter((_, i) => {
        const vertice = Math.floor(i / 3) * 3;
        return i % 3 === 1 && Math.abs((malla.colores[vertice + 2] ?? 0) * 255 - color) < 0.5;
      });
    expect(new Set(alturas(AGUA & 255).map((y) => y.toFixed(3)))).toEqual(new Set(['-5.000']));
    expect(Math.max(...alturas(PUENTE & 255))).toBeCloseTo(1);
    expect(Math.min(...malla.posiciones.filter((_, i) => i % 3 === 1))).toBeLessThan(-5.2);
    expect(relieve.partes.some(({ superficie }) => superficie === 'bordillo')).toBe(false);
  });

  test('nadie camina por el agua ni atraviesa los apoyos', () => {
    const { apoyos = [] } = relieve.puentes[0] ?? {};
    expect(apoyos).toHaveLength(2);
    const gente = { personajes: {}, densidad: 1, alcance: 60, semilla: 1 };
    const senderos = [
      [en(-50, 25), en(50, 25)],
      [en(-20, 50), en(-20, -50)],
    ].map((trazado, i) => ({
      id: `sendero-${i}`,
      trazado,
      ancho: 4,
      superficie: 'piedra' as const,
    }));
    const conGente = { ...ciudad, gente, vias: senderos };
    const { partes } = crearRelieve(conGente, proyeccion);
    const rutas = trazarRutas(conGente, partes, proyeccion);
    expect(rutas.length).toBeGreaterThan(3);
    for (const { desde: a, hasta: b } of rutas) {
      for (let t = 0; t <= 1; t += 0.05) {
        const punto = { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t };
        const enElRio = punto.z > -5 && punto.z < 3 && Math.abs(punto.x) < 35;
        expect(enElRio || apoyos.some((apoyo) => rodea(apoyo, punto))).toBe(false);
      }
    }
  });
});
