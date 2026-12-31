import type { Suelo } from '@popatown/core';
import { enPlanta } from '../fachadas/loteria.ts';
import { enElMapa } from '../fachadas/lotes-del-molino.ts';

// El lote de la Lotería del Cauca frente a la glorieta. En las fotos que se citan en `fachadas/loteria.ts` se ven la
// reja, el césped a los dos lados de ella y el andén de losas. Hasta dónde llega cada cosa es estimado.

/** La reja casi sigue el muro. Metros hacia atrás del frente: negativo es hacia la glorieta. */
export const enLaReja = (alNorte: number) => -11 + (alNorte / 55) * 2.5;
/** Por donde se entra, en metros desde la punta sur del frente. */
export const PORTON = { desde: 35, hasta: 40 } as const;
export const FIN_DE_LA_REJA = 55;

const CESPED = { color: 0x74804c, dibujo: { cual: 'cesped' } } as const;
/** Del muro al césped queda una franja dura. */
const JUNTO_AL_MURO = -1.3;

const PRADOS: Readonly<Record<string, readonly (readonly [alNorte: number, atras: number])[]>> = {
  'jardin-sur': [
    [0.4, JUNTO_AL_MURO],
    [28.5, JUNTO_AL_MURO],
    [PORTON.desde - 0.6, -5],
    [PORTON.desde - 0.6, enLaReja(PORTON.desde) + 0.35],
    [0.4, enLaReja(0) + 0.35],
  ],
  'jardin-norte': [
    [PORTON.hasta + 0.6, -5],
    [48.5, -3.5],
    [FIN_DE_LA_REJA - 0.3, -3.5],
    [FIN_DE_LA_REJA - 0.3, enLaReja(FIN_DE_LA_REJA) + 0.35],
    [PORTON.hasta + 0.6, enLaReja(PORTON.hasta) + 0.35],
  ],
  'prado-de-afuera': [
    [0.4, enLaReja(0) - 0.35],
    [PORTON.desde - 1, enLaReja(PORTON.desde) - 0.35],
    [PORTON.desde - 1, -16],
    [21, -17],
    [12, -20],
    [0.4, -24],
  ],
};

export const suelosDeLaLoteria: readonly Suelo[] = Object.entries(PRADOS).map(([id, puntos]) => ({
  id: `loteria-${id}`,
  superficie: 'pasto',
  contorno: enElMapa(puntos.map(([alNorte, atras]) => enPlanta(alNorte, atras))),
  ...CESPED,
}));
