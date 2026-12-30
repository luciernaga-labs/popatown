import { describe, expect, test } from 'vitest';
import { crearChoques } from '../choques/choques.ts';
import type { Ciudad } from '../ciudad/contrato.ts';
import { crearProyeccion, type Punto } from '../mapa/proyeccion.ts';
import { altoDe, arrastrar, type EstadoLiviano, type Piso, regar, soploEn } from './livianas.ts';

const PASO = 1 / 30;
const hoja = { radio: 0.05, vuela: 1 };
const quieta: EstadoLiviano = { x: 0, z: 0, vx: 0, vz: 0, rumbo: 0, rodado: 0 };
const libre = crearChoques({ muros: [], postes: [] });
const plano: Piso = { choques: libre, alturaEn: () => 0 };
const alOriente = { x: 1, z: 0 };

const soplar = (
  piso: Piso,
  soplo: Punto,
  segundos: number,
  desde = quieta,
  cosa: Parameters<typeof arrastrar>[0] = hoja,
  paso = PASO,
) => {
  let estado = desde;
  for (let i = 0; i < segundos / paso; i++) estado = arrastrar(cosa, estado, soplo, paso, piso);
  return estado;
};

describe('el viento las arrastra', () => {
  test('hacia donde sopla, y más a las más livianas', () => {
    const lejos = soplar(plano, alOriente, 5);
    expect(lejos.x).toBeGreaterThan(5);
    expect(lejos.z).toBeCloseTo(0);
    expect(soplar(plano, alOriente, 5, quieta, { radio: 0.05, vuela: 0.5 }).x).toBeLessThan(
      lejos.x,
    );
  });

  test('igual con pocos o con muchos cuadros', () => {
    const [muchos, pocos] = [1 / 60, 1 / 15].map(
      (paso) => soplar(plano, alOriente, 5, quieta, hoja, paso).x,
    );
    expect(Math.abs((muchos ?? 0) - (pocos ?? 0))).toBeLessThan(0.3);
  });

  test('con brisa muy suave no se despegan, y sin viento quedan acostadas', () => {
    expect(soplar(plano, { x: 0.1, z: 0 }, 5)).toBe(quieta);
    const volando = soplar(plano, alOriente, 3);
    const paro = soplar(plano, { x: 0, z: 0 }, 5, volando);
    expect(altoDe({ ...hoja, id: '', piezas: [], colores: [] }, paro)).toBeCloseTo(0);
    expect(arrastrar(hoja, paro, { x: 0, z: 0 }, PASO, plano)).toBe(paro);
  });
});

describe('se juntan y no atraviesan nada', () => {
  test('contra un muro, aunque el cuadro sea largo', () => {
    const muro = [
      { x: 2, z: -50 },
      { x: 2, z: 50 },
    ] as const;
    const piso = { ...plano, choques: crearChoques({ muros: [muro], postes: [] }) };
    for (const paso of [1 / 60, 0.1]) {
      const llega = soplar(piso, { x: 0.9, z: 0.4 }, 12, quieta, hoja, paso);
      expect(llega.x).toBeLessThan(2 - hoja.radio + 0.01);
      expect(llega.x).toBeGreaterThan(1.8);
    }
  });

  test('contra el andén si vienen de la calle, y desde el andén caen a la calle', () => {
    // El borde va torcido, como las calles de una ciudad cualquiera.
    const alAnden = ({ x, z }: Punto) => x + z * 0.35 - 2;
    const piso = { ...plano, alturaEn: (punto: Punto) => (alAnden(punto) > 0 ? 0.15 : 0) };
    const abajo = soplar(piso, alOriente, 12);
    expect(alAnden(abajo)).toBeLessThan(0);
    expect(alAnden(abajo)).toBeGreaterThan(-0.6);
    const arriba = soplar(piso, { x: -1, z: 0 }, 6, { ...quieta, x: 4 });
    expect(alAnden(arriba)).toBeLessThan(0);
  });
});

test('el viento va por rachas, no empuja al revés y sin viento no hay nada', () => {
  const rachas = Array.from({ length: 600 }, (_, i) => soploEn({ x: 3, z: 8 }, alOriente, i / 10));
  const fuerzas = rachas.map(({ x, z }) => Math.hypot(x, z));
  expect(Math.max(...fuerzas)).toBeGreaterThan(0.7);
  expect(Math.max(...fuerzas)).toBeLessThanOrEqual(1);
  expect(fuerzas.filter((fuerza) => fuerza === 0).length).toBeGreaterThan(120);
  expect(rachas.every(({ x }) => x >= 0)).toBe(true);
  expect(soploEn({ x: 3, z: 8 }, { x: 0, z: 0 }, 4)).toEqual({ x: 0, z: 0 });
});

describe('regar', () => {
  const ciudad = {
    viento: { hacia: 90, fuerzas: [{ hora: 0, fuerza: 1 }] },
    livianas: {
      cosas: [{ id: 'hoja', radio: 0.05, vuela: 1, colores: [1, 2], piezas: [] }],
      regueros: [{ id: 'esquina', en: [0, 0], radio: 6, cuantas: { hoja: 40 } }],
    },
  } as const satisfies Pick<Ciudad, 'viento' | 'livianas'>;
  const proyeccion = crearProyeccion([0, 0]);

  test('siempre iguales, dentro del reguero y sin pasar los muros', () => {
    const muro = [
      { x: 3, z: -50 },
      { x: 3, z: 50 },
    ] as const;
    const piso = { ...plano, choques: crearChoques({ muros: [muro], postes: [] }) };
    const puestas = regar(ciudad, proyeccion, piso);
    expect(puestas).toHaveLength(40);
    expect(regar(ciudad, proyeccion, piso)).toEqual(puestas);
    expect(puestas.every(({ inicio }) => inicio.x < 3)).toBe(true);
    // Muchas ya estaban contra el muro.
    expect(puestas.filter(({ inicio }) => inicio.x > 2.8).length).toBeGreaterThan(18);
  });

  test('una ciudad sin ellas no tiene nada', () => {
    expect(regar({}, proyeccion, plano)).toEqual([]);
  });
});
