import type { Medida, Pieza } from '@popatown/core';
import { aLosLados, aro, casco, cilindro, LLANTA, NEGRO, RIN, radios, redondel } from './formas.ts';
import { costadoEn, HOLGURA, type Piel } from './piel.ts';

/** Lo que se ve de una rueda. */
export interface Rin {
  readonly brazos: number;
  readonly color: number;
}

const enRueda = ([x, y, z]: Medida, radio: number, lados: number): Medida[] =>
  Array.from({ length: lados }, (_, i): Medida => {
    const angulo = ((i + 0.5) / lados) * Math.PI * 2;
    return [x, y + Math.sin(angulo) * radio, z + Math.cos(angulo) * radio];
  });

/** `x` es la cara de afuera. El caucho va redondeado en el hombro y el rin, hundido. */
export function rueda(x: number, z: number, radio: number, ancho: number, rin: Rin): Pieza[] {
  const lado = Math.sign(x);
  const en = (adentro: number): Medida => [x - lado * adentro, radio, z];
  const borde = radio * 0.68;
  return [
    casco(
      [
        enRueda(en(ancho), radio * 0.94, 18),
        enRueda(en(0.03), radio, 18),
        enRueda(en(0), radio * 0.9, 18),
      ],
      LLANTA,
    ),
    aro(en(-0.004), [0, borde], 14, 0x26282a),
    aro(en(-0.012), [borde * 0.88, borde * 1.03], 14, rin.color),
    ...radios(en(-0.009), borde * 0.92, radio * 0.1, rin.brazos, rin.color),
    redondel(en(-0.016), radio * 0.17, rin.color),
    redondel(en(-0.02), radio * 0.08, 0x55595c),
  ];
}

/** Las dos ruedas de un eje. Redondas también de lejos, pero sin brazos. */
export const ejeDeLejos = (medio: number, z: number, radio: number, color = RIN): Pieza[] => {
  const ancho = radio * 0.68;
  return [
    ...aLosLados(medio - ancho / 2, (x) => cilindro([x, radio, z], radio, ancho, 12, LLANTA)),
    ...aLosLados(medio + 0.012, (x) => redondel([x, radio, z], radio * 0.66, color)),
  ];
};

/** Las ruedas en sus huecos, y lo oscuro que se ve detrás. */
export const ruedas = (piel: Piel, rin: Rin): Pieza[] => {
  const { ejes, llanta } = piel.forma;
  const radio = llanta + HOLGURA;
  return ejes.flatMap((z) => {
    const medio = costadoEn(piel, z, llanta + radio + 0.06) - 0.02;
    const ancho = llanta * 0.68;
    const tapa = medio - ancho * 0.9;
    return [
      ...(piel.fino
        ? [-1, 1].flatMap((lado) => rueda(lado * medio, z, llanta, ancho, rin))
        : ejeDeLejos(medio, z, llanta, 0x85898c)),
      casco(
        [-radio, radio].map((corre): Medida[] => [
          [-tapa, llanta * 0.7, z + corre],
          [tapa, llanta * 0.7, z + corre],
          [tapa, llanta + radio, z + corre],
          [-tapa, llanta + radio, z + corre],
        ]),
        NEGRO,
      ),
    ];
  });
};
