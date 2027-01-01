import { describe, expect, test } from 'vitest';
import type { Ciudad, Via } from '../ciudad/contrato.ts';
import { crearProyeccion } from '../mapa/proyeccion.ts';
import { partirCuadras } from './cuadras.ts';
import { crearUbicar, type Donde } from './lugares.ts';

const proyeccion = crearProyeccion([10, 45]);
const en = (x: number, z: number) => proyeccion.aCoordenada({ x, z });
const via = (id: string, nombre: string, ...puntos: [number, number][]): Via => ({
  id,
  nombre,
  ancho: 6,
  trazado: puntos.map(([x, z]) => en(x, z)),
});

/** Dos calles de occidente a oriente y tres carreras que las cruzan cada 100 m. La calle A viene en dos pedazos. */
const vias = [
  via('a1', 'Calle A', [0, 0], [130, 0]),
  via('a2', 'Calle A', [200, 0], [130, 0]),
  via('b', 'Calle B', [0, 100], [200, 100]),
  ...[0, 100, 200].map((x, i) => via(`c${i}`, `Carrera ${i + 1}`, [x, -40], [x, 100])),
];
const museo = {
  id: 'museo',
  contorno: [en(40, 105), en(60, 105), en(60, 125), en(40, 125)],
};
const ciudad: Pick<Ciudad, 'vias' | 'edificios' | 'lugares' | 'puentes'> = {
  vias,
  edificios: [museo],
  lugares: [
    { nombre: 'Museo', partes: ['museo'] },
    { nombre: 'Puente', partes: ['puente'], alcance: 2 },
  ],
  puentes: [
    {
      id: 'puente',
      color: 0xffffff,
      ancho: 4,
      eje: [
        { en: en(300, 0), altura: 0 },
        { en: en(300, 50), altura: 0 },
      ],
      apoyos: [],
    },
  ],
};
const ubicar = crearUbicar(ciudad, proyeccion);

/** Los nombres por los que pasa quien anda derecho, cada vez que cambian. */
function recorrer(desde: [number, number], hasta: [number, number]): string[] {
  const nombres: string[] = [];
  let antes: Donde | undefined;
  const pasos = Math.hypot(hasta[0] - desde[0], hasta[1] - desde[1]);
  for (let i = 0; i <= pasos; i++) {
    const parte = i / pasos;
    const x = desde[0] + (hasta[0] - desde[0]) * parte;
    const z = desde[1] + (hasta[1] - desde[1]) * parte;
    const ahora = ubicar({ x, z }, antes);
    if (ahora !== antes)
      nombres.push(ahora ? [ahora.nombre, ...(ahora.entre ?? [])].join('|') : '');
    antes = ahora;
  }
  return nombres;
}

describe('las cuadras', () => {
  test('van de cruce a cruce, aunque la calle venga en pedazos', () => {
    const cuadras = partirCuadras({ vias }, proyeccion);
    const deLaA = cuadras.filter(({ nombre }) => nombre === 'Calle A');
    expect(deLaA.map(({ entre }) => entre)).toEqual([
      ['Carrera 1', 'Carrera 2'],
      ['Carrera 2', 'Carrera 3'],
    ]);
    const cola = cuadras.find(({ nombre, entre }) => nombre === 'Carrera 1' && entre.length === 1);
    expect(cola?.entre).toEqual(['Calle A']);
  });

  test('una calle que no cruza ninguna queda sola, y sin nombre no cuenta', () => {
    const sola = via('sola', 'Calle C', [0, 500], [50, 500]);
    const { nombre: _, ...sinNombre } = via('x', '', [0, 0], [50, 50]);
    expect(
      partirCuadras({ vias: [sola, sinNombre] }, proyeccion).map(({ nombre, entre }) => [
        nombre,
        entre,
      ]),
    ).toEqual([['Calle C', []]]);
  });

  test('las dos calzadas de una avenida son la misma cuadra', () => {
    const avenida = [0, 15].map((z) => via(`av${z}`, 'Calle D', [0, z], [100, z]));
    const puntas = [0, 100].map((x) => via(`p${x}`, `Carrera ${x}`, [x, -20], [x, 40]));
    const cuadras = partirCuadras({ vias: [...avenida, ...puntas] }, proyeccion);
    const suyas = cuadras.filter(({ nombre }) => nombre === 'Calle D');
    expect(suyas).toHaveLength(1);
    expect(suyas[0]?.lineas).toHaveLength(2);
  });
});

describe('en qué lugar se está', () => {
  test('al pasar una esquina por el andén no nombra la calle que cruza', () => {
    for (const z of [-5, 0, 5]) {
      expect(recorrer([20, z], [180, z])).toEqual([
        'Calle A|Carrera 1|Carrera 2',
        'Calle A|Carrera 2|Carrera 3',
      ]);
    }
  });

  test('al doblar sí cambia', () => {
    const calle = ubicar({ x: 80, z: 0 });
    expect(ubicar({ x: 100, z: 3 }, calle)).toBe(calle);
    expect(ubicar({ x: 100, z: 20 }, calle)?.nombre).toBe('Carrera 2');
  });

  test('un lugar conocido le gana a su calle', () => {
    expect(ubicar({ x: 50, z: 100 })).toEqual({ nombre: 'Museo' });
    expect(recorrer([10, 100], [90, 100])).toEqual([
      'Calle B|Carrera 1|Carrera 2',
      'Museo',
      'Calle B|Carrera 1|Carrera 2',
    ]);
  });

  test('ir y venir por el borde no lo cambia a cada paso', () => {
    let antes: Donde | undefined;
    let cambios = 0;
    for (let i = 0; i < 60; i++) {
      const ahora = ubicar({ x: 30 + (i % 2) * 3, z: 104 }, antes);
      if (ahora !== antes) cambios++;
      antes = ahora;
    }
    expect(cambios).toBeLessThanOrEqual(2);
  });

  test('en un puente, y lejos de todo', () => {
    expect(ubicar({ x: 303, z: 25 })).toEqual({ nombre: 'Puente' });
    expect(ubicar({ x: 310, z: 25 })).toBeUndefined();
  });
});
