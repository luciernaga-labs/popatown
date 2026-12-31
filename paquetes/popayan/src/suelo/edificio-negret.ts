import type { Suelo } from '@popatown/core';
import { enElMapa } from '../fachadas/lotes-del-molino.ts';
import {
  BORDE_DE_LA_TERRAZA,
  CONTORNO,
  enLaTorre,
  PISO_DE_LA_TERRAZA,
} from '../fachadas/negret-planta.ts';
import { asomar } from '../fachadas/piezas.ts';

// La terraza del Edificio Edgar Negret, que cubre el parqueadero. Se ve desde arriba en una foto de José Dueñas
// (Periódico Virtual, 15-04-2025) y desde el puente en la de DavidSMSilva (30-05-2022). Su borde es estimado.

const ANTEPECHO = { ancho: 0.4, alto: 0.4 } as const;
/** Las mismas curvas, corridas hacia adentro. Las dos puntas quedan contra el edificio. */
const adentro = BORDE_DE_LA_TERRAZA.map(([x, z], i): readonly [number, number] => {
  const [antes, luego] = [
    BORDE_DE_LA_TERRAZA[i - 1] ?? [x, z],
    BORDE_DE_LA_TERRAZA[i + 1] ?? [x, z],
  ];
  const [dx, dz] = [luego[0] - antes[0], luego[1] - antes[1]];
  const largo = Math.hypot(dx, dz);
  return [x + (dz / largo) * ANTEPECHO.ancho, z - (dx / largo) * ANTEPECHO.ancho];
});
const [ochava = [0, 0], ...resto] = CONTORNO;
/** El frente sur, de la ochava a la punta del ala: ahí la terraza llega hasta la pared. */
const alAla = resto.slice(0, 2);
const PIEDRA = 0xe9e3d6;

export const terrazaDelNegret: readonly Suelo[] = [
  {
    // El andén ancho de la carrera 7, de la calle al muro. Se ve en fotos de Mapillary de kaxtillo (29-07-2016).
    id: 'negret-entrada',
    superficie: 'anden',
    contorno: enElMapa([
      [60, -373],
      enLaTorre(1, 21),
      enLaTorre(1, 1),
      enLaTorre(3.4, -0.5),
      [73.6, -347],
      [59, -346],
      [58, -359],
      [54, -373],
    ]),
  },
  {
    id: 'negret-basamento',
    superficie: 'piedra',
    // Lleva dentro al edificio, para que se pare a la altura de la terraza y no en el promedio de la ladera.
    contorno: asomar(enElMapa([ochava, ...BORDE_DE_LA_TERRAZA, ...resto.slice(1)]), 0.008),
    cota: PISO_DE_LA_TERRAZA,
    color: PIEDRA,
  },
  {
    id: 'negret-terraza',
    superficie: 'piedra',
    contorno: enElMapa([...adentro, ...alAla.toReversed()]),
    cota: PISO_DE_LA_TERRAZA,
    color: 0x8d8981,
  },
  {
    id: 'negret-antepecho',
    superficie: 'piedra',
    contorno: asomar(enElMapa([...BORDE_DE_LA_TERRAZA, ...adentro.toReversed()]), 0.02),
    cota: PISO_DE_LA_TERRAZA + ANTEPECHO.alto,
    color: PIEDRA,
  },
];
