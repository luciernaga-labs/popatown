import type { Detalle, Medida, Pieza } from '@popatown/core';

interface EnChaflan {
  /** Dónde empieza el chaflán: la punta derecha del frente. */
  readonly en: number;
  /** Lo que se le cortó a la esquina en cada lado. */
  readonly corte: number;
  readonly piso: number;
  /** Metros que el balcón sigue por cada calle. */
  readonly lado: number;
  readonly vuelo: number;
  readonly losa: number;
  readonly hierro: number;
  /** Paños del chaflán, uno sobre otro: ancho, alturas desde la calle y color. */
  readonly panos: readonly {
    readonly ancho: number;
    readonly entre: readonly [number, number];
    readonly color: number;
  }[];
}

const ALTO = 1;
/** La losa va en tres molduras: qué parte del vuelo toma cada una y entre qué alturas. */
const MOLDURAS = [
  [1, 0, -0.16],
  [0.8, -0.16, -0.3],
  [0.55, -0.3, -0.44],
] as const;

/**
 * Balcón corrido que sigue una esquina cortada en diagonal, con lo que se ve en el chaflán. Va en una pieza porque los
 * frentes solo miran a los cuatro lados.
 */
export function balconDeChaflan({
  en,
  corte,
  piso,
  lado,
  vuelo,
  losa,
  hierro,
  panos,
}: EnChaflan): Detalle {
  /** El borde del balcón, de la punta de una calle a la de la otra, a `sale` metros del muro. */
  const borde = (sale: number): readonly (readonly [number, number])[] => {
    const doblez = sale * (Math.SQRT2 - 1);
    return [
      [-lado, 0],
      [-lado, sale],
      [doblez, sale],
      [corte + sale, doblez - corte],
      [corte + sale, -corte - lado],
      [corte, -corte - lado],
    ];
  };
  const fila = (sale: number, y: number): Medida[] => borde(sale).map(([x, z]) => [x, y, z]);
  const hacia = vuelo - 0.04;
  const tramos = borde(hacia)
    .slice(0, -1)
    .map((a, i) => [a, borde(hacia)[i + 1] ?? a] as const);
  const barrotes = tramos.flatMap(([[x0, z0], [x1, z1]]) => {
    const cuantos = Math.max(1, Math.round(Math.hypot(x1 - x0, z1 - z0) / 0.36));
    return Array.from({ length: cuantos }, (_, i): Pieza => {
      const [x, z] = [x0 + ((x1 - x0) * i) / cuantos, z0 + ((z1 - z0) * i) / cuantos];
      return {
        forma: 'tubo',
        puntos: [
          [[x, 0, z], 0.015],
          [[x, ALTO, z], 0.015],
        ],
        lados: 3,
        color: hierro,
      };
    });
  });
  /** Sobre la diagonal: metros desde su centro, altura y cuánto sale. */
  const enDiagonal = (corrido: number, y: number, sale: number): Medida => [
    corte / 2 + (corrido + sale) / Math.SQRT2,
    y,
    -corte / 2 + (sale - corrido) / Math.SQRT2,
  ];
  return {
    tipo: 'adorno',
    en: [en],
    base: piso,
    piezas: [
      { forma: 'lamina', filas: [fila(0, 0), fila(vuelo, 0)], color: losa },
      ...MOLDURAS.map(
        ([parte, arriba, abajo]): Pieza => ({
          forma: 'lamina',
          filas: [fila(vuelo * parte, arriba), fila(vuelo * parte, abajo), fila(0, abajo)],
          color: losa,
        }),
      ),
      ...[0.08, ALTO].map(
        (y): Pieza => ({
          forma: 'tubo',
          puntos: fila(hacia, y).map((punto) => [punto, 0.03] as const),
          lados: 3,
          color: hierro,
        }),
      ),
      ...barrotes,
      ...panos.map(
        ({ ancho, entre: [abajo, arriba], color }, i): Pieza => ({
          forma: 'lamina',
          filas: [abajo, arriba].map((y) =>
            [-ancho / 2, ancho / 2].map((corrido) => enDiagonal(corrido, y - piso, 0.03 * (i + 1))),
          ),
          color,
        }),
      ),
    ],
  };
}
