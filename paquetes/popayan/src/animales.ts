import { crearProyeccion, type GrupoDeAnimales } from '@popatown/core';
import { ORIGEN } from './origen.ts';

const { aCoordenada } = crearProyeccion(ORIGEN);
const en = (x: number, z: number) => aCoordenada({ x, z });

/** Casi todas grises; alguna café y alguna blanca. */
const PLUMAS = [0x7e8791, 0x7e8791, 0x7e8791, 0x6d757f, 0x8a929a, 0x7d6459, 0xdedbd4];
/** Hacia dónde mira el frente norte del Palacio Arzobispal, en grados. */
const AL_PARQUE = 19.2;
/** Metros. Es la cornisa de su receta: 9,2 de base y 0,35 de alto. */
const CORNISA = 9.55;

/** Aclara a las 5:45 y a las 6:15 de la tarde se va la luz. */
const DE_DIA = { desde: 5.9, hasta: 18.3 } as const;

/** Cantidades y sitios estimados: hay fotos con palomas junto al maíz, pero no un conteo. */
export const animales: readonly GrupoDeAnimales[] = [
  {
    especie: 'palomas',
    id: 'palomas-del-maiz',
    cantidad: 16,
    enCelular: 12,
    colores: PLUMAS,
    // Frente a la señora del maíz, por fuera de donde camina la gente.
    sitio: { en: en(8.6, 17.8), radio: 1.7 },
    cornisa: {
      desde: en(-35.27, 48.97),
      hasta: en(-32.34, 49.99),
      altura: CORNISA,
      giro: AL_PARQUE,
    },
    horario: DE_DIA,
  },
  {
    especie: 'palomas',
    id: 'palomas-de-la-cornisa',
    cantidad: 8,
    enCelular: 4,
    colores: PLUMAS,
    cornisa: {
      desde: en(-48.05, 44.6),
      hasta: en(-42.85, 46.41),
      altura: CORNISA,
      giro: AL_PARQUE,
    },
  },
  {
    // Un perro criollo inventado, junto al lustrabotas.
    especie: 'perro',
    id: 'perro-del-parque',
    color: 0xb58f66,
    en: en(20, 3),
    radio: 1.6,
  },
];
