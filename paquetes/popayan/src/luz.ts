import type { Ambiente, Luz } from '@popatown/core';
import { lugar } from './lugar.ts';

/** Luna alta, para caminar viendo. No está en su sitio real: es una ayuda. */
const noche: Omit<Ambiente, 'hora'> = {
  sol: { color: 0xff9a5c, intensidad: 0 },
  relleno: { cielo: 0xaab2d0, piso: 0x807a86, intensidad: 1.55 },
  rebote: { color: 0xb9c4e2, intensidad: 0.6, desde: [0.5, 0.75, -0.43] },
  cielo: { alto: 0x0c1430, medio: 0x18234a, horizonte: 0x303a60 },
  nubes: { borde: 0x36426c, centro: 0x232c50, cantidad: 0.4 },
  niebla: { color: 0x303a60, densidad: 0.0018 },
  exposicion: 1.1,
};

/**
 * Un 21 de junio, cuando el sol de la mañana da de frente a la Catedral. El sol se calcula; los
 * colores son estimados, comparando con fotos. El día dura 18 minutos.
 */
export const luz: Luz = {
  utc: lugar.utc,
  diaDelAno: 172,
  entrada: 9,
  // En la tarde las sombras se alargan más rápido: va más despacio para que no corran, y para que
  // quien entre a las 9:00 alcance a ver el atardecer antes de los diez minutos.
  ritmo: [
    { desde: 5, segundosPorHora: 60 },
    { desde: 9, segundosPorHora: 45 },
    { desde: 15, segundosPorHora: 75 },
    { desde: 19, segundosPorHora: 27 },
  ],
  // En el aeropuerto el viento de la tarde viene del suroccidente. Salen de donde dejan cielo azul
  // detrás de la Catedral a las 9:00: contra una nube se perdería su silueta.
  nubes: { vueltas: [2, -2], inicio: [0.375, 0.125] },
  ambientes: [
    { hora: 5, ...noche },
    {
      hora: 5.75,
      sol: { color: 0xff9a5c, intensidad: 0.8 },
      relleno: { cielo: 0xb0b8d2, piso: 0x958c92, intensidad: 1.95 },
      rebote: { color: 0xb9c4e2, intensidad: 0.4, desde: [0.5, 0.75, -0.43] },
      cielo: { alto: 0x33497c, medio: 0x7186aa, horizonte: 0xdcb8a2 },
      nubes: { borde: 0xbfb1b4, centro: 0x66748f, cantidad: 0.45 },
      niebla: { color: 0xb0a7ab, densidad: 0.0026 },
      exposicion: 1.1,
    },
    {
      hora: 6.5,
      sol: { color: 0xffc48c, intensidad: 2.3 },
      relleno: { cielo: 0xbcc6de, piso: 0xb0a298, intensidad: 2.05 },
      cielo: { alto: 0x4a74b4, medio: 0x93abd0, horizonte: 0xf2cfa8 },
      nubes: { borde: 0xffe3c6, centro: 0xb9b5c4, cantidad: 0.45 },
      niebla: { color: 0xdfcab8, densidad: 0.0026 },
      exposicion: 1.1,
    },
    // Aprobado para la entrada: con estos colores se compara todo lo demás.
    {
      hora: 9,
      sol: { color: 0xfff6ea, intensidad: 3.2 },
      relleno: { cielo: 0xc3d6f2, piso: 0xc2b8aa, intensidad: 2.1 },
      // La cal del costado iluminado aclara los pilares del costado en sombra.
      rebote: { color: 0xffe9d0, intensidad: 0.35, desde: [-0.85, 0.35, 0.4] },
      cielo: { alto: 0x3f74bf, medio: 0x7ea9dc, horizonte: 0xd3e0ec },
      nubes: { borde: 0xffffff, centro: 0xdbe3ee, cantidad: 0.45 },
      niebla: { color: 0xd3e0ec, densidad: 0.0015 },
      exposicion: 1.1,
    },
    {
      hora: 12,
      sol: { color: 0xfffaf0, intensidad: 3.3 },
      relleno: { cielo: 0xc6d8f2, piso: 0xcbbca6, intensidad: 2.2 },
      cielo: { alto: 0x3b70c0, medio: 0x6b9cd5, horizonte: 0xc4d6ea },
      nubes: { borde: 0xffffff, centro: 0xcfd8e4, cantidad: 0.6 },
      niebla: { color: 0xc4d6ea, densidad: 0.0014 },
      exposicion: 1.05,
    },
    {
      hora: 15,
      sol: { color: 0xfff1dc, intensidad: 2.7 },
      relleno: { cielo: 0xc9d4e6, piso: 0xc0b4a4, intensidad: 2.25 },
      // En la tarde la cal que está al sol queda al oriente y le devuelve luz a la Catedral.
      rebote: { color: 0xffeeda, intensidad: 0.35, desde: [0.85, 0.35, -0.4] },
      cielo: { alto: 0x5179b4, medio: 0x86a6cc, horizonte: 0xcdd7e0 },
      nubes: { borde: 0xf7f6f3, centro: 0xa9b2c0, cantidad: 0.65 },
      niebla: { color: 0xcdd7e0, densidad: 0.0016 },
      exposicion: 1.07,
    },
    // El atardecer es azul grisáceo, como en cuatro videos de Alejandro (31-12-2026, de 18:00 a 18:35, nublado).
    // Los tonos son estimados: el celular ajusta el color. Lo cálido del horizonte, con cielo despejado, es supuesto.
    {
      hora: 17.5,
      sol: { color: 0xffbd80, intensidad: 2.7 },
      relleno: { cielo: 0xb8c0d2, piso: 0xb09c8c, intensidad: 1.95 },
      rebote: { color: 0xffdcc0, intensidad: 0.55, desde: [0.85, 0.35, -0.4] },
      cielo: { alto: 0x48689e, medio: 0x8fa1bd, horizonte: 0xf0d2aa },
      nubes: { borde: 0xf0dccb, centro: 0x8792a8, cantidad: 0.6 },
      niebla: { color: 0xd8c6b0, densidad: 0.0018 },
      exposicion: 1.05,
    },
    {
      hora: 18.25,
      sol: { color: 0xffa06c, intensidad: 1.4 },
      relleno: { cielo: 0xaeb6ca, piso: 0x908c94, intensidad: 1.9 },
      rebote: { color: 0xc8c6d4, intensidad: 0.65, desde: [0.85, 0.5, -0.4] },
      cielo: { alto: 0x2c4272, medio: 0x647a9e, horizonte: 0xd8b49c },
      nubes: { borde: 0xaaa8b2, centro: 0x4c5b78, cantidad: 0.55 },
      niebla: { color: 0x9299a8, densidad: 0.0019 },
      exposicion: 1.08,
    },
    { hora: 19, ...noche },
  ],
};
