import type { Ciudad } from '@popatown/core';
import { alumbrado } from './alumbrado.ts';
import { hojas } from './fachadas/hojas.ts';
import { luz } from './luz.ts';
import { ORIGEN } from './origen.ts';
import { dibujos } from './suelo/dibujos.ts';
import { viento } from './viento.ts';

/** Cómo se ve la ciudad, sin lo que hay en ella. Va aparte porque pesa poco: el juego la usa mientras baja lo demás. */
export const muestra = {
  origen: ORIGEN,
  estilo: {
    pisosPorDefecto: 2,
    alturaPiso: 3.6,
    colores: {
      cielo: 0x7ea9dc,
      suelo: 0xb9b4a4,
      via: 0x6c6b63,
      muro: 0xf8f6f1,
      techo: 0x8c6350,
      carpinteria: 0x5a4034,
      hierro: 0x202224,
      piedra: 0xcfc6b6,
      bordillo: 0x6b6864,
      caraDeBordillo: 0x4a4845,
      // La tierra solo se ve en la orilla del río: la de los jardines trae su color.
      superficies: { anden: 0x8f8a80, piedra: 0x8b8985, pasto: 0x6d7049, tierra: 0x6f634f },
    },
    // Beige rosado, medido por Arte al pie de la Torre. La fuerza es la de la foto.
    desgaste: { color: 0xe0d3bf, alto: 1.35, fuerza: 1 },
    pavimento: { concreto: 0x8f8c83 },
    hojas,
  },
  luz: { ...luz, alumbrado },
  viento,
  dibujos,
} satisfies Partial<Ciudad>;
