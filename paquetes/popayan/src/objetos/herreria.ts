import type { Medida, Modelo, Objeto, Pieza } from '@popatown/core';
import { enLaHerreria, PORTICO, PRINCIPAL } from '../fachadas/herreria-planta.ts';

// Las luces del Hotel La Herrería Colonial. En fotos de noche de su ficha de Booking.com (consultada el 31-12-2026) se
// ven cálidas en el pórtico, el balcón y las ventanas; cuáles se prenden es supuesto.

/** De día son cortinas claras detrás del vidrio. */
const LUZ = 0xb7a27c;
const BOMBILLO = 0xf2d9a0;
/** Dónde se para el modelo, en la planta de la casa: dentro del pórtico, mirando a la carrera 5. */
const PIE = { alOccidente: 0.3, alSur: 1.5 } as const;
const en = (alOccidente: number, alSur: number, alto: number): Medida => [
  PIE.alSur - alSur,
  alto,
  PIE.alOccidente - alOccidente,
];
const pano = (
  [u0, v0]: readonly [number, number],
  [u1, v1]: readonly [number, number],
  [abajo, arriba]: readonly [number, number],
): Pieza => ({
  forma: 'lamina',
  filas: [abajo, arriba].map((alto) => [en(u0, v0, alto), en(u1, v1, alto)]),
  color: LUZ,
});
const bombillo = (alOccidente: number, alSur: number, alto: number): Pieza => ({
  forma: 'tubo',
  puntos: [
    [en(alOccidente, alSur, alto), 0.09],
    [en(alOccidente, alSur, alto), 0.09],
  ],
  lados: 8,
  redondo: true,
  color: BOMBILLO,
});

const VENTANAL = (PRINCIPAL.desde + PRINCIPAL.hasta) / 2;
const luces: Modelo = {
  piezas: [
    pano([0.21, VENTANAL + 1.35], [0.21, VENTANAL - 1.35], [3.8, 5.15]),
    pano([0.28, VENTANAL + 0.42], [0.28, VENTANAL - 0.42], [0.9, 2]),
    pano([0.28, VENTANAL - 1.03], [0.28, VENTANAL - 1.87], [0.9, 2]),
    pano([1.35, PORTICO.hondo - 0.08], [2.45, PORTICO.hondo - 0.08], [3.2, 5.2]),
    pano([7.57, 0.28], [7.93, 0.28], [4.55, 6.45]),
    pano([11.45, 0.28], [13.05, 0.28], [4, 5.3]),
    bombillo(3.3, 1.1, 2.3),
    bombillo(0.55, 1.5, 2.02),
    bombillo(3, 1.4, 5.1),
  ],
  brillo: 0.9,
  // El de la mitad del pórtico y el de su lado: el del balcón queda encima y no alumbra el piso.
  focos: [en(3.3, 1.1, 2.3), en(0.55, 1.5, 2.02)].map(([x, altura, z]) => ({
    grupo: 'parque',
    en: [x, z] as const,
    radio: 7,
    fuerza: 0.6,
    lampara: { altura, radio: 0.09 },
  })),
};

export const modelosDeLaHerreria: Readonly<Record<string, Modelo>> = {
  'luces-de-la-herreria': luces,
};
export const objetosDeLaHerreria: readonly Objeto[] = enLaHerreria([
  [PIE.alOccidente, PIE.alSur],
]).map((sitio) => ({
  id: 'luces-de-la-herreria',
  modelo: 'luces-de-la-herreria',
  en: sitio,
  giro: 108.1,
}));
