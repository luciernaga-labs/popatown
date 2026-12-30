import type { Modelo, Objeto, Pieza } from '@popatown/core';
import { EJE_DE_LA_PORTADA, enSantoDomingo } from '../suelo/santo-domingo.ts';

// La pila y las bancas de la plazoleta de Santo Domingo, medidas sobre dos fotos de Bernard Gagnon (19-01-2020).
// La pila estuvo en el Parque Caldas hasta 1910 y luego en Timbío (Wikipedia). Su distancia a la portada tiene ±1 m.

const PIEDRA = 0x8d8272;
const PIEDRA_OSCURA = 0x6f695f;

const torno = (
  color: number,
  lados: number,
  ...perfil: readonly (readonly [radio: number, y: number])[]
): Pieza => ({ forma: 'torno', pie: [0, 0, 0], perfil, lados, color });

const pila: Modelo = {
  piezas: [
    torno(PIEDRA_OSCURA, 16, [1.5, 0], [1.5, 0.12], [1.36, 0.16], [1.42, 0.42], [1.2, 0.42]),
    torno(PIEDRA_OSCURA, 16, [1.2, 0.42], [1.12, 0.24], [0, 0.24]),
    torno(PIEDRA, 8, [0.36, 0.24], [0.32, 0.5], [0.16, 0.62], [0.22, 1.12], [0.24, 1.2]),
    torno(PIEDRA, 12, [0.24, 1.2], [0.6, 1.33], [0.68, 1.56], [0.6, 1.56], [0.1, 1.5]),
    torno(PIEDRA, 8, [0.18, 1.5], [0.13, 1.66], [0.24, 1.98], [0.4, 2.06], [0.4, 2.18], [0, 2.1]),
  ],
  solidos: [{ en: [0, 0], radio: 1.5 }],
};

const caja = (
  centro: readonly [number, number, number],
  medidas: readonly [number, number, number],
) => ({ forma: 'caja', centro, medidas, color: PIEDRA_OSCURA }) as const;

const banca: Modelo = {
  piezas: [
    caja([0, 0.44, 0], [1.7, 0.14, 0.5]),
    caja([-0.5, 0.18, 0], [0.3, 0.37, 0.4]),
    caja([0.5, 0.18, 0], [0.3, 0.37, 0.4]),
  ],
  solidos: [
    { en: [-0.55, 0], radio: 0.32 },
    { en: [0, 0], radio: 0.32 },
    { en: [0.55, 0], radio: 0.32 },
  ],
};

export const modelosDeSantoDomingo: Readonly<Record<string, Modelo>> = {
  'pila-santo-domingo': pila,
  'banca-de-piedra': banca,
};

export const objetosDeSantoDomingo: readonly Objeto[] = [
  {
    id: 'pila-santo-domingo',
    modelo: 'pila-santo-domingo',
    en: enSantoDomingo(-8, EJE_DE_LA_PORTADA),
  },
  { id: 'banca-santo-domingo', modelo: 'banca-de-piedra', en: enSantoDomingo(-11.6, 12.4) },
];
