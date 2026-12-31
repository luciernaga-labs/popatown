import { describe, expect, test } from 'vitest';
import { reunirEstorbos } from '../choques/reunir.ts';
import type { Ciudad, Coordenada, Edificio, Suelo } from '../ciudad/contrato.ts';
import { revisarCiudad } from '../ciudad/revisar.ts';
import { apoyarCasas, subir } from '../edificio/apoyo.ts';
import { ponerEdificio } from '../edificio/edificio.ts';
import { ocupar, pararEnSuPiso } from '../gente/sitio.ts';
import { Malla } from '../malla/malla.ts';
import { crearProyeccion } from '../mapa/proyeccion.ts';
import { crearRelieve, pieDeArbol } from '../suelo/relieve.ts';
import { NIVEL_CALZADA } from '../suelo/repartir.ts';
import { ponerSuelo } from '../suelo/suelo.ts';

const proyeccion = crearProyeccion([0, 0]);
const en = (x: number, z: number): Coordenada => proyeccion.aCoordenada({ x, z });
/** Mira al sur, hacia la calle, y tiene una puerta a cada lado. */
const casa: Edificio = {
  id: 'casa',
  contorno: [en(22, -20), en(38, -20), en(38, -5), en(22, -5)],
  altura: 5,
  fachada: {
    techo: 'teja',
    frentes: [
      {
        mira: 'sur',
        pisos: [],
        detalles: [{ tipo: 'vano', en: [-6, 6], ancho: 1.2, base: 0, alto: 2.4 }],
      },
    ],
  },
};
/** Una loma entre x = -20 y x = 60, con una calle que la cruza. */
const ciudad: Ciudad = {
  id: 'loma',
  nombre: 'Loma',
  origen: [0, 0],
  estilo: {
    pisosPorDefecto: 1,
    alturaPiso: 3,
    colores: {
      cielo: 0,
      suelo: 1,
      via: 2,
      muro: 3,
      techo: 4,
      carpinteria: 5,
      hierro: 6,
      piedra: 7,
    },
  },
  terreno: {
    esquina: en(-20, -40),
    paso: 20,
    alturas: [
      [0, 0, 0, 0, 0],
      [0, 1, 2, 1, 0],
      [0, 1, 2, 1, 0],
      [0, 1, 2, 1, 0],
      [0, 0, 0, 0, 0],
    ],
  },
  edificios: [casa],
  vias: [{ id: 'calle', trazado: [en(-60, 0), en(100, 0)], ancho: 7 }],
  creditos: [{ texto: 'Prueba', enlace: 'https://example.org' }],
};
const relieve = crearRelieve(ciudad, proyeccion);
const verticesDe = ({ posiciones }: Malla) =>
  Array.from({ length: posiciones.length / 3 }, (_, i) => {
    const [x = 0, y = 0, z = 0] = posiciones.slice(i * 3, i * 3 + 3);
    return { x, y, z };
  });

describe('una ciudad con loma', () => {
  test('el piso dibujado queda donde pisan los pies', () => {
    const piso = new Malla();
    ponerSuelo(piso, relieve.partes, ciudad.estilo, {}, relieve);
    const puntos = verticesDe(piso);
    let vistos = 0;
    for (let i = 0; i < puntos.length; i += 3) {
      const [a, b, c] = puntos.slice(i, i + 3);
      if (!a || !b || !c || (piso.normales[i * 3 + 1] ?? 0) < 0.5) continue;
      const medio = (cual: 'x' | 'y' | 'z') => (a[cual] + b[cual] + c[cual]) / 3;
      const lejos = medio('y') - relieve.alturaEn({ x: medio('x'), z: medio('z') });
      // Más abajo está el otro piso, el que tapa las rendijas.
      if (lejos < -0.2) continue;
      vistos++;
      expect(Math.abs(lejos)).toBeLessThan(0.01);
    }
    expect(vistos).toBeGreaterThan(50);
  });

  test('la calle sube con la loma y sigue hundida bajo el andén', () => {
    expect(relieve.alturaEn({ x: 20, z: 0 })).toBeCloseTo(2 + NIVEL_CALZADA);
    expect(relieve.alturaEn({ x: 0, z: 0 })).toBeCloseTo(1 + NIVEL_CALZADA);
    expect(relieve.alturaEn({ x: -40, z: 0 })).toBeCloseTo(NIVEL_CALZADA);
  });

  test('la casa no entierra sus puertas ni deja ver por debajo de sus muros', () => {
    const apoyo = apoyarCasas(ciudad, proyeccion, relieve.terrenoEn)('casa');
    const malla = new Malla();
    ponerEdificio(malla, casa, ciudad.estilo, proyeccion);
    subir(malla, 0, apoyo);
    const { base, pie } = apoyo;
    // La puerta de arriba, al occidente, queda al ras; la esquina de abajo es la de x = 38.
    expect(base).toBeCloseTo(relieve.terrenoEn({ x: 23.4, z: -5 }), 2);
    expect(pie).toBeLessThan(relieve.terrenoEn({ x: 38, z: -5 }));
    const alturas = verticesDe(malla).map(({ y }) => y);
    expect(Math.min(...alturas)).toBeCloseTo(pie);
    expect(alturas.some((y) => y > pie + 0.001 && y < base - 0.001)).toBe(false);
    expect(Math.max(...alturas)).toBeGreaterThan(base + 5);
  });

  test('sin terreno, la casa queda como estaba', () => {
    const { terreno: _, ...plana } = ciudad;
    const { terrenoEn } = crearRelieve(plana, proyeccion);
    expect(apoyarCasas(plana, proyeccion, terrenoEn)('casa')).toEqual({ base: 0, pie: 0 });
  });
});

describe('una zona de altura fija', () => {
  const cuadro = (x0: number, x1: number, z0: number, z1: number) => [
    en(x0, z0),
    en(x1, z0),
    en(x1, z1),
    en(x0, z1),
  ];
  const zona = (id: string, contorno: readonly Coordenada[], cota: Suelo['cota']): Suelo => ({
    id,
    superficie: 'piedra',
    contorno,
    ...(cota === undefined ? {} : { cota }),
  });
  // Dos gradas y una rampa al sur de la calle, donde el terreno está entre 1 y 2 m.
  const conGradas: Ciudad = {
    ...ciudad,
    suelos: [
      zona('rampa', cuadro(4, 10, 8, 12), {
        desde: { en: en(4, 10), altura: 1.2 },
        hasta: { en: en(10, 10), altura: 2.6 },
      }),
      zona('baja', cuadro(10, 12, 8, 12), 2.6),
      zona('alta', cuadro(12, 14, 8, 12), 2.9),
      zona('bajo-la-casa', cuadro(21, 39, -21, -4), 2.5),
    ],
  };
  const conCota = crearRelieve(conGradas, proyeccion);

  test('no sigue al terreno, y la rampa sube parejo', () => {
    expect(conCota.alturaEn({ x: 11, z: 10 })).toBe(2.6);
    expect(conCota.alturaEn({ x: 13, z: 9 })).toBe(2.9);
    expect(conCota.alturaEn({ x: 7, z: 11 })).toBeCloseTo(1.9);
  });

  test('se dibuja a su altura y sus costados llegan al terreno', () => {
    const malla = new Malla();
    ponerSuelo(malla, conCota.partes, ciudad.estilo, {}, conCota);
    const delBorde = verticesDe(malla).filter(
      ({ x, z }) => Math.abs(x - 14) < 0.01 && Math.abs(z - 12) < 0.01,
    );
    const alturas = delBorde.map(({ y }) => y);
    expect(Math.max(...alturas)).toBeCloseTo(2.9);
    expect(alturas.some((y) => Math.abs(y - conCota.terrenoEn({ x: 14, z: 12 })) < 0.01)).toBe(
      true,
    );
  });

  test('solo es muro donde el salto no se puede subir', () => {
    const { muros } = reunirEstorbos({ ...conGradas, edificios: [] }, conCota, proyeccion);
    const hayEn = (x: number, z: number) =>
      muros.some(([a, b]) => Math.hypot((a.x + b.x) / 2 - x, (a.z + b.z) / 2 - z) < 0.6);
    expect(hayEn(14, 10)).toBe(true);
    expect(hayEn(12, 10)).toBe(false);
    expect(hayEn(10, 10)).toBe(false);
    expect(hayEn(4, 10)).toBe(false);
  });

  test('quien está de pie pisa la grada; quien está sentado o baila queda como estaba', () => {
    const gente: NonNullable<Ciudad['gente']> = {
      densidad: 0,
      alcance: 200,
      semilla: 1,
      personajes: {
        alguien: {
          altura: 1.7,
          colores: { piel: [1], pelo: [2], arriba: [3], abajo: [4] },
          peso: 1,
        },
      },
      puestos: [
        { id: 'de-pie', en: en(11, 10), giro: 0, personaje: 'alguien' },
        { id: 'en-la-rampa', en: en(7, 11), giro: 0, personaje: 'alguien' },
        { id: 'sentado', en: en(11, 11), giro: 0, personaje: 'alguien', asiento: 0.5 },
      ],
      bailes: [
        {
          id: 'baile',
          en: en(13, 10),
          giro: 0,
          pulso: 100,
          figuras: ['lados'],
          bailarines: [{ personaje: 'alguien', lugar: [0, 0] }],
        },
      ],
    };
    const antes = ocupar({ ...conGradas, gente }, conCota.partes, proyeccion, 1);
    const [dePie, enLaRampa, ...resto] = pararEnSuPiso(conCota, antes).map(
      ({ recorrido }) => recorrido,
    );
    if (!dePie || !enLaRampa) throw new Error('Falta gente');
    expect(conCota.terrenoEn(dePie) + dePie.nivel).toBeCloseTo(2.6);
    expect(conCota.terrenoEn(enLaRampa) + enLaRampa.nivel).toBeCloseTo(1.9);
    expect(resto).toEqual(antes.slice(2).map(({ recorrido }) => recorrido));
    expect(resto).toHaveLength(2);
  });

  test('un árbol baja con el piso hondo, pero ni sube con el alto ni se mete al agua', () => {
    const hondo = crearRelieve(
      {
        ...ciudad,
        suelos: [
          zona('hondonada', cuadro(4, 10, 8, 12), 0.5),
          zona('terraza', cuadro(10, 14, 8, 12), 2.9),
          { ...zona('estanque', cuadro(24, 28, 8, 12), 0.2), superficie: 'agua' },
        ],
      },
      proyeccion,
    );
    const enTierra = { x: 40, z: 12 };
    const [abajo, arriba, enAgua] = [
      { x: 7, z: 10 },
      { x: 12, z: 10 },
      { x: 26, z: 10 },
    ] as const;
    expect(pieDeArbol(hondo, abajo)).toBe(0.5);
    for (const punto of [arriba, enAgua, enTierra]) {
      expect(pieDeArbol(hondo, punto)).toBe(hondo.terrenoEn(punto));
    }
  });

  test('la casa que cabe entera se para en ella', () => {
    expect(apoyarCasas(conGradas, proyeccion, conCota.terrenoEn)('casa')).toEqual({
      base: 2.5,
      pie: 2.5,
    });
  });

  test('avisa si está mal armada', () => {
    const con = (suelo: Suelo) => revisarCiudad({ ...ciudad, suelos: [suelo] });
    const contorno = cuadro(4, 10, 8, 12);
    expect(con(zona('bien', contorno, 1))).toEqual([]);
    expect(con({ ...zona('dos', contorno, 1), nivel: 0 })).toEqual([
      'dos: lleva cota o nivel, no los dos.',
    ]);
    expect(con(zona('nada', contorno, Number.NaN))).toEqual(['nada: la cota debe ser un número.']);
    const punta = { en: en(4, 8), altura: 1 };
    expect(con(zona('junta', contorno, { desde: punta, hasta: punta }))).toEqual([
      'junta: las dos puntas de la rampa están en el mismo sitio.',
    ]);
  });
});
