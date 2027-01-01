import type { Coordenada, Modelo, Objeto, Pieza, Semaforo } from '@popatown/core';
import { FASES } from './suelo/avenida.ts';
import { coordenada, type Metros } from './suelo/humilladero.ts';

/** Alto de cada luz. La caja sale un poco del poste. */
const ALTO = { rojo: 3.1, ambar: 2.82, verde: 2.54 };
const FRENTE = 0.23;
const NEGRO = 0x1e2022;
const GRIS = 0x7d8387;

/** Genérico: un poste con una caja negra y viseras. Las luces las pone el motor. */
/** Alto de las luces del de brazo, y hasta dónde llega sobre la calle. */
const ALTO_EN_BRAZO = { rojo: 5.68, ambar: 5.4, verde: 5.12 };
const BRAZO = 3.6;
const FRENTE_EN_BRAZO = 0.13;
const AMARILLO = 0xb8963c;

const cajaDeLuces = (fondo: number): Pieza => ({
  forma: 'caja',
  centro: [-BRAZO, ALTO_EN_BRAZO.ambar, 0],
  medidas: [0.34, 0.98, fondo],
  color: NEGRO,
});
const codo = (lados: number): Pieza => ({
  forma: 'tubo',
  puntos: [
    [[0, 0, 0], 0.09],
    [[0, 4.3, 0], 0.075],
    [[-0.45, 5.15, 0], 0.065],
    [[-1.3, 5.62, 0], 0.055],
    [[-BRAZO, 5.95, 0], 0.045],
  ],
  lados,
  color: GRIS,
});

/** Un poste que se dobla sobre la calle, con la caja en la punta: así son los de la avenida en Mapillary (2016). */
const deBrazo: Modelo = {
  piezas: [
    codo(7),
    {
      forma: 'torno',
      pie: [0, 0, 0],
      perfil: [
        [0.115, 0],
        [0.115, 0.75],
      ],
      lados: 7,
      color: AMARILLO,
    },
    cajaDeLuces(0.2),
    ...Object.values(ALTO_EN_BRAZO).map(
      (alto): Pieza => ({
        forma: 'caja',
        centro: [-BRAZO, alto + 0.125, FRENTE_EN_BRAZO + 0.07],
        medidas: [0.24, 0.015, 0.16],
        color: NEGRO,
      }),
    ),
  ],
  lejos: [{ desde: 40, piezas: [codo(4), cajaDeLuces(0.2)] }],
  solidos: [{ en: [0, 0], radio: 0.13 }],
};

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
  'semaforo-de-brazo': deBrazo,
};

/** Segundos. Un ciclo corto: con más, la fila en rojo da la vuelta a la manzana. Entre el ámbar de una calle y el verde de la otra, el cruce se despeja. */
const AMBAR = 3;
const DESPEJE = 1;
/** Visto en un video propio de la carrera 9 (1-ene-2027): dos segundos de rojo con amarillo antes del verde. */
const ROJO_CON_AMBAR = 2;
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
  rojoConAmbar: ROJO_CON_AMBAR,
  poste: {
    ...poste,
    luces: {
      rojo: [0, ALTO.rojo, FRENTE],
      ambar: [0, ALTO.ambar, FRENTE],
      verde: [0, ALTO.verde, FRENTE],
    },
  },
});

/** Metros del borde de la calzada al poste. */
const EN_EL_ANDEN = 0.6;

/** Uno de la avenida: dónde paran los carros, hacia dónde van y de qué ancho es su calle. En metros. */
function deLaAvenida(
  id: string,
  pare: Metros,
  hacia: Metros,
  ancho: number,
  verde: Semaforo['verde'],
): Semaforo {
  const largo = Math.hypot(...hacia);
  const [ux, uz] = [hacia[0] / largo, hacia[1] / largo];
  const lado = ancho / 2 + EN_EL_ANDEN;
  const giro = (Math.atan2(-ux, uz) * 180) / Math.PI;
  const luz = (alto: number) => [-BRAZO, alto, FRENTE_EN_BRAZO] as const;
  return {
    id: `semaforo-${id}`,
    en: coordenada(pare),
    ciclo: FASES.ciclo,
    verde,
    ambar: FASES.ambar,
    rojoConAmbar: ROJO_CON_AMBAR,
    poste: {
      en: coordenada([pare[0] - uz * lado, pare[1] + ux * lado]),
      giro: Math.round((giro + 360) % 360),
      luces: {
        rojo: luz(ALTO_EN_BRAZO.rojo),
        ambar: luz(ALTO_EN_BRAZO.ambar),
        verde: luz(ALTO_EN_BRAZO.verde),
      },
    },
  };
}

/**
 * Los de la calle 1. El cruce con la carrera 9 tiene semáforo según Alejandro (30-dic-2026) y Mapillary (29-jul-2016,
 * kaxtillo); el de la carrera 11, según OpenStreetMap (2023 y 2026) y Mapillary (1-dic-2016). Cuántos postes hay,
 * dónde queda cada uno y los tiempos son estimados.
 */
const semaforosDeLaAvenida: readonly Semaforo[] = [
  deLaAvenida('carrera-9-al-oriente', [-121.8, -464.5], [0.99, 0.142], 7.4, FASES.carrera9.avenida),
  deLaAvenida(
    'carrera-9-al-occidente',
    [-85.7, -470.6],
    [-0.99, -0.138],
    7.4,
    FASES.carrera9.avenida,
  ),
  deLaAvenida('carrera-9-al-sur', [-99.1, -487.4], [-0.333, 0.943], 8, FASES.carrera9.carrera),
  deLaAvenida('carrera-9-al-norte', [-99.5, -455.3], [0.314, -0.95], 6, FASES.carrera9.carrera),
  deLaAvenida('carrera-11-al-oriente', [-314, -491.7], [1, -0.018], 7.4, FASES.carrera11.avenida),
  deLaAvenida(
    'carrera-11-al-occidente',
    [-286.5, -497.9],
    [-0.991, -0.135],
    7.4,
    FASES.carrera11.avenida,
  ),
  deLaAvenida('carrera-11-al-sur', [-304.8, -514.4], [-0.163, 0.987], 6, FASES.carrera11.carrera),
  deLaAvenida(
    'carrera-11-al-norte',
    [-305.4, -485.5],
    [0.33, -0.944],
    4.9,
    FASES.carrera11.carrera,
  ),
];

/**
 * Los dos de la calle 3 con carrera 3, según OpenStreetMap: nodos 13538419490 y 13538419491. El mapa
 * no trae los tiempos ni el sitio del poste: son un supuesto. Van en el andén derecho.
 */
const semaforosDelCentro: readonly Semaforo[] = [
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

export const semaforos: readonly Semaforo[] = [...semaforosDelCentro, ...semaforosDeLaAvenida];

const postes = (cuales: readonly Semaforo[], modelo: string): Objeto[] =>
  cuales.map(({ id, poste: { en, giro } }) => ({ id: `poste-${id}`, modelo, en, giro }));

export const objetosDeSemaforo: readonly Objeto[] = [
  ...postes(semaforosDelCentro, 'semaforo'),
  ...postes(semaforosDeLaAvenida, 'semaforo-de-brazo'),
];
