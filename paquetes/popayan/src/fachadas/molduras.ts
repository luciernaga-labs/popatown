import type { Detalle, Medida, Pieza } from '@popatown/core';

// Lo que hace falta para un frente barroco y no traen los demás detalles: cornisas que se quiebran y bordes curvos.

export type Linea = readonly (readonly [x: number, y: number])[];

/** De 0 a 1, con las dos puntas. */
export const pasos = (tramos: number): readonly number[] =>
  Array.from({ length: tramos + 1 }, (_, i) => i / tramos);

/** Completa una línea que va del centro hacia afuera con su reflejo, de izquierda a derecha. */
export const ambos = (linea: Linea): Linea => [
  ...linea.toReversed().map(([x, y]) => [-x, y] as const),
  ...linea.filter(([x]) => x > 0),
];

/** Media vuelta por encima, de izquierda a derecha. */
export const arco = (radio: number, centro: number, tramos: number, alto = radio): Linea =>
  pasos(tramos).map(
    (parte) =>
      [-radio * Math.cos(parte * Math.PI), centro + alto * Math.sin(parte * Math.PI)] as const,
  );

export const redondo = (radioX: number, radioY = radioX, lados = 12): Linea =>
  Array.from({ length: lados }, (_, i) => {
    const giro = (-i * 2 * Math.PI) / lados;
    return [radioX * Math.cos(giro), radioY * Math.sin(giro)] as const;
  });

export const cuadro = (ancho: number, alto: number): Linea => [
  [-ancho / 2, 0],
  [-ancho / 2, alto],
  [ancho / 2, alto],
  [ancho / 2, 0],
];

export const caja = (
  centro: Medida,
  medidas: Medida,
  color: number,
  tapa?: readonly [number, number],
): Pieza => ({ forma: 'caja', centro, medidas, color, ...(tapa && { tapa }) });

export const torno = (pie: Medida, perfil: Linea, color: number, lados = 8): Pieza => ({
  forma: 'torno',
  pie,
  perfil,
  lados,
  color,
});

export const adorno = (en: readonly number[], base: number, piezas: readonly Pieza[]): Detalle => ({
  tipo: 'adorno',
  en,
  base,
  piezas,
});

/** Una cara lisa pegada al muro, sin cantos. */
export const placa = (
  en: readonly number[],
  base: number,
  puntos: Linea,
  vuelo: number,
  color?: number,
): Detalle => ({
  tipo: 'silueta',
  en,
  base,
  puntos,
  vuelo,
  soloCara: true,
  ...(color !== undefined && { color }),
});

export const silueta = (
  en: readonly number[],
  base: number,
  puntos: Linea,
  vuelo: number,
  color: number,
  fondo = 0,
): Detalle => ({ tipo: 'silueta', en, base, puntos, vuelo, fondo, color });

/**
 * Moldura que sigue un camino y dobla las esquinas a inglete. El camino va de izquierda a derecha por delante, y
 * el perfil lleva cuánto sale y a qué altura; no puede tener entradas.
 */
export function moldura(
  camino: readonly Medida[],
  perfil: Linea,
  color: number,
  cerrado = false,
): Pieza {
  const total = camino.length;
  const haciaAfuera = (i: number) => {
    const [a, b] = [camino[(i + total) % total], camino[(i + 1) % total]];
    if (!a || !b || (!cerrado && (i < 0 || i + 1 >= total))) return undefined;
    const largo = Math.hypot(b[0] - a[0], b[2] - a[2]);
    return { x: (a[2] - b[2]) / largo, z: (b[0] - a[0]) / largo };
  };
  const cortes = camino.map(([x, y, z], i) => {
    const antes = haciaAfuera(i - 1) ?? haciaAfuera(i) ?? { x: 0, z: 1 };
    const luego = haciaAfuera(i) ?? antes;
    const abre = 1 + antes.x * luego.x + antes.z * luego.z;
    return perfil.map(
      ([sale, alto]): Medida => [
        x + ((antes.x + luego.x) / abre) * sale,
        y + alto,
        z + ((antes.z + luego.z) / abre) * sale,
      ],
    );
  });
  const [primero = []] = cortes;
  return { forma: 'casco', cortes: cerrado ? [...cortes, primero] : cortes, color };
}

/**
 * Moldura sobre el filo de un muro que sube y baja, como el de un remate. La línea va de izquierda a derecha, y el
 * perfil lleva cuánto se aleja del filo y cuánto sale del muro.
 */
export function bordear(linea: Linea, perfil: Linea, color: number): Pieza {
  const normal = (i: number) => {
    const [a, b] = [linea[i], linea[i + 1]];
    if (!a || !b) return undefined;
    const largo = Math.hypot(b[0] - a[0], b[1] - a[1]);
    return { x: (a[1] - b[1]) / largo, y: (b[0] - a[0]) / largo };
  };
  const cortes = linea.map(([x, y], i) => {
    const antes = normal(i - 1) ?? normal(i) ?? { x: 0, y: 1 };
    const luego = normal(i) ?? antes;
    // En un pico muy cerrado el inglete se iría lejos.
    const abre = Math.max(0.8, 1 + antes.x * luego.x + antes.y * luego.y);
    return perfil.map(
      ([lejos, sale]): Medida => [
        x + ((antes.x + luego.x) / abre) * lejos,
        y + ((antes.y + luego.y) / abre) * lejos,
        sale,
      ],
    );
  });
  return { forma: 'casco', cortes, color };
}

/** El camino de una cornisa recta que sale un poco más sobre cada columna. Va de izquierda a derecha. */
export const quebrar = (
  desde: number,
  hasta: number,
  columnas: readonly number[],
  { ancho, muro, sale }: { readonly ancho: number; readonly muro: number; readonly sale: number },
): readonly Medida[] => [
  [desde, 0, muro],
  ...columnas.flatMap((x): Medida[] => [
    [x - ancho / 2, 0, muro],
    [x - ancho / 2, 0, sale],
    [x + ancho / 2, 0, sale],
    [x + ancho / 2, 0, muro],
  ]),
  [hasta, 0, muro],
];

export const subir = (camino: readonly Medida[], alto: number): readonly Medida[] =>
  camino.map(([x, y, z]): Medida => [x, y + alto, z]);

/** Remate de piedra en punta, con su base y sus anillos. */
export const pinaculo = (pie: Medida, alto: number, color: number): Pieza =>
  torno(
    pie,
    [
      [0.2 * alto, 0],
      [0.2 * alto, 0.12 * alto],
      [0.12 * alto, 0.2 * alto],
      [0.15 * alto, 0.32 * alto],
      [0.07 * alto, 0.78 * alto],
      [0.1 * alto, 0.86 * alto],
      [0, alto],
    ],
    color,
    4,
  );

interface Columna {
  readonly pie: Medida;
  readonly alto: number;
  readonly radio: number;
  readonly color: number;
  readonly capitel: number;
  /** Lleva tallado el tercio de abajo. */
  readonly tallada?: number;
  /** Menos en las que quedan altas, donde no se notan. */
  readonly lados?: number;
}

/** Columna corintia: basa, fuste, y un capitel que se abre bajo una tabla cuadrada. */
export function columna({
  pie,
  alto,
  radio,
  color,
  capitel,
  tallada,
  lados = 8,
}: Columna): readonly Pieza[] {
  const cabeza = radio * 2.5;
  const cuello = alto - cabeza;
  const talla = tallada === undefined ? 0 : alto * 0.27;
  const [x, y, z] = pie;
  return [
    torno(
      pie,
      [
        [radio * 1.4, 0],
        [radio * 1.4, radio * 0.35],
        [radio * 1.05, radio * 0.6],
        ...(talla ? ([[radio * 1.05, talla]] as const) : []),
        ...(talla ? ([[radio * 1.25, talla + 0.05]] as const) : []),
        [radio, talla + 0.12 + radio * 0.6],
        [radio * 0.88, cuello],
      ],
      color,
      lados,
    ),
    torno(
      pie,
      [
        [radio * 0.9, cuello],
        [radio * 1.3, cuello + cabeza * 0.12],
        [radio * 1.1, cuello + cabeza * 0.4],
        [radio * 1.9, cuello + cabeza * 0.84],
      ],
      capitel,
      lados,
    ),
    caja([x, y + alto - cabeza * 0.08, z], [radio * 3.2, cabeza * 0.16, radio * 3.2], capitel),
    ...(tallada === undefined
      ? []
      : [
          caja(
            [x, y + radio * 0.6 + talla * 0.45, z + radio * 0.95],
            [radio * 1.1, talla * 0.6, radio * 0.4],
            tallada,
            [radio * 0.7, radio * 0.4],
          ),
        ]),
  ];
}
