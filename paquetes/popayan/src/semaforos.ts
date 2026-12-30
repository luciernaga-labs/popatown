import type { Coordenada, Modelo, Objeto, Semaforo } from '@popatown/core';

/** Alto de cada luz. La caja sale un poco del poste. */
const ALTO = { rojo: 3.1, ambar: 2.82, verde: 2.54 };
const FRENTE = 0.23;
const NEGRO = 0x1e2022;
const GRIS = 0x7d8387;

/** Genérico: un poste con una caja negra y viseras. Las luces las pone el motor. */
export const modelosDeSemaforo: Readonly<Record<string, Modelo>> = {
  semaforo: {
    piezas: [
      {
        forma: 'torno',
        pie: [0, 0, 0],
        perfil: [
          [0.13, 0],
          [0.13, 0.06],
        ],
        lados: 8,
        color: GRIS,
      },
      {
        forma: 'torno',
        pie: [0, 0, 0],
        perfil: [
          [0.055, 0.06],
          [0.05, 3.35],
        ],
        lados: 8,
        color: GRIS,
      },
      { forma: 'caja', centro: [0, 2.82, 0.12], medidas: [0.32, 0.92, 0.2], color: NEGRO },
      ...Object.values(ALTO).map(
        (alto) =>
          ({
            forma: 'caja',
            centro: [0, alto + 0.125, FRENTE + 0.07],
            medidas: [0.24, 0.015, 0.16],
            color: NEGRO,
          }) as const,
      ),
    ],
    lejos: [
      {
        desde: 40,
        piezas: [
          { forma: 'caja', centro: [0, 1.6, 0], medidas: [0.1, 3.2, 0.1], color: GRIS },
          { forma: 'caja', centro: [0, 2.82, 0.12], medidas: [0.32, 0.92, 0.2], color: NEGRO },
        ],
      },
    ],
    solidos: [{ en: [0, 0], radio: 0.13 }],
  },
};

/** Segundos. Un ciclo corto: con más, la fila en rojo da la vuelta a la manzana. Entre el ámbar de una calle y el verde de la otra, el cruce se despeja. */
const AMBAR = 3;
const DESPEJE = 1;
const VERDES = { calle: 9, carrera: 13 };
const CICLO = VERDES.calle + VERDES.carrera + 2 * (AMBAR + DESPEJE);

const poner = (
  id: string,
  en: Coordenada,
  verde: Semaforo['verde'],
  poste: { readonly en: Coordenada; readonly giro: number },
): Semaforo => ({
  id,
  en,
  ciclo: CICLO,
  verde,
  ambar: AMBAR,
  poste: {
    ...poste,
    luces: {
      rojo: [0, ALTO.rojo, FRENTE],
      ambar: [0, ALTO.ambar, FRENTE],
      verde: [0, ALTO.verde, FRENTE],
    },
  },
});

/**
 * Los dos de la calle 3 con carrera 3, según OpenStreetMap: nodos 13538419490 y 13538419491. El mapa
 * no trae los tiempos ni el sitio del poste: son un supuesto. Van en el andén derecho.
 */
export const semaforos: readonly Semaforo[] = [
  poner(
    'semaforo-calle-3',
    [-76.6028229, 2.4422421],
    { desde: 0, dura: VERDES.calle },
    { en: [-76.6028384, 2.4422203], giro: 288 },
  ),
  poner(
    'semaforo-carrera-3',
    [-76.6027954, 2.4421898],
    { desde: VERDES.calle + AMBAR + DESPEJE, dura: VERDES.carrera },
    { en: [-76.6027779, 2.4421772], giro: 199 },
  ),
];

export const objetosDeSemaforo: readonly Objeto[] = semaforos.map(
  ({ id, poste: { en, giro } }) => ({
    id: `poste-${id}`,
    modelo: 'semaforo',
    en,
    giro,
  }),
);
