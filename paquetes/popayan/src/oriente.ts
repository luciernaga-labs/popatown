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
const EN = {
  calle3k3: [-76.6027819, 2.4422287],
  calle3k2: [-76.6019148, 2.4419668],
  calle3k1: [-76.6009982, 2.4416669],
  calle4k3: [-76.6030828, 2.4413624],
  calle4k2: [-76.6022187, 2.4410831],
  calle4k1: [-76.6013126, 2.4407901],
  calle4k1a: [-76.6005831, 2.4405543],
  calle5k3: [-76.6033706, 2.4404895],
  calle5k2: [-76.6025005, 2.4402492],
  /** El codo de la calle 5, media cuadra después de la Ermita. */
  calle5codo: [-76.6022198, 2.4401559],
  calle5k1: [-76.6016669, 2.4399417],
  calle5k1b: [-76.6013135, 2.4397633],
  calle5curva: [-76.6011, 2.439645],
} as const satisfies Record<string, Coordenada>;

interface Fila {
  readonly calle: readonly [keyof typeof EN, keyof typeof EN];
  readonly acera: 'norte' | 'sur';
  readonly casas: number;
  /** Metros de la calle hacia adentro. */
  readonly fondo: number;
  /** Metros libres en cada punta. Si falta, los de la otra calle. */
  readonly libre?: readonly [number, number];
}

/** Del eje de la calle al muro. En metros, como en la calle 4 occidental. */
const AL_MURO = 5;

/**
 * OpenStreetMap no tiene las casas de estas manzanas. Las fotos de Mapillary muestran la calle 4
 * llena, de uno y dos pisos. Cuántas son, su frente, su fondo y su altura son estimados.
 */
export const filas: Readonly<Record<string, Fila>> = {
  'calle-3-sur-k3': { calle: ['calle3k3', 'calle3k2'], acera: 'sur', casas: 6, fondo: 46 },
  'calle-3-sur-k2': { calle: ['calle3k2', 'calle3k1'], acera: 'sur', casas: 7, fondo: 46 },
  // En la esquina de la carrera 3 está el SENA.
  'calle-4-norte-k3': {
    calle: ['calle4k3', 'calle4k2'],
    acera: 'norte',
    casas: 4,
    fondo: 46,
    libre: [45, AL_MURO],
  },
  'calle-4-norte-k2': { calle: ['calle4k2', 'calle4k1'], acera: 'norte', casas: 7, fondo: 46 },
  'calle-4-norte-k1': { calle: ['calle4k1', 'calle4k1a'], acera: 'norte', casas: 6, fondo: 22 },
  'calle-4-sur-k3': { calle: ['calle4k3', 'calle4k2'], acera: 'sur', casas: 7, fondo: 43 },
  'calle-4-sur-k2': { calle: ['calle4k2', 'calle4k1'], acera: 'sur', casas: 7, fondo: 43 },
  'calle-4-sur-k1': {
    calle: ['calle4k1', 'calle4k1a'],
    acera: 'sur',
    casas: 4,
    fondo: 30,
    libre: [AL_MURO, 18],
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
};

const { aMetros, aCoordenada } = crearProyeccion(ORIGEN);

const estimadas = Object.entries(filas).flatMap(([fila, medidas]): Edificio[] => {
  const { calle, acera, casas, fondo, libre = [AL_MURO, AL_MURO] } = medidas;
  const [a, b] = [aMetros(EN[calle[0]]), aMetros(EN[calle[1]])];
  const largo = Math.hypot(b.x - a.x, b.z - a.z);
  const [x, z] = [(b.x - a.x) / largo, (b.z - a.z) / largo];
  const lado = acera === 'sur' ? 1 : -1;
  const en = (avance: number, adentro: number) => {
    const fuera = (AL_MURO + adentro) * lado;
    return aCoordenada({ x: a.x + x * avance - z * fuera, z: a.z + z * avance + x * fuera });
  };
  const azar = crearAzar(1, 'casa-estimada', fila);
  const frentes = Array.from({ length: casas }, () => 0.75 + azar() * 0.5);
  const porUnidad = (largo - libre[0] - libre[1]) / frentes.reduce((suma, f) => suma + f, 0);
  let desde = libre[0];
  return frentes.map((frente, i) => {
    const hasta = desde + frente * porUnidad;
    const contorno = [en(desde, 0), en(hasta, 0), en(hasta, fondo), en(desde, fondo)];
    desde = hasta;
    return { id: `estimada-${fila}-${i + 1}`, contorno, pisos: azar() < 0.65 ? 2 : 1 };
  });
});

/** Lo que hay de la carrera 3 a la Licorera del Cauca. */
export const oriente = {
  // Hay un callejón entre las manzanas: las casas de esa cuadra terminan donde empieza.
  edificios: [
    ...edificios,
    ...abrirCalles(
      estimadas,
      vias.map(({ trazado, ancho }) => ({ trazado, ancho: ancho + 2 })),
      ORIGEN,
    ),
  ],
  vias,
  suelos,
};
