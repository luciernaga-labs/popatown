import { crearAzar, crearProyeccion, type Punto, type Suelo, type Via } from '@popatown/core';
import { ORIGEN } from '../origen.ts';
import { BORDILLO, circulo, cuadro, pieza } from './baldosas.ts';
import { prohibidoParquear } from './letras.ts';
import {
  alLado,
  atravesada,
  type Calle,
  calleDe,
  EN_LA_CALZADA,
  type EnLaCalle,
  flecha,
  franja,
  gastada,
  RAYA_DE_PARE,
  recuadro,
} from './pintura.ts';
import { AZUL, sillaDeRuedas } from './rampas.ts';

// La carrera 6, de la calle 4 a la 3, como en un video propio del 31-dic-2026, grabado por el andén de la Gobernación.
// Los metros se cuentan desde la calle 4, hacia donde van los carros, y son a ojo, no medidos. El andén del oriente
// solo se ve de lejos: que sea del mismo concreto es estimado.

const { aCoordenada } = crearProyeccion(ORIGEN);

const CARRERA_6 = 'via-172705877';
const CALLE_3 = { occidente: 'via-36979218-teatro', oriente: 'via-36979218-mosquera' } as const;

const CONCRETO = 0x8b8a84;
const TAPA = 0x7b7a75;
const JUNTA = 0x4a4946;

/** Hasta dónde llega la losa del parque. */
const TERMINA_LA_LOSA = 20;
/** Lo que se mete por debajo de los muros: el eje no va paralelo a las casas. */
const HASTA_EL_MURO = 4.4;

/** En metros desde el parque: el paso entre dos casas que cierra la empalizada amarilla, hasta donde ellas terminan. */
export const DETRAS_DE_LA_EMPALIZADA: readonly (readonly [x: number, z: number])[] = [
  [91.2, -84.8],
  [101.6, -81.3],
  [104.6, -85.1],
  [92.4, -89.2],
];

export function andenDeLaCarrera6(vias: readonly Via[]): Suelo[] {
  const calle = calleDe(vias, CARRERA_6);
  const orilla = calle.ancho / 2 + BORDILLO;
  // La calzada de la calle 3 le abre campo a su esquina.
  const fin = calle.largo - 1;
  /** Metros a lo largo y metros del bordillo hacia la Gobernación. */
  const alOccidente = ([avance, adentro]: EnLaCalle): Punto =>
    calle.en([avance, -orilla - adentro]);
  const concreto = (id: string, lado: 1 | -1) => {
    // La hilada empieza en el bordillo: así su junta larga no queda en la mitad del andén.
    const comienzo = lado * orilla;
    const tramo = [TERMINA_LA_LOSA, fin] as const;
    return {
      id: `anden-carrera-6-${id}`,
      superficie: 'anden' as const,
      contorno: [
        ...alLado(calle, lado * (orilla - 0.1), tramo),
        ...alLado(calle, lado * (orilla + HASTA_EL_MURO), tramo).toReversed(),
      ].map(aCoordenada),
      color: CONCRETO,
      dibujo: gastada('concreto-con-juntas', alLado(calle, comienzo, tramo)),
    };
  };
  const tapa = (id: string, [avance, adentro]: EnLaCalle, lado: number, color = TAPA) => [
    pieza(`tapa-carrera-6-${id}-junta`, alOccidente, cuadro(avance, adentro, lado, lado), JUNTA),
    pieza(
      `tapa-carrera-6-${id}`,
      alOccidente,
      cuadro(avance + 0.03, adentro + 0.03, lado - 0.06, lado - 0.06),
      color,
    ),
  ];
  const alOriente = concreto('oriente', 1);
  return [
    concreto('occidente', -1),
    alOriente,
    // El andén se mete unos metros bajo los muros y aquí no hay muro, sino tablas: se acababa en la mitad del paso. En
    // ninguna foto se ve qué hay detrás; que siga el concreto es estimado.
    {
      ...alOriente,
      id: 'paso-carrera-6-empalizada',
      contorno: DETRAS_DE_LA_EMPALIZADA.map(([x, z]) => aCoordenada({ x, z })),
    },
    ...rampaDespintada(alOccidente),
    ...tapa('1', [8.6, 0.25], 0.7),
    ...tapa('2', [10.2, 0.35], 0.6),
    ...tapa('3', [27, 0.55], 0.6),
    ...tapa('4', [63, 0.06], 0.9),
    ...tapa('5', [69, 0.7], 0.7),
    ...tapa('6', [82, 0.5], 0.8, 0xa5a39b),
    pieza('tapa-carrera-6-redonda', alOccidente, circulo([87, 0.9], 0.2), 0x9b9a94),
  ];
}

/** Los pedazos de pintura que quedan en la rampa, losa por losa. */
function rampaDespintada(en: (donde: EnLaCalle) => Punto): Suelo[] {
  const azar = crearAzar(4, 'rampa', 'carrera 6');
  const [desde, largo, ancho, hiladas] = [12.8, 0.3, 0.19, 3];
  const losas = Array.from(
    { length: 15 * hiladas },
    (_, i): EnLaCalle => [desde + Math.floor(i / hiladas) * largo, 0.02 + (i % hiladas) * ancho],
  );
  return [
    ...losas
      .filter(() => azar() < 0.62)
      .map(([x, z], i) =>
        pieza(
          `rampa-carrera-6-${i + 1}`,
          en,
          cuadro(x, z, largo * (0.6 + azar() * 0.36), ancho * (0.7 + azar() * 0.25)),
          AZUL,
        ),
      ),
    // De la silla quedan la rueda y poco más.
    ...sillaDeRuedas('rampa-carrera-6-silla', en, (derecha, arriba) => [
      15 + arriba,
      0.3 - derecha,
    ]).slice(0, 1),
  ];
}

/** Metros desde la calle 4. */
const REJILLA = 20.6;
const PROHIBIDOS = [31, 45, 58, 71, 81];

/** Unas letras antes de la raya de pare se ven en el video, pero no se alcanzan a leer: no se pintan. */
export function senalesDeLaCarrera6(vias: readonly Via[]): Suelo[] {
  const calle = calleDe(vias, CARRERA_6);
  const cruce = calle.en([calle.largo, 0]);
  const antes = calle.en([calle.largo - 1, 0]);
  const cebras = [
    { id: 'parque', linea: atravesada(calle, 24.3) },
    { id: 'sur', linea: atravesada(calle, calle.largo - 6.1) },
    ...Object.entries(CALLE_3).map(([id, via]) => {
      const calle3 = calleDe(vias, via);
      return { id, linea: atravesada(calle3, desdeElCruce(calle3, cruce, 5.6)) };
    }),
  ];
  const alPare = atravesada(calle, calle.largo - 8.3);
  return [
    ...rejilla(calle),
    ...cebras.flatMap(({ id, linea }) =>
      franja(`cebra-carrera-6-${id}`, linea, 2.4, { dibujo: gastada('cebra', linea) }),
    ),
    ...flecha('flecha-carrera-6', calle, { punta: 34, lado: 0.5, largo: 4.5 }),
    ...PROHIBIDOS.flatMap((avance, i) =>
      prohibidoParquear(`prohibido-carrera-6-${i + 1}`, calle, [avance, -2.3], 0.7),
    ),
    ...franja('pare-carrera-6', alPare, RAYA_DE_PARE, {
      dibujo: gastada('pintura-blanca', alPare),
    }),
    ...recuadro(
      'recuadro-carrera-6-calle-3',
      cruce,
      { x: cruce.x - antes.x, z: cruce.z - antes.z },
      [2.4, 3],
    ),
  ];
}

/** Esos metros antes o después del cruce, según por cuál punta llegue la calle. */
function desdeElCruce(calle: Calle, cruce: Punto, metros: number): number {
  const comienzo = calle.en([0, 0]);
  const alComienzo = Math.hypot(comienzo.x - cruce.x, comienzo.z - cruce.z) < calle.largo / 2;
  return alComienzo ? metros : calle.largo - metros;
}

/** El sumidero de concreto contra el bordillo, con sus ranuras. */
function rejilla(calle: Calle): Suelo[] {
  const poner = (id: string, puntas: readonly EnLaCalle[], color: number): Suelo => ({
    id: `rejilla-carrera-6-${id}`,
    ...EN_LA_CALZADA,
    contorno: puntas.map(([avance, adentro]) =>
      aCoordenada(calle.en([avance, -calle.ancho / 2 + adentro])),
    ),
    color,
  });
  return [
    poner('marco', cuadro(REJILLA, 0.05, 1.9, 0.55), CONCRETO),
    ...Array.from({ length: 8 }, (_, i) =>
      poner(`ranura-${i + 1}`, cuadro(REJILLA + 0.13 + i * 0.21, 0.14, 0.09, 0.36), 0x1c1c1d),
    ),
  ];
}
