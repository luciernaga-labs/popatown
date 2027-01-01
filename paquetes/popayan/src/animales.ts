import { type Companero, crearProyeccion, type GrupoDeAnimales } from '@popatown/core';
import { ORIGEN } from './origen.ts';

const { aCoordenada } = crearProyeccion(ORIGEN);
const en = (x: number, z: number) => aCoordenada({ x, z });

/** Casi todas grises; alguna café y alguna blanca. */
const PLUMAS = [0x7e8791, 0x7e8791, 0x7e8791, 0x6d757f, 0x8a929a, 0x7d6459, 0xdedbd4];
/** Hacia dónde mira el frente norte del Palacio Arzobispal, en grados. */
const AL_PARQUE = 19.2;
/** Metros. Es la cornisa de su receta: 9,2 de base y 0,35 de alto. */
const CORNISA = 9.55;

/**
 * Aclara a las 5:45 y a las 6:15 de la tarde se va la luz. Bajar les toma un cuarto de hora de la ciudad: salen antes
 * para que la campana de las 6 ya las encuentre en el piso.
 */
const DE_DIA = { desde: 5.7, hasta: 18.3 } as const;

/** De noche duerme adentro. Las horas son supuestas. */
const EN_LA_PUERTA = { desde: 8, hasta: 20 } as const;
/**
 * Dónde vive Francia: en la carrera 11, frente al parqueadero de la Casa de la Moneda. La heladería que tiene
 * detrás está propuesta en ese local y falta confirmarla. Se echa mirando a la calle.
 */
const FRANCIA = { en: en(-362.7, -345.9), radio: 0.55, giro: 69 };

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
    pelaje: 0xb58f66,
    en: en(20, 3),
    radio: 1.6,
  },
  {
    especie: 'perro',
    id: 'francia',
    tranquilo: true,
    // Negra, de pelo corto y hocico canoso.
    pelaje: {
      talla: 1,
      pelo: 0.25,
      cola: 'baja',
      orejas: 'colgadas',
      colores: {
        lomo: 0x1d1c1f,
        flanco: 0x232225,
        vientre: 0x2a282b,
        patas: 0x212023,
        pies: 0x2b292b,
        gorro: 0x232225,
        cara: 0x2a282b,
        hocico: 0x8d8985,
        orejas: 0x18171a,
      },
      arnes: { color: 0x77787c, detalle: 0xf26a21 },
    },
    ...FRANCIA,
    horario: EN_LA_PUERTA,
  },
];

/** Un perro grande tipo malamute, que va con quien camina. */
export const companero: Companero = {
  id: 'sirio',
  pelaje: {
    talla: 1.3,
    pelo: 1,
    cola: 'enroscada',
    colores: {
      lomo: 0x232123,
      flanco: 0x5a5553,
      vientre: 0xe9dcc8,
      patas: 0xe6d8c3,
      pies: 0xefe5d5,
      gorro: 0x242224,
      cara: 0xf0e3d0,
      hocico: 0xf6efe4,
      orejas: 0xe4d6c6,
    },
    // Azul de jean, como en los videos de Alejandro (31-12-2026). El tono es estimado.
    arnes: { color: 0x5a7190, detalle: 0x303f57 },
  },
};
