import { describe, expect, test } from 'vitest';
import type { Ciudad, Coordenada, Medida, Modelo, Pieza } from '../ciudad/contrato.ts';
import { revisarCiudad } from '../ciudad/revisar.ts';
import { rodea } from '../malla/poligonos.ts';
import { crearProyeccion } from '../mapa/proyeccion.ts';
import { nivelEn } from '../suelo/nivel.ts';
import { armar } from './modelo.ts';
import { escogerNivel, triangulosPorNivel } from './niveles.ts';
import { solidosDe } from './solidos.ts';

const cubo: Pieza = { forma: 'caja', centro: [0, 1, 0], medidas: [2, 2, 2], color: 0xffffff };
const bola: Pieza = {
  forma: 'tubo',
  puntos: [
    [[0, 5, 0], 1],
    [[0, 5, 0], 1],
  ],
  lados: 12,
  redondo: true,
  color: 0x808080,
  tonos: { arriba: 0xffffff, abajo: 0x000000 },
};

const ternas = (lista: ArrayLike<number>): Medida[] =>
  Array.from({ length: lista.length / 3 }, (_, i) => [
    lista[i * 3] ?? 0,
    lista[i * 3 + 1] ?? 0,
    lista[i * 3 + 2] ?? 0,
  ]);

/** Con las caras hacia afuera, el volumen sale positivo. */
function volumen(piezas: readonly Pieza[]): number {
  const puntos = ternas(armar(piezas).posiciones);
  let total = 0;
  for (let i = 0; i < puntos.length; i += 3) {
    const [a, b, c] = [puntos[i], puntos[i + 1], puntos[i + 2]];
    if (!a || !b || !c) continue;
    total +=
      a[0] * (b[1] * c[2] - b[2] * c[1]) +
      a[1] * (b[2] * c[0] - b[0] * c[2]) +
      a[2] * (b[0] * c[1] - b[1] * c[0]);
  }
  return total / 6;
}

describe('armar', () => {
  test('una caja queda cerrada, con las caras hacia afuera y su medida', () => {
    expect(armar([cubo]).posiciones).toHaveLength(12 * 9);
    expect(volumen([cubo])).toBeCloseTo(8);
  });

  test('una caja con tapa se angosta hacia arriba', () => {
    const puntos = ternas(armar([{ ...cubo, tapa: [1, 0.5] }]).posiciones);
    const arriba = puntos.filter(([, y]) => y === 2);
    expect(Math.max(...arriba.map(([x]) => x))).toBeCloseTo(0.5);
    expect(Math.max(...arriba.map(([, , z]) => z))).toBeCloseTo(0.25);
  });

  test('un torno de 4 lados queda cuadrado y de frente', () => {
    const torno: Pieza = {
      forma: 'torno',
      pie: [0, 1, 0],
      perfil: [
        [Math.SQRT2, 0],
        [Math.SQRT2, 3],
      ],
      lados: 4,
      color: 0,
    };
    for (const [x, y, z] of ternas(armar([torno]).posiciones)) {
      expect(Math.abs(x)).toBeCloseTo(1);
      expect(Math.abs(z)).toBeCloseTo(1);
      expect(y).toBeGreaterThanOrEqual(1);
    }
  });

  test('un tubo redondo con dos puntos iguales es una bola cerrada', () => {
    for (const [x, y, z] of ternas(armar([bola]).posiciones)) {
      expect(Math.hypot(x, y - 5, z)).toBeCloseTo(1);
    }
    const lleno = volumen([bola]) / ((4 / 3) * Math.PI);
    expect(lleno).toBeGreaterThan(0.8);
    expect(lleno).toBeLessThan(1);
  });

  test('los tonos aclaran lo que mira al cielo y oscurecen lo que mira al piso', () => {
    const { posiciones, colores } = armar([bola]);
    const claros = ternas(colores).map(([rojo]) => rojo);
    const alturas = ternas(posiciones).map(([, y]) => y);
    const claroEn = (y: number) => claros[alturas.indexOf(y)] ?? 0;
    expect(claroEn(Math.max(...alturas))).toBeGreaterThan(claroEn(Math.min(...alturas)) + 0.5);
  });

  test('una lámina se ve por los dos lados', () => {
    const lamina: Pieza = {
      forma: 'lamina',
      filas: [
        [
          [0, 0, 0],
          [1, 0, 0],
        ],
        [
          [0, 1, 0],
          [1, 1, 0],
        ],
      ],
      color: 0,
    };
    const frentes = ternas(armar([lamina]).normales).map(([, , z]) => Math.round(z));
    expect(frentes.filter((z) => z === 1)).toHaveLength(6);
    expect(frentes.filter((z) => z === -1)).toHaveLength(6);
  });
});

const banca: Modelo = {
  piezas: [cubo, bola],
  lejos: [
    { desde: 10, piezas: [cubo, cubo] },
    { desde: 40, piezas: [cubo] },
  ],
  solidos: [{ en: [0, 2], radio: 0.5 }],
};

describe('versiones', () => {
  test('se simplifica al alejarse, y en celular empieza más cerca', () => {
    expect([0, 9.9, 10, 39, 40, 500].map((d) => escogerNivel(banca, d, false))).toEqual([
      0, 0, 1, 1, 2, 2,
    ]);
    expect(escogerNivel(banca, 8, true)).toBe(1);
    expect(escogerNivel({ piezas: [cubo] }, 500, true)).toBe(0);
  });

  test('cuenta los triángulos de cada versión', () => {
    expect(triangulosPorNivel(banca).slice(1)).toEqual([24, 12]);
  });
});

const proyeccion = crearProyeccion([0, 0]);
const en = (x: number, z: number): Coordenada => proyeccion.aCoordenada({ x, z });

describe('sitio', () => {
  test.each([
    [undefined, 10, -2],
    [0, 10, -2],
    [90, 12, 0],
    [180, 10, 2],
    [270, 8, 0],
  ])('con giro %s, lo que está al frente cae donde mira', (giro, x, z) => {
    const objeto = { id: 'uno', modelo: 'banca', en: en(10, 0) };
    const [solido] = solidosDe(
      { modelos: { banca }, objetos: [giro === undefined ? objeto : { ...objeto, giro }] },
      proyeccion,
    );
    expect(solido?.centro.x).toBeCloseTo(x);
    expect(solido?.centro.z).toBeCloseTo(z);
  });

  test('toma la altura del piso que tiene debajo, sin contar los huecos', () => {
    const cuadrado = (r: number) => [
      { x: -r, z: -r },
      { x: r, z: -r },
      { x: r, z: r },
      { x: -r, z: r },
    ];
    expect(rodea(cuadrado(1), { x: 0.5, z: 0 })).toBe(true);
    expect(rodea(cuadrado(1), { x: 1.5, z: 0 })).toBe(false);
    const partes = [
      { superficie: 'bordillo' as const, anillos: [cuadrado(3), cuadrado(2)], nivel: 0.3 },
      { superficie: 'pasto' as const, anillos: [cuadrado(2)], nivel: 0.1 },
    ];
    expect(nivelEn(partes, { x: 2.5, z: 0 })).toBe(0.3);
    expect(nivelEn(partes, { x: 0, z: 0 })).toBe(0.1);
    expect(nivelEn(partes, { x: 9, z: 0 })).toBe(0);
  });
});

describe('revisarCiudad', () => {
  const revisar = (modelo: Modelo, usado = 'banca') => {
    const ciudad: Ciudad = {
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
      edificios: [{ id: 'casa', contorno: [en(0, 60), en(9, 60), en(9, 80), en(0, 80)] }],
      vias: [],
      modelos: { banca: modelo },
      objetos: [{ id: 'uno', modelo: usado, en: en(0, 0) }],
      creditos: [{ texto: 'Prueba', enlace: 'https://example.com' }],
    };
    return revisarCiudad(ciudad);
  };

  test('acepta un modelo bien hecho', () => {
    expect(revisar(banca)).toEqual([]);
  });

  test('avisa si el modelo no existe', () => {
    expect(revisar(banca, 'toString')).toEqual(['uno: el modelo toString no existe.']);
  });

  test.each<[string, Modelo]>([
    ['no tiene piezas', { piezas: [] }],
    ['medida inválida', { piezas: [{ ...cubo, medidas: [1, 0, 1] }] }],
    ['un color', { piezas: [{ ...cubo, color: -1 }] }],
    ['al menos 3 lados', { piezas: [{ ...bola, lados: 2 }] }],
    ['le faltan puntos', { piezas: [{ ...bola, puntos: [] }] }],
    ['radio de un sólido', { ...banca, solidos: [{ en: [0, 0], radio: 0 }] }],
    [
      'más lejos que la anterior',
      {
        piezas: [cubo],
        lejos: [
          { desde: 9, piezas: [cubo] },
          { desde: 9, piezas: [cubo] },
        ],
      },
    ],
  ])('avisa: %s', (aviso, modelo) => {
    const problemas = revisar(modelo);
    expect(problemas).toHaveLength(1);
    expect(problemas[0]).toContain(aviso);
  });
});

test('un casco queda cerrado, con las caras hacia afuera y sin importar el orden de los cortes', () => {
  const aro = (z: number, lado: number): Medida[] => [
    [-lado, 0, z],
    [lado, 0, z],
    [lado, 2 * lado, z],
    [-lado, 2 * lado, z],
  ];
  const cortes = [aro(-2, 0.5), aro(0, 1), aro(2, 0.7)];
  for (const orden of [cortes, cortes.toReversed()]) {
    const { posiciones, normales } = armar([{ forma: 'casco', cortes: orden, color: 0xffffff }]);
    const puntos = ternas(posiciones);
    // Dos tapas de 2 triángulos y dos vueltas de 8.
    expect(puntos).toHaveLength(20 * 3);
    for (const [i, [nx, ny, nz]] of ternas(normales).entries()) {
      const [x, y, z] = puntos[i] ?? [0, 0, 0];
      expect(nx * x + ny * (y - 0.75) + nz * z).toBeGreaterThan(0);
    }
  }
});
