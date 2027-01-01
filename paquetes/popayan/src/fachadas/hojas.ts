import type { Detalle, Hoja, PiezaDeHoja } from '@popatown/core';

// Puertas y ventanas de la calle 4, entre las carreras 8 y 9. El reparto de tableros, el vidrio de los balcones, el portón
// de tableros altos y la puerta metálica con rejilla se vieron en un video propio del proyecto (31-12-2026). El postigo,
// los herrajes y las medidas son estimados.

const HIERRO_VIEJO = 0x17120f;
const VIDRIO = 0x2b343c;
/** Metros. Con menos, de lejos no quedan ni dos puntos y la línea titila. */
const JUNTA = 0.022;

type Caja = PiezaDeHoja['en'];

const ranura = (...en: Caja): PiezaDeHoja => ({ tipo: 'ranura', en });
const otro = (...en: Caja): PiezaDeHoja => ({ tipo: 'otro', en });
const redonda = (x: number, y: number, lado: number): PiezaDeHoja => ({
  tipo: 'otro',
  en: [x - lado / 2, y - lado / 2, lado, lado],
  redonda: true,
});

/** La línea donde la hoja topa con su marco: a los lados y arriba. */
const marco = (ancho: number, alto: number, grueso: number): readonly PiezaDeHoja[] => [
  ranura(grueso, 0, JUNTA, alto - grueso),
  ranura(ancho - grueso - JUNTA, 0, JUNTA, alto - grueso),
  ranura(grueso, alto - grueso - JUNTA, ancho - grueso * 2, JUNTA),
];

/** Tableros en filas de ese alto, de abajo arriba, con madera de por medio. */
function tableros(
  [x0, y0, ancho, alto]: Caja,
  columnas: number,
  filas: readonly number[],
  madera: number,
): readonly PiezaDeHoja[] {
  const total = filas.reduce((suma, una) => suma + una, 0);
  const libre = { x: ancho - madera * (columnas + 1), y: alto - madera * (filas.length + 1) };
  const suAncho = libre.x / columnas;
  let y = y0 + madera;
  return filas.flatMap((fila) => {
    const suAlto = (fila / total) * libre.y;
    const abajo = y;
    y += suAlto + madera;
    return Array.from(
      { length: columnas },
      (_, i): PiezaDeHoja => ({
        tipo: 'tablero',
        en: [x0 + madera + i * (suAncho + madera), abajo, suAncho, suAlto],
      }),
    );
  });
}

/** Tres bisagras de cinta a cada lado. */
const bisagras = (ancho: number, alto: number, grueso: number): readonly PiezaDeHoja[] =>
  [0.14, 0.5, 0.84].flatMap((parte) => [
    otro(grueso, alto * parte, 0.16, 0.035),
    otro(ancho - grueso - 0.16, alto * parte, 0.16, 0.035),
  ]);

function puertaDeDosHojas(): Hoja {
  const [ancho, alto, grueso] = [1.2, 2.7, 0.06];
  const mitad = ancho / 2;
  const filas = [0.5, 0.8, 0.7, 0.35];
  return {
    ancho,
    alto,
    otro: HIERRO_VIEJO,
    piezas: [
      ...tableros([grueso, 0.06, mitad - grueso, alto - grueso - 0.1], 1, filas, 0.085),
      ...tableros([mitad, 0.06, mitad - grueso, alto - grueso - 0.1], 1, filas, 0.085),
      ...marco(ancho, alto, grueso),
      ranura(mitad - JUNTA / 2, 0, JUNTA, alto - grueso),
      redonda(mitad - 0.065, 1.16, 0.075),
      redonda(mitad + 0.065, 1.16, 0.075),
      otro(mitad + 0.04, 0.93, 0.05, 0.11),
    ],
  };
}

function portonConPostigo(): Hoja {
  const [ancho, alto, grueso] = [2.2, 2.9, 0.07];
  const mitad = ancho / 2;
  const hoja = mitad - grueso;
  const postigo = { x: mitad + 0.1, ancho: 0.8, alto: 1.95 };
  const arriba = postigo.alto + 0.06;
  return {
    ancho,
    alto,
    otro: HIERRO_VIEJO,
    piezas: [
      // Abajo cuadrados y arriba altos, como el del garaje.
      ...tableros([grueso, 0.06, hoja, alto - grueso - 0.1], 2, [0.5, 1.15, 0.75], 0.1),
      ...tableros([postigo.x, 0.06, postigo.ancho, postigo.alto - 0.08], 2, [0.5, 1.15], 0.09),
      ...tableros([mitad, arriba, hoja, alto - grueso - arriba - 0.04], 2, [1], 0.1),
      ...marco(ancho, alto, grueso),
      ranura(mitad - JUNTA / 2, 0, JUNTA, alto - grueso),
      ranura(postigo.x, 0.05, JUNTA, postigo.alto),
      ranura(postigo.x + postigo.ancho, 0.05, JUNTA, postigo.alto),
      ranura(postigo.x, postigo.alto + 0.05, postigo.ancho + JUNTA, JUNTA),
      ...bisagras(ancho, alto, grueso),
      redonda(mitad - 0.09, 1.25, 0.11),
      redonda(postigo.x + 0.07, 1.1, 0.075),
    ],
  };
}

function contraventana(): Hoja {
  const [ancho, alto, grueso] = [1.2, 2.1, 0.06];
  const mitad = ancho / 2;
  const filas = [1, 1, 1, 1];
  const caja = (x: number): Caja => [x, grueso, mitad - grueso, alto - grueso * 2];
  return {
    ancho,
    alto,
    otro: HIERRO_VIEJO,
    piezas: [
      ...tableros(caja(grueso), 1, filas, 0.07),
      ...tableros(caja(mitad), 1, filas, 0.07),
      ...marco(ancho, alto, grueso),
      ranura(grueso, grueso - JUNTA, ancho - grueso * 2, JUNTA),
      ranura(mitad - JUNTA / 2, grueso, JUNTA, alto - grueso * 2),
      otro(mitad + 0.02, alto * 0.45, 0.035, 0.16),
    ],
  };
}

function puertaDeBalcon(): Hoja {
  const [ancho, alto, grueso] = [1.05, 2.4, 0.06];
  const mitad = ancho / 2;
  const madera = 0.085;
  const [zocalo, vidrio] = [0.72, 0.82];
  const suAncho = mitad - grueso - madera * 1.5;
  const suAlto = (alto - grueso - madera - vidrio - 0.05) / 2;
  const izquierdas = [grueso + madera, mitad + madera / 2];
  return {
    ancho,
    alto,
    otro: VIDRIO,
    refleja: 0.4,
    piezas: [
      ...izquierdas.flatMap((x): PiezaDeHoja[] => [
        { tipo: 'tablero', en: [x, 0.14, suAncho, zocalo - 0.14] },
        // Una línea oscura alrededor hunde el vidrio.
        ranura(x, vidrio, suAncho, suAlto * 2 + 0.05),
        ...[0, 1].map((i) =>
          otro(x + 0.016, vidrio + 0.016 + i * (suAlto + 0.05), suAncho - 0.032, suAlto - 0.032),
        ),
      ]),
      ...marco(ancho, alto, grueso),
      ranura(mitad - JUNTA / 2, 0, JUNTA, alto - grueso),
    ],
  };
}

function puertaMetalica(): Hoja {
  const [ancho, alto, grueso] = [1.3, 2.75, 0.05];
  const [celda, aire] = [0.1, 0.07];
  const rejilla = { y: 2.22, filas: 4 };
  const columnas = Math.floor((ancho - grueso * 2 - 0.06) / celda);
  const x0 = (ancho - columnas * celda) / 2;
  return {
    ancho,
    alto,
    otro: HIERRO_VIEJO,
    piezas: [
      ...Array.from({ length: columnas * rejilla.filas }, (_, i) =>
        otro(
          x0 + (i % columnas) * celda + (celda - aire) / 2,
          rejilla.y + 0.03 + Math.floor(i / columnas) * celda,
          aire,
          aire,
        ),
      ),
      ...marco(ancho, alto, grueso),
      ranura(grueso, rejilla.y - 0.05, ancho - grueso * 2, JUNTA),
      otro(ancho - 0.17, 1, 0.05, 0.2),
    ],
  };
}

/** Los dibujos, por nombre. Cada uno ocupa una capa de la textura. */
export const hojas = {
  'dos-hojas': puertaDeDosHojas(),
  porton: portonConPostigo(),
  contraventana: contraventana(),
  balcon: puertaDeBalcon(),
  metalica: puertaMetalica(),
} satisfies Readonly<Record<string, Hoja>>;

/** Les pone ese dibujo a los vanos de la lista y, si viene, otro color de madera. Lo demás queda igual. */
export const conHoja = (
  hoja: keyof typeof hojas,
  detalles: readonly Detalle[],
  color?: number,
): readonly Detalle[] =>
  detalles.map((detalle) =>
    detalle.tipo === 'vano' ? { ...detalle, hoja, ...(color !== undefined && { color }) } : detalle,
  );

/** La madera barnizada de los balcones y la oscura de los portones. */
export const MADERA_CLARA = 0x84583f;
export const MADERA_OSCURA = 0x5d4336;
