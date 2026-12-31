import type { Detalle } from '@popatown/core';
import { faroles } from './adornos.ts';
import {
  balcones,
  casona,
  desdeLaIzquierda,
  franja,
  puertas,
  rejas,
  ventanas,
  ventanasDeReja,
} from './casona.ts';
import { TEJA } from './colores.ts';
import { canal, conMarco, relieve, zocalo } from './piezas.ts';
import type { Receta } from './receta.ts';

// La bajada de la carrera 5, de la calle 3 a la calle 2, y sus esquinas, por la serie de kaxtillo en Mapillary (6-02-2017).
// Qué tiene cada casa es visto; sus puestos tienen ±1,5 m y las alturas son estimadas. Del hotel hay archivo aparte, y de
// la Casa Mosquera también. No van los letreros: son de 2017.

const BLANCO = 0xf4f2ec;
const CREMA = 0xd9cfb8;
const POSTIGO = 0x35231b;
const PORTON = 0x3a251b;
const PIEDRA_GRIS = 0x85817a;
const ARENISCA = 0x8f7a5c;

const colores = { muro: BLANCO, techo: TEJA, carpinteria: POSTIGO } as const;

/** Ventana de reja que se apoya en una ménsula de yeso. */
const conMensula = (en: readonly number[], base = 1.35): readonly Detalle[] => [
  ventanas(en, base, 1.9, 1.1, POSTIGO),
  rejas(en, base, 1.9, 1.1),
  relieve(en, 1.4, base - 0.2, 0.18, 0.2, CREMA),
  relieve(en, 1.1, base - 0.36, 0.16, 0.12, CREMA),
];

// --- Acera oriental. Quien la mira tiene la calle 3, que es lo alto, a su derecha ---

const PORTADA_DE_PIEDRA: readonly Detalle[] = [
  conMarco(desdeLaIzquierda(16.6, [11.6]), {
    ancho: 1.5,
    base: 0,
    alto: 2.8,
    marco: 0.32,
    piedra: ARENISCA,
    hoja: PORTON,
  }),
  relieve(desdeLaIzquierda(16.6, [11.6]), 2.5, 3.12, 0.16, 0.22, ARENISCA),
];

const deLaPortada = casona(4.4, colores, {
  occidente: [
    canal(16.6, 4.4),
    ...PORTADA_DE_PIEDRA,
    ...ventanasDeReja(desdeLaIzquierda(16.6, [2.4, 6.6, 14.8]), 1.1),
    faroles(desdeLaIzquierda(16.6, [9.4]), 2.4),
  ],
});

const deDosPuertas = casona(4.6, colores, {
  occidente: [
    canal(16, 4.6),
    puertas(desdeLaIzquierda(16, [9.2, 13]), 1.35, PORTON),
    ...ventanasDeReja(desdeLaIzquierda(16, [2.6, 6]), 1.1),
  ],
});

const LARGA = 18.2;
const larga = casona(7, colores, {
  occidente: [
    canal(LARGA, 7),
    zocalo(PIEDRA_GRIS, 0.55),
    franja(3.5, 0.2),
    puertas(desdeLaIzquierda(LARGA, [15.8]), 1.4, PORTON),
    ...conMensula(desdeLaIzquierda(LARGA, [2.6, 6.8, 11.2])),
    ...balcones(desdeLaIzquierda(LARGA, [3.4, 9.1, 14.8]), { piso: 3.9, color: POSTIGO }),
    faroles(desdeLaIzquierda(LARGA, [13.4]), 2.3),
  ],
});

const DE_LA_ESQUINA = { alto: 7.2, piso: 4, porLaCarrera: 16.3, porLaCalle: 23.8 } as const;
const balconesDeLaEsquina = (en: readonly number[]) =>
  balcones(en, { piso: DE_LA_ESQUINA.piso, ancho: 1.8, color: POSTIGO, barrotes: 9 });
const deLaEsquina = casona(DE_LA_ESQUINA.alto, colores, {
  occidente: [
    canal(DE_LA_ESQUINA.porLaCarrera, DE_LA_ESQUINA.alto),
    ...balconesDeLaEsquina(desdeLaIzquierda(DE_LA_ESQUINA.porLaCarrera, [2.4, 6.3, 10.2, 14])),
    puertas(desdeLaIzquierda(DE_LA_ESQUINA.porLaCarrera, [2.4, 10.2]), 1.5, PORTON),
    conMarco(desdeLaIzquierda(DE_LA_ESQUINA.porLaCarrera, [6.3]), {
      ancho: 2.4,
      base: 0,
      alto: 2.7,
      marco: 0.12,
      piedra: CREMA,
      hoja: PORTON,
    }),
    faroles(desdeLaIzquierda(DE_LA_ESQUINA.porLaCarrera, [8.4]), 2.5),
  ],
  // Este costado casi no se ve en las fotos: los puestos son supuestos.
  norte: [
    canal(DE_LA_ESQUINA.porLaCalle, DE_LA_ESQUINA.alto),
    ...balconesDeLaEsquina(desdeLaIzquierda(DE_LA_ESQUINA.porLaCalle, [6, 12, 18, 21.7])),
    puertas(desdeLaIzquierda(DE_LA_ESQUINA.porLaCalle, [6, 15, 21.7]), 1.5, PORTON),
  ],
});

// --- Las dos esquinas del norte, de un piso y con zócalo de piedra ---

const BAJA = 4.1;
const ventanasBajas = (en: readonly number[]) => ventanasDeReja(en, 1.1, undefined, 1.2, 1.8);
const [POR_LA_CALLE_2, POR_LA_CARRERA_5] = [18, 17.6];
const noroccidental = casona(BAJA, colores, {
  sur: [
    canal(POR_LA_CALLE_2, BAJA),
    zocalo(PIEDRA_GRIS, 0.5),
    ...ventanasBajas(desdeLaIzquierda(POR_LA_CALLE_2, [2.6, 6.2, 9.8])),
    // La portada de piedra, junto a la esquina.
    conMarco(desdeLaIzquierda(POR_LA_CALLE_2, [14.6]), {
      ancho: 1.5,
      base: 0,
      alto: 2.7,
      marco: 0.3,
      piedra: ARENISCA,
      hoja: PORTON,
      forma: 'arco',
    }),
    faroles(desdeLaIzquierda(POR_LA_CALLE_2, [12.3]), 2.3),
  ],
  oriente: [
    canal(POR_LA_CARRERA_5, BAJA),
    zocalo(PIEDRA_GRIS, 0.5),
    ...ventanasBajas(desdeLaIzquierda(POR_LA_CARRERA_5, [3, 7, 14.6])),
    puertas(desdeLaIzquierda(POR_LA_CARRERA_5, [10.8]), 1.3, PORTON),
    faroles(desdeLaIzquierda(POR_LA_CARRERA_5, [8.9]), 2.3),
  ],
});
/** Sigue la hilera de casas bajas de la acera norte. Lo que tiene es supuesto. */
const vecinaDeLaBaja = casona(BAJA - 0.2, colores, {
  sur: [
    canal(9.9, BAJA - 0.2),
    ...ventanasBajas(desdeLaIzquierda(9.9, [2.2, 7.7])),
    puertas(desdeLaIzquierda(9.9, [5]), 1.2, PORTON),
  ],
});
const nororiental = casona(BAJA, colores, {
  sur: [
    canal(10, BAJA),
    zocalo(PIEDRA_GRIS, 0.5),
    ...ventanasBajas(desdeLaIzquierda(10, [2.4, 8])),
    puertas(desdeLaIzquierda(10, [5.2]), 1.3, PORTON),
  ],
  occidente: [
    canal(6.3, BAJA),
    zocalo(PIEDRA_GRIS, 0.5),
    ...ventanasBajas(desdeLaIzquierda(6.3, [1.9])),
    faroles(desdeLaIzquierda(6.3, [4.2]), 2.3),
  ],
});

export const carrera5Calle2: Readonly<Record<string, Receta>> = {
  'edificio-746024531': deLaPortada,
  'edificio-746024532': deDosPuertas,
  'edificio-746024533': larga,
  'edificio-746024534': deLaEsquina,
  'conjunto-10302434': noroccidental,
  'conjunto-10302435': vecinaDeLaBaja,
  'edificio-746024577': nororiental,
};
