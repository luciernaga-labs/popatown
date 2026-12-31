import { type Baile, type Ciudad, crearProyeccion, type Objeto, type Puesto } from '@popatown/core';
import { ORIGEN } from './origen.ts';
import { PISO_DE_LA_BIBLIOTECA } from './suelo/biblioteca.ts';
import { cuadras } from './suelo/calles.ts';
import { desdeElMuro } from './suelo/sitio.ts';

/**
 * Los jóvenes que ensayan coreografías en la plazoleta de la biblioteca. Que allá se la pasan bailando lo
 * contó Alejandro (30-dic-2026). Todo lo demás es supuesto: no hay fuente escrita. Van dos grupos de
 * baile urbano, sin canción ni estilo propio de nadie, por la tarde y al comienzo de la noche.
 */
const { aCoordenada } = crearProyeccion(ORIGEN);

export const horariosDeBaile = {
  'ensayo-grande': { abre: 15.5, cierra: 20, alDescubierto: true },
  'ensayo-pequeno': { abre: 16.5, cierra: 19, alDescubierto: true },
} satisfies Ciudad['negocios'];

const [sur, norte] = cuadras['via-32405492-plazoleta']?.trazado ?? [];
if (!sur || !norte) throw new Error('Falta la plazoleta');
/** Metros al oriente del eje de la plazoleta, y hacia el norte desde la calle 3. */
const sitio = desdeElMuro(sur, norte, 1);
const en = (alOriente: number, alNorte: number) => aCoordenada(sitio(alOriente, alNorte));
/** Hacia dónde queda cada edificio, en grados. */
const BIBLIOTECA = 288.6;
const MUSEO = 108.6;

export const bailes: readonly Baile[] = [
  {
    id: 'baile-grande',
    en: en(0.6, 25.6),
    giro: BIBLIOTECA,
    pulso: 104,
    figuras: [
      'lados',
      'brazos',
      'adelante',
      'vuelta',
      'lados',
      'ola',
      'salto',
      'brazos',
      'adelante',
      'ola',
      'descanso',
      'descanso',
    ],
    bailarines: [
      { personaje: 'bailarina', lugar: [0, 1.1] },
      { personaje: 'bailarin', lugar: [-1.5, 0.8] },
      { personaje: 'bailarina', lugar: [1.5, 0.8] },
      { personaje: 'bailarin', lugar: [-2.3, -0.8] },
      { personaje: 'bailarina', lugar: [-0.75, -0.7] },
      { personaje: 'bailarina', lugar: [0.75, -0.7] },
      { personaje: 'bailarin', lugar: [2.3, -0.8] },
    ],
    negocio: 'ensayo-grande',
  },
  {
    id: 'baile-pequeno',
    en: en(-0.6, 41),
    giro: MUSEO,
    pulso: 96,
    figuras: ['ola', 'vuelta', 'lados', 'salto', 'descanso', 'brazos', 'adelante', 'descanso'],
    bailarines: [
      { personaje: 'bailarin', lugar: [0, 0.9] },
      { personaje: 'bailarina', lugar: [-1.4, 0] },
      { personaje: 'bailarina', lugar: [1.4, 0] },
      { personaje: 'bailarin', lugar: [0, -0.9] },
    ],
    negocio: 'ensayo-pequeno',
  },
];

const cosas = (
  negocio: keyof typeof horariosDeBaile,
  giro: number,
  parlante: readonly [number, number],
  morrales: readonly [number, number],
): readonly Objeto[] => [
  { id: `${negocio}-parlante`, modelo: 'parlante', en: en(...parlante), giro, negocio },
  { id: `${negocio}-morrales`, modelo: 'morrales-en-el-piso', en: en(...morrales), giro, negocio },
];
/** El parlante mira al grupo. */
export const objetosDeBailes: readonly Objeto[] = [
  ...cosas('ensayo-grande', MUSEO, [-3.6, 25.6], [-3.9, 28.4]),
  ...cosas('ensayo-pequeno', BIBLIOTECA, [3.4, 41], [3.6, 43]),
];

/** Sentados en la plataforma de la biblioteca, con los pies colgando, y de pie. */
const BORDE = -7.55;
export const publicoDeBailes: readonly Puesto[] = [
  ...(
    [
      ['estudiante', 23.4],
      ['mujer-jean', 24.1],
      ['hombre-jean', 27.3],
    ] as const
  ).map(([personaje, alNorte], i) => ({
    id: `mira-baile-${i + 1}`,
    personaje,
    en: en(BORDE, alNorte),
    giro: MUSEO,
    asiento: PISO_DE_LA_BIBLIOTECA,
    negocio: 'ensayo-grande',
  })),
  {
    id: 'mira-baile-4',
    personaje: 'estudiante',
    en: en(-4.6, 22.6),
    giro: 75,
    negocio: 'ensayo-grande',
  },
  {
    id: 'mira-baile-5',
    personaje: 'estudiante',
    en: en(4, 38.8),
    giro: 325,
    negocio: 'ensayo-pequeno',
  },
];
