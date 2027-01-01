import { crearProyeccion, type Punto, type Suelo, type Via } from '@popatown/core';
import { ORIGEN } from '../origen.ts';
import { BALDOSA, BORDILLO, circulo, cuadro, embaldosar, pieza } from './baldosas.ts';
import { palabra } from './letras.ts';
import {
  AL_BORDILLO,
  alLado,
  atravesada,
  calleDe,
  EN_LA_CALZADA,
  type EnLaCalle,
  franja,
  gastada,
  zigzag,
} from './pintura.ts';
import { AZUL, sillaDeRuedas } from './rampas.ts';

// La calle 4, de la carrera 8 a la 9: el andén del sur y lo pintado en la calzada, como en un video propio del
// 31-dic-2026. Los carros van de la 8 a la 9, y desde la 8 se cuentan los metros. Dónde va cada cosa se estimó por el
// paso de quien graba. El andén del norte solo se ve de lejos: apenas se le pinta el bordillo.

const { aCoordenada } = crearProyeccion(ORIGEN);

const DE_LA_8_A_LA_9 = 'via-172705870';
const DE_LA_7_A_LA_8 = 'via-673991252';

/** Metros desde la carrera 8. */
const CEBRA = 6.3;
const RAMPA = { desde: 5.6, hasta: 6.9, borde: 8.3, ancho: 1 } as const;
/** Donde la guía deja la orilla y se arrima al muro, para no pasar por la rampa. */
const GUIA_AL_MURO = 9.2;
const ANDEN = { desde: 4.2, hasta: 96 } as const;

export function andenEscolar(vias: readonly Via[]): Suelo[] {
  const calle = calleDe(vias, DE_LA_8_A_LA_9);
  const orilla = (lado: 1 | -1) => alLado(calle, lado * (calle.ancho / 2 + BORDILLO));
  const sur = orilla(-1);
  const { anden, contorno, pano, bordillo } = embaldosar(sur, -1);
  const enElAnden = ([avance, lado]: EnLaCalle): Punto => anden.en([avance, -lado]);
  const amarilla = gastada('pintura-amarilla', sur);
  const borde = (id: string, puntas: readonly EnLaCalle[]): Suelo => ({
    ...pieza(`rampa-calle-4-${id}`, enElAnden, puntas, 0x85867f),
    dibujo: amarilla,
  });
  const tapa = (id: string, avance: number, largo: number, color: number) =>
    // Cabe justo entre el bordillo y la guía, sin tocarla.
    pieza(`tapa-calle-4-${id}`, enElAnden, cuadro(avance, 0.01, largo, BALDOSA - 0.03), color);
  return [
    pano('lisa', { id: 'gris-escolar', largo: [ANDEN.desde, ANDEN.hasta], baldosas: [-0.5, 12] }),
    pano('surcos', {
      id: 'guia-escolar',
      largo: [GUIA_AL_MURO + BALDOSA * 2, ANDEN.hasta],
      baldosas: [1, 2],
    }),
    pano('surcos', {
      id: 'guia-atravesada',
      largo: [GUIA_AL_MURO, GUIA_AL_MURO + BALDOSA * 2],
      baldosas: [0, 5],
    }),
    pano('surcos', { id: 'guia-al-muro', largo: [ANDEN.desde, GUIA_AL_MURO], baldosas: [3, 4] }),
    {
      ...pieza('rampa-calle-4-azul', enElAnden, [], AZUL),
      contorno: contorno([RAMPA.desde, RAMPA.hasta], [0, RAMPA.ancho]),
    },
    ...sillaDeRuedas('rampa-calle-4-silla', enElAnden, (derecha, arriba) => [
      (RAMPA.desde + RAMPA.hasta) / 2 - arriba,
      RAMPA.ancho / 2 + derecha,
    ]),
    borde('punta', cuadro(RAMPA.desde - 0.25, 0, 0.25, RAMPA.ancho + 0.15)),
    borde('largo', cuadro(RAMPA.desde, RAMPA.ancho, RAMPA.borde - RAMPA.desde, 0.15)),
    tapa('de-marco', 91, 1.1, 0x8c8d86),
    tapa('de-concreto', 83.5, 1.3, 0x9d9b93),
    bordillo('calle-4-escolar', 'blanco', [CEBRA - 1.3, CEBRA + 1.3]),
    embaldosar(orilla(1), 1).bordillo('calle-4-escolar', 'amarillo', [20, 60]),
  ];
}

/**
 * Lo que se ve en el video y no se pinta: unas letras amarillas junto a la cebra, en el carril del norte, tan gastadas
 * que no se leen, y un par de rayas cortas entre los dos carriles.
 */
export function senalesEscolares(vias: readonly Via[]): Suelo[] {
  const calle = calleDe(vias, DE_LA_8_A_LA_9);
  const antes = calleDe(vias, DE_LA_7_A_LA_8);
  const cebras = [
    { id: 'occidente', linea: atravesada(calle, CEBRA) },
    { id: 'oriente', linea: atravesada(antes, antes.largo - CEBRA) },
  ];
  const [alSur, alNorte] = [-calle.ancho / 4, calle.ancho / 4];
  const [afuera, adentro] = [calle.ancho / 2 - AL_BORDILLO, 0.5];
  return [
    ...cebras.flatMap(({ id, linea }) =>
      franja(`cebra-calle-4-carrera-8-${id}`, linea, 2.4, { dibujo: gastada('cebra', linea) }),
    ),
    ...zonaEscolar([15, alSur], calle.en),
    ...palabra('letras-zona', calle, {
      letras: ['Z', 'O', 'N', 'A'],
      ...{ avance: 66.5, lado: alSur, alto: 1.8, ancho: 0.34, entre: 0.14 },
    }),
    ...palabra('letras-escolar', calle, {
      letras: ['E', 'S', 'C', 'O', 'L', 'A', 'R'],
      ...{ avance: 72, lado: alSur, alto: 1.8, ancho: 0.29, entre: 0.11 },
    }),
    ...zigzag('zigzag-escolar-1', calle.en, { desde: 36, paso: 2.1, dientes: 3, afuera, adentro }),
    ...palabra('letras-solo', calle, {
      letras: ['S', 'O', 'L', 'O'],
      ...{ avance: 38.5, lado: alNorte, alto: 1.8, ancho: 0.34, entre: 0.14 },
    }),
    ...palabra('letras-bus', calle, {
      letras: ['B', 'U', 'S'],
      ...{ avance: 43.5, lado: alNorte, alto: 1.8, ancho: 0.42, entre: 0.16 },
    }),
    ...zigzag('zigzag-escolar-2', calle.en, { desde: 54, paso: 2.1, dientes: 3, afuera, adentro }),
  ];
}

/** El rosado de la señal, ya gastado, y el oscuro de los dos niños. */
const ROSADO = 0xa98a80;
const OSCURO = 0x434245;

/** La señal de zona escolar: una casita rosada, con la punta hacia donde van los carros, y dos niños que caminan. */
function zonaEscolar([avance, lado]: EnLaCalle, en: (donde: EnLaCalle) => Punto): Suelo[] {
  const pintar = (id: string, puntas: readonly EnLaCalle[], color: number): Suelo => ({
    id: `zona-escolar-${id}`,
    ...EN_LA_CALZADA,
    contorno: puntas.map(([derecha, arriba]) => aCoordenada(en([avance + arriba, lado + derecha]))),
    color,
  });
  const nino = (id: string, x: number, alto: number): Suelo[] => {
    const deCuerpo = (puntas: readonly EnLaCalle[]) =>
      puntas.map(([derecha, arriba]): EnLaCalle => [x + derecha * alto, 0.3 + arriba * alto]);
    return [
      pintar(`${id}-cabeza`, deCuerpo(circulo([0.02, 0.88], 0.11, 8)), OSCURO),
      pintar(
        `${id}-cuerpo`,
        deCuerpo([
          [-0.1, 0.74],
          [0.12, 0.74],
          [0.3, 0.52],
          [0.24, 0.47],
          [0.11, 0.58],
          [0.11, 0.38],
          [0.27, 0.03],
          [0.16, 0],
          [0.01, 0.3],
          [-0.2, 0.02],
          [-0.29, 0.08],
          [-0.11, 0.4],
          [-0.11, 0.57],
          [-0.24, 0.46],
          [-0.3, 0.52],
        ]),
        OSCURO,
      ),
    ];
  };
  return [
    pintar(
      'fondo',
      [
        [-1, 0],
        [-1, 1.6],
        [0, 2.5],
        [1, 1.6],
        [1, 0],
      ],
      ROSADO,
    ),
    ...nino('mayor', -0.36, 1.35),
    ...nino('menor', 0.42, 1.1),
  ];
}
