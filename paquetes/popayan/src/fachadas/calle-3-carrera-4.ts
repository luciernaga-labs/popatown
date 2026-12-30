import { frenteDe } from '../oriente.ts';
import { bajantes, faroles } from './adornos.ts';
import { alNorte, balcones, casona, rejas, ventanas, ventanasDeReja } from './casona.ts';
import { TEJA } from './colores.ts';
import { palacioNacional } from './palacio-nacional.ts';
import { canal, conMarco, deBarriga, MADERA, zocalo } from './piezas.ts';
import type { Receta } from './receta.ts';

// Calle 3, de la carrera 4 a la 3: el Palacio Nacional y las casas del frente. Las casas se miraron en fotos de
// Mapillary (kaxtillo, 11-07-2015; alejo1595, 12-08-2016) y de MariacamilaT (Wikimedia Commons, 2011), con ±2 m.
// De la primera solo se ve que tiene dos pisos: sus vanos son estimados, como toda la cuarta casa.

const BLANCO = 0xf6f4ef;
const NEGRA = 0x232020;
const ROJO = 0x7a2a26;

const casa = (numero: number) => {
  const [desde, hasta] = frenteDe('calle-3-norte-k4', numero);
  return { largo: hasta - desde, en: alNorte(desde, hasta) };
};
const [uno, dos, tres, cuatro, cinco, seis] = [
  casa(1),
  casa(2),
  casa(3),
  casa(4),
  casa(5),
  casa(6),
] as const;

const puerta = (en: readonly number[], piedra: number, hoja = MADERA) =>
  conMarco(en, { ancho: 1.2, base: 0, alto: 2.7, marco: 0.16, piedra, hoja });

export const calle3Carrera4: Readonly<Record<string, Receta>> = {
  'conjunto-19746648': palacioNacional,
  'estimada-calle-3-norte-k4-1': casona(
    7.2,
    { muro: BLANCO, techo: TEJA, carpinteria: NEGRA },
    {
      sur: [
        canal(uno.largo, 7.2),
        zocalo(0xb9b3a6, 0.6),
        ventanas(uno.en([7, 14.2]), 0, 2.8, 1.6, 0x3a302a),
        ...ventanasDeReja(uno.en([10.6, 17.6, 20.8]), 1.15, undefined, 1.05, 2),
        ...balcones(uno.en([7, 12.4, 17.8]), { piso: 4.1, ancho: 1.6, barrotes: 7 }),
        faroles(uno.en([12.4]), 2.7, 0.7),
      ],
      occidente: [ventanas([-5.5, -1.5, 2.5, 6.2], 4.6, 1.5, 0.95)],
    },
  ),
  'estimada-calle-3-norte-k4-2': casona(
    4.5,
    { muro: BLANCO, techo: 0x73503f, carpinteria: NEGRA },
    {
      sur: [
        canal(dos.largo, 4.5),
        ...deBarriga(dos.en([28, 32]), { madera: NEGRA }),
        faroles(dos.en([30]), 2.7, 0.75),
        puerta(dos.en([25]), 0xddd8cc),
        ...ventanasDeReja(dos.en([35.6]), 1.15, undefined, 1.05, 2),
      ],
    },
  ),
  'estimada-calle-3-norte-k4-3': casona(
    4.4,
    { muro: 0xf3f0e8, techo: TEJA, carpinteria: NEGRA },
    {
      sur: [
        canal(tres.largo, 4.4),
        puerta(tres.en([42]), ROJO),
        ...ventanasDeReja(tres.en([39.8, 44.6, 51.4]), 1.2, undefined, 1.05, 2),
        ventanas(tres.en([48]), 0, 2.7, 1.6, 0x3a302a),
        faroles(tres.en([46.3]), 2.6, 0.7),
      ],
    },
  ),
  'estimada-calle-3-norte-k4-4': casona(
    4.6,
    { muro: BLANCO, techo: 0x7e5a49, carpinteria: NEGRA },
    {
      sur: [
        canal(cuatro.largo, 4.6),
        puerta(cuatro.en([62]), 0xddd8cc),
        ...ventanasDeReja(cuatro.en([56.5, 59.3, 65, 67.8]), 1.15, undefined, 1.05, 2),
        faroles(cuatro.en([63.4]), 2.7, 0.7),
      ],
    },
  ),
  'estimada-calle-3-norte-k4-5': casona(
    4.4,
    { muro: BLANCO, techo: TEJA, carpinteria: NEGRA },
    {
      sur: [
        canal(cinco.largo, 4.4),
        puerta(cinco.en([78]), 0x4a3326),
        ventanas(cinco.en([80.8, 73]), 1.05, 2, 1.2),
        {
          tipo: 'baranda',
          en: cinco.en([80.8, 73]),
          ancho: 1.2,
          base: 1.05,
          alto: 2,
          material: 'rombos',
          vuelo: 0,
          cantidad: 4,
        },
        faroles(cinco.en([75.6]), 2.6, 0.7),
        bajantes(cinco.en([84.6]), 4.4, 0.2),
      ],
    },
  ),
  // La esquina de la carrera 3: muro rugoso, zócalo gris alto y ventana grande de barrotes rojizos.
  'estimada-calle-3-norte-k4-6': casona(
    4.6,
    { muro: 0xf1e6e0, techo: 0x73503f, carpinteria: 0x2b2624 },
    {
      sur: [
        canal(seis.largo - 0.1, 4.6),
        zocalo(0x79756d, 1),
        ...deBarriga(seis.en([88.2]), { base: 1.05, ancho: 1.5, madera: 0x25221f }),
        faroles(seis.en([91.2]), 2.8, 0.75),
      ],
      oriente: [
        zocalo(0x79756d, 1),
        ventanas([-4.5, 0, 4.5], 1.15, 1.9, 1.15),
        rejas([-4.5, 0, 4.5], 1.15, 1.9, 1.15),
      ],
    },
  ),
};
