import type { Ave, SePosa } from '../ciudad/contrato.ts';

const sobre = (x: number, altura: number) => ({ en: [x, 0] as const, altura, giro: 0 });

/** Un ave que no existe, para las pruebas: lo que sirve con ella sirve con cualquiera. */
export const INVENTADA = {
  id: 'inventada',
  cuerpo: {
    largo: 0.4,
    envergadura: 0.6,
    grueso: 0.04,
    cabeza: 0.03,
    pico: { largo: 0.05, grueso: 0.01 },
    cola: { largo: 0.15, ancho: 0.05, forma: 'raquetas' },
    ala: { ancho: 0.1, afilada: 0.5 },
    patas: 0.05,
    colores: { lomo: 1, pecho: 2, alas: 3, cola: 4, pico: 5, patas: 6 },
  },
  aumento: 1.5,
  velocidad: 7,
  aleteo: { ritmo: 6, fuerza: 0.8, tanda: 1, parte: 0.6, planeo: 0 },
  horario: { desde: 6, hasta: 18 },
  rutina: {
    clase: 'posa',
    cada: [20, 40],
    escondida: [60, 120],
    susto: 5,
    erguida: 50,
    colea: { hacia: 'lados', grados: 30, segundos: 1.5 },
    // Grados de latitud: unos 30 y 60 metros.
    paradas: [
      { escondida: true, puestos: [sobre(0, 9)] },
      { puestos: [sobre(0.00027, 5)] },
      { puestos: [sobre(0.00054, 8)] },
    ],
  },
} as const satisfies Ave & { readonly rutina: SePosa };
