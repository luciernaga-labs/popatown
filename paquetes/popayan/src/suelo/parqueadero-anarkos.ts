import type { Coordenada, Suelo } from '@popatown/core';
import { enElMapa } from '../fachadas/lotes-del-molino.ts';
import { EN_LA_CALZADA } from './pintura.ts';

// El parqueadero que hoy ocupa la manzana del antiguo centro comercial Anarkos, entre las calles 6 y 7 y las carreras 5 y 6.
// Lo confirmó Alejandro (1-ene-2027). Que va de calle a calle, que es asfaltado, que caben unos 250 carros y dónde quedan
// sus dos entradas sale de OpenStreetMap (2025). Cómo van los puestos por dentro, la cerca y la caseta son estimados.

/** Metros desde la esquina de la calle 6 con carrera 6: hacia la carrera 5 y hacia la calle 7. */
export type EnElLote = readonly [alOriente: number, alSur: number];

/** El seno y el coseno de lo que va girada la carrera 6. */
const [SEN, COS] = [0.349, 0.937];

export const aMetrosDelLote = ([u, v]: EnElLote): readonly [x: number, z: number] => [
  -3.3 + u * COS - v * SEN,
  159 + u * SEN + v * COS,
];
const enElLote = (puntos: readonly EnElLote[]): Coordenada[] =>
  enElMapa(puntos.map(aMetrosDelLote));

/** Grados desde el norte de un carro que mira hacia la carrera 5. */
export const HACIA_LA_CARRERA_5 = 90 + (Math.atan2(SEN, COS) * 180) / Math.PI;

/** Las esquinas, por dentro de los andenes: la 6 con 6, la 6 con 5, la 7 con 5 y la 7 con 6. */
export const LOTE = {
  noroccidente: [5.8, 4.3],
  nororiente: [94.2, 0.1],
  suroriente: [93.6, 84.4],
  suroccidente: [5.8, 83.6],
} as const satisfies Record<string, EnElLote>;

/** El centro de cada entrada y la mitad de su ancho. */
export const ENTRADAS = { calle6: 59, calle7: 48.3, media: 3 } as const;

/** Las filas de puestos: dónde empieza cada una, y hacia qué lado queda su pasillo. */
export const PUESTO = { hondo: 5, ancho: 2.5 } as const;
export const FILAS: readonly { readonly desde: number; readonly pasillo: 1 | -1 }[] = [
  { desde: 6.3, pasillo: 1 },
  { desde: 18.6, pasillo: -1 },
  { desde: 23.6, pasillo: 1 },
  { desde: 35.9, pasillo: -1 },
  { desde: 40.9, pasillo: 1 },
  { desde: 53.2, pasillo: -1 },
  { desde: 58.2, pasillo: 1 },
  { desde: 70.5, pasillo: -1 },
  { desde: 75.5, pasillo: 1 },
  { desde: 87.8, pasillo: -1 },
];
export const A_LO_LARGO = { desde: 14, puestos: 24 } as const;

/** Un poco más que los puestos: así también se pinta la raya que cierra la fila. */
const HASTA = A_LO_LARGO.desde + A_LO_LARGO.puestos * PUESTO.ancho + 0.12;

const entrada = (id: string, centro: number, [desde, hasta]: EnElLote): Suelo => ({
  id: `parqueadero-anarkos-${id}`,
  ...EN_LA_CALZADA,
  contorno: enElLote([
    [centro - ENTRADAS.media, desde],
    [centro + ENTRADAS.media, desde],
    [centro + ENTRADAS.media, hasta],
    [centro - ENTRADAS.media, hasta],
  ]),
});

export const suelosDelParqueadero: readonly Suelo[] = [
  { id: 'parqueadero-anarkos', ...EN_LA_CALZADA, contorno: enElLote(Object.values(LOTE)) },
  // Cortan el andén y entran un poco en la calle: a ras del bordillo dejarían un escalón.
  entrada('por-la-6', ENTRADAS.calle6, [-0.5, 5]),
  entrada('por-la-7', ENTRADAS.calle7, [83, 92.5]),
  ...FILAS.map(({ desde }, i): Suelo => {
    const medio = desde + PUESTO.hondo / 2;
    return {
      id: `parqueadero-anarkos-fila-${i + 1}`,
      ...EN_LA_CALZADA,
      contorno: enElLote([
        [desde, A_LO_LARGO.desde],
        [desde + PUESTO.hondo, A_LO_LARGO.desde],
        [desde + PUESTO.hondo, HASTA],
        [desde, HASTA],
      ]),
      dibujo: {
        cual: 'puestos-de-parqueo',
        eje: enElLote([
          [medio, A_LO_LARGO.desde],
          [medio, HASTA],
        ]),
      },
    };
  }),
];
