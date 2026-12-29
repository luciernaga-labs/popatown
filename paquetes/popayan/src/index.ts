import type { Ciudad } from '@popatown/core';
import centro from '../datos/centro.json' with { type: 'json' };
import { parqueCaldas } from './fachadas/parque-caldas.ts';
import { aplicarRecetas } from './fachadas/receta.ts';

// TypeScript lee las coordenadas del JSON como listas sin tamaño fijo; la prueba revisa que estén bien.
const { edificios, vias } = centro as unknown as Pick<Ciudad, 'edificios' | 'vias'>;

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
      via: 0x77736c,
      muro: 0xf7f4ec,
      techo: 0xa9573a,
      carpinteria: 0x3a2a20,
      hierro: 0x1d1d1f,
      piedra: 0xdcd5c4,
    },
  },
  edificios: aplicarRecetas(edificios, parqueCaldas),
  vias,
  creditos: [
    {
      texto: '© Colaboradores de OpenStreetMap',
      enlace: 'https://www.openstreetmap.org/copyright',
    },
  ],
};
