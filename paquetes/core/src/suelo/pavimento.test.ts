import { expect, test } from 'vitest';
import type { Ciudad, Coordenada, Estilo, Transito, Via } from '../ciudad/contrato.ts';
import { Malla } from '../malla/malla.ts';
import { type Anillo, giro } from '../malla/poligonos.ts';
import { en, proyeccion } from '../pruebas/ciudad.ts';
import {
  franjasDeCalzada,
  POR_GASTO,
  POR_SEMILLA,
  repartirEnFranjas,
  SIN_RUMBO,
} from './pavimento.ts';
import { repartirSuelo } from './repartir.ts';
import { type CalzadaPuesta, empezarSuelo, ponerSuelo } from './suelo.ts';

const transito: Transito = { sentido: 'ida', velocidad: 5 };
const via = (id: string, puntos: readonly Coordenada[], resto: Partial<Via> = {}): Via => ({
  id,
  trazado: puntos,
  ancho: 6,
  transito,
  ...resto,
});
const area = (anillos: readonly Anillo[]) =>
  Math.abs(anillos.reduce((suma, anillo) => suma + giro(anillo) / 2, 0));

/** La franja que tiene ese punto sobre su eje. */
const medirEn = (vias: readonly Via[], x: number, z: number) => {
  const punto = { x, z };
  const zona = [
    { x: x - 0.1, z: z - 0.1 },
    { x: x + 0.1, z: z - 0.1 },
    { x: x + 0.1, z: z + 0.1 },
    { x: x - 0.1, z: z + 0.1 },
  ];
  const [pedazo] = repartirEnFranjas([zona], franjasDeCalzada(vias, proyeccion));
  return pedazo?.franja?.medir(punto) ?? SIN_RUMBO;
};

test('cuenta los metros desde el cruce y hasta el que sigue, y a qué lado del eje', () => {
  const vias = [
    via('larga', [en(-100, 0), en(100, 0)]),
    via('atraviesa', [en(-40, -80), en(-40, 80)]),
    via('otra', [en(60, -80), en(60, 80)]),
  ];
  const [desde, alLado, seccion, faltan] = medirEn(vias, 0, 1);
  expect(desde).toBeCloseTo(40, 1);
  expect(faltan).toBeCloseTo(60, 1);
  expect(alLado).toBeCloseTo(1, 1);
  expect(seccion % POR_SEMILLA).toBe(3);
});

test('donde solo cambia el ancho no hay cruce: la cuenta sigue, aunque una vaya al revés', () => {
  const partida = [
    via('a', [en(-100, 0), en(0, 0)]),
    via('b', [en(100, 0), en(1, 0.5)], { ancho: 8 }),
    via('cruza', [en(-60, -80), en(-60, 80)]),
  ];
  const [antes, despues] = [medirEn(partida, -5, 0), medirEn(partida, 20, 0)];
  // La cadena puede ir en cualquiera de los dos sentidos, pero sin volver a empezar.
  const alCruce = ([desde, , , faltan]: typeof antes) => Math.min(desde, faltan);
  expect(alCruce(antes)).toBeCloseTo(55, 0);
  expect(alCruce(despues)).toBeCloseTo(80, 0);
});

test('una entrada sin tránsito no corta la calle', () => {
  const vias = [
    via('calle', [en(-100, 0), en(100, 0)]),
    { id: 'garaje', trazado: [en(0, 0), en(0, 30)], ancho: 4 },
    via('cruza', [en(-60, -80), en(-60, 80)]),
  ];
  expect(medirEn(vias, 20, 0)[0]).toBeCloseTo(80, 1);
});

test('el concreto va marcado, y en el cruce manda el asfalto', () => {
  const vias = [
    via('concreto', [en(0, -80), en(0, 80)], { pavimento: 'concreto', ancho: 9 }),
    via('asfalto', [en(-80, 0), en(80, 0)]),
  ];
  expect(medirEn(vias, 0, 40)[2]).toBeLessThan(0);
  expect(medirEn(vias, 0, 0)[2]).toBeGreaterThan(0);
});

test('el gasto viaja con la semilla sin cambiarla, y solo en su cuadra', () => {
  const seccion = (gasto?: Via['gasto']) => {
    const vias = [
      via('una', [en(-100, 0), en(0, 0)], gasto && { gasto }),
      via('otra', [en(0, 0), en(100, 0)]),
      via('cruza', [en(0, -80), en(0, 80)]),
    ];
    return [-50, 50].map((x) => medirEn(vias, x, 0)[2]);
  };
  const [normal = 0, vecina] = seccion();
  expect(normal).toBeLessThan(POR_GASTO);
  expect(seccion('gastado')).toEqual([normal + POR_GASTO, vecina]);
  expect(seccion('roto')).toEqual([normal + POR_GASTO * 2, vecina]);
});

test('repartir la calzada no le quita ni le suma área, ni en una curva cerrada', () => {
  const vueltas = Array.from({ length: 13 }, (_, i) => {
    const angulo = (i / 12) * Math.PI * 2;
    return en(Math.cos(angulo) * 18, Math.sin(angulo) * 18);
  });
  const vias = [via('anillo', vueltas), via('entra', [en(80, 5), en(18, 0)])];
  const zona = [
    { x: -40, z: -40 },
    { x: 60, z: -40 },
    { x: 60, z: 40 },
    { x: -40, z: 40 },
  ];
  const pedazos = repartirEnFranjas([zona], franjasDeCalzada(vias, proyeccion));
  expect(pedazos.length).toBeGreaterThan(12);
  expect(pedazos.reduce((suma, { anillos }) => suma + area(anillos), 0)).toBeCloseTo(8000, 0);
});

const colores = {
  ...{ cielo: 0, suelo: 1, via: 2, muro: 0, techo: 0, carpinteria: 0, hierro: 0, piedra: 3 },
};
const estilo: Estilo = { pisosPorDefecto: 2, alturaPiso: 3, colores };
const ciudad: Pick<Ciudad, 'edificios' | 'vias' | 'suelos'> = {
  edificios: [],
  vias: [
    via('una', [en(-60, 0), en(60, 0)]),
    via('otra', [en(0, -60), en(0, 60)], { pavimento: 'concreto' }),
  ],
  suelos: [
    {
      id: 'raya',
      superficie: 'calzada',
      nivel: -0.15,
      contorno: [en(20, -1), en(30, -1), en(30, 1), en(20, 1)],
      dibujo: { cual: 'raya', eje: [en(20, 0), en(30, 0)] },
    },
  ],
};
const dibujos = {
  raya: {
    tipo: 'rayas',
    ancho: 2,
    cada: 4,
    rayas: [{ entre: [0, 2], pinta: 2 }],
    pintura: 0xffffff,
    gasto: 0.3,
  },
} as const;

test('la calzada sale aparte con sus datos, y entre las dos mallas cubren lo mismo que una', () => {
  const partes = repartirSuelo(
    { ...ciudad, estilo, origen: [0, 0] } as unknown as Ciudad,
    proyeccion,
  );
  const arriba = ({ posiciones, normales }: Malla) => {
    let suma = 0;
    for (let i = 0; i < posiciones.length; i += 9) {
      if (normales[i + 1] !== 1) continue;
      const [x = 0, , z = 0, bx = 0, , bz = 0, cx = 0, , cz = 0] = posiciones.slice(i, i + 9);
      suma += Math.abs((bx - x) * (cz - z) - (bz - z) * (cx - x)) / 2;
    }
    return suma;
  };
  const entera = new Malla();
  ponerSuelo(entera, partes, estilo, dibujos);

  const resto = new Malla();
  const calzada: CalzadaPuesta = { malla: new Malla(), tendido: [], vias: [] };
  const franjas = franjasDeCalzada(ciudad.vias, proyeccion);
  const conConcreto = { ...estilo, pavimento: { concreto: 0x0000ff } };
  empezarSuelo(partes, conConcreto, dibujos, undefined, [], franjas)(resto, [], undefined, calzada);
  const { posiciones, colores: tonos } = calzada.malla;
  expect(calzada.tendido).toHaveLength(posiciones.length);
  expect(calzada.vias).toHaveLength((posiciones.length / 3) * 4);
  expect((arriba(resto) + arriba(calzada.malla)) / arriba(entera)).toBeCloseTo(1, 5);
  expect(posiciones.every((dato, i) => i % 3 !== 1 || Math.abs(dato + 0.15) < 1e-9)).toBe(true);
  const deConcreto = tonos.flatMap((_, i) => (i % 3 === 0 && tonos[i + 2] === 1 ? [i / 3] : []));
  expect(deConcreto.length).toBeGreaterThan(0);
  expect(deConcreto.every((i) => (calzada.vias[i * 4 + 2] ?? 0) < 0)).toBe(true);
  expect(new Set(calzada.tendido.filter((_, i) => i % 3 === 2))).toEqual(new Set([-1, 0]));
});
