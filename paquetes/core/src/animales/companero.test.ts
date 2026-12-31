import { describe, expect, test } from 'vitest';
import { crearChoques } from '../choques/choques.ts';
import type { Punto } from '../mapa/proyeccion.ts';
import {
  type Acompanante,
  asomarse,
  type Dueno,
  type EstadoDeCompanero,
  moverCompanero,
  traerCompanero,
} from './companero.ts';
import { CRIOLLO } from './pelaje.ts';
import { pararPerro } from './perro.ts';

const PASO = 1 / 60;
type Muro = readonly [Punto, Punto];
const crear = (muros: readonly Muro[] = [], nivelEn = (_: Punto) => 0): Acompanante => {
  const choques = crearChoques({ muros: [...muros], postes: [] });
  return {
    id: 'perro',
    pelaje: CRIOLLO,
    terreno: {
      choquesDe: () => choques,
      quedaArriba: () => false,
      alturaEn: nivelEn,
      nivelEn,
    },
  };
};
const lejos = (a: Punto, b: Punto) => Math.hypot(a.x - b.x, a.z - b.z);
const INICIO: Dueno = { x: 0, z: 0, rumbo: 0 };

/** El dueño va por esos puntos a esa rapidez y al final se queda quieto esos segundos. */
function pasear(
  perro: Acompanante,
  puntos: readonly Punto[],
  rapidez: number,
  despues: number,
  alVer: (perro: EstadoDeCompanero, dueno: Dueno, antes: EstadoDeCompanero) => void = () => {},
  quietos = false,
) {
  let dueno = INICIO;
  let estado = traerCompanero(dueno, perro);
  const pasar = () => {
    const antes = estado;
    estado = moverCompanero(
      estado,
      { dueno, mira: dueno.rumbo, segundos: PASO, quietos, estorbos: [] },
      perro,
    );
    alVer(estado, dueno, antes);
  };
  for (const punto of puntos) {
    const rumbo = Math.atan2(punto.x - dueno.x, dueno.z - punto.z);
    while (lejos(dueno, punto) > rapidez * PASO) {
      dueno = {
        x: dueno.x + Math.sin(rumbo) * rapidez * PASO,
        z: dueno.z - Math.cos(rumbo) * rapidez * PASO,
        rumbo,
      };
      pasar();
    }
  }
  for (let i = 0; i < despues / PASO; i++) pasar();
  return { estado, dueno };
}

test('empieza sentado al lado, mirando a quien acompaña', () => {
  const estado = traerCompanero(INICIO, crear());
  expect(estado.sentado).toBe(1);
  expect(lejos(estado, INICIO)).toBeGreaterThan(1.5);
  expect(lejos(estado, INICIO)).toBeLessThan(3.2);
});

describe.each([
  ['caminando', 1.7],
  ['corriendo', 5.25],
  ['en monopatín', 6],
])('%s', (_, rapidez) => {
  test('va cerca, no se atraviesa ni da saltos, y al parar se sienta', () => {
    const vuelta = [
      { x: 0, z: -40 },
      { x: 40, z: -40 },
      { x: 40, z: 0 },
      { x: 0, z: 0 },
      { x: 20, z: 0 },
    ];
    let cerca = Number.POSITIVE_INFINITY;
    let retraso = 0;
    let rapido = 0;
    const { estado, dueno } = pasear(crear(), vuelta, rapidez, 6, (perro, quien, antes) => {
      cerca = Math.min(cerca, lejos(perro, quien));
      retraso = Math.max(retraso, lejos(perro, quien));
      rapido = Math.max(rapido, lejos(perro, antes) / PASO);
    });
    expect(cerca).toBeGreaterThan(0.6);
    expect(retraso).toBeLessThan(9);
    expect(rapido).toBeLessThan(9);
    expect(estado.sentado).toBe(1);
    expect(lejos(estado, dueno)).toBeLessThan(4);
    // Mirándolo.
    const rumbo = Math.atan2(dueno.x - estado.x, estado.z - dueno.z);
    expect(Math.cos(rumbo - estado.rumbo)).toBeGreaterThan(0.9);
  });
});

test('a toda en monopatín se queda atrás y después lo alcanza', () => {
  let retraso = 0;
  const { estado, dueno } = pasear(crear(), [{ x: 0, z: -120 }], 9, 12, (perro, quien) => {
    retraso = Math.max(retraso, lejos(perro, quien));
  });
  expect(retraso).toBeGreaterThan(8);
  expect(lejos(estado, dueno)).toBeLessThan(4);
  expect(estado.sentado).toBe(1);
});

test('da la vuelta a una casa por donde pasó el dueño, sin meterse en el muro', () => {
  const esquinas = [
    { x: 1, z: -3 },
    { x: 12, z: -3 },
    { x: 12, z: -20 },
    { x: 1, z: -20 },
  ] as const;
  const muros = esquinas.map((a, i): Muro => [a, esquinas[(i + 1) % 4] ?? a]);
  const adentro = ({ x, z }: Punto) => x > 1 && x < 12 && z < -3 && z > -20;
  let metido = 0;
  const { estado, dueno } = pasear(
    crear(muros),
    [
      { x: 0, z: -21 },
      { x: 13, z: -21 },
      { x: 13, z: -2 },
      { x: 0, z: -2 },
    ],
    5.25,
    6,
    (perro) => {
      const [sen, cos] = [Math.sin(perro.rumbo), Math.cos(perro.rumbo)];
      for (const largo of [-0.4, 0, 0.5]) {
        if (adentro({ x: perro.x + sen * largo, z: perro.z - cos * largo })) metido++;
      }
    },
  );
  expect(metido).toBe(0);
  expect(lejos(estado, dueno)).toBeLessThan(4);
});

test('prefiere el andén a la calle', () => {
  // La calle va por la derecha.
  const nivelEn = ({ x }: Punto) => (x > 0.5 ? -0.15 : 0);
  const { estado } = pasear(crear([], nivelEn), [{ x: 0, z: -20 }], 1.7, 5);
  expect(estado.x).toBeLessThan(0);
});

test('un paso corto no lo levanta, y si se le vienen encima se quita', () => {
  const perro = crear();
  const inicio = traerCompanero(INICIO, perro);
  const pasar = (estado: EstadoDeCompanero, dueno: Dueno) =>
    moverCompanero(estado, { dueno, mira: 0, segundos: PASO, quietos: false, estorbos: [] }, perro);
  expect(pasar(inicio, { ...INICIO, x: 0.4 }).sentado).toBe(1);
  let estado = inicio;
  const encima = { x: inicio.x, z: inicio.z + 0.3, rumbo: 0 };
  for (let i = 0; i < 120; i++) estado = pasar(estado, encima);
  expect(lejos(estado, encima)).toBeGreaterThan(0.84);
});

test('con menos movimiento no camina: aparece sentado', () => {
  const { estado, dueno } = pasear(
    crear(),
    [{ x: 0, z: -30 }],
    1.7,
    1,
    (perro) => expect(perro.sentado).toBe(1),
    true,
  );
  expect(lejos(estado, dueno)).toBeLessThan(5);
});

describe('en carro', () => {
  const alrededor = { dueno: INICIO, mira: 0, segundos: PASO, estorbos: [] };

  test.each([false, true])(
    'va adentro y no cambia hasta que el dueño se baja (quietos: %s)',
    (quietos) => {
      const perro = crear();
      const subido = moverCompanero(
        traerCompanero(INICIO, perro),
        { ...alrededor, quietos, enCarro: true },
        perro,
      );
      expect(subido.subido).toBe(true);
      expect(moverCompanero(subido, { ...alrededor, quietos, enCarro: true }, perro)).toBe(subido);
      const abajo = moverCompanero(subido, { ...alrededor, quietos }, perro);
      expect(abajo.subido).toBeUndefined();
      expect(abajo.sentado).toBe(1);
      expect(lejos(abajo, INICIO)).toBeLessThan(2);
    },
  );

  test('si no hay dónde bajarse, espera a que lo haya', () => {
    const perro = crear();
    const calle = (hayCampo: boolean) => ({
      rodear: (_: Punto, hacia: Punto) => hacia,
      libre: () => true,
      alCarril: () => (hayCampo ? 3 : -1),
    });
    let estado = moverCompanero(
      traerCompanero(INICIO, perro),
      { ...alrededor, quietos: false, enCarro: true },
      perro,
    );
    const pasar = (hayCampo: boolean) => {
      for (let i = 0; i < 60; i++) {
        estado = moverCompanero(
          estado,
          { ...alrededor, quietos: false, calle: calle(hayCampo) },
          perro,
        );
      }
    };
    pasar(false);
    expect(estado.subido).toBe(true);
    pasar(true);
    expect(estado.subido).toBeUndefined();
  });

  test.each([-0.8, 0.8])('saca la cabeza por la ventana de ese lado (%s)', (derecha) => {
    const ventana = { derecha, alto: 1, adelante: 0.2 };
    const { gesto, alto } = asomarse({ x: 5, z: 7, rumbo: 0 }, ventana, 1.3);
    const [x, y, z] = pararPerro(gesto, alto, 0, 1.3).cabeza.origen;
    expect(x - 5).toBeCloseTo(derecha + Math.sign(derecha) * 0.02, 1);
    expect(y).toBeGreaterThan(1);
    expect(y).toBeLessThan(1.25);
    expect(z).toBeCloseTo(7 - 0.2, 1);
  });
});
