import type { Arbol } from '@popatown/core';
import { enElMapa } from '../fachadas/lotes-del-molino.ts';
import { enLaTorre } from '../fachadas/negret-planta.ts';

// Lo que hay sembrado alrededor del Edificio Edgar Negret, visto en fotos de kaxtillo (Mapillary, 26 y 29-07-2016) y de
// DavidSMSilva (Wikimedia Commons, 30-05-2022). Cuántas son es visto; los puestos y los altos son estimados.

type Metros = readonly [x: number, z: number];
type Medidas = Pick<Arbol, 'especie' | 'altura' | 'radioCopa' | 'alturaLibre' | 'radioTronco'>;

const ARECA: Medidas = {
  especie: 'palma-baja',
  altura: 4,
  radioCopa: 1.5,
  alturaLibre: 2.3,
  radioTronco: 0.09,
};
const PALMITA: Medidas = {
  especie: 'palma-baja',
  altura: 3.1,
  radioCopa: 1.1,
  alturaLibre: 2,
  radioTronco: 0.09,
};

const sembrar = (id: string, medidas: Medidas, puestos: readonly Metros[]): Arbol[] =>
  enElMapa(puestos).map((en, i) => ({
    ...medidas,
    id: `${id}-${i + 1}`,
    en,
    // Ninguna es igual a la de al lado.
    altura: medidas.altura * (1 + ((i * 2) % 3) * 0.08),
  }));

export const arbolesDelNegret: readonly Arbol[] = [
  ...sembrar('areca-de-la-terraza', ARECA, [
    [119.1, -346.6],
    [120.7, -349.2],
    [121.7, -351.9],
    [123, -354.4],
    [124.4, -358],
  ]),
  ...sembrar('areca-de-la-porteria', ARECA, [
    [62.3, -374.6],
    [60.6, -378.6],
    [59, -382.4],
  ]),
  ...sembrar('palmita-de-la-esquina', PALMITA, [
    enLaTorre(0, 1.3),
    enLaTorre(-0.1, 0),
    enLaTorre(1.2, -0.1),
    enLaTorre(2.5, -0.3),
  ]),
  ...sembrar(
    'palma-del-negret',
    { especie: 'palma-real', altura: 11, radioCopa: 2.7, alturaLibre: 8.6, radioTronco: 0.2 },
    [[71.6, -389.4]],
  ),
  ...sembrar(
    'mango-del-negret',
    {
      especie: 'hoja-ancha-oscura',
      altura: 7,
      radioCopa: 3.6,
      alturaLibre: 2.2,
      radioTronco: 0.22,
    },
    [
      [130.6, -356.4],
      [135.2, -367.4],
    ],
  ),
];
