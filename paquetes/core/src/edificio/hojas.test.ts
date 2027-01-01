import { expect, test } from 'vitest';
import type { Detalle, Edificio, Estilo, Hoja } from '../ciudad/contrato.ts';
import type { Proyeccion } from '../mapa/proyeccion.ts';
import { empezarCuadro } from './cuadro.ts';
import { NEUTRO_DE_HOJA, PUNTOS_DE_HOJA, pintarHoja } from './hojas.ts';

const LISA: Hoja = { ancho: 1, alto: 2, otro: 0, piezas: [] };
const estilo: Estilo = {
  pisosPorDefecto: 1,
  alturaPiso: 4,
  colores: {
    cielo: 0,
    suelo: 1,
    via: 2,
    muro: 0xf8f6f1,
    techo: 4,
    carpinteria: 5,
    hierro: 6,
    piedra: 7,
  },
  desgaste: { color: 0xe0d3bf, alto: 1.35, fuerza: 1 },
  hojas: { lisa: LISA, otra: LISA },
};
/** Las coordenadas de la prueba ya van en metros. */
const enMetros: Proyeccion = {
  aMetros: ([x, z]) => ({ x, z }),
  aCoordenada: ({ x, z }) => [x, z],
};
const casa = (id: string, x: number, detalle: Detalle): Edificio => ({
  id,
  altura: 6,
  contorno: [
    [x, 0],
    [x + 10, 0],
    [x + 10, 10],
    [x, 10],
  ],
  fachada: { techo: 'plano', frentes: [{ mira: 'sur', pisos: [], detalles: [detalle] }] },
});
const PUERTA = { tipo: 'vano', en: [2], ancho: 1, base: 0, alto: 2, hoja: 'lisa' } as const;

/** Los vértices con dibujo: dónde están en el mundo y en la hoja. */
function marcados(apoyo: { base: number; pie: number }, ...edificios: Edificio[]) {
  const { malla, gasto, poner } = empezarCuadro(
    estilo,
    enMetros,
    () => 0,
    () => apoyo,
  );
  edificios.forEach(poner);
  return gasto.parte.flatMap((parte, i) =>
    parte <= -2
      ? [
          {
            parte,
            x: malla.posiciones[i * 3] ?? 0,
            y: malla.posiciones[i * 3 + 1] ?? 0,
            u: gasto.largo[i] ?? 0,
            v: gasto.alto[i] ?? 0,
          },
        ]
      : [],
  );
}
const extremos = (numeros: readonly number[]): [number, number] => [
  Math.min(...numeros),
  Math.max(...numeros),
];

test.each([
  ['a ras', PUERTA],
  ['hundida', { ...PUERTA, fondo: 0.3 }],
  ['con marco y a ras', { ...PUERTA, marco: { ancho: 0.2 }, soloCara: true }],
  ['dentro de un portal', { ...PUERTA, ancho: 4, alto: 3, fondo: 1, dentro: [PUERTA] }],
] satisfies [string, Detalle][])('%s, el dibujo cubre el vano de lado a lado', (_, detalle) => {
  const puntos = marcados({ base: 0, pie: 0 }, casa('a', 0, detalle));
  const adentro = puntos.filter(({ u, v }) => u > -0.001 && u < 1.001 && v < 1.001);
  expect(extremos(adentro.map(({ u }) => u))[0]).toBeCloseTo(0);
  expect(extremos(adentro.map(({ u }) => u))[1]).toBeCloseTo(1);
  expect(extremos(adentro.map(({ v }) => v))[1]).toBeCloseTo(1);
});

test('va al derecho para quien mira', () => {
  // Mira al sur: el oriente, donde `x` crece, queda a la derecha.
  const puntos = marcados({ base: 0, pie: 0 }, casa('a', 0, { ...PUERTA, fondo: 0.3 }));
  const [izquierda, derecha] = extremos(puntos.map(({ x }) => x));
  for (const { x, u } of puntos) expect(u).toBeCloseTo((x - izquierda) / (derecha - izquierda));
});

test('en una calle inclinada se alarga el zócalo y no los tableros', () => {
  const puntos = marcados({ base: 5, pie: 4.5 }, casa('a', 0, { ...PUERTA, fondo: 0.3 }));
  for (const { y, v } of puntos) expect(v).toBeCloseTo((y - 5) / 2);
  expect(Math.min(...puntos.map(({ v }) => v))).toBeLessThan(0);
});

test('cada casa conserva su dibujo', () => {
  const puntos = marcados(
    { base: 0, pie: 0 },
    casa('a', 0, PUERTA),
    casa('b', 30, { ...PUERTA, hoja: 'otra' }),
  );
  for (const { x, parte } of puntos) expect(parte).toBe(x < 15 ? -2 : -3);
  expect(new Set(puntos.map(({ parte }) => parte)).size).toBe(2);
});

test('sin dibujo no cambia nada', () => {
  const { hoja: _, ...lisa } = PUERTA;
  expect(marcados({ base: 0, pie: 0 }, casa('a', 0, lisa))).toEqual([]);
});

const TABLERO: Hoja = {
  ...LISA,
  piezas: [
    { tipo: 'tablero', en: [0.2, 0.2, 0.6, 1.4] },
    { tipo: 'otro', en: [0.4, 0.9, 0.2, 0.2], redonda: true },
  ],
};
/** La claridad y el segundo color en un sitio de la hoja, de 0 a 1. */
const leer = (datos: Uint8Array, x: number, y: number) => {
  const { ancho, alto } = PUNTOS_DE_HOJA;
  const donde = (Math.floor(y * alto) * ancho + Math.floor(x * ancho)) * 2;
  return { claridad: (datos[donde] ?? 0) / NEUTRO_DE_HOJA, otro: (datos[donde + 1] ?? 0) / 255 };
};

test('el tablero se ve hundido: sombra arriba y luz abajo', () => {
  const datos = pintarHoja(TABLERO);
  const [arriba, abajo] = [leer(datos, 0.3, 0.795), leer(datos, 0.3, 0.105)];
  expect(arriba.claridad).toBeLessThan(0.6);
  expect(abajo.claridad).toBeGreaterThan(1.3);
});

test('la argolla es redonda y lleva el segundo color', () => {
  const datos = pintarHoja(TABLERO);
  expect(leer(datos, 0.5, 0.5).otro).toBe(1);
  expect(leer(datos, 0.41, 0.455).otro).toBe(0);
});

test('en promedio la madera no cambia de tono: de lejos se ve igual', () => {
  const datos = pintarHoja(TABLERO);
  let [suma, peso] = [0, 0];
  for (let i = 0; i < datos.length; i += 2) {
    const madera = 1 - (datos[i + 1] ?? 0) / 255;
    suma += ((datos[i] ?? 0) / NEUTRO_DE_HOJA) * madera;
    peso += madera;
  }
  expect(suma / peso).toBeCloseTo(1, 1);
});
