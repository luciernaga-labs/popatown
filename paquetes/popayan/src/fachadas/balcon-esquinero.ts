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
  readonly baranda: { readonly color: number; readonly grosor: number; readonly cada: number };
  /** Techo propio sobre pies derechos, con su altura desde el piso del balcón. */
  readonly tejadillo?: { readonly alto: number; readonly color: number };
  /** Color de la puerta que abre en el chaflán. */
  readonly puerta?: number;
}

const ALTO = 1;
const LOSA = 0.2;

/** Balcón que da la vuelta por la esquina derecha. Va en una sola pieza: dos barandas sueltas no se tocan. */
export function balconEsquinero({
  en,
  piso,
  frente,
  lado,
  vuelo,
  chaflan = 0,
  losa,
  baranda: { color, grosor, cada },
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
  const borde = grosor * 2;
  const riel = [ALTO - 0.07, ALTO] as const;
  const [x, z] = [afuera - grosor, vuelo - grosor];

  const piezas: Pieza[] = [
    bloque([-frente, afuera], [-LOSA, 0], [0, vuelo], losa),
    bloque([chaflan, afuera], [-LOSA, 0], [-lado, 0], losa),
    bloque([-frente, afuera], riel, [vuelo - borde, vuelo], color),
    bloque([afuera - borde, afuera], riel, [-lado, vuelo - borde], color),
    bloque([-frente, -frente + borde], riel, [0, vuelo - borde], color),
    bloque([chaflan, afuera - borde], riel, [-lado, -lado + borde], color),
    ...repartir(-frente, afuera).map((puesto) => barra(puesto, z, ALTO, grosor / 2)),
    ...repartir(-lado, vuelo).map((puesto) => barra(x, puesto, ALTO, grosor / 2)),
  ];
  if (chaflan > 0) piezas.push(bloque([0, chaflan], [-LOSA, 0], [-chaflan, 0], losa));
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
