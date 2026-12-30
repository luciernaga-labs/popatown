import type { Medida, Pieza } from '@popatown/core';

export const NEGRO = 0x1b1c1e;
export const LLANTA = 0x1f2022;
export const RIN = 0x9a9ea1;
export const VIDRIO = 0x26313a;
export const LUZ = 0xfff3d6;
export const FRENO = 0xc4161c;
/** Lo pintado va en blanco: así toma tal cual el color de cada carro. */
export const PINTADO = 0xffffff;

export const casco = (cortes: readonly (readonly Medida[])[], color: number): Pieza => ({
  forma: 'casco',
  cortes,
  color,
});

/** Un cilindro acostado, con el eje a lo ancho. */
export const cilindro = (
  [x, y, z]: Medida,
  radio: number,
  ancho: number,
  lados: number,
  color: number,
): Pieza =>
  casco(
    [-0.5, 0.5].map((lado) =>
      Array.from({ length: lados }, (_, i): Medida => {
        const angulo = ((i + 0.5) / lados) * Math.PI * 2;
        return [x + lado * ancho, y + Math.sin(angulo) * radio, z + Math.cos(angulo) * radio];
      }),
    ),
    color,
  );

/** La misma pieza a los dos lados. */
export const aLosLados = (x: number, poner: (x: number) => Pieza): Pieza[] => [poner(-x), poner(x)];
