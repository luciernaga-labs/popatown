import {
  type Cebra,
  type Coordenada,
  crearProyeccion,
  engrosar,
  type Punto,
  type Suelo,
  type Transito,
  type Via,
} from '@popatown/core';
import { ORIGEN } from '../origen.ts';
import { coordenada, type Metros } from './humilladero.ts';

// La avenida de la calle 1, de la glorieta a la carrera 11. Por dónde va cada calzada, la glorieta y sus cebras salen
// de OpenStreetMap; los dos carriles por sentido, el separador y el semáforo de la carrera 9, de Alejandro
// (30-dic-2026). En fotos de Mapillary de 2016 y 2017 se ven el separador con árboles, las cebras gastadas de la
// carrera 9 y los bordillos amarillos y negros. Las medidas son estimadas. En metros desde el parque: x al oriente, z al sur.

const { aMetros, aCoordenada } = crearProyeccion(ORIGEN);

const HACIA_OCCIDENTE = 'via-238678497';
const HACIA_ORIENTE = 'via-556832994';
const GLORIETA = 'via-556832995';
const CARRERA_6_NORTE = 'via-238675935';
const CARRERA_11_SUBE = 'via-1011682605';
const CARRERA_11_BAJA = 'via-1011682606';
const CARRERA_6_SUR = 'via-634794692';
/** Metros de cada calzada: dos carriles de 3,7. */
const CALZADA = 7.4;
/** Metros por segundo: 30 km/h. */
const DOS_FILAS: Transito = { sentido: 'ida', velocidad: 8.3, filas: 2 };

/** OpenStreetMap también le pone dos carriles por sentido a la carrera 6. */
export const viasDeLaAvenida: Readonly<Record<string, Partial<Via>>> = {
  [HACIA_OCCIDENTE]: { ancho: CALZADA, transito: DOS_FILAS },
  [HACIA_ORIENTE]: { ancho: CALZADA, transito: DOS_FILAS },
  // Entre el puente y la avenida las dos calzadas van casi pegadas: en cada una cabe una sola fila.
  [CARRERA_11_SUBE]: { ancho: 4.9 },
  [CARRERA_11_BAJA]: { ancho: 4.9 },
  // Sin semáforos, según Alejandro (diciembre de 2026): quien entra cede el paso.
  [GLORIETA]: { transito: { sentido: 'ida', velocidad: 8.3, prioridad: true } },
  [CARRERA_6_NORTE]: { transito: DOS_FILAS },
  [CARRERA_6_SUR]: { transito: DOS_FILAS },
};

/** Metros desde el parque, entre la avenida y el puente. */
const HACIA_SU_LADO: Metros = [-315.8, -474];

/**
 * La carrera 11 que baja al puente pasa en el mapa a un metro de la que sube, y los carros de las dos se montarían.
 * Se aparta al occidente, que es su lado. Va después de enderezar las calles, que le quitaría el quiebre.
 */
export const apartarLaQueBaja = (via: Via): Via => {
  if (via.id !== CARRERA_11_BAJA) return via;
  const [enLaAvenida, alSalir] = via.trazado;
  const alPuente = via.trazado.at(-1);
  if (!enLaAvenida || !alSalir || !alPuente) return via;
  return { ...via, trazado: [enLaAvenida, alSalir, coordenada(HACIA_SU_LADO), alPuente] };
};

/** Metros desde el parque: la esquina del anillo por donde se sale a la carrera 6. */
const HACIA_LA_CARRERA_6: Metros = [69.2, -439.8];

/**
 * En el mapa la carrera 6 sale del anillo rozando su siguiente esquina: los carros la tomarían por ahí, con medio
 * carril por fuera de la calzada. Aquí sale de esa esquina. También va después de enderezar.
 */
export const salirPorLaEsquina = (via: Via, _: number, vias: readonly Via[]): Via => {
  if (via.id !== CARRERA_6_NORTE) return via;
  const lejos = (punto: Coordenada) => {
    const { x, z } = aMetros(punto);
    return Math.hypot(x - HACIA_LA_CARRERA_6[0], z - HACIA_LA_CARRERA_6[1]);
  };
  const anillo = vias.find(({ id }) => id === GLORIETA)?.trazado ?? [];
  const esquina = anillo.toSorted((a, b) => lejos(a) - lejos(b))[0];
  return esquina ? { ...via, trazado: [esquina, ...via.trazado.slice(1)] } : via;
};

/**
 * Segundos. La avenida pasa por los dos lados a la vez, y después la carrera. Los tiempos son estimados: alcanzan
 * para que alguien cruce la calle entera mientras la otra está en verde.
 */
export const FASES = {
  ciclo: 42,
  ambar: 3,
  carrera9: { avenida: { desde: 0, dura: 14 }, carrera: { desde: 18, dura: 20 } },
  // Aquí la avenida trae las filas más largas.
  carrera11: { avenida: { desde: 0, dura: 17 }, carrera: { desde: 21, dura: 17 } },
} as const;

const ANCHO_DE_CEBRA = 3;
/** Donde no hay semáforo se cruza menos seguido: los carros esperan a la gente y no al revés. */
const SIN_SEMAFORO = 80;

const cebra = (
  id: string,
  desde: Metros,
  hasta: Metros,
  turno: Cebra['turno'],
  gente: number,
): Cebra => ({
  id: `cebra-${id}`,
  desde: coordenada(desde),
  hasta: coordenada(hasta),
  ancho: ANCHO_DE_CEBRA,
  turno,
  gente,
});
/** En un verde sí y en otro no: con gente en todos, los que doblan casi no pasarían. */
const CADA_DOS = FASES.ciclo * 2;
const conVerdeDe = ({ desde }: { readonly desde: number }): Cebra['turno'] => ({
  ciclo: CADA_DOS,
  desde,
});

/** Las de la glorieta están en OpenStreetMap (2018 a 2021); dos
 * se corrieron tres metros hacia afuera. Las otras, a un carro del cruce: quien dobla y deja
 * pasar a la gente no queda atravesado. */
export const cebras: readonly Cebra[] = [
  cebra(
    'calle-1-carrera-9',
    [-120.1, -459.5],
    [-117.4, -479.7],
    conVerdeDe(FASES.carrera9.carrera),
    5,
  ),
  cebra('carrera-9', [-104.4, -487.3], [-85.4, -480.6], conVerdeDe(FASES.carrera9.avenida), 4),
  cebra(
    'calle-1-carrera-11',
    [-290.6, -485],
    [-288.2, -503.1],
    conVerdeDe(FASES.carrera11.carrera),
    4,
  ),
  cebra('carrera-11', [-309.7, -512.4], [-294.7, -510.5], conVerdeDe(FASES.carrera11.avenida), 3),
  cebra('glorieta-calle-1', [10.3, -439.9], [11.3, -462.3], { ciclo: SIN_SEMAFORO, desde: 0 }, 5),
  cebra(
    'glorieta-carrera-8',
    [13.6, -427.9],
    [12.1, -437.9],
    { ciclo: SIN_SEMAFORO, desde: 20 },
    3,
  ),
  cebra(
    'glorieta-carrera-6-sur',
    [68.4, -457.2],
    [61.6, -467.8],
    { ciclo: SIN_SEMAFORO, desde: 10 },
    3,
  ),
  cebra(
    'glorieta-carrera-6-norte',
    [74.6, -451.4],
    [85, -442.8],
    { ciclo: SIN_SEMAFORO, desde: 30 },
    3,
  ),
  cebra(
    'glorieta-carrera-7',
    [32.7, -414.7],
    [43.9, -410.8],
    { ciclo: SIN_SEMAFORO, desde: 36 },
    3,
  ),
];

/** Metros. La calzada va hundida: la pintura, a su mismo nivel. */
const EN_LA_CALZADA = { superficie: 'calzada', nivel: -0.15 } as const;
const PINTURA = 0xb9b8b0;
/** Metros de lo que se repinta alrededor de una raya, y de lo que se deja sin raya antes de un cruce. */
const FRANJA = 0.5;
/** Metros entre la raya de pare y la cebra, y su grueso. */
const RAYA_DE_PARE = { antes: 0.45, grueso: 0.35 };

/** Entre dos carriles. Por x: ninguna pasa por un cruce. */
const LINEAS: readonly {
  readonly via: string;
  readonly entre: readonly (readonly [number, number])[];
}[] = [
  {
    via: HACIA_OCCIDENTE,
    entre: [
      [6, -84],
      [-122, -283],
      [-318, -416],
    ],
  },
  {
    via: HACIA_ORIENTE,
    entre: [
      [-416, -322],
      [-285, -125],
      [-86, 5],
    ],
  },
  { via: CARRERA_6_NORTE, entre: [[84, 150]] },
  { via: CARRERA_6_SUR, entre: [[150, 73]] },
];

/** El eje de una calle, aunque al enderezarla haya quedado en pedazos: ver `enderezarCalles`. */
const lineaEntera = (vias: readonly Via[], id: string): Punto[] =>
  vias
    .filter((via) => via.id === id || via.id.startsWith(`${id}/`))
    .flatMap(({ trazado }, i) => trazado.slice(i === 0 ? 0 : 1).map(aMetros));

/** Lo que queda de una línea entre dos `x`. Todas van siempre hacia el mismo lado. */
function recortar(linea: readonly Punto[], a: number, b: number): Punto[] {
  const en = (x: number): Punto => {
    const i = linea.findIndex((p, k) => {
      const q = linea[k + 1];
      return q !== undefined && (p.x - x) * (q.x - x) <= 0;
    });
    const [p, q] = [linea[i], linea[i + 1]];
    if (!p || !q) throw new Error(`La calle no pasa por x = ${x}`);
    return { x, z: p.z + ((q.z - p.z) * (x - p.x)) / (q.x - p.x) };
  };
  const [menor, mayor] = [Math.min(a, b), Math.max(a, b)];
  return [en(a), ...linea.filter(({ x }) => x > menor + 0.5 && x < mayor - 0.5), en(b)];
}

const franja = (
  id: string,
  linea: readonly Punto[],
  ancho: number,
  resto: Partial<Suelo>,
): Suelo[] =>
  engrosar([linea], ancho, 'rectas').map((anillo) => ({
    id,
    ...EN_LA_CALZADA,
    contorno: anillo.map(aCoordenada),
    ...resto,
  }));

/** Dónde corta una cebra a una calle, en metros. */
function dondeCorta({ desde, hasta }: Cebra, { trazado }: Via) {
  const [a, b] = [aMetros(desde), aMetros(hasta)];
  const puntos = trazado.map(aMetros);
  return puntos.slice(1).flatMap((q, i) => {
    const p = puntos[i] ?? q;
    const [rx, rz] = [q.x - p.x, q.z - p.z];
    const [sx, sz] = [b.x - a.x, b.z - a.z];
    const cruz = rx * sz - rz * sx;
    const enVia = ((a.x - p.x) * sz - (a.z - p.z) * sx) / cruz;
    const enCebra = ((a.x - p.x) * rz - (a.z - p.z) * rx) / cruz;
    if (!(enVia >= 0 && enVia < 1 && enCebra > 0 && enCebra < 1)) return [];
    const [largo, mide] = [Math.hypot(rx, rz), Math.hypot(sx, sz)];
    return [
      {
        en: { x: p.x + rx * enVia, z: p.z + rz * enVia },
        rumbo: { x: rx / largo, z: rz / largo },
        aLoLargo: { x: sx / mide, z: sz / mide },
        seno: Math.abs(cruz) / (largo * mide),
      },
    ];
  });
}

/** Lo que va pintado en la calzada: las rayas entre carriles, las cebras y dónde se para antes de ellas. */
function pintura(vias: readonly Via[]): Suelo[] {
  const deCarros = vias.filter(({ transito }) => transito);
  const lineas = LINEAS.flatMap(({ via, entre }) => {
    const puntos = lineaEntera(deCarros, via);
    return entre.flatMap(([a, b], i) => {
      const linea = recortar(puntos, a, b);
      return franja(`raya-${via}-${i + 1}`, linea, FRANJA, {
        dibujo: { cual: 'raya-de-carril', eje: linea.map(aCoordenada) },
      });
    });
  });
  const pasos = cebras.flatMap((una) =>
    deCarros.flatMap((via) =>
      dondeCorta(una, via).flatMap(({ en, rumbo, aLoLargo, seno }, i) => {
        const medio = (via.ancho / 2 - 0.3) / seno;
        const punta = (lado: number): Punto => ({
          x: en.x + aLoLargo.x * medio * lado,
          z: en.z + aLoLargo.z * medio * lado,
        });
        const linea = [punta(-1), punta(1)];
        const atras = una.ancho / 2 / seno + RAYA_DE_PARE.antes + RAYA_DE_PARE.grueso / 2;
        const alPare = linea.map(({ x, z }) => ({
          x: x - rumbo.x * atras,
          z: z - rumbo.z * atras,
        }));
        const id = `${una.id}-${via.id}-${i + 1}`;
        return [
          ...franja(id, linea, una.ancho, {
            dibujo: { cual: 'cebra', eje: linea.map(aCoordenada) },
          }),
          ...franja(`pare-${id}`, alPare, RAYA_DE_PARE.grueso, { color: PINTURA }),
        ];
      }),
    ),
  );
  return [...lineas, ...pasos];
}

/** Metros de cada calzada al pasto. Si se metiera en ella, le quitaría campo al carril: el pasto gana. */
const TRAS_EL_BORDILLO = 0.3;
/** De dónde a dónde hay separador, por x. Las puntas quedan duras: por ahí pasa la gente. */
const SEPARADORES: readonly (readonly [number, number])[] = [
  [7, -78],
  [-124, -281],
  // Más allá las dos calzadas se juntan.
  [-322, -338],
];
const PASTO = { color: 0x7f8152, dibujo: { cual: 'cesped' } } as const;

/** El pasto entre las dos calzadas. */
function separador(vias: readonly Via[]): Suelo[] {
  const lineaDe = (id: string) => lineaEntera(vias, id);
  const [norte, sur] = [lineaDe(HACIA_OCCIDENTE), lineaDe(HACIA_ORIENTE)];
  const alPasto = CALZADA / 2 + TRAS_EL_BORDILLO;
  return SEPARADORES.map(([a, b], i) => ({
    id: `separador-de-la-calle-1-${i + 1}`,
    superficie: 'pasto' as const,
    contorno: [
      ...recortar(norte, a, b).map(({ x, z }) => aCoordenada({ x, z: z + alPasto })),
      ...recortar(sur, b, a).map(({ x, z }) => aCoordenada({ x, z: z - alPasto })),
    ],
    ...PASTO,
  }));
}

/** Piso duro hasta las puertas, estimado: hoy no hay foto que lo muestre. Las calles se abren paso por encima. */
const DUROS: Readonly<Record<string, readonly Metros[]>> = {
  'frente-de-la-loteria': [
    [98.3, -441.3],
    [88.2, -394.7],
    [72, -384],
    [58, -380],
    [42, -404],
    [46, -418],
    [62, -429],
    [72, -440],
    [82, -450],
  ],
  'patio-de-la-gasolinera': [
    [-26, -451],
    [-3, -449],
    [-3, -430],
    [-20, -424],
  ],
};
const duros = Object.entries(DUROS).map(
  ([id, contorno]): Suelo => ({ id, superficie: 'anden', contorno: contorno.map(coordenada) }),
);

export const suelosDeLaAvenida = (vias: readonly Via[]): Suelo[] => [
  ...duros,
  ...separador(vias),
  ...pintura(vias),
];

/** La mitad del separador en esa `x`, para sembrar. */
export function enElSeparador(vias: readonly Via[], x: number): Coordenada {
  const zDe = (id: string) => {
    const linea = lineaEntera(vias, id);
    return recortar(linea, x, x)[0]?.z ?? 0;
  };
  return coordenada([x, (zDe(HACIA_OCCIDENTE) + zDe(HACIA_ORIENTE)) / 2]);
}
