import type { Ciudad } from '@popatown/core';
import centro from '../datos/centro.json' with { type: 'json' };
import { aplicarRecetas } from './aplicar-recetas.ts';
import { parqueCaldas } from './fachadas/parque-caldas.ts';
import { calles } from './suelo/calles.ts';
import { anillo, plazoleta } from './suelo/parque-caldas.ts';

// TypeScript lee las coordenadas del JSON como listas sin tamaño fijo; la prueba revisa que estén bien.
const { edificios, vias, suelos } = centro as unknown as Required<
  Pick<Ciudad, 'edificios' | 'vias' | 'suelos'>
>;

export const popayan: Ciudad = {
  id: 'popayan',
  nombre: 'Popayán',
  // Parque Caldas
  origen: [-76.60631, 2.44187],
  vista: {
    desde: [-76.60588, 2.44222],
    altura: 17,
    // Catedral y Torre del Reloj
    encuadre: ['edificio-197016003', 'edificio-197016016'],
  },
  estilo: {
    pisosPorDefecto: 2,
    alturaPiso: 3.6,
    colores: {
      cielo: 0xbfd6e6,
      suelo: 0xb9b4a4,
      via: 0x6c6b63,
      muro: 0xf7f4ec,
      techo: 0xa9573a,
      carpinteria: 0x3a2a20,
      hierro: 0x1d1d1f,
      piedra: 0xdcd5c4,
      bordillo: 0x5a5753,
      superficies: { anden: 0x8f8a80, piedra: 0xb9ab9a, pasto: 0x64733f },
    },
  },
  edificios: aplicarRecetas(edificios, parqueCaldas),
  vias: aplicarRecetas(vias, calles),
  // Gana la última: el jardín tapa la explanada y la plazoleta tapa el jardín.
  suelos: [...anillo, ...suelos, plazoleta],
  creditos: [
    {
      texto: '© Colaboradores de OpenStreetMap',
      enlace: 'https://www.openstreetmap.org/copyright',
    },
  ],
};
