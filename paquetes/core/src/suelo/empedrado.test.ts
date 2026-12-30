import { expect, test } from 'vitest';
import type { Tinta } from './dibujos.ts';
import { pintarEmpedrado } from './empedrado.ts';

const LADO = 256;
const empedrado = {
  tipo: 'empedrado',
  largo: 0.12,
  ancho: 0.2,
  junta: 0.025,
  mortero: 0xaaa494,
  variacion: 0.2,
} as const;
const { largo, ancho, pintor } = pintarEmpedrado(empedrado, LADO);
const mirar = (u: number, v: number, conCual = pintor): Tinta => {
  const tinta = { claridad: 1, otro: 0 };
  conCual(u, v, tinta);
  return tinta;
};
const puntos = Array.from({ length: LADO * LADO }, (_, i) =>
  mirar((((i % LADO) + 0.5) / LADO) * largo, ((Math.floor(i / LADO) + 0.5) / LADO) * ancho),
);
const esJunta = ({ otro }: Tinta) => otro > 0.6;

test('sale igual cada vez', () => {
  const otra = pintarEmpedrado(empedrado, LADO);
  expect(mirar(0.7, 1.3, otra.pintor)).toEqual(mirar(0.7, 1.3));
});

test('se repite sin costura en los dos sentidos', () => {
  // Con dos decimales: menos de eso no cambia ni un tono de la textura.
  for (let i = 0; i < 100; i++) {
    const [u, v] = [(i / 100) * largo, (i / 100) * ancho];
    expect(mirar(largo - 1e-9, v).claridad).toBeCloseTo(mirar(0, v).claridad, 2);
    expect(mirar(u, ancho - 1e-9).claridad).toBeCloseTo(mirar(u, 0).claridad, 2);
  }
});

test('de lejos se ve del color que tiene en los datos', () => {
  const media = puntos.reduce((suma, { claridad }) => suma + claridad, 0) / puntos.length;
  expect(media).toBeGreaterThan(0.7);
  expect(media).toBeLessThan(1.1);
});

test('la junta se ve del color del mortero, sin que ocupe más que las piedras', () => {
  const juntas = puntos.filter(esJunta).length / puntos.length;
  expect(juntas).toBeGreaterThan(0.12);
  expect(juntas).toBeLessThan(0.45);
});

test('una piedra más ancha que larga queda atravesada: hay más juntas a lo largo de la calle que a lo ancho', () => {
  const juntas = (en: (metros: number) => Tinta) => {
    let [cuantas, antes] = [0, false];
    for (let metros = 0; metros < 3; metros += 0.002) {
      const junta = esJunta(en(metros));
      if (junta && !antes) cuantas++;
      antes = junta;
    }
    return cuantas;
  };
  const lineas = Array.from({ length: 20 }, (_, i) => i * 0.137);
  const sumar = (medir: (linea: number) => number) =>
    lineas.reduce((suma, linea) => suma + medir(linea), 0);
  const aLoLargo = sumar((v) => juntas((u) => mirar(u, v)));
  const aLoAncho = sumar((u) => juntas((v) => mirar(u, v)));
  expect(aLoLargo).toBeGreaterThan(aLoAncho * 1.3);
});
