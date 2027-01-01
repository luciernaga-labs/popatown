import { expect, test } from 'vitest';
import type { Detalle, Edificio, Estilo, Rumbo } from '../ciudad/contrato.ts';
import { Malla } from '../malla/malla.ts';
import { crearProyeccion } from '../mapa/proyeccion.ts';
import { ponerEdificio } from './edificio.ts';
import { acomodar, armarLetreros, letrerosDe, MAYUSCULA } from './letreros.ts';

const proyeccion = crearProyeccion([0, 0]);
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
const letrero = {
  tipo: 'letrero',
  en: [2],
  base: 3,
  alto: 0.5,
  ancho: 4,
  texto: 'Café',
  color: 0xff0000,
} as const;

/** Un cuadrado de 10 m con el centro en el origen. */
const casa = (mira: Rumbo, detalles: readonly Detalle[]): Edificio => ({
  id: 'casa',
  contorno: [
    [-5, -5],
    [5, -5],
    [5, 5],
    [-5, 5],
  ].map(([x = 0, z = 0]) => proyeccion.aCoordenada({ x, z })),
  fachada: { techo: 'plano', frentes: [{ mira, pisos: [], detalles }] },
});

/** Las puntas del cuadro de un letrero, con lo que lee cada una en la imagen. */
function armar(mira: Rumbo, detalle: Detalle) {
  const { malla, uv } = armarLetreros(letrerosDe(casa(mira, [detalle]), estilo, proyeccion));
  return Array.from({ length: malla.posiciones.length / 3 }, (_, i) => ({
    x: malla.posiciones[i * 3] ?? 0,
    y: malla.posiciones[i * 3 + 1] ?? 0,
    z: malla.posiciones[i * 3 + 2] ?? 0,
    u: uv[i * 2] ?? 0,
    v: uv[i * 2 + 1] ?? 0,
  }));
}

// Quien mira la cara norte ve hacia el sur, así que su derecha es el occidente.
test.each([
  ['norte', 'x', -1],
  ['sur', 'x', 1],
  ['oriente', 'z', -1],
  ['occidente', 'z', 1],
] as const)('un letrero al %s se lee de izquierda a derecha y al derecho', (mira, eje, derecha) => {
  const puntas = armar(mira, letrero);
  expect(puntas).toHaveLength(6);
  const medio = (que: 'y' | 'x' | 'z', cual: (punta: (typeof puntas)[number]) => boolean) => {
    const valores = [...new Set(puntas.filter(cual).map((punta) => punta[que]))];
    return valores.reduce((a, b) => a + b, 0) / valores.length;
  };
  const inicio = medio(eje, ({ u }) => u === 0) * derecha;
  const fin = medio(eje, ({ u }) => u > 0) * derecha;
  expect(fin).toBeGreaterThan(inicio);
  expect((inicio + fin) / 2).toBeCloseTo(2, 1);
  expect(medio('y', ({ v }) => v === 1)).toBeGreaterThan(medio('y', ({ v }) => v === 0));
});

test('el pie de las letras queda en su base, a 2 cm del muro', () => {
  const puntas = armar('sur', letrero);
  const alturas = puntas.map(({ y }) => y);
  // El rectángulo sobra lo mismo por encima y por debajo de una mayúscula.
  const medio = (Math.min(...alturas) + Math.max(...alturas)) / 2;
  expect(medio).toBeCloseTo(letrero.base + letrero.alto / 2, 2);
  for (const { z } of puntas) expect(z).toBeCloseTo(5.02, 2);
});

test('un letrero con separación sale delante de su placa', () => {
  for (const { z } of armar('sur', { ...letrero, separacion: 0.1 })) expect(z).toBeCloseTo(5.12, 2);
});

test('las letras no cambian la malla del edificio', () => {
  const dibujar = (detalles: readonly Detalle[]) => {
    const malla = new Malla();
    ponerEdificio(malla, casa('sur', detalles), estilo, proyeccion);
    return malla.posiciones;
  };
  expect(dibujar([letrero])).toEqual(dibujar([]));
});

test('los textos cortos comparten renglón, sin pisarse', () => {
  const textos = [10, 2.5, 5, 10].map((ancho, i) => ({
    ...letrero,
    texto: `${letrero.texto} ${i}`,
    ancho,
  }));
  const letreros = letrerosDe(casa('sur', textos), estilo, proyeccion);
  const { largo, renglones, puestos } = acomodar(letreros);
  expect(largo).toBe(20);
  expect(renglones).toBe(3);
  expect(puestos.map(({ renglon }) => renglon)).toEqual([0, 1, 2, 2]);
  // Los más largos van primero: el último es el de 5, detrás del de 2,5.
  expect(puestos[3]?.inicio).toBeGreaterThan(4);
  const { uv } = armarLetreros(letreros);
  expect(Math.min(...uv)).toBeGreaterThanOrEqual(0);
  expect(Math.max(...uv)).toBeLessThanOrEqual(1);
});

test('los renglones no salen más angostos por tener solo textos cortos', () => {
  const textos = [4, 3, 2].map((ancho) => ({ ...letrero, ancho }));
  const { largo, renglones } = acomodar(letrerosDe(casa('sur', textos), estilo, proyeccion));
  expect(largo * MAYUSCULA).toBeLessThanOrEqual(1024);
  expect(renglones).toBe(2);
});

test('un texto repetido con la misma forma se escribe una sola vez', () => {
  const textos = [8, 8, 4].map((ancho) => ({ ...letrero, ancho }));
  const { renglones, puestos, escritos } = acomodar(
    letrerosDe(casa('sur', textos), estilo, proyeccion),
  );
  expect(puestos).toHaveLength(3);
  expect(escritos).toHaveLength(2);
  expect(renglones).toBe(2);
  expect(puestos.map(({ renglon }) => renglon)).toEqual([0, 0, 1]);
});
