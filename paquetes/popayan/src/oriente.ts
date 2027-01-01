import {
  abrirCalles,
  type Ciudad,
  type Coordenada,
  crearAzar,
  crearProyeccion,
  type Edificio,
} from '@popatown/core';
import datos from '../datos/oriente.json' with { type: 'json' };
import { ORIGEN } from './origen.ts';

// TypeScript lee las coordenadas del JSON como listas sin tamaño fijo; la prueba revisa que estén bien.
const { edificios, vias, suelos } = datos as unknown as Required<
  Pick<Ciudad, 'edificios' | 'vias' | 'suelos'>
>;

/** Las esquinas, como están en OpenStreetMap. */
export const EN = {
  calle3k5: [-76.6045148, 2.442778],
  calle3k4: [-76.6036497, 2.4425118],
  calle3k3: [-76.6027819, 2.4422287],
  calle3k2: [-76.6019148, 2.4419668],
  calle3k1: [-76.6009982, 2.4416669],
  calle4k3: [-76.6030828, 2.4413624],
  calle4k2: [-76.6022187, 2.4410831],
  calle4k1: [-76.6013126, 2.4407901],
  calle4k1a: [-76.6005831, 2.4405543],
  /** Donde la calle 4 sigue derecho y la carrera 1 Este baja al sur. */
  calle4fin: [-76.60009, 2.44036],
  calle5k3: [-76.6033706, 2.4404895],
  calle5k2: [-76.6025005, 2.4402492],
  /** El codo de la calle 5, media cuadra después de la Ermita. */
  calle5codo: [-76.6022198, 2.4401559],
  calle5k1: [-76.6016669, 2.4399417],
  calle5k1b: [-76.6013135, 2.4397633],
  calle5curva: [-76.6011, 2.439645],
  // Estas dos van sobre el eje ya enderezado de la carrera 2: el del mapa se corre hasta 3 m.
  calle2k2: [-76.6016188, 2.4428149],
  calle1k2: [-76.6013181, 2.4436969],
  /** Donde la calle 2 se acaba, al oriente de la carrera 2. */
  calle2fin: [-76.6009423, 2.4426038],
} as const satisfies Record<string, Coordenada>;

interface Casa {
  /** Metros desde la primera esquina de la fila hasta donde termina la casa. */
  readonly hasta: number;
  readonly pisos: 1 | 2;
  /** Si no llega hasta el fondo de la fila: un lote que solo tiene muro. */
  readonly fondo?: number;
}

interface Fila {
  readonly calle: readonly [keyof typeof EN, keyof typeof EN];
  readonly acera: 'norte' | 'sur' | 'oriente' | 'occidente';
  /** Cuántas son o, si se contaron en las fotos, dónde termina cada una. */
  readonly casas: number | readonly Casa[];
  /** Metros de la calle hacia adentro. */
  readonly fondo: number;
  /** Metros libres en cada punta. Si falta, los de la otra calle. Con las casas contadas, solo cuenta el primero. */
  readonly libre?: readonly [number, number];
  /** Metros que el muro queda más atrás que los de la cuadra. */
  readonly retiro?: number;
}

/** Del eje de la calle al muro. En metros, como en la calle 4 occidental. */
const AL_MURO = 5;

type Medida = readonly [hasta: number, pisos: 1 | 2, fondo?: number];

const casas = (...medidas: readonly Medida[]): readonly Casa[] =>
  medidas.map(([hasta, pisos, fondo]) => ({ hasta, pisos, ...(fondo && { fondo }) }));

/** Grueso de un muro que da a la calle sin casa detrás. */
const MURO = 0.4;

/**
 * OpenStreetMap no tiene las casas de estas manzanas. Las de la calle 4 se contaron en fotos de Mapillary:
 * sus linderos tienen ±3 m. En las demás filas, cuántas son, su frente y su altura son estimados. El fondo
 * lo es en todas.
 */
export const filas: Readonly<Record<string, Fila>> = {
  // Un lote junto al parqueadero: en las fotos los techos siguen de largo, pero la casa es estimada.
  'calle-3-norte-k5': {
    calle: ['calle3k5', 'calle3k4'],
    acera: 'norte',
    casas: casas([61.6, 1]),
    fondo: 10,
    libre: [53.5, 0],
  },
  // Frente al Palacio Nacional. Las tres primeras y las dos últimas se vieron en fotos de Mapillary; sus linderos
  // tienen ±4 m. La cuarta es estimada.
  'calle-3-norte-k4': {
    calle: ['calle3k4', 'calle3k3'],
    acera: 'norte',
    casas: casas([23, 2], [38, 1], [54, 1], [70, 1], [85, 1], [94.9, 1]),
    fondo: 18,
    libre: [3.8, 0],
  },
  // De la carrera 3 a la 2, contadas en fotos de Mapillary de 2016 y 2020. En la acera sur los números de las puertas
  // dan los linderos, con ±2 m; en la norte las fotos salieron movidas y tienen ±4 m.
  'calle-3-sur-k3': {
    calle: ['calle3k3', 'calle3k2'],
    acera: 'sur',
    casas: casas(
      [14, 1],
      [20.5, 1],
      [30, 1],
      [40, 1],
      [49, 1],
      [57, 1],
      [68.5, 1],
      [79, 1],
      [96.2, 1],
    ),
    fondo: 46,
  },
  'calle-3-norte-k3': {
    calle: ['calle3k3', 'calle3k2'],
    acera: 'norte',
    // La sexta es la tapia del parqueadero.
    casas: casas([21, 1], [33, 1], [45, 1], [54, 1], [70, 1], [80, 1, MURO], [96.2, 1, 24.3]),
    fondo: 18,
  },
  // La carrera 2, de norte a sur. Las casas se contaron en la serie de kaxtillo en Mapillary (17-10-2015), con ±3 m.
  'carrera-2-occidente-c1': {
    calle: ['calle1k2', 'calle2k2'],
    acera: 'occidente',
    casas: casas([16, 1], [36, 2], [50, 2], [66, 1], [80, 1], [90, 1], [97.4, 1]),
    fondo: 20,
  },
  'carrera-2-occidente-c2': {
    calle: ['calle2k2', 'calle3k2'],
    acera: 'occidente',
    casas: casas([16, 1], [27, 1], [35, 1], [41, 1], [46, 1], [51.5, 1], [62, 1], [71, 1]),
    fondo: 24,
  },
  'carrera-2-oriente-c2': {
    calle: ['calle2k2', 'calle3k2'],
    acera: 'oriente',
    casas: casas([19, 1], [31, 1], [45, 1], [57, 1], [70, 1], [83, 1], [95.3, 1]),
    fondo: 24,
  },
  // La cerca blanca del museo, entre la calle 1A y la calle 2.
  'carrera-2-oriente-c1': {
    calle: ['calle1k2', 'calle2k2'],
    acera: 'oriente',
    casas: casas([95, 1]),
    fondo: MURO,
    libre: [56, 0],
    retiro: 3.5,
  },
  // Sigue a la panadería de la esquina: en las fotos se ven su techo, tres ventanas pequeñas y un garaje.
  'calle-2-sur-k2': {
    calle: ['calle2k2', 'calle2fin'],
    acera: 'sur',
    casas: casas([44, 1]),
    fondo: 14,
    libre: [29, 0],
  },
  'calle-3-sur-k2': { calle: ['calle3k2', 'calle3k1'], acera: 'sur', casas: 7, fondo: 46 },
  // En la esquina de la carrera 3 está el SENA.
  'calle-4-norte-k3': {
    calle: ['calle4k3', 'calle4k2'],
    acera: 'norte',
    casas: casas([57, 2], [78, 1], [96, 1]),
    fondo: 46,
    libre: [39, AL_MURO],
  },
  'calle-4-norte-k2': {
    calle: ['calle4k2', 'calle4k1'],
    acera: 'norte',
    // La quinta no es una casa: es un muro con su portón.
    casas: casas([30, 1], [39.2, 1], [50, 1], [63, 1], [71.5, 1, MURO], [86.5, 1], [100.9, 1]),
    fondo: 46,
  },
  'calle-4-norte-k1': {
    calle: ['calle4k1', 'calle4k1a'],
    acera: 'norte',
    casas: casas([22, 1], [36, 1], [66, 1], [86, 1]),
    fondo: 22,
  },
  // Una casa moderna y un parqueadero, frente a la carrera 1 Este.
  'calle-4-norte-k1a': {
    calle: ['calle4k1a', 'calle4fin'],
    acera: 'norte',
    casas: casas([9.5, 1], [30, 1, MURO]),
    fondo: 20,
    libre: [1, 0],
  },
  'calle-4-sur-k3': {
    calle: ['calle4k3', 'calle4k2'],
    acera: 'sur',
    casas: casas([17, 1], [30, 1], [40, 1], [55, 1], [69, 1], [79, 1], [87, 2], [96, 1]),
    fondo: 43,
  },
  'calle-4-sur-k2': {
    calle: ['calle4k2', 'calle4k1'],
    acera: 'sur',
    casas: casas([24, 1], [32, 1], [48, 1], [60, 1], [69, 1], [84, 1], [100.9, 1]),
    fondo: 43,
  },
  'calle-4-sur-k1': {
    calle: ['calle4k1', 'calle4k1a'],
    acera: 'sur',
    casas: casas([31, 1], [67.3, 2]),
    fondo: 30,
  },
  'calle-5-norte-k3': { calle: ['calle5k3', 'calle5k2'], acera: 'norte', casas: 7, fondo: 43 },
  'calle-5-norte-k2': { calle: ['calle5k2', 'calle5k1'], acera: 'norte', casas: 6, fondo: 43 },
  'calle-5-norte-k1': {
    calle: ['calle5k1', 'calle5curva'],
    acera: 'norte',
    casas: 4,
    fondo: 28,
  },
  // Llega hasta la Ermita.
  'calle-5-sur-k3': {
    calle: ['calle5k3', 'calle5k2'],
    acera: 'sur',
    casas: 4,
    fondo: 28,
    libre: [AL_MURO, 42],
  },
  'calle-5-sur-k2': {
    calle: ['calle5codo', 'calle5k1'],
    acera: 'sur',
    casas: 3,
    fondo: 15,
    libre: [16, AL_MURO],
  },
  // De la calle 4 a la 5: la casa que queda entre las dos esquinas, contada en fotos de Mapillary.
  'carrera-3-oriente': {
    calle: ['calle4k3', 'calle5k3'],
    acera: 'oriente',
    casas: casas([53.3, 1]),
    fondo: 12,
    libre: [27.9, 0],
  },
};

const { aMetros, aCoordenada } = crearProyeccion(ORIGEN);

const estimadas = Object.entries(filas).flatMap(([fila, medidas]): Edificio[] => {
  const { calle, acera, fondo, retiro = 0 } = medidas;
  const [a, b] = [aMetros(EN[calle[0]]), aMetros(EN[calle[1]])];
  const largo = Math.hypot(b.x - a.x, b.z - a.z);
  const [x, z] = [(b.x - a.x) / largo, (b.z - a.z) / largo];
  // Yendo de la primera esquina a la segunda, la calle queda al otro lado.
  const lado = acera === 'sur' || acera === 'occidente' ? 1 : -1;
  const en = (avance: number, adentro: number) => {
    const fuera = (AL_MURO + retiro + adentro) * lado;
    return aCoordenada({ x: a.x + x * avance - z * fuera, z: a.z + z * avance + x * fuera });
  };
  let desde = medidas.libre?.[0] ?? AL_MURO;
  return contar(fila, medidas, largo).map(({ hasta, pisos, fondo: suyo = fondo }, i) => {
    const contorno = [en(desde, 0), en(hasta, 0), en(hasta, suyo), en(desde, suyo)];
    desde = hasta;
    return { id: `estimada-${fila}-${i + 1}`, contorno, pisos };
  });
});

/** Las casas de una fila. Si nadie las contó, reparte el largo al azar. */
function contar(fila: string, { casas, libre }: Fila, largo: number): readonly Casa[] {
  if (typeof casas !== 'number') return casas;
  const [antes, despues] = libre ?? [AL_MURO, AL_MURO];
  const azar = crearAzar(1, 'casa-estimada', fila);
  const frentes = Array.from({ length: casas }, () => 0.75 + azar() * 0.5);
  const porUnidad = (largo - antes - despues) / frentes.reduce((suma, f) => suma + f, 0);
  let hasta = antes;
  return frentes.map((frente) => {
    hasta += frente * porUnidad;
    return { hasta, pisos: azar() < 0.65 ? 2 : 1 };
  });
}

/** El frente de una casa contada: dónde empieza y termina, en metros desde la primera esquina de su fila. */
export function frenteDe(fila: string, numero: number): readonly [desde: number, hasta: number] {
  const { casas, libre } = filas[fila] ?? {};
  const casa = Array.isArray(casas) ? (casas as readonly Casa[])[numero - 1] : undefined;
  if (!casa) throw new Error(`No está contada la casa ${numero} de ${fila}`);
  const antes = (casas as readonly Casa[])[numero - 2]?.hasta ?? libre?.[0] ?? AL_MURO;
  return [antes, casa.hasta];
}

/** Filas puestas a partir del eje ya enderezado de su calle, que queda en la mitad de sus dos muros. */
const DESDE_EL_EJE =
  /^estimada-(calle-3-norte-k3|carrera-2-(occidente|oriente)-c[12]|calle-2-sur-k2)-/;
const alEje = estimadas.filter(({ id }) => DESDE_EL_EJE.test(id));
export const puestasDesdeElEje: readonly string[] = alEje.map(({ id }) => id);
/** El cruce de la calle 2 con la carrera 2. */
export const calle2k2 = EN.calle2k2;

/** Lo que hay de la carrera 3 a la Licorera del Cauca. */
export const oriente = {
  // Hay un callejón entre las manzanas: las casas de esa cuadra terminan donde empieza.
  edificios: [
    ...edificios,
    // El trazado del mapa se tuerce: a estas, que siguen el eje derecho, les quitaría una cuña.
    ...alEje,
    ...abrirCalles(
      estimadas.filter((casa) => !alEje.includes(casa)),
      vias.map(({ trazado, ancho }) => ({ trazado, ancho: ancho + 2 })),
      ORIGEN,
    ),
  ],
  vias,
  suelos,
};
