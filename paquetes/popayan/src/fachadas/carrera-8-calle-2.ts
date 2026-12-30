import type { Detalle } from '@popatown/core';
import { alNorte, casona, puertas, rejas, ventanas } from './casona.ts';
import { HIERRO, TEJA } from './colores.ts';
import { MADERA, relieve } from './piezas.ts';
import type { Receta } from './receta.ts';

// Carrera 8, de la calle 2 al río. Al oriente no hay casas. Al occidente, el edificio Portal El Molino, visto en dos
// series de kaxtillo en Mapillary (05-08-2016 y 06-02-2017): cuatro pisos blancos, molduras grises, dos puertas de
// madera y el costado del sur sin una ventana. Ahí queda la DIAN, según su directorio; el letrero no se ha visto y no va. Las medidas son estimadas.

const GRIS = 0x8b8984;
const ALTO = 12.6;
const enElPortal = alNorte(0, 23.1);
const EJES = enElPortal([2.2, 5.3, 8.4, 11.5, 14.6, 17.7, 20.8]);
const PISOS = [4.3, 7.2, 10];

const ventanasDe = (en: readonly number[]): readonly Detalle[] =>
  PISOS.flatMap((piso) => [ventanas(en, piso, 1.7, 0.95), rejas(en, piso, 1.7, 0.95)]);

const portalElMolino: Receta = casona(
  ALTO,
  { muro: 0xf4f3f0, techo: TEJA, hierro: HIERRO },
  {
    oriente: [
      ...ventanasDe(EJES),
      { tipo: 'relieve', base: 3.6, alto: 0.3, vuelo: 0.16, color: GRIS },
      { tipo: 'relieve', base: 6.6, alto: 0.14, vuelo: 0.08, color: GRIS },
      ventanas(enElPortal([2.2, 8.4, 11.5, 17.7]), 0.9, 2, 0.95),
      rejas(enElPortal([2.2, 8.4, 11.5, 17.7]), 0.9, 2, 0.95),
      puertas(enElPortal([5.3, 20.8]), 1.3, 0x5e2f22),
      relieve(enElPortal([5.3, 20.8]), 1.8, 0, 0.16, 0.5, 0x8b857c),
    ],
    norte: [...ventanasDe([-3, 0, 3]), puertas([0], 1.2, MADERA)],
  },
);

export const carrera8Calle2: Readonly<Record<string, Receta>> = {
  'edificio-754717617': portalElMolino,
};
