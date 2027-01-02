import type { Ciudad, Medida } from '../ciudad/contrato.ts';
import { crearProyeccion } from '../mapa/proyeccion.ts';

/** Lo poco de una ciudad que decide con qué programas se pinta. Pesa casi nada: puede llegar mucho antes que ella. */
export type Muestra = Pick<Ciudad, 'origen' | 'estilo' | 'luz' | 'viento' | 'dibujos' | 'fecha'>;

const caja = { forma: 'caja', centro: [0, 0.5, 0], medidas: [1, 1, 1], color: 0 } as const;
const hoja: readonly (readonly Medida[])[] = [
  [
    [0, 2, 0],
    [1, 2, 0],
  ],
  [
    [0, 3, 0],
    [1, 3, 0],
  ],
];
/** Un detalle a 2 m del piso, en la mitad del muro. */
const EN_EL_MURO = { en: [0], base: 2, alto: 1, ancho: 1 };

/** Una cosa de cada clase de las que se pintan distinto, con el aspecto de esa ciudad. Nadie la ve. */
export function conUnoDeCada(muestra: Muestra): Ciudad {
  const { aCoordenada } = crearProyeccion(muestra.origen);
  const en = (x: number, z: number) => aCoordenada({ x, z });
  const pie = en(20, 0);
  return {
    ...muestra,
    id: 'ensayo',
    nombre: 'Ensayo',
    edificios: [
      {
        id: 'casa',
        contorno: [en(0, 0), en(8, 0), en(8, 8), en(0, 8)],
        fachada: {
          techo: 'plano',
          frentes: [
            {
              mira: 'norte',
              pisos: [],
              detalles: [
                { ...EN_EL_MURO, tipo: 'letrero', texto: 'A', color: 0 },
                {
                  ...EN_EL_MURO,
                  tipo: 'adorno',
                  piezas: [{ forma: 'lamina', filas: hoja, alViento: true, color: 0 }],
                },
              ],
            },
          ],
        },
      },
    ],
    vias: [],
    // Ya repartido y sin nada: las mallas del piso se piden vacías, y publicado el juego no trae con qué repartir.
    piso: { partes: [], anillos: '', nuevas: '', ajustes: '', puntos: ['', ''] },
    especies: { una: { porte: 'domo', colores: { tronco: 0, hojas: [0, 1] } } },
    arboles: [
      {
        id: 'arbol',
        especie: 'una',
        en: pie,
        altura: 4,
        radioCopa: 1,
        alturaLibre: 2,
        radioTronco: 0.1,
      },
    ],
    modelos: { mata: { piezas: [caja, { forma: 'lamina', filas: hoja, color: 0 }] } },
    objetos: [{ id: 'mata', modelo: 'mata', en: pie }],
    gente: {
      personajes: {
        alguien: {
          altura: 1.7,
          colores: { piel: [0], pelo: [0], arriba: [0], abajo: [0] },
          peso: 1,
        },
      },
      densidad: 0,
      alcance: 1,
      semilla: 1,
      puestos: [{ id: 'alguien', en: pie, giro: 0, personaje: 'alguien' }],
      ambulantes: [
        { id: 'vende', personaje: 'alguien', modelo: 'mata', desde: pie, hasta: en(30, 0) },
      ],
    },
    creditos: [],
  };
}
