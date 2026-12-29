import type { Detalle, Medida, Pieza } from '@popatown/core';

interface Esquinero {
  /** Dónde termina el frente, hacia la derecha de quien mira. */
  readonly en: number;
  readonly piso: number;
  /** Metros que corre por el frente y por el otro lado de la esquina. */
  readonly frente: number;
  readonly lado: number;
  readonly vuelo: number;
  /** Lo que se le cortó a la esquina en cada lado. */
  readonly chaflan?: number;
  readonly losa: number;
  /** Alto de la losa. */
  readonly grueso?: number;
  readonly baranda: { readonly color: number; readonly grosor: number; readonly cada: number };
  /** Ancho de cada equis de la franja que corre bajo el pasamanos. */
  readonly equis?: number;
  /** Techo propio sobre pies derechos, con su altura desde el piso del balcón. */
  readonly tejadillo?: { readonly alto: number; readonly color: number };
  /** Color de la puerta que abre en el chaflán. */
  readonly puerta?: number;
}

/**
 * Escuadra calada, tabla por tabla: metros desde el pie derecho, metros bajo el tejadillo y ancho.
 * Dos tablas rectas, el arco que las une y dos nervios: lo de en medio queda abierto. Copiada a ojo de la foto.
 */
const CALADO = [
  [
    [0, 0, 0.07],
    [0, 0.85, 0.05],
  ],
  [
    [0, 0, 0.07],
    [0.85, 0, 0.05],
  ],
  [
    [0, 0.82, 0.06],
    [0.12, 0.5, 0.09],
    [0.27, 0.27, 0.1],
    [0.5, 0.12, 0.09],
    [0.82, 0, 0.06],
  ],
  [
    [0.02, 0.44, 0.05],
    [0.15, 0.36, 0.05],
    [0.17, 0.16, 0.06],
  ],
  [
    [0.44, 0.02, 0.05],
    [0.36, 0.15, 0.05],
    [0.16, 0.17, 0.06],
  ],
] as const;

const ALTO = 1;
const LOSA = 0.2;
/** Entre qué alturas va la franja de equis. */
const FRANJA = [0.62, 0.84] as const;

/** Dos rieles delgados y, entre ellos, dos tiras en zigzag que se cruzan. */
function franjaDeEquis(
  [desde, hasta]: readonly [number, number],
  ancho: number,
  barra: number,
  punto: (s: number, y: number) => Medida,
  color: number,
): Pieza[] {
  const [abajo, arriba] = FRANJA;
  const cuantas = Math.round((hasta - desde) / ancho);
  const tira = (alturas: readonly number[]): Pieza => ({
    forma: 'lamina',
    filas: [-barra, barra].map((orilla) =>
      alturas.map((y, i) =>
        punto(desde + (i / (alturas.length - 1)) * (hasta - desde), y + orilla),
      ),
    ),
    color,
  });
  const zigzag = (primera: number, segunda: number) =>
    tira(Array.from({ length: cuantas + 1 }, (_, i) => (i % 2 === 0 ? primera : segunda)));
  return [
    tira([abajo, abajo]),
    tira([arriba, arriba]),
    zigzag(abajo, arriba),
    zigzag(arriba, abajo),
  ];
}

/** Balcón que da la vuelta por la esquina derecha. Va en una sola pieza: dos barandas sueltas no se tocan. */
export function balconEsquinero({
  en,
  piso,
  frente,
  lado,
  vuelo,
  chaflan = 0,
  losa,
  grueso = LOSA,
  baranda: { color, grosor, cada },
  equis,
  tejadillo,
  puerta,
}: Esquinero): Detalle {
  const afuera = chaflan + vuelo;
  const bloque = (
    [x0, x1]: readonly [number, number],
    [y0, y1]: readonly [number, number],
    [z0, z1]: readonly [number, number],
    tono: number,
  ): Pieza => ({
    forma: 'caja',
    centro: [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2],
    medidas: [x1 - x0, y1 - y0, z1 - z0],
    color: tono,
  });
  const barra = (x: number, z: number, alto: number, radio: number): Pieza => ({
    forma: 'tubo',
    puntos: [
      [[x, 0, z], radio],
      [[x, alto, z], radio],
    ],
    lados: 3,
    color,
  });
  const repartir = (desde: number, hasta: number) => {
    const cuantas = Math.round((hasta - desde) / cada);
    return Array.from(
      { length: cuantas },
      (_, i) => desde + ((i + 0.5) / cuantas) * (hasta - desde),
    );
  };
  /** Una escuadra entre un pie derecho y el tejadillo. */
  const calado = ([cx, cy, cz]: Medida, [dx, dz]: readonly [number, number]): Pieza[] => {
    const punto = (lejos: number, baja: number): Medida => [
      cx + dx * lejos,
      cy - baja,
      cz + dz * lejos,
    ];
    return CALADO.map((trazo) => ({
      forma: 'lamina',
      filas: [0, 1].map((orilla) =>
        trazo.map(([lejos, baja, ancho]) => punto(lejos + orilla * ancho, baja + orilla * ancho)),
      ),
      color,
    }));
  };
  const borde = grosor * 2;
  const riel = [ALTO - 0.07, ALTO] as const;
  const [x, z] = [afuera - grosor, vuelo - grosor];

  const piezas: Pieza[] = [
    bloque([-frente, afuera], [-grueso, 0], [0, vuelo], losa),
    bloque([chaflan, afuera], [-grueso, 0], [-lado, 0], losa),
    bloque([-frente, afuera], riel, [vuelo - borde, vuelo], color),
    bloque([afuera - borde, afuera], riel, [-lado, vuelo - borde], color),
    bloque([-frente, -frente + borde], riel, [0, vuelo - borde], color),
    bloque([chaflan, afuera - borde], riel, [-lado, -lado + borde], color),
    ...repartir(-frente, afuera).map((puesto) => barra(puesto, z, ALTO, grosor / 2)),
    ...repartir(-lado, vuelo).map((puesto) => barra(x, puesto, ALTO, grosor / 2)),
  ];
  if (equis !== undefined) {
    const recorrido = (desde: number, hasta: number, punto: (s: number, y: number) => Medida) =>
      franjaDeEquis([desde, hasta], equis, grosor / 2, punto, color);
    piezas.push(
      ...recorrido(-frente, afuera, (s, y) => [s, y, z]),
      ...recorrido(-lado, vuelo, (s, y) => [x, y, s]),
    );
  }
  if (chaflan > 0) piezas.push(bloque([0, chaflan], [-grueso, 0], [-chaflan, 0], losa));
  if (puerta !== undefined) {
    // Sobre la diagonal del chaflán, un dedo por delante del muro.
    const punto = (corrido: number, y: number): Medida => {
      const d = chaflan / 2 + corrido / Math.SQRT2;
      return [d + 0.07, y, -d + 0.07];
    };
    piezas.push({
      forma: 'lamina',
      filas: [0, 2.3].map((y) => [punto(-0.5, y), punto(0.5, y)]),
      color: puerta,
    });
  }
  if (tejadillo) {
    const { alto } = tejadillo;
    const orilla = 0.15;
    const [fuera, arriba] = [afuera + orilla, alto + 0.45];
    piezas.push(
      barra(-frente + grosor, z, alto, grosor),
      barra(x, z, alto, grosor),
      barra(x, -lado + grosor, alto, grosor),
      ...calado([-frente + grosor, alto, z], [1, 0]),
      ...calado([x, alto, z], [-1, 0]),
      ...calado([x, alto, z], [0, -1]),
      ...calado([x, alto, -lado + grosor], [0, 1]),
      {
        forma: 'lamina',
        filas: [
          [
            [-frente - orilla, alto, vuelo + orilla],
            [fuera, alto, vuelo + orilla],
            [fuera, alto, vuelo + orilla],
            [fuera, alto, -lado - orilla],
          ],
          [
            [-frente - orilla, arriba, 0],
            [0, arriba, 0],
            [chaflan, arriba, -chaflan],
            [chaflan, arriba, -lado - orilla],
          ],
        ],
        color: tejadillo.color,
      },
    );
  }
  return { tipo: 'adorno', en: [en], base: piso, piezas };
}
