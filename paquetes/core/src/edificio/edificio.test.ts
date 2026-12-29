import { describe, expect, test } from 'vitest';
import type { Edificio, Estilo, Frente } from '../ciudad/contrato.ts';
import { Malla } from '../malla/malla.ts';
import { type Anillo, desplazar, orientar, triangular } from '../malla/poligonos.ts';
import { crearProyeccion } from '../mapa/proyeccion.ts';
import { ponerEdificio } from './edificio.ts';
import { ponerPisos, repartir } from './fachada.ts';
import { buscarTramos } from './tramo.ts';

const cuadrado = (lado: number, desde = 0): Anillo => [
  { x: desde, z: desde },
  { x: desde + lado, z: desde },
  { x: desde + lado, z: desde + lado },
  { x: desde, z: desde + lado },
];

const area = (triangulos: Anillo[]) =>
  triangulos.reduce((suma, [a, b, c]) => {
    if (!a || !b || !c) throw new Error('triángulo incompleto');
    return suma + Math.abs((b.x - a.x) * (c.z - a.z) - (c.x - a.x) * (b.z - a.z)) / 2;
  }, 0);

describe('polígonos', () => {
  const conPatio = orientar([cuadrado(20), cuadrado(6, 7)]);

  test('el patio queda vacío', () => {
    expect(area(triangular(conPatio, []))).toBeCloseTo(400 - 36, 1);
  });

  test('encoger la casa agranda el patio', () => {
    expect(area(triangular(desplazar(conPatio, -1), []))).toBeCloseTo(18 * 18 - 8 * 8, 1);
  });

  test('una casa angosta se queda sin nivel de adentro', () => {
    expect(desplazar(orientar([cuadrado(3)]), -2)).toEqual([]);
  });
});

describe('frentes', () => {
  const [contorno = []] = orientar([cuadrado(10)]);

  test('encuentra el lado que mira al norte', () => {
    const tramos = buscarTramos(contorno, 'norte');
    expect(tramos).toHaveLength(1);
    expect(tramos[0]?.n.z).toBe(-1);
  });

  test('reparte los vanos a la misma distancia', () => {
    const centros = repartir(buscarTramos(contorno, 'norte'), 4, 1).map(({ centro }) => centro);
    expect(centros).toEqual([1.25, 3.75, 6.25, 8.75]);
  });

  test('un muro recto partido en dos cuenta como uno, y una esquina no', () => {
    const partido = [{ x: 0, z: 0 }, { x: 4, z: 0.01 }, ...cuadrado(10).slice(1)];
    expect(buscarTramos(partido, 'norte').map(({ largo }) => largo)).toEqual([10]);
    const quebrado = [{ x: 0, z: 0 }, { x: 4, z: 0.5 }, ...cuadrado(10).slice(1)];
    expect(buscarTramos(quebrado, 'norte')).toHaveLength(2);
  });
});

describe('detalles del frente', () => {
  const [contorno = []] = orientar([cuadrado(7.2)]);
  const NEGRO = 0x000001;
  const estilo: Estilo = {
    pisosPorDefecto: 2,
    alturaPiso: 4,
    colores: {
      cielo: 0,
      suelo: 0,
      via: 0,
      muro: 0,
      techo: 0,
      carpinteria: NEGRO,
      hierro: 0,
      piedra: 0,
    },
  };
  /** Los puntos de un color en el frente norte. `x` crece hacia la izquierda de quien lo mira. */
  const puntosDe = (frente: Omit<Frente, 'mira'>, color: number) => {
    const malla = new Malla();
    const tramos = buscarTramos(contorno, 'norte');
    ponerPisos(malla, tramos, { mira: 'norte', ...frente }, { altura: 8, libre: 7.6 }, estilo);
    return Array.from({ length: malla.posiciones.length / 3 }, (_, i) => ({
      x: malla.posiciones[i * 3] ?? 0,
      y: malla.posiciones[i * 3 + 1] ?? 0,
      color: Math.round((malla.colores[i * 3 + 2] ?? 0) * 255),
    })).filter((punto) => punto.color === color);
  };
  const mayor = (puntos: { y: number }[]) => Math.max(...puntos.map(({ y }) => y));

  test.each(['puerta', 'ventana', 'balcon', 'arco'] as const)('el alero no corta: %s', (vano) => {
    for (const pisos of [1, 2, 4]) {
      const lista = Array.from({ length: pisos }, () => ({ vano, cantidad: 2 }));
      expect(mayor(puntosDe({ pisos: lista }, NEGRO))).toBeLessThanOrEqual(7.45 + 1e-9);
    }
  });
});

test('un edificio completo no genera números inválidos y respeta su altura', () => {
  const estilo: Estilo = {
    pisosPorDefecto: 2,
    alturaPiso: 4,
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
  };
  const edificio: Edificio = {
    id: 'casa',
    contorno: [
      [0, 0],
      [0.0002, 0],
      [0.0002, 0.0002],
      [0, 0.0002],
    ],
    altura: 8,
    fachada: {
      techo: 'plano',
      frentes: [
        {
          mira: 'norte',
          pisos: [
            { vano: 'puerta', cantidad: 3 },
            { vano: 'balcon', cantidad: 4 },
          ],
        },
      ],
    },
  };
  const malla = new Malla();
  ponerEdificio(malla, edificio, estilo, crearProyeccion([0, 0]));
  expect(malla.posiciones.every(Number.isFinite)).toBe(true);
  expect(malla.normales).toHaveLength(malla.posiciones.length);
  const alturas = malla.posiciones.filter((_, i) => i % 3 === 1);
  expect(Math.max(...alturas)).toBeCloseTo(8, 5);
  expect(Math.min(...alturas)).toBe(0);
});

test('una casa con receta simple se sigue dibujando igual', () => {
  const colores = {
    cielo: 0,
    suelo: 0,
    via: 0,
    muro: 1,
    techo: 2,
    carpinteria: 3,
    hierro: 4,
    piedra: 5,
  };
  const casa: Edificio = {
    id: 'casa',
    contorno: [
      [0, 0],
      [0.0002, 0],
      [0.0002, 0.0002],
      [0, 0.0002],
    ],
    fachada: {
      techo: 'teja',
      frentes: [
        {
          mira: 'norte',
          pisos: [
            { vano: 'puerta', cantidad: 4 },
            { vano: 'balcon', cantidad: 4 },
          ],
        },
      ],
    },
  };
  const malla = new Malla();
  ponerEdificio(
    malla,
    casa,
    { pisosPorDefecto: 2, alturaPiso: 4, colores },
    crearProyeccion([0, 0]),
  );
  const suma = (valores: readonly number[]) =>
    valores.reduce((total, valor, i) => total + valor * ((i % 97) + 1), 0);
  // Medido antes de que existieran los cuerpos y los detalles.
  expect(malla.posiciones.length / 9).toBe(676);
  expect(suma(malla.posiciones)).toBeCloseTo(-633520.70924, 3);
  expect(suma(malla.normales)).toBeCloseTo(-16769.39017, 3);
  expect(suma(malla.colores)).toBeCloseTo(1410.22353, 3);
});

describe('un muro con huecos', () => {
  const colores = {
    cielo: 0,
    suelo: 0,
    via: 0,
    muro: 1,
    techo: 2,
    carpinteria: 3,
    hierro: 4,
    piedra: 5,
  };
  /** Cuántas caras cruza una línea recta de norte a sur por el centro de una torre, a esa altura. */
  const cruces = (caras: readonly { mira: 'norte' | 'sur'; vano: object }[], y: number) => {
    const malla = new Malla();
    const torre: Edificio = {
      id: 'torre',
      contorno: [
        [0, 0],
        [0.0001, 0],
        [0.0001, 0.0001],
        [0, 0.0001],
      ],
      altura: 10,
      fachada: {
        techo: 'plano',
        frentes: caras.map(({ mira, vano }) => ({
          mira,
          pisos: [],
          detalles: [{ tipo: 'vano', en: [0], ancho: 2, base: 5, alto: 3, ...vano }],
        })),
      },
    };
    ponerEdificio(
      malla,
      torre,
      { pisosPorDefecto: 2, alturaPiso: 4, colores },
      crearProyeccion([0, 0]),
    );
    const { posiciones: p } = malla;
    const x = 5.5659745 + 0.01;
    return Array.from({ length: p.length / 9 }, (_, i) => p.slice(i * 9, i * 9 + 9)).filter((t) => {
      const lado = (a: number, b: number) => {
        const [ax = 0, ay = 0, bx = 0, by = 0] = [t[a * 3], t[a * 3 + 1], t[b * 3], t[b * 3 + 1]];
        return (bx - ax) * (y - ay) - (x - ax) * (by - ay);
      };
      const signos = [lado(0, 1), lado(1, 2), lado(2, 0)].map(Math.sign);
      return signos[0] !== 0 && signos.every((signo) => signo === signos[0]);
    }).length;
  };
  const abierto = { abierto: true };

  test('por dos vanos abiertos frente a frente se ve el cielo', () => {
    const caras = [
      { mira: 'norte', vano: abierto },
      { mira: 'sur', vano: abierto },
    ] as const;
    expect(cruces(caras, 6.3)).toBe(0);
    // Más abajo siguen los dos muros.
    expect(cruces(caras, 3.3)).toBe(2);
  });

  test('un vano hondo solo deja ver su fondo', () => {
    expect(cruces([{ mira: 'norte', vano: { fondo: 0.3 } }], 6.3)).toBe(2);
  });
});

test('un cuerpo que vuela tiene cielo raso solo donde nada lo sostiene', () => {
  const nada = { cielo: 0, suelo: 0, via: 0, techo: 0, carpinteria: 0, hierro: 0, piedra: 0 };
  const estilo: Estilo = { pisosPorDefecto: 2, alturaPiso: 3, colores: { ...nada, muro: 1 } };
  const proyeccion = crearProyeccion([0, 0]);
  const contorno = (fondo: number) =>
    [
      [0, 0],
      [0.0001, 0],
      [0.0001, fondo],
      [0, fondo],
    ] as const;
  const malla = new Malla();
  const arriba = { contorno: contorno(0.0001), desde: 3, altura: 6, techo: 'plano' } as const;
  ponerEdificio(
    malla,
    {
      id: 'volado',
      contorno: contorno(0.00008),
      altura: 3,
      fachada: { techo: 'plano', frentes: [], cuerpos: [{ ...arriba, frentes: [] }] },
    },
    estilo,
    proyeccion,
  );
  const { posiciones, normales } = malla;
  let abajo = 0;
  for (let i = 0; i < posiciones.length; i += 9) {
    if (normales[i + 1] !== -1) continue;
    const [ax = 0, y, az = 0, bx = 0, , bz = 0, cx = 0, , cz = 0] = posiciones.slice(i, i + 9);
    expect(y).toBe(3);
    abajo += Math.abs((bx - ax) * (cz - az) - (cx - ax) * (bz - az)) / 2;
  }
  // 11,1 m de ancho por los 2,2 m que vuela.
  expect(abajo).toBeCloseTo(24.7, 0);
});
