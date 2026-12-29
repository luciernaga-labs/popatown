import type { Ciudad } from '@popatown/core';
import centro from '../datos/centro.json' with { type: 'json' };

// TypeScript lee las coordenadas del JSON como listas sin tamaño fijo; la prueba revisa que estén bien.
const { edificios, vias } = centro as unknown as Pick<Ciudad, 'edificios' | 'vias'>;

export const popayan: Ciudad = {
  id: 'popayan',
  nombre: 'Popayán',
  // Parque Caldas
  origen: [-76.60631, 2.44187],
  estilo: {
    pisosPorDefecto: 2,
    alturaPiso: 3.6,
    colores: { cielo: 0xbfd6e6, suelo: 0xb9b4a4, via: 0x77736c, muro: 0xf7f4ec, techo: 0xa9573a },
  },
  edificios,
  vias,
  creditos: [
    {
      texto: '© Colaboradores de OpenStreetMap',
      enlace: 'https://www.openstreetmap.org/copyright',
    },
  ],
};
