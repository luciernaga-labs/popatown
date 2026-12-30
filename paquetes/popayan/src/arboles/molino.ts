import { type Arbol, crearAzar, crearProyeccion } from '@popatown/core';
import { ORIGEN } from '../origen.ts';

// Los árboles del río Molino y de la explanada. En las fotos se ve un bosque a los dos lados del río; cuántos árboles
// hay, dónde queda cada uno y de qué especie son es estimado. Son pocos y anchos: cada uno es una llamada de dibujo.

const { aCoordenada } = crearProyeccion(ORIGEN);
type Metros = readonly [x: number, z: number];

/** Los de las puntas tapan dónde empieza y dónde termina el agua. */
const ORILLAS: readonly Metros[] = [
  [70, -285],
  [84, -272],
  [85, -293],
  [73, -299],
  [96, -296],
  [112, -295.5],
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

/** La masa de árboles que cierra la gradería por el norte y el occidente. */
const DETRAS_DE_LA_PLAZA: readonly Metros[] = [
  [86, -290.5],
  [106, -293.5],
  // Los del jardín del Colegio Mayor: uno grande junto a la terraza.
  [66, -268],
  [72, -235.5],
];

/** Los que cierran el prado del oriente por el fondo. */
const AL_FONDO_DEL_PRADO: readonly Metros[] = [
  [178, -312],
  [168, -286],
];

export const arbolesDelMolino: readonly Arbol[] = [
  ...enElBosque('molino', ORILLAS),
  ...enElBosque('molino-occidente', DEL_OCCIDENTE),
  ...enElBosque('plaza', DETRAS_DE_LA_PLAZA),
  ...enElBosque('prado-fondo', AL_FONDO_DEL_PRADO),
  ...enLasPuntas,
  // En la plaza, por fotos propias del proyecto.
  suelto('araucaria', 'araucaria-columnar', [128.8, -255], 17, 2.2),
  suelto('sauce', 'copa-rala-oliva', [129, -264.6], 5.5, 2.4),
  // El prado del oriente: dos grandes y uno bajo y ancho. Y el que asoma detrás del muro de piedra.
  suelto('prado-1', 'hoja-ancha-oscura', [150.5, -256], 13, 5.6),
  suelto('prado-2', 'copa-rala-oliva', [161, -249], 7, 4.2),
  suelto('prado-3', 'hoja-ancha-oscura', [160, -262], 12, 5.2),
  suelto('del-muro', 'hoja-ancha-oscura', [151, -204], 10.5, 3.6),
];
