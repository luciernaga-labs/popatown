import type { Coordenada, Suelo } from '@popatown/core';
import { sobreLaCalle } from '../fachadas/piezas.ts';

// La plazoleta alta que está junto al Palacio Nacional y las gradas de su puerta. Se vio en fotos de Cronista
// (Wikimedia Commons, 2008) y de Mapillary (ejegg, 08-02-2020; augusto_ibarra, 06-08-2016). La forma es la de
// OpenStreetMap, y los puestos de la estatua y el asta salen de dos fotos que no se publican. Las gradas se contaron; sus medidas y la altura de los muros son estimadas.

/** Metros hacia el oriente por la calle 3 y hacia el sur, desde la esquina de la torre. */
export const enElPalacio = sobreLaCalle([-76.6033485, 2.4423695], [-76.6028518, 2.4422076]);

type Puntos = readonly (readonly [alOriente: number, alSur: number])[];
export const lote = (puntos: Puntos): Coordenada[] => puntos.map(([s, t]) => enElPalacio(s, t));
export const cuadro = (
  [oeste, este]: readonly [number, number],
  [norte, sur]: readonly [number, number],
): Coordenada[] =>
  lote([
    [oeste, norte],
    [este, norte],
    [este, sur],
    [oeste, sur],
  ]);

export const LARGO = 58.1;
export const FONDO = 32.5;
/** Hasta dónde llega el ala de la carrera 4. */
export const OCCIDENTE = -32.73;

export const PLANTA: readonly Coordenada[] = lote([
  [0, 0],
  [LARGO, 0],
  [LARGO, FONDO],
  [OCCIDENTE, FONDO],
  [OCCIDENTE, 17.87],
  [-27.68, 17.87],
  [-27.68, 21.86],
  [-6.04, 21.86],
  [-6.04, 15],
  [-1.7, 15],
  [-1.7, 9],
  [0, 9],
]);

/** Sobre el origen. Es la del andén junto a la puerta; hacia la carrera 4 el terreno sube 15 cm más. */
export const ANDEN_DEL_PALACIO = 0.2;
const CONTRAHUELLA = 0.17;
/** Lo que la plazoleta queda por encima de la calle: nueve gradas. */
export const ALTO_DE_LA_PLAZOLETA = CONTRAHUELLA * 9;
/** El umbral de la puerta de la calle 3: ocho gradas. */
export const UMBRAL = CONTRAHUELLA * 8;
/** Metros desde la torre hasta el centro de la puerta. */
export const PUERTA = LARGO / 2;

const SILLAR = 0x675e52;
const GRADA = 0x99948a;
const LOSA = 0xa39d90;
/** La de la plazoleta, casi toda oscura. */
const LOSA_OSCURA = 0x776a5d;

const zona = (id: string, contorno: readonly Coordenada[], alto: number, color: number): Suelo => ({
  id: `palacio-${id}`,
  superficie: 'piedra',
  contorno,
  cota: ANDEN_DEL_PALACIO + alto,
  color,
});

/** Angostas, como en las fotos: ocupan todo el andén. */
const HUELLA = 0.22;
const DESCANSO = 0.35;
/** Media anchura del descanso. */
const MEDIO = 2.5;
/** Bajan por los tres lados, de la más ancha a la más angosta. */
const gradasDeLaPuerta = Array.from({ length: 8 }, (_, i): Suelo => {
  const sale = HUELLA * (7 - i);
  return zona(
    `puerta-${i + 1}`,
    cuadro([PUERTA - MEDIO - sale, PUERTA + MEDIO + sale], [-DESCANSO - sale, 0.05]),
    CONTRAHUELLA * (i + 1),
    i % 2 ? GRADA : LOSA,
  );
});

const PELDANO = 0.32;
const PELDANO_DE_LA_ESQUINA = 0.4;
/** El de los muros. */
const GRUESO = 0.45;
/** Las de la esquina suben hacia el oriente. */
const ESQUINA = [GRUESO, 6] as const;
/** Se meten 5 cm en los muros de los lados, que ganan por ir después. */
const BAJO_LOS_MUROS = [ESQUINA[0] - 0.05, ESQUINA[1] + 0.05] as const;
/** Las de la calle 3, junto a la torre, suben hacia el sur. */
const JUNTO_A_LA_TORRE = [-4.75, -2] as const;
const gradasDeLaPlazoleta = Array.from({ length: 8 }, (_, i) => {
  // Cada una sigue por debajo de las que van después, y la primera sale un poco. Con los bordes a ras, la plazoleta
  // dejaría franjas de muro entre grada y grada.
  const tramo = (peldano: number) => [i ? i * peldano : -0.05, 8 * peldano] as const;
  const [desde, hasta] = tramo(PELDANO_DE_LA_ESQUINA);
  const [alto, color] = [CONTRAHUELLA * (i + 1), i % 2 ? GRADA : LOSA];
  return [
    zona(
      `esquina-${i + 1}`,
      cuadro([OCCIDENTE + desde, OCCIDENTE + hasta], BAJO_LOS_MUROS),
      alto,
      color,
    ),
    zona(`torre-${i + 1}`, cuadro(JUNTO_A_LA_TORRE, tramo(PELDANO)), alto, color),
  ];
}).flat();

const ALTO_DEL_MURO = 2.3;
const ALTO_DEL_PILAR = 2.8;
/** Lo que ocupan las gradas hacia adentro, con un pilar al final. */
const TRAMO = PELDANO * 8 + 0.2;
const FIN_DE_LA_ESQUINA = OCCIDENTE + PELDANO_DE_LA_ESQUINA * 8 + 0.2;

const muro = (
  id: string,
  largo: readonly [number, number],
  hondo: readonly [number, number],
): Suelo => zona(`muro-${id}`, cuadro(largo, hondo), ALTO_DEL_MURO, SILLAR);

const PIE_NORTE = JUNTO_A_LA_TORRE[0] - GRUESO;
const muros = [
  muro('norte', [FIN_DE_LA_ESQUINA, PIE_NORTE], [0, GRUESO]),
  // Baja con las gradas hasta la carrera 4.
  {
    ...zona('pretil', cuadro([OCCIDENTE, FIN_DE_LA_ESQUINA], [0, GRUESO]), 0, SILLAR),
    cota: {
      desde: { en: enElPalacio(OCCIDENTE, 0), altura: ANDEN_DEL_PALACIO + 0.8 },
      hasta: { en: enElPalacio(FIN_DE_LA_ESQUINA, 0), altura: ANDEN_DEL_PALACIO + ALTO_DEL_MURO },
    },
  },
  muro('occidente', [OCCIDENTE, OCCIDENTE + GRUESO], [ESQUINA[1], 17.87]),
  // Los que cierran las gradas por los lados.
  muro('esquina-sur', [OCCIDENTE, FIN_DE_LA_ESQUINA], [ESQUINA[1], ESQUINA[1] + GRUESO]),
  muro('torre', [PIE_NORTE, JUNTO_A_LA_TORRE[0]], [0, TRAMO]),
  muro('torre-oriente', [JUNTO_A_LA_TORRE[1], 0], [0, GRUESO]),
];

/** Sitios parejos, con uno en cada punta. */
const repartir = (desde: number, hasta: number, tramos: number) =>
  Array.from({ length: tramos + 1 }, (_, i) => desde + ((hasta - desde) * i) / tramos);

const MEDIO_PILAR = 0.33;
const alCentro = GRUESO / 2;
/** De un pilar al siguiente. Los dos lados dan casi lo mismo: así la reja es una sola. */
export const ENTRE_PILARES = 2.95;

const enElNorte = repartir(FIN_DE_LA_ESQUINA - alCentro, PIE_NORTE + alCentro, 8);
const enElOccidente = repartir(ESQUINA[1] + alCentro, 17.87 - alCentro - 0.1, 4);

const ALTO_DE_LA_ESQUINA = OCCIDENTE + alCentro + ENTRE_PILARES;

export interface Pilar {
  readonly en: Coordenada;
  /** Hacia dónde sigue la reja, si sigue. */
  readonly reja?: 'oriente' | 'sur' | 'occidente';
}

export const pilares: readonly Pilar[] = [
  ...enElNorte.map(
    (s, i): Pilar => ({
      en: enElPalacio(s, alCentro),
      ...(i < enElNorte.length - 1 && { reja: 'oriente' }),
    }),
  ),
  ...enElOccidente.map(
    (t, i): Pilar => ({
      en: enElPalacio(OCCIDENTE + alCentro, t),
      ...(i < enElOccidente.length - 1 && { reja: 'sur' }),
    }),
  ),
  { en: enElPalacio(JUNTO_A_LA_TORRE[1] + alCentro, alCentro) },
  // Arriba de las gradas de la esquina.
  { en: enElPalacio(ALTO_DE_LA_ESQUINA, ESQUINA[1] + alCentro), reja: 'occidente' },
];

const basesDePilar = [
  ...enElNorte.map((s) => [s, alCentro] as const),
  ...enElOccidente.map((t) => [OCCIDENTE + alCentro, t] as const),
  [JUNTO_A_LA_TORRE[1] + alCentro, alCentro] as const,
  [ALTO_DE_LA_ESQUINA, ESQUINA[1] + alCentro] as const,
].map(([s, t], i) =>
  zona(
    `pilar-${i + 1}`,
    cuadro([s - MEDIO_PILAR, s + MEDIO_PILAR], [t - MEDIO_PILAR, t + MEDIO_PILAR]),
    ALTO_DEL_PILAR,
    SILLAR,
  ),
);

/** Las tres gradas bajas de la puerta de la torre. */
const DEL_PORTAL = 0.15;
export const GRADAS_DEL_PORTAL = DEL_PORTAL * 3;
const gradasDelPortal = [0, 1, 2].map((i) =>
  zona(
    `portal-${i + 1}`,
    cuadro([-3 + i * 0.35, 0.05], [2.9 + i * 0.35, 9]),
    ALTO_DE_LA_PLAZOLETA + DEL_PORTAL * (i + 1),
    LOSA_OSCURA,
  ),
);

/** Medidos sobre la foto aérea, con ±1 m. */
export const SITIO_DE_LA_ESTATUA = enElPalacio(-21.9, 10.1);
export const SITIO_DEL_ASTA = enElPalacio(-30.5, 13.4);

/** Donde dos se cruzan gana la última. El Palacio se para en la suya. */
export const plazoletaDelPalacio: readonly Suelo[] = [
  {
    ...zona('plazoleta', cuadro([OCCIDENTE, 0], [0, 21.9]), ALTO_DE_LA_PLAZOLETA, LOSA_OSCURA),
    dibujo: { cual: 'losa', eje: [enElPalacio(-32, 11), enElPalacio(0, 11)] },
  },
  ...gradasDelPortal,
  ...gradasDeLaPlazoleta,
  ...muros,
  ...basesDePilar,
  zona('piso', PLANTA, 0, GRADA),
  ...gradasDeLaPuerta,
];
