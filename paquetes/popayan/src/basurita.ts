import { crearProyeccion, type Livianas, type Medida, type Reguero } from '@popatown/core';
import { ORIGEN } from './origen.ts';

// Poquita: vivido, no sucio. Todo es algo más grande que de verdad, para que se note al caminar. Cuánta hay y dónde es estimado. Nada lleva marca.

const { aCoordenada } = crearProyeccion(ORIGEN);
const reguero = (
  id: string,
  x: number,
  z: number,
  radio: number,
  cuantas: Reguero['cuantas'],
): Reguero => ({ id: `basurita-${id}`, en: aCoordenada({ x, z }), radio, cuantas });

export const basurita: Livianas = {
  cosas: [
    {
      id: 'hoja-seca',
      radio: 0.07,
      vuela: 1,
      colores: [0x8f6c46, 0xa58352, 0x7a583c, 0x9c7440],
      piezas: [
        {
          forma: 'lamina',
          filas: [
            [
              [-0.006, 0.006, -0.075],
              [0.006, 0.006, -0.075],
            ],
            [
              [-0.04, 0.018, -0.01],
              [0.04, 0.012, -0.01],
            ],
            [
              [-0.006, 0, 0.075],
              [0.006, 0, 0.075],
            ],
          ],
          color: 0xffffff,
        },
      ],
    },
    {
      id: 'papelito',
      radio: 0.06,
      vuela: 0.9,
      colores: [0xf2efe6, 0xe9e2cf, 0xdfe6ea],
      piezas: [
        {
          forma: 'lamina',
          filas: [
            [
              [-0.06, 0.014, -0.045],
              [0.05, 0, -0.05],
            ],
            [
              [-0.052, 0, 0.005],
              [0.06, 0.018, 0],
            ],
            [
              [-0.045, 0.016, 0.05],
              [0.055, 0.002, 0.045],
            ],
          ],
          color: 0xffffff,
        },
      ],
    },
    {
      // De los pequeños, en que se vende el tinto.
      id: 'vaso-de-tinto',
      radio: 0.04,
      vuela: 0.6,
      rueda: true,
      colores: [0xf5f3ee, 0xe8e2d6],
      piezas: [
        {
          forma: 'tubo',
          puntos: [
            [[-0.05, 0, 0], 0.028],
            [[0.05, 0, 0], 0.04],
          ],
          lados: 7,
          color: 0xffffff,
        },
        // Lo de adentro: el tubo no tiene tapas y solo se ve por fuera.
        {
          forma: 'casco',
          cortes: [-0.044, 0.044].map((x) =>
            Array.from({ length: 7 }, (_, i): Medida => {
              const [vuelta, radio] = [(i / 7) * Math.PI * 2, x < 0 ? 0.023 : 0.031];
              return [x, Math.cos(vuelta) * radio, Math.sin(vuelta) * radio];
            }),
          ),
          color: 0x6b5140,
        },
      ],
    },
    {
      id: 'bolsa',
      radio: 0.07,
      vuela: 1,
      rueda: true,
      colores: [0xf0f2f2, 0xdfe5e6],
      piezas: [
        {
          forma: 'tubo',
          puntos: [
            [[-0.09, 0.01, 0], 0.03],
            [[-0.04, -0.008, 0.01], 0.07],
            [[0.03, 0.008, -0.01], 0.058],
            [[0.08, 0, 0.01], 0.02],
            [[0.12, 0.02, 0], 0.035],
          ],
          lados: 6,
          color: 0xffffff,
        },
      ],
    },
  ],
  regueros: [
    // En los caminos, bajo los árboles.
    reguero('parque-sur', 5, 20, 12, { 'hoja-seca': 9, papelito: 1 }),
    reguero('parque-oriente', 24, 3, 12, { 'hoja-seca': 9, papelito: 1 }),
    reguero('parque-norte', 11, -25, 12, { 'hoja-seca': 9, papelito: 1 }),
    reguero('parque-occidente', -22, -2, 12, { 'hoja-seca': 9, papelito: 1 }),
    reguero('humilladero', 132, -227, 12, { 'hoja-seca': 7, papelito: 1 }),
    // Al lado de los vendedores.
    reguero('sombrillas-1', -52, 21, 7, { papelito: 3, 'vaso-de-tinto': 2, 'hoja-seca': 2 }),
    reguero('sombrillas-2', -38, 32, 7, { papelito: 3, 'vaso-de-tinto': 2, bolsa: 1 }),
    reguero('chuzos', -21, 38, 5, { papelito: 3, 'vaso-de-tinto': 2 }),
    reguero('raspados', -22, -48, 6, { papelito: 3, 'vaso-de-tinto': 2, 'hoja-seca': 2 }),
    reguero('obleas', -42, -17, 5, { papelito: 2, 'vaso-de-tinto': 1 }),
    reguero('dulces', -28, -55, 5, { papelito: 2, bolsa: 1 }),
    reguero('maiz', 11, 16, 5, { papelito: 2, 'vaso-de-tinto': 1 }),
  ],
};
