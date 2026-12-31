import type { Coordenada } from '@popatown/core';
import { enElMapa } from './lotes-del-molino.ts';

// Medidas del Hotel La Herrería Colonial (carrera 5 # 2-08) que usan la fachada, el muro y el jardín. El sitio y el
// tamaño son del contorno de OpenStreetMap (way 712154870), corrido 0,8 m al sur para que quepa el andén de la calle 2.
// Cómo se reparten los cuerpos se vio en las fotos de su ficha de Booking.com, consultada el 31-12-2026. Los metros de
// cada uno se calcularon a ojo, con ±0,7 m.

export type Metros = readonly [x: number, z: number];

const ESQUINA: Metros = [223.15, -191.34];

/** Metros desde la esquina de las dos calles: hacia el occidente por la calle 2, y hacia el sur por la carrera 5. */
export const enLaPlanta = (alOccidente: number, alSur: number): Metros => [
  ESQUINA[0] - 0.9503 * alOccidente - 0.3107 * alSur,
  ESQUINA[1] - 0.3107 * alOccidente + 0.9503 * alSur,
];
export const enLaHerreria = (puntos: readonly Metros[]): Coordenada[] =>
  enElMapa(puntos.map(([alOccidente, alSur]) => enLaPlanta(alOccidente, alSur)));

/** Metros sobre el parque. Queda unas gradas por encima de la calle 2. */
export const PISO = -5.4;

export const ANCHO = 19.57;
export const HONDO = 13.57;
/** El pórtico de la esquina, con el balcón cubierto encima. */
export const PORTICO = { ancho: 6, hondo: 3, alto: 3.1 } as const;
/** El cuerpo del hastial, por la carrera 5: de dónde a dónde va hacia el sur. */
export const PRINCIPAL = { desde: 3, hasta: 8.2, hondo: 9.5, alto: 6.2 } as const;
export const TORRE = { desde: 6, hasta: 9.5, alto: 7.9 } as const;
/** El segundo hastial, por la calle 2. */
export const NORTE = { desde: 9.5, hasta: 15, hondo: 8, alto: 5.9 } as const;
/** El hastial pequeño del sur. */
export const SUR = { desde: 10, hondo: 9, alto: 5 } as const;
export const GARAJE = { desde: 3.2, hasta: 9.5, fin: 17.3, alto: 3.2 } as const;
/** El arco de la entrada. */
export const ENTRADA = { alSur: 1.5, ancho: 1.7 } as const;

export const cuadroDe = (
  [u0, u1]: readonly [number, number],
  [v0, v1]: readonly [number, number],
): readonly Metros[] => [
  [u0, v0],
  [u0, v1],
  [u1, v1],
  [u1, v0],
];

export const CONTORNO: readonly Metros[] = [
  [0, 0],
  [0, HONDO],
  [GARAJE.desde, HONDO],
  [GARAJE.desde, GARAJE.fin],
  [GARAJE.hasta, GARAJE.fin],
  [GARAJE.hasta, HONDO],
  [ANCHO, HONDO],
  [ANCHO, 0],
];

// --- El muro bajo ---

/** Dónde va la cara de afuera del muro, contada desde la casa. */
const [AL_ORIENTE, AL_NORTE] = [-4.4, -1.05];
export const RADIO = 1.7;
/** La esquina del muro es curva. */
const CURVA = Array.from({ length: 7 }, (_, i): Metros => {
  const giro = (i / 6) * (Math.PI / 2);
  return [AL_ORIENTE + RADIO * (1 - Math.cos(giro)), AL_NORTE + RADIO * (1 - Math.sin(giro))];
});

export interface TramoDeMuro {
  readonly eje: readonly Metros[];
  /** Metros sobre el parque de la piedra de encima. */
  readonly cota: number;
}
/** De sur a norte: baja por escalones con la calle. Entre el tercero y el cuarto queda la puerta. */
export const MUROS: readonly TramoDeMuro[] = [
  {
    eje: [
      [AL_ORIENTE, 13.4],
      [AL_ORIENTE, 9.6],
    ],
    cota: -4.15,
  },
  {
    eje: [
      [AL_ORIENTE, 9.6],
      [AL_ORIENTE, 5.8],
    ],
    cota: -4.4,
  },
  {
    eje: [
      [AL_ORIENTE, 5.8],
      [AL_ORIENTE, 2.55],
    ],
    cota: -4.62,
  },
  { eje: [...CURVA, [PORTICO.ancho - 0.1, AL_NORTE]], cota: -4.8 },
  {
    eje: [
      [PORTICO.ancho - 0.1, AL_NORTE],
      [PORTICO.ancho - 0.1, 0],
    ],
    cota: -4.8,
  },
];
/** Los pilares de las dos entradas: la de a pie y la de los carros. */
export const PILARES: readonly { readonly en: Metros; readonly cota: number }[] = [
  { en: [AL_ORIENTE + 0.2, 0.62], cota: -3.95 },
  { en: [AL_ORIENTE + 0.2, 2.4], cota: -3.95 },
  { en: [AL_ORIENTE + 0.2, 13.5], cota: -3.4 },
  { en: [AL_ORIENTE + 0.2, 17.2], cota: -3.3 },
];
/** El grueso del muro. */
export const GRUESO = 0.32;
