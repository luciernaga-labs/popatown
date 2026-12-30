import type { Detalle } from '@popatown/core';
import { barandas, casona, parejos } from './casona.ts';
import { HIERRO, TEJA } from './colores.ts';
import { relieve } from './piezas.ts';
import type { Receta } from './receta.ts';

// Institución Educativa Francisco Antonio de Ulloa, en la esquina de la carrera 3 con la calle 7. Su sitio sale de
// OpenStreetMap y de su dirección, calle 7 # 3-40. Se miró en Mapillary: kaxtillo, 11-07-2015 y 21-05-2020. Los árboles
// tapan buena parte: son vistos los dos pisos, el color, las molduras verdes, los ventanales de cuadrícula y la reja;
// cuántos ventanales hay y sus medidas son estimados.

const CREMA = 0xe8dcb4;
const VERDE = 0x5f7a5c;
const VIDRIO = 0x4d5654;
const ALERO = 8;

/** Dos pisos de ventanales entre pilastras. */
const deVentanales = (largo: number): readonly Detalle[] => {
  const cuantos = Math.max(2, Math.round(largo / 3.6));
  const ejes = parejos(largo, cuantos);
  const ancho = largo / cuantos - 0.9;
  const pilastras = ejes.slice(1).map((eje) => eje - largo / cuantos / 2);
  return [
    ...[1.1, 4.9].flatMap((base): readonly Detalle[] => [
      { tipo: 'vano', en: ejes, ancho, base, alto: 2, fondo: 0.2, color: VIDRIO },
      { ...barandas(ejes, ancho, base, 2, 0), cantidad: 3 },
      relieve(ejes, ancho, base + 0.96, 0.07, 0.03, HIERRO),
    ]),
    relieve(pilastras, 0.45, 0, ALERO - 0.7, 0.14, CREMA),
    ...[3.7, ALERO - 0.7].map(
      (base): Detalle => ({ tipo: 'relieve', base, alto: 0.24, vuelo: 0.18, color: VERDE }),
    ),
  ];
};

const base = casona(
  ALERO,
  { muro: CREMA, techo: TEJA, hierro: HIERRO },
  { oriente: deVentanales(38.2) },
);
const ulloa: Receta = {
  ...base,
  fachada: {
    ...base.fachada,
    techo: 'teja',
    frentes: [
      ...(base.fachada?.frentes ?? []),
      // El mapa quiebra en tres el costado de la calle 7.
      ...[35.8, 11.2, 32.3].map((largo, muro) => ({
        mira: 'sur' as const,
        muro,
        pisos: [],
        detalles: deVentanales(largo),
      })),
    ],
  },
};

const MURETE = 0.7;
/** Barrotes altos, con un travesaño arriba y otro abajo. */
const deReja = (largo: number): readonly Detalle[] => [
  { ...barandas([0], largo, MURETE, 1.9, 0), cantidad: Math.round(largo / 0.5) },
];
const reja: Receta = {
  altura: MURETE,
  fachada: {
    techo: 'plano',
    colores: { muro: 0x7d776c, techo: 0x7d776c, hierro: HIERRO },
    frentes: [
      { mira: 'oriente', pisos: [], detalles: deReja(40.4) },
      { mira: 'sur', pisos: [], detalles: deReja(81.6) },
    ],
  },
};

export const colegioUlloa: Readonly<Record<string, Receta>> = {
  'conjunto-10303003': ulloa,
  'ulloa-reja': reja,
};
