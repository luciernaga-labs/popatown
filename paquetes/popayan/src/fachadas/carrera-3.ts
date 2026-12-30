import type { Cuerpo, Detalle } from '@popatown/core';
import { bajantes, desagues, faroles } from './adornos.ts';
import { canal, conMarco, HIERRO, relieve } from './calle-4.ts';
import { fachadaDeLosBalcones } from './calle-5-carrera-4.ts';
import { balcones, casona, puertas, rejas, ventanas, ventanasDeReja } from './casona.ts';
import type { Receta } from './receta.ts';

// Carrera 3, de la calle 5 a la 4. Los puestos se calcularon por perspectiva sobre diez fotos seguidas de
// Mapillary (kaxtillo, 17-08-2018), ajustadas entre sí y a las esquinas del mapa: ±1 m al oriente y ±2 m al
// occidente. Se cotejaron con otra serie de augusto_ibarra (06-08-2016). Las alturas tienen ±10 %; los vuelos y
// los fondos son estimados.

const BLANCO = 0xf4f3ef;
const TEJA = 0x7a5545;
const MADERA = 0x33251e;
const CAFE = 0x5b3a26;
const VERDE_OSCURO = 0x2f3d3a;
const AZUL_OSCURO = 0x2a323d;
const LADRILLO = 0x8f5a44;

/** De metros desde la calle 5 a metros desde el centro del muro. En esta acera la calle 5 queda a la derecha. */
const alOriente = (desde: number, hasta: number) => (puestos: readonly number[]) =>
  puestos.map((puesto) => (desde + hasta) / 2 - puesto);

// --- Acera oriental ---

const ALERO_DE_LA_ESQUINA = 4.3;
const LINDERO_SUR = 49;
const LINDERO_NORTE = 74.4;

const enLaEsquina = alOriente(5.2, LINDERO_SUR);
/** La casa de la esquina de la calle 5, por la carrera: cinco rejas y luego puertas. */
export const esquinaDeLaCalle5: readonly Detalle[] = [
  canal(LINDERO_SUR - 5.2, ALERO_DE_LA_ESQUINA),
  ...ventanasDeReja(enLaEsquina([8.9, 12.8, 16.4, 20.1, 22.8]), 1.05, undefined, 1, 2.1),
  puertas(enLaEsquina([24.7]), 0.9, MADERA),
  ventanas(enLaEsquina([27.2]), 0, 2.75, 2, VERDE_OSCURO),
  conMarco(enLaEsquina([31.2]), {
    ancho: 1.2,
    base: 0,
    alto: 2.75,
    marco: 0.25,
    piedra: LADRILLO,
    hoja: HIERRO,
  }),
  puertas(enLaEsquina([34.5]), 0.95, MADERA),
  puertas(enLaEsquina([39.6]), 1.1, MADERA),
  puertas(enLaEsquina([43.8]), 1.1, AZUL_OSCURO),
  faroles(enLaEsquina([18.2, 36.4]), 2.5, 0.7),
  desagues(enLaEsquina([10.8, 21.6, 29.5, 41.7]), ALERO_DE_LA_ESQUINA),
];

/** Marco de sillares pintados: uno ancho y uno angosto, de abajo arriba. */
const dentado = (
  en: readonly number[],
  ancho: number,
  base: number,
  alto: number,
): readonly Detalle[] => {
  const hilada = alto / 6;
  return Array.from({ length: 6 }, (_, i) => {
    const diente = i % 2 === 0 ? 0.34 : 0.2;
    const alLado = (ancho + diente) / 2;
    return relieve(
      en.flatMap((puesto) => [puesto - alLado, puesto + alLado]),
      diente,
      base + hilada * i,
      hilada,
      0.05,
      0xe9e4d8,
    );
  });
};

const enLaDentada = alOriente(LINDERO_SUR, LINDERO_NORTE);
const PUERTAS_DENTADAS = enLaDentada([51.1, 54.1]);
const VENTANAS_DENTADAS = enLaDentada([57.7, 62]);

/** Casa larga de teja con marcos dentados. El portón de tablas del norte está cerrado en 2018. */
const casaDeLosMarcosDentados: Receta = casona(
  4.4,
  { muro: 0xf1ede2, techo: 0x8a6856, carpinteria: MADERA, hierro: HIERRO },
  {
    occidente: [
      puertas(PUERTAS_DENTADAS, 1.2, MADERA),
      ...dentado(PUERTAS_DENTADAS, 1.2, 0, 2.7),
      ventanas(VENTANAS_DENTADAS, 1.1, 2.3, 1.15, MADERA),
      ...dentado(VENTANAS_DENTADAS, 1.15, 1.1, 2.3),
      relieve(VENTANAS_DENTADAS, 1.7, 0.92, 0.18, 0.08, 0xe9e4d8),
      ventanas(enLaDentada([71.6]), 0, 2.6, 3.2, VERDE_OSCURO),
      // Tablas claras que cierran lo alto del portón.
      relieve(enLaDentada([71.6]), 3.2, 2.6, 0.95, 0.03, 0x9a7147),
      faroles(enLaDentada([59.6]), 2.6, 0.75),
    ],
  },
);

const enLaDeLaCalle4 = alOriente(LINDERO_NORTE, 97.3);
const REJAS_ALTAS = enLaDeLaCalle4([77.2, 81.4, 86.2, 90.7, 94.8]);
export const ZOCALO = 0xa58f74;

/** La casa de la esquina de la calle 4, por la carrera: rejas altas y puertas angostas sobre un zócalo de piedra. */
export const esquinaDeLaCalle4: readonly Detalle[] = [
  { tipo: 'relieve', base: 0, alto: 1.15, vuelo: 0.05, color: ZOCALO },
  ventanas(REJAS_ALTAS, 1.2, 2.2, 0.95),
  rejas(REJAS_ALTAS, 1.2, 2.2, 0.95),
  ventanas(enLaDeLaCalle4([78.9, 83.6, 88.3]), 0, 3.1, 0.85, HIERRO),
  relieve(enLaDeLaCalle4([78.9, 83.6, 88.3]), 1.15, 3.12, 0.14, 0.12, 0x5a4a3c),
  faroles(enLaDeLaCalle4([75.9]), 2.6, 0.75),
];

// --- Acera occidental ---

/** El tejado empieza un metro adentro, como en la esquina: por la calle remata la cornisa. */
const tejado = (contorno: Cuerpo['contorno'], altura: number): Cuerpo => ({
  contorno,
  desde: altura,
  altura: altura + 0.45,
  techo: 'teja',
  colores: { muro: 0xf3f2ee, techo: 0x6f4d3f },
  frentes: [],
});

/** Lo que sigue de la casa de los balcones hacia la calle 4. OpenStreetMap la parte en tres. */
const sigueLaDeLosBalcones = (
  desde: number,
  hasta: number,
  contorno: Cuerpo['contorno'],
): Receta => {
  const { altura, colores, detalles } = fachadaDeLosBalcones(desde, hasta);
  return {
    altura,
    fachada: {
      techo: 'plano',
      colores,
      frentes: [{ mira: 'oriente', pisos: [], detalles }],
      cuerpos: [tejado(contorno, altura)],
    },
  };
};

const ALERO = 7.9;
const PISO = 4.9;
const LARGO_DE_LOS_CINCO = 16.3;
/** Desde la casa vecina del sur, que queda a la izquierda. */
const enLaDeLosCinco = (...puestos: readonly number[]) =>
  puestos.map((puesto) => puesto - LARGO_DE_LOS_CINCO / 2);
const CINCO = enLaDeLosCinco(2.5, 5.1, 7.7, 10.3, 12.9);

const casaDeCincoBalcones: Receta = casona(
  ALERO,
  { muro: BLANCO, techo: TEJA, carpinteria: MADERA, hierro: HIERRO },
  {
    oriente: [
      canal(LARGO_DE_LOS_CINCO, ALERO),
      ...balcones(CINCO, { piso: PISO, ancho: 1.7, barrotes: 6 }),
      // Las pilastras de yeso entre balcón y balcón.
      relieve(enLaDeLosCinco(1.2, 3.8, 6.4, 9, 11.6, 14.2), 0.3, PISO, ALERO - PISO - 0.3, 0.08),
      puertas(enLaDeLosCinco(1), 0.85, MADERA),
      ...ventanasDeReja(enLaDeLosCinco(2.9, 7.9), 1.05, 0xe9e6dd, 1, 2.1),
      ventanas(enLaDeLosCinco(5.4), 0, 2.9, 1.8, CAFE),
      puertas(enLaDeLosCinco(11.5), 1, MADERA),
      puertas(enLaDeLosCinco(14.4), 0.9, MADERA),
      faroles(enLaDeLosCinco(15.7), 2.7, 0.75),
      bajantes(enLaDeLosCinco(0.2, 16), ALERO, 0.3, HIERRO),
    ],
  },
);

/**
 * En las fotos no hay casas de aquí a la calle 4: solo una tapia blanca con tejas encima. OpenStreetMap dibuja
 * dos. El tramo de la calle 4 no se ve de frente: que siga igual hasta la primera casa es estimado.
 */
const tapia = (contorno: Cuerpo['contorno'], porLaCalle4 = false): Receta => {
  const tejas: readonly Detalle[] = [
    { tipo: 'relieve', base: 2.66, alto: 0.12, vuelo: 0.32, color: 0x5f4236 },
    { tipo: 'relieve', base: 2.78, alto: 0.12, vuelo: 0.18, color: TEJA },
  ];
  const receta = casona(
    2.9,
    { muro: 0xeae7df, techo: TEJA },
    { oriente: tejas, ...(porLaCalle4 && { norte: tejas }) },
  );
  return { ...receta, contorno, fachada: { ...receta.fachada, techo: 'plano' } };
};

export const carrera3: Readonly<Record<string, Receta>> = {
  'estimada-carrera-3-oriente-1': casaDeLosMarcosDentados,
  'conjunto-10303014': sigueLaDeLosBalcones(22.6, 39.4, [
    [-76.6033435, 2.4407398],
    [-76.6032979, 2.4408752],
    [-76.6033564, 2.4408944],
    [-76.6034011, 2.4407588],
  ]),
  'edificio-746033738': sigueLaDeLosBalcones(39.4, 49.5, [
    [-76.6032928, 2.4408905],
    [-76.60327, 2.4409596],
    [-76.6033294, 2.4409792],
    [-76.6033522, 2.4409101],
  ]),
  'edificio-746033739': casaDeCincoBalcones,
  'edificio-746033741': tapia([
    [-76.6031788, 2.4411991],
    [-76.6032109, 2.4411038],
    [-76.6032144, 2.4411049],
    [-76.6031822, 2.4412003],
  ]),
  'edificio-746033742': tapia(
    [
      [-76.603136, 2.441326],
      [-76.6032585, 2.4413663],
      [-76.6032597, 2.4413629],
      [-76.6031405, 2.4413237],
      [-76.6031822, 2.4412003],
      [-76.6031788, 2.4411991],
    ],
    true,
  ),
};
