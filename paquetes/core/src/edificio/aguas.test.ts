import { describe, expect, test } from 'vitest';
import { type Anillo, giro, orientar } from '../malla/poligonos.ts';
import { type Agua, alturaEn, repartirAguas } from './aguas.ts';

const PENDIENTE = 0.5;
const TOPE = 6;

const caja = (x: number, z: number, ancho: number, fondo: number): Anillo => [
  { x, z },
  { x: x + ancho, z },
  { x: x + ancho, z: z + fondo },
  { x, z: z + fondo },
];

const repartir = (...anillos: Anillo[]) => repartirAguas(orientar(anillos), PENDIENTE, TOPE);
const esCima = ({ plano }: Agua) => plano.a === 0 && plano.b === 0;
const area = ({ anillos }: Agua) => anillos.reduce((suma, anillo) => suma + giro(anillo), 0) / 2;
const areaTotal = (aguas: Agua[]) => aguas.reduce((suma, agua) => suma + area(agua), 0);
const alturas = (aguas: Agua[]) =>
  aguas.flatMap(({ anillos, plano }) => anillos.flat().map((p) => alturaEn(plano, p)));

describe('aguas del techo', () => {
  test('un cuadrado da cuatro triángulos iguales con la punta en el centro', () => {
    const aguas = repartir(caja(0, 0, 10, 10));
    expect(aguas).toHaveLength(4);
    for (const agua of aguas) {
      expect(agua.anillos.map((anillo) => anillo.length)).toEqual([3]);
      expect(area(agua)).toBeCloseTo(25, 2);
      const punta = agua.anillos[0]?.find((p) => alturaEn(agua.plano, p) > 1);
      expect(punta?.x).toBeCloseTo(5, 2);
      expect(punta?.z).toBeCloseTo(5, 2);
    }
    expect(Math.max(...alturas(aguas))).toBeCloseTo(2.5, 2);
  });

  test('un rectángulo termina en cumbrera, no en meseta', () => {
    const aguas = repartir(caja(0, 0, 20, 8));
    expect(aguas).toHaveLength(4);
    expect(aguas.some(esCima)).toBe(false);
    expect(areaTotal(aguas)).toBeCloseTo(160, 1);
    expect(Math.max(...alturas(aguas))).toBeCloseTo(2, 2);
  });

  test('una L da seis aguas que se encuentran en la esquina entrante', () => {
    const ele = [
      { x: 0, z: 0 },
      { x: 20, z: 0 },
      { x: 20, z: 8 },
      { x: 8, z: 8 },
      { x: 8, z: 20 },
      { x: 0, z: 20 },
    ];
    const aguas = repartir(ele);
    expect(aguas).toHaveLength(6);
    expect(areaTotal(aguas)).toBeCloseTo(256, 1);
    // La limahoya baja en diagonal desde la cumbrera hasta la esquina.
    const enLimahoya = aguas.filter(({ anillos }) =>
      anillos.flat().some(({ x, z }) => Math.hypot(x - 8, z - 8) < 0.01),
    );
    expect(enLimahoya).toHaveLength(2);
    for (const { anillos, plano } of enLimahoya) {
      const cumbre = anillos.flat().find(({ x, z }) => Math.hypot(x - 4, z - 4) < 0.01);
      expect(cumbre && alturaEn(plano, cumbre)).toBeCloseTo(2, 2);
    }
  });

  test('el techo baja hacia los cuatro lados de un patio', () => {
    const aguas = repartir(caja(0, 0, 20, 20), caja(7, 7, 6, 6));
    expect(aguas).toHaveLength(8);
    expect(areaTotal(aguas)).toBeCloseTo(400 - 36, 1);
    expect(Math.max(...alturas(aguas))).toBeCloseTo(1.75, 2);
  });

  test('lo que queda lejos del alero es cima plana', () => {
    const aguas = repartir(caja(0, 0, 30, 30));
    const cimas = aguas.filter(esCima);
    expect(cimas).toHaveLength(1);
    expect(cimas.map(area)[0]).toBeCloseTo(18 * 18, 1);
    expect(Math.max(...alturas(aguas))).toBeCloseTo(TOPE * PENDIENTE, 2);
  });

  test('un muro recto partido en dos no abre huecos ni repite techo', () => {
    const partido = [{ x: 0, z: 0 }, { x: 9, z: 0 }, ...caja(0, 0, 20, 8).slice(1)];
    expect(areaTotal(repartir(partido))).toBeCloseTo(160, 1);
  });

  test('nada queda bajo el alero ni sobre la cima', () => {
    const punta = [
      { x: 0, z: 0 },
      { x: 30, z: 4 },
      { x: 12, z: 9 },
      { x: 14, z: 25 },
      { x: 3, z: 14 },
    ];
    const aguas = repartir(punta);
    expect(areaTotal(aguas)).toBeCloseTo(giro(punta) / 2, 1);
    expect(Math.min(...alturas(aguas))).toBeGreaterThan(-0.01);
    expect(Math.max(...alturas(aguas))).toBeLessThan(TOPE * PENDIENTE + 0.01);
  });
});

test('sin entradas ni patio se reparte sin recortar, y da lo mismo', () => {
  const punta = [
    { x: 0, z: 0 },
    { x: 30, z: 4 },
    { x: 33, z: 25 },
    { x: 3, z: 19 },
  ];
  // Un patio diminuto y lejos de todo obliga a ir por el camino largo sin cambiar el área.
  const patio = caja(15, 11, 0.02, 0.02);
  const [corto, largo] = [repartir(punta), repartir(punta, patio)];
  const deBorde = (aguas: Agua[]) =>
    aguas.filter((agua) => !esCima(agua) && area(agua) > 1).map((agua) => agua.plano.c);
  expect(areaTotal(corto)).toBeCloseTo(giro(punta) / 2, 3);
  expect(corto.every(({ anillos }) => anillos.length === 1)).toBe(true);
  expect(deBorde(largo)).toEqual(expect.arrayContaining(deBorde(corto)));
});
