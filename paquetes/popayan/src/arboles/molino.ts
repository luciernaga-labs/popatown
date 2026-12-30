import { type Arbol, crearAzar, crearProyeccion } from '@popatown/core';
import { ORIGEN } from '../origen.ts';

// Los árboles del río Molino y de la explanada. En las fotos se ve un bosque a los dos lados del río; cuántos árboles
// hay, dónde queda cada uno y de qué especie son es estimado. Son pocos y anchos: cada uno es una llamada de dibujo.

const { aCoordenada } = crearProyeccion(ORIGEN);
type Metros = readonly [x: number, z: number];

/** Los de las puntas tapan dónde empieza y dónde termina el agua. */
const ORILLAS: readonly Metros[] = [
  [70, -285],
  [83, -276],
  [85, -293],
  [73, -299],
  [98, -285],
  [110, -291],
  [77, -312],
  [93, -311],
  [113, -309],
  [168, -245],
  [182, -262],
  [172, -281],
  [190, -285],
  [203, -281],
  [215, -293],
  [173, -306],
  [188, -304],
  [203, -304],
  [195, -319],
  [221, -308],
];
const ESPECIES = ['hoja-ancha-oscura', 'copa-rala-oliva', 'hoja-ancha-oscura', 'corteza-palida'];

const enElBosque = (id: string, sitios: readonly Metros[]) =>
  sitios.map((en, i): Arbol => {
    const azar = crearAzar(1, id, String(i));
    const altura = 10 + azar() * 5;
    return {
      id: `${id}-${i + 1}`,
      especie: ESPECIES[i % ESPECIES.length] ?? 'hoja-ancha-oscura',
      en: aCoordenada({ x: en[0], z: en[1] }),
      altura,
      radioCopa: altura * (0.4 + azar() * 0.08),
      alturaLibre: altura * 0.18,
      radioTronco: altura * 0.018,
    };
  });

const suelto = (
  id: string,
  especie: string,
  [x, z]: Metros,
  altura: number,
  radioCopa: number,
): Arbol => {
  const esPalma = especie.startsWith('palma');
  return {
    id: `humilladero-${id}`,
    especie,
    en: aCoordenada({ x, z }),
    altura,
    radioCopa,
    alturaLibre: altura * (esPalma ? 0.8 : 0.12),
    radioTronco: esPalma ? 0.17 : 0.25,
  };
};

/** Bajos y tupidos, sobre las dos puntas del agua. */
const enLasPuntas = [
  [74, -307.5],
  [211.5, -287.5],
].map(
  ([x = 0, z = 0], i): Arbol => ({
    id: `molino-punta-${i + 1}`,
    especie: 'hoja-ancha-oscura',
    en: aCoordenada({ x, z }),
    altura: 6.5,
    radioCopa: 4.2,
    alturaLibre: 0.2,
    radioTronco: 0.2,
  }),
);

/** Entre los puentes de las carreras 7 y 8. Tapan las dos caídas del agua y dónde se acaba el río. */
const DEL_OCCIDENTE: readonly Metros[] = [
  [30, -299],
  [10, -302],
  [-18, -308],
  [-35, -314],
  [-66, -345],
  [-128, -342],
  // El grande del prado, junto a la carrera 8.
  [-52, -278],
  // El del andén, frente al Reloj de Sol.
  [43.6, -262],
];

export const arbolesDelMolino: readonly Arbol[] = [
  ...enElBosque('molino', ORILLAS),
  ...enElBosque('molino-occidente', DEL_OCCIDENTE),
  ...enLasPuntas,
  // El cuadro verde del patio.
  suelto('araucaria', 'araucaria-columnar', [125, -266], 17, 2.8),
  // Junto al camino del oriente.
  suelto('palma-1', 'palma-real', [154.5, -236], 9, 2.4),
  suelto('palma-2', 'palma-real', [156.5, -250], 11, 2.5),
  suelto('palma-3', 'palma-payanesa', [157, -263], 8, 2.2),
];
