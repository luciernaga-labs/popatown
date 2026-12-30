import { faroles } from './adornos.ts';
import {
  alNorte,
  alSur,
  balcones,
  barandas,
  casona,
  portada,
  puertas,
  rejas,
  ventanas,
  ventanasDeReja,
} from './casona.ts';
import { HIERRO, TEJA } from './colores.ts';
import { canal, PIEDRA_CAFE, relieve } from './piezas.ts';
import type { Receta } from './receta.ts';

// Calle 6, de la carrera 8 a la 7. Los puestos salen de dos fotos de augusto_ibarra (2-10-2016) desde el cruce
// con la carrera 7, ajustadas con los linderos de OpenStreetMap: ±1 m cerca de la esquina y ±2 m a media cuadra.
// Alturas, vuelos y fondos, estimados. Más al occidente las fotos ya no dejan contar: esas casas siguen estimadas.

const BLANCO = 0xf4f2ec;
const GRIS = 0x77716b;
const CLARA = 0xd9d6cd;

// --- Esquina noroccidental de la carrera 7 ---

const enLaCasona = alNorte(150.8, 198.7);
const ALERO_DE_LA_CASONA = 7.6;
const MOLDURA_CAFE = 0x8f7a60;

/** Casona blanca de 48 m: seis balcones y, a media cuadra, una portada de piedra. */
const casonaLarga: Receta = casona(
  ALERO_DE_LA_CASONA,
  { muro: BLANCO, techo: TEJA, hierro: HIERRO },
  {
    sur: [
      relieve([0], 47.8, 3.5, 0.18, 0.14, MOLDURA_CAFE),
      ...balcones(enLaCasona([195.5, 189.2, 181.2, 172.3, 167.3, 158.5]), {
        piso: 3.75,
        ancho: 1.7,
        barrotes: 9,
      }),
      ventanas(enLaCasona([184.3]), 4.6, 1.6, 0.7),
      rejas(enLaCasona([184.3]), 4.6, 1.6, 0.7),
      ...portada(enLaCasona([176.4])[0] ?? 0, { alto: 2.7, dintel: 0.45, piedra: PIEDRA_CAFE }),
      puertas(enLaCasona([194.8, 188.5, 186, 181, 172, 164.7]), 1.2),
      faroles(enLaCasona([196.4, 179.6]), 2.4, 0.7),
      canal(47.8, ALERO_DE_LA_CASONA),
    ],
  },
);

// --- Esquina suroccidental de la carrera 7 ---

const enElHotel = alSur(183.4, 198.5);
const ALERO_DEL_HOTEL = 7.2;
const PISO_DEL_HOTEL = 3.55;
const BALCONES_DEL_HOTEL = enElHotel([192.9, 188.1, 184.5]);
const ROJIZA = 0x6a3022;

/** Molduras gris oscuro: la franja, las repisas de los balcones y las cornisas de los vanos. */
const casaDeRepisas: Receta = casona(
  ALERO_DEL_HOTEL,
  { muro: BLANCO, techo: TEJA, hierro: HIERRO, carpinteria: ROJIZA },
  {
    norte: [
      relieve([0], 15, PISO_DEL_HOTEL - 0.25, 0.25, 0.1, GRIS),
      ventanas(enElHotel([195.5]), PISO_DEL_HOTEL + 0.9, 1.5, 0.9),
      ventanas([...BALCONES_DEL_HOTEL, ...enElHotel([191])], PISO_DEL_HOTEL, 2.3, 0.95),
      relieve(BALCONES_DEL_HOTEL, 1.5, PISO_DEL_HOTEL + 2.4, 0.2, 0.2, GRIS),
      { ...barandas(BALCONES_DEL_HOTEL, 1.4, PISO_DEL_HOTEL, 0.95, 0.45), cantidad: 8 },
      relieve(BALCONES_DEL_HOTEL, 1.4, PISO_DEL_HOTEL - 0.4, 0.3, 0.42, GRIS),
      relieve(BALCONES_DEL_HOTEL, 1, PISO_DEL_HOTEL - 0.6, 0.2, 0.25, GRIS),
      ...ventanasDeReja(enElHotel([196.2]), 1, undefined, 0.9, 1.9),
      puertas(enElHotel([194.2]), 1.05, 0x2a211d),
      puertas(enElHotel([192.1, 189.7, 187.7]), 1.3, CLARA),
      puertas(enElHotel([185.4]), 1.1, 0x2a211d),
      relieve(enElHotel([192.1]), 1.8, 2.75, 0.16, 0.2, GRIS),
      relieve(enElHotel([188.7]), 3.8, 2.75, 0.16, 0.2, GRIS),
      faroles(enElHotel([193.3]), 2.2, 0.7),
      canal(15, ALERO_DEL_HOTEL),
    ],
  },
);

// --- Media cuadra, acera sur ---

const enLaDelCorrido = alSur(142.6, 161.4);
const PISO_DEL_CORRIDO = 3.9;
const ALERO_DEL_CORRIDO = 7.9;
const PUERTA_OCRE = 0xb98a3c;

/** Balcón corrido bajo un alero largo. Se ve de lado: el largo del balcón es seguro, el reparto de vanos no. */
const casaDelCorrido: Receta = casona(
  ALERO_DEL_CORRIDO,
  { muro: BLANCO, techo: TEJA, hierro: HIERRO },
  {
    norte: [
      ventanas(enLaDelCorrido([159.4, 155.8, 152, 148.2, 144.6]), PISO_DEL_CORRIDO, 2.4, 1.05),
      {
        ...barandas([0], 18.4, PISO_DEL_CORRIDO, 1, 0.6),
        cantidad: 70,
      },
      puertas(enLaDelCorrido([159.4]), 1.5, PUERTA_OCRE),
      puertas(enLaDelCorrido([155.8, 152, 148.2, 144.6]), 1.2),
      faroles(enLaDelCorrido([161, 153.9]), 2.5, 0.7),
      canal(18.7, ALERO_DEL_CORRIDO),
    ],
  },
);

export const calle6Carrera7: Readonly<Record<string, Receta>> = {
  'edificio-712155037': casonaLarga,
  'edificio-95176843': casaDeRepisas,
  'edificio-750591190': casaDelCorrido,
};
