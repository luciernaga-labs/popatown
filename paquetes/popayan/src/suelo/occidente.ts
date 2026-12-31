import {
  crearProyeccion,
  crearTerreno,
  engrosar,
  type Punto,
  type Suelo,
  type Via,
} from '@popatown/core';
import { ORIGEN } from '../origen.ts';
import { terreno } from '../terreno.ts';
import { AGUA, coordenada, type Metros, orillas, prado, zona } from './humilladero.ts';

// El río Molino entre la carrera 9 y la calle 1, y el lote vacío al sur de la Casa de la Moneda. El curso del río y
// el contorno del lote salen de OpenStreetMap; las alturas y los anchos son estimados. En metros desde el parque: x
// al oriente, z al sur.

const { terrenoEn } = crearTerreno(terreno, crearProyeccion(ORIGEN));

/** El agua se corta en cada puente: por encima pasa la calle. */
export const RIO: readonly { readonly eje: readonly Metros[]; readonly cota: number }[] = [
  {
    eje: [
      [-149.5, -354.9],
      [-159.2, -358.3],
      [-173.1, -364.4],
      [-191.5, -376.2],
      [-202.2, -398.6],
      [-209.9, -415.9],
      [-218.1, -428],
      [-232.7, -436.1],
      [-262.4, -432.3],
      [-306.3, -437],
      [-314.6, -440],
    ],
    cota: -11.8,
  },
  {
    eje: [
      [-326.2, -444.3],
      [-328.8, -445.2],
      [-366.2, -456.1],
      [-384.5, -466.1],
      [-412, -472.9],
    ],
    cota: -12.6,
  },
];
const ANCHO_DEL_RIO = 5.4;
/** Metros del prado que baja a las dos orillas. Lo que quede bajo una casa no se ve. */
const ANCHO_DEL_PRADO = 34;

/** Lo que da a la calle 4 y a la carrera 11, hasta la esquina de la Casa de la Moneda. Solo esto lleva muro. */
const FRENTE_DEL_LOTE: readonly Metros[] = [
  [-360.3, -179.6],
  [-398.9, -192.2],
  [-401.2, -193.8],
  [-402.3, -196.5],
  [-401.9, -199.2],
  [-389.1, -234.1],
  [-387, -233.4],
];
/** Por el norte lo cierra la Casa de la Moneda y por el oriente, la casa vecina. */
const LOTE: readonly Metros[] = [
  ...FRENTE_DEL_LOTE,
  [-346.8, -219.8],
  [-351.3, -206.4],
  [-355.5, -194.1],
];

/** El pasto de las orillas y el de los lotes. Las calles se abren paso. */
export const pradosDelOccidente = (vias: readonly Via[]): Suelo[] =>
  prado('occidente', vias, [
    ...engrosar(
      RIO.map(({ eje }) => eje.map(([x, z]): Punto => ({ x, z }))),
      ANCHO_DEL_PRADO,
      'rectas',
    ),
    LOTE.map(([x, z]): Punto => ({ x, z })),
  ]);

const ALTO_DEL_MURO = 2.4;
const GRUESO_DEL_MURO = 0.3;
const LARGO_DEL_PAÑO = 8;

/**
 * Por paños a nivel, como se hace un muro en una calle que baja. Es de ladrillo pintado de blanco: va liso porque
 * un dibujo en los costados de un suelo pone los ladrillos parados.
 */
function muro(id: string, eje: readonly Metros[], color: number): Suelo[] {
  return eje.slice(1).flatMap((b, lado) => {
    const a = eje[lado] ?? b;
    const cuantos = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / LARGO_DEL_PAÑO);
    const en = (parte: number): Punto => ({
      x: a[0] + (b[0] - a[0]) * parte,
      z: a[1] + (b[1] - a[1]) * parte,
    });
    return Array.from({ length: cuantos }, (_, i) => {
      const puntas = [en(i / cuantos), en((i + 1) / cuantos)];
      const cota = Math.max(...puntas.map(terrenoEn)) + ALTO_DEL_MURO;
      return engrosar([puntas], GRUESO_DEL_MURO, 'rectas').map((anillo) =>
        zona(
          `${id}-${lado + 1}-${i + 1}`,
          'piedra',
          anillo.map(({ x, z }): Metros => [x, z]),
          { cota: Math.round(cota * 100) / 100, color },
        ),
      );
    }).flat();
  });
}

/**
 * El andén ancho de la carrera 11, de la calle 4 a la 3. En fotos de Mapillary de 2016 es de adoquín rojizo; el tono
 * es estimado. Se pasa hasta la mitad de la calle, que se abre paso, y por el otro lado llega al muro.
 */
const ADOQUIN_DE_LA_MONEDA: readonly Metros[] = [
  ...FRENTE_DEL_LOTE.slice(2, -1),
  [-386.9, -233.4],
  [-364.6, -300.7],
  [-374, -304],
  [-417, -195],
  [-407, -186],
];

/**
 * El parqueadero de la Casa de la Moneda. El contorno, la entrada y la salida son de OpenStreetMap; el muro blanco, la
 * portería y el andén ancho de adoquín se ven en fotos de Mapillary de 2017. El sitio exacto de la portería, las
 * alturas y los tonos son estimados.
 */
const PARQUEADERO: readonly Metros[] = [
  [-320.8, -296.8],
  [-345.8, -305.2],
  [-349.1, -306.5],
  [-352.5, -307.8],
  [-343.9, -331.5],
  [-341.2, -339.5],
  [-330.1, -370.9],
  [-296.3, -358.1],
  [-308.2, -328.5],
];
/** Empieza después de la salida de carros. */
const FRENTE_DEL_PARQUEADERO: readonly Metros[] = [
  [-336.9, -351.7],
  [-330.1, -370.9],
  [-319.5, -366.9],
];
const PORTERIA: readonly Metros[] = [
  [-338.3, -347.8],
  [-335.9, -347],
  [-334.4, -351.2],
  [-336.8, -352],
];
/** Como el de la cuadra de atrás: pasa hasta la mitad de la calle, que se abre paso. */
const ADOQUIN_DEL_PARQUEADERO: readonly Metros[] = [
  [-360.4, -299.3],
  [-348.2, -333],
  [-343.9, -331.5],
  [-341.2, -339.5],
  [-330.1, -370.9],
  [-347.2, -371],
  [-349.4, -365.3],
  [-373.6, -303.7],
];

export const suelosDelOccidente: readonly Suelo[] = [
  zona('adoquin-de-la-moneda', 'anden', ADOQUIN_DE_LA_MONEDA, {
    color: 0xa07b6e,
    dibujo: {
      cual: 'ladrillito',
      eje: [coordenada([-417, -195]), coordenada([-374, -304])],
    },
  }),
  ...muro('muro-del-lote', FRENTE_DEL_LOTE, 0xebe6db),
  zona('adoquin-del-parqueadero', 'anden', ADOQUIN_DEL_PARQUEADERO, {
    color: 0xa07b6e,
    dibujo: {
      cual: 'ladrillito',
      eje: [coordenada([-373.6, -303.7]), coordenada([-349.4, -365.3])],
    },
  }),
  zona('parqueadero-de-la-moneda', 'piedra', PARQUEADERO, { color: 0x84827d }),
  ...muro('muro-del-parqueadero', FRENTE_DEL_PARQUEADERO, 0xf1eee6),
  zona('porteria-del-parqueadero', 'piedra', PORTERIA, {
    cota:
      Math.round((Math.max(...PORTERIA.map(([x, z]) => terrenoEn({ x, z }))) + 2.9) * 100) / 100,
    color: 0xf1eee6,
  }),
  ...RIO.map(({ eje, cota }, i) =>
    zona(
      `rio-molino-${i + 5}`,
      'agua',
      orillas(eje, ANCHO_DEL_RIO, i === RIO.length - 1 ? { alFinal: [0.15, 0.7] } : {}),
      { cota, color: AGUA },
    ),
  ),
];
