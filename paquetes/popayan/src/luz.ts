import type { Luz } from '@popatown/core';

/**
 * Cuatro momentos del 21 de junio, cuando el sol de la mañana da de frente a la Catedral. La hora
 * es real; los colores y las intensidades son estimados, comparando con fotos.
 */
export const luz: Luz = {
  utc: -5,
  diaDelAno: 172,
  ambientes: [
    {
      hora: 9,
      sol: { color: 0xfff6ea, intensidad: 3.2 },
      relleno: { cielo: 0xc3d6f2, piso: 0xc2b8aa, intensidad: 2.1 },
      // La cal del costado iluminado aclara los pilares del costado en sombra.
      rebote: { color: 0xffe9d0, intensidad: 0.35, desde: [-0.85, 0.35, 0.4] },
      cielo: { alto: 0x3f74bf, medio: 0x7ea9dc, horizonte: 0xd3e0ec },
      niebla: { color: 0xd3e0ec, densidad: 0.0015 },
      exposicion: 1.1,
    },
    {
      hora: 12,
      sol: { color: 0xfffaf0, intensidad: 3.3 },
      relleno: { cielo: 0xc6d8f2, piso: 0xcbbca6, intensidad: 2.2 },
      cielo: { alto: 0x3b70c0, medio: 0x6b9cd5, horizonte: 0xc4d6ea },
      niebla: { color: 0xc4d6ea, densidad: 0.0014 },
      exposicion: 1.05,
    },
    {
      hora: 17.5,
      sol: { color: 0xffb066, intensidad: 3 },
      relleno: { cielo: 0x9fa9d2, piso: 0xa3806a, intensidad: 1.6 },
      cielo: { alto: 0x4a5f94, medio: 0xb58fa0, horizonte: 0xffc98a },
      niebla: { color: 0xf0bd8c, densidad: 0.0018 },
      exposicion: 1.05,
    },
    // Sin publicar: falta saber cómo se iluminan hoy la Catedral y el parque. Le faltan los faroles
    // y la luna, que en la prueba de color era 0x8fa6dd con intensidad 0,34.
    {
      hora: 19.5,
      sol: { color: 0x000000, intensidad: 0 },
      relleno: { cielo: 0x55629a, piso: 0x6a4c30, intensidad: 0.8 },
      cielo: { alto: 0x0b1022, medio: 0x141a34, horizonte: 0x3a3340 },
      niebla: { color: 0x1c1d2c, densidad: 0.0022 },
      exposicion: 1.15,
    },
  ],
};
