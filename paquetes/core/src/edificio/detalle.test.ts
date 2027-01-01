import { describe, expect, test } from 'vitest';
import type { Detalle, Estilo, Rumbo } from '../ciudad/contrato.ts';
import { Malla } from '../malla/malla.ts';
import { type Anillo, orientar } from '../malla/poligonos.ts';
import { SIN_COLOR } from '../pruebas/ciudad.ts';
import { ponerDetalles } from './detalle.ts';
import { buscarTramos, elMasLargo } from './tramo.ts';

const MURO = 1;
const VANO = 2;
const HIERRO = 3;
const PIEDRA = 4;
const estilo: Estilo = {
  pisosPorDefecto: 2,
  alturaPiso: 4,
  colores: { ...SIN_COLOR, muro: MURO, carpinteria: VANO, hierro: HIERRO, piedra: PIEDRA },
};

/** Un cuadrado de 10 m con el centro en el origen. */
const [contorno = []] = orientar([
  [
    { x: -5, z: -5 },
    { x: 5, z: -5 },
    { x: 5, z: 5 },
    { x: -5, z: 5 },
  ] satisfies Anillo,
]);

function dibujar(mira: Rumbo, detalles: readonly Detalle[], miras: readonly Rumbo[] = [mira]) {
  const malla = new Malla();
  const tramo = elMasLargo(buscarTramos(contorno, mira));
  if (!tramo) throw new Error('El cuadrado mira a los cuatro lados');
  ponerDetalles(malla, tramo, detalles, miras, estilo);
  return Array.from({ length: malla.posiciones.length / 3 }, (_, i) => ({
    x: malla.posiciones[i * 3] ?? 0,
    y: malla.posiciones[i * 3 + 1] ?? 0,
    z: malla.posiciones[i * 3 + 2] ?? 0,
    color: Math.round((malla.colores[i * 3 + 2] ?? 0) * 255),
  }));
}
const promedio = (valores: number[]) => valores.reduce((a, b) => a + b, 0) / valores.length;
const alturas = (puntos: { y: number }[]) => puntos.map(({ y }) => y);

const vano = { tipo: 'vano', en: [3], ancho: 1, base: 1, alto: 2 } as const;

// Quien mira la cara norte ve hacia el sur, así que su derecha es el occidente.
test.each([
  ['norte', 'x', -3],
  ['sur', 'x', 3],
  ['oriente', 'z', -3],
  ['occidente', 'z', 3],
] as const)(
  'un puesto positivo queda a la derecha de quien mira al frente %s',
  (mira, eje, donde) => {
    const puntos = dibujar(mira, [vano]).filter(({ color }) => color === VANO);
    expect(promedio(puntos.map((punto) => punto[eje]))).toBeCloseTo(donde);
  },
);

describe('vanos', () => {
  test.each(['recto', 'arco', 'rebajado'] as const)('el alto incluye la curva: %s', (forma) => {
    const y = alturas(dibujar('norte', [{ ...vano, forma }]));
    expect(Math.min(...y)).toBeCloseTo(1);
    expect(Math.max(...y)).toBeCloseTo(3);
  });

  test('el marco rodea una ventana y deja abierta una puerta', () => {
    const marco = { ancho: 0.25 };
    const bordeDe = (base: number) =>
      alturas(dibujar('norte', [{ ...vano, base, marco }]).filter(({ color }) => color === PIEDRA));
    expect(Math.min(...bordeDe(1))).toBeCloseTo(0.75);
    expect(Math.max(...bordeDe(1))).toBeCloseTo(3.25);
    expect(Math.min(...bordeDe(0))).toBeCloseTo(0);
  });
});

describe('relieves', () => {
  const cornisa = { tipo: 'relieve', base: 4, alto: 0.5, vuelo: 0.3 } as const;
  const largo = (miras: readonly Rumbo[]) => {
    const x = dibujar('norte', [cornisa], miras).map((punto) => punto.x);
    return Math.max(...x) - Math.min(...x);
  };

  test('sin puestos recorre el frente y dobla solo hacia los lados con receta', () => {
    expect(largo(['norte'])).toBeCloseTo(10);
    expect(largo(['norte', 'oriente'])).toBeCloseTo(10.3);
    expect(largo(['norte', 'sur', 'oriente', 'occidente'])).toBeCloseTo(10.6);
  });

  test('los dentículos cuelgan de la cornisa', () => {
    const y = alturas(dibujar('norte', [{ ...cornisa, denticulos: true }]));
    expect(Math.min(...y)).toBeLessThan(4);
    expect(Math.max(...y)).toBeCloseTo(4.5);
  });
});

test('la columna sube justo hasta su alto y la pegada al muro no se mete en él', () => {
  const columna = { tipo: 'columna', en: [0], ancho: 1, base: 0, alto: 8, pedestal: 1 } as const;
  for (const separacion of [0, 1.5]) {
    const puntos = dibujar('norte', [{ ...columna, separacion }]);
    expect(Math.max(...alturas(puntos))).toBeCloseTo(8);
    expect(Math.min(...alturas(puntos))).toBe(0);
    // El muro norte está en z = -5 y la calle queda más al norte.
    expect(Math.max(...puntos.map(({ z }) => z))).toBeLessThanOrEqual(-5 + 1e-6);
  }
});

test('la silueta tiene cuerpo a los dos lados del muro', () => {
  const puntos = [
    [-1, 0],
    [0, 2],
    [1, 0],
  ] as const;
  const z = dibujar('norte', [{ tipo: 'silueta', en: [0], base: 8, puntos, vuelo: 0.2 }]);
  expect(Math.min(...z.map((punto) => punto.z))).toBeCloseTo(-5.2);
  expect(Math.max(...z.map((punto) => punto.z))).toBeGreaterThan(-5);
});

test('la silueta de solo cara es plana y no lleva cantos', () => {
  const puntos = [
    [-1, 0],
    [0, 1],
    [1, 0],
  ] as const;
  const cara = dibujar('norte', [
    { tipo: 'silueta', en: [0], base: 8, puntos, vuelo: 0.2, soloCara: true },
  ]);
  expect(cara).toHaveLength(3);
  for (const { z } of cara) expect(z).toBeCloseTo(-5.2);
});

test('la esfera va sin agujas, y la de una sola marca las medias horas', () => {
  const reloj = { tipo: 'reloj', en: [0], base: 5, radio: 1 } as const;
  const dos = dibujar('norte', [reloj]);
  expect(Math.min(...dos.map(({ z }) => z))).toBeCloseTo(-5.16);
  // Doce marcas de dos triángulos.
  expect(dibujar('norte', [{ ...reloj, agujas: 1 }])).toHaveLength(dos.length + 12 * 6);
});

describe('vanos hondos', () => {
  test('el fondo queda detrás del muro y lo de adentro, contra él', () => {
    const hondo = { ...vano, fondo: 2, dentro: [{ ...vano, en: [0], ancho: 0.4 }] } as const;
    const puntos = dibujar('norte', [hondo]).filter(({ color }) => color === VANO);
    // El muro norte está en z = -5 y hacia adentro crece.
    expect(Math.max(...puntos.map(({ z }) => z))).toBeCloseTo(-3);
    expect(Math.min(...puntos.map(({ z }) => z))).toBeCloseTo(-3.05);
    expect(promedio(puntos.map(({ x }) => x))).toBeCloseTo(-3);
  });

  test('el piso de un vano con marco no parpadea con el peldaño que tiene a su altura', () => {
    const conMarco = { ...vano, base: 0.15, fondo: 0.3, marco: { ancho: 0.3 } } as const;
    const afuera = dibujar('norte', [conMarco]).filter(({ z }) => z < -5.05);
    const adentro = dibujar('norte', [conMarco]).filter(({ z }) => z > -4.95);
    const estaEn = (alto: number) => (punto: { y: number }) => Math.abs(punto.y - alto) < 1e-4;
    expect(afuera.some(estaEn(0.16))).toBe(true);
    expect(adentro.some(estaEn(0.16))).toBe(true);
  });

  test('una moldura corrida no cruza una puerta honda, pero sí una a ras', () => {
    const zocalo = { tipo: 'relieve', base: 0, alto: 0.5, vuelo: 0.05 } as const;
    const puerta = { tipo: 'vano', en: [0], ancho: 2, base: 0, alto: 3 } as const;
    const enLaPuerta = (detalles: readonly Detalle[]) =>
      dibujar('norte', detalles).filter(({ x, z }) => z < -5.01 && Math.abs(x) < 0.99);
    expect(enLaPuerta([zocalo, { ...puerta, fondo: 1 }])).toEqual([]);
    const bordes = dibujar('norte', [zocalo, { ...puerta, fondo: 1 }]).map(({ x }) => Math.abs(x));
    expect(bordes.some((x) => Math.abs(x - 1) < 1e-6)).toBe(true);
  });

  test('un pilar cuadrado cabe entero dentro del portal', () => {
    const pilar = {
      tipo: 'columna',
      forma: 'cuadrada',
      en: [0],
      ancho: 0.6,
      base: 0,
      alto: 4,
      separacion: -1,
    } as const;
    const puntos = dibujar('norte', [pilar]);
    expect(Math.min(...puntos.map(({ z }) => z))).toBeGreaterThan(-5);
    expect(Math.max(...alturas(puntos))).toBeCloseTo(4);
  });
});

describe('barandas', () => {
  const baranda = {
    tipo: 'baranda',
    en: [0],
    ancho: 2,
    base: 4,
    alto: 1,
    material: 'balaustres',
    vuelo: 0,
  } as const;
  /** La cara norte está en z = -5, y hacia la calle z baja. */
  const salidas = (detalle: Detalle) => dibujar('norte', [detalle]).map(({ z }) => -5 - z);

  test.each(['balaustres', 'hierro', 'ovalos'] as const)(
    'a ras no sale del muro: %s',
    (material) => {
      expect(Math.max(...salidas({ ...baranda, material }))).toBeCloseTo(0);
    },
  );

  test.each(['balaustres', 'hierro', 'ovalos'] as const)(
    'un balcón cierra hasta el muro: %s',
    (material) => {
      const puntos = dibujar('norte', [{ ...baranda, material, vuelo: 0.8 }]);
      const arriba = puntos.filter(({ y }) => y > 4.99);
      for (const lado of [-1, 1]) {
        const deEseLado = arriba.filter(({ x }) => Math.abs(x - lado) < 0.01);
        expect(Math.max(...deEseLado.map(({ z }) => z))).toBeCloseTo(-5);
        expect(Math.min(...deEseLado.map(({ z }) => z))).toBeCloseTo(-5.8);
      }
      expect(Math.min(...alturas(puntos))).toBeLessThan(4);
    },
  );

  test('sin pasamanos deja cielo entre los balaustres', () => {
    const contar = (cantidad: number) =>
      dibujar('norte', [{ ...baranda, sinPasamanos: true, cantidad }]).length;
    expect(contar(17)).toBe(17 * contar(1));
  });

  test('la reja de rombos no se sale de su hueco y cabe dentro de un vano hundido', () => {
    const reja = { ...baranda, material: 'rombos' } as const;
    const puntos = dibujar('norte', [reja]);
    const altos = puntos.map(({ y }) => y);
    expect(Math.max(...puntos.map(({ x }) => Math.abs(x)))).toBeLessThanOrEqual(
      reja.ancho / 2 + 1e-6,
    );
    expect(puntos.length).toBeGreaterThan(0);
    expect(Math.min(...altos)).toBeGreaterThanOrEqual(reja.base - 1e-6);
    expect(Math.max(...altos)).toBeLessThanOrEqual(reja.base + reja.alto + 1e-6);
    // Queda apenas delante de la hoja, lejos de los 30 cm que se hunde una ventana.
    expect(Math.max(...salidas(reja))).toBeLessThan(0.1);
  });

  test('los óvalos quedan entre el piso y el pasamanos, sin salirse a los lados', () => {
    const reja = { ...baranda, material: 'ovalos', vuelo: 0.5 } as const;
    const contar = (cantidad: number) => dibujar('norte', [{ ...reja, cantidad }]).length;
    const unOvalo = contar(2) - contar(1);
    expect(unOvalo).toBeGreaterThan(0);
    expect(contar(6) - contar(1)).toBe(5 * unOvalo);
    const frente = dibujar('norte', [reja]).filter(({ y, z }) => y > 4.001 && z < -5.49);
    expect(Math.max(...alturas(frente))).toBeCloseTo(5);
    expect(Math.max(...frente.map(({ x }) => Math.abs(x)))).toBeLessThanOrEqual(1.001);
  });

  test('contra un vano no dibuja la cara de atrás', () => {
    const ventana = { ...vano, en: [0], ancho: 2, base: 4, fondo: 0.3 } as const;
    const sola = dibujar('norte', [baranda]).length;
    const conVentana = dibujar('norte', [ventana, baranda]).length;
    expect(conVentana - dibujar('norte', [ventana]).length).toBeLessThan(sola);
  });
});

test('un adorno mira a la calle y su derecha es la de quien lo mira', () => {
  const caja = { forma: 'caja', centro: [1, 0.5, 2], medidas: [0.2, 1, 0.2], color: 7 } as const;
  const puntos = dibujar('norte', [
    { tipo: 'adorno', en: [0], base: 3, separacion: 0.5, piezas: [caja] },
  ]);
  expect(promedio(puntos.map(({ x }) => x))).toBeCloseTo(-1);
  expect(promedio(puntos.map(({ z }) => z))).toBeCloseTo(-7.5);
  expect(Math.min(...alturas(puntos))).toBeCloseTo(3);
});
