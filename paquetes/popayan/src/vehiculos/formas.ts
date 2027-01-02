import type { Medida, Pieza } from '@popatown/core';
import { vara } from '../objetos/formas.ts';

export const NEGRO = 0x1b1c1e;
export const LLANTA = 0x2a2b2d;
/** El hueco de la llanta: más oscuro que el caucho, o no se distinguen. */
export const HUECO = 0x0b0c0d;
export const RIN = 0x94999c;
/** Oscuros, como se ven de día, pero no negros: los asientos se alcanzan a ver. Arriba les entra más luz. */
export const VIDRIO = 0x1a2229;
export const VIDRIO_ARRIBA = 0x3c4a54;
export const LUZ = 0xfff3d6;
/** Entre el vidrio claro y el fondo oscuro: de lejos la farola va de un solo color. */
export const FAROLA = 0xaab3b8;
export const FRENO = 0xb5141b;
export const AMBAR = 0xcf7220;
export const CROMADO = 0xb9bdc0;
/** El de los bajos, menos oscuro que la llanta para que no se confundan. */
export const PLASTICO = 0x2e3033;
/** Lo pintado va en blanco: así toma tal cual el color de cada carro. */
export const PINTADO = 0xffffff;
/** En Colombia es amarilla la placa particular y blanca la de servicio público. */
export const PLACA_PARTICULAR = 0xe6b92e;
export const PLACA_DE_SERVICIO = 0xeceae4;

export const casco = (cortes: readonly (readonly Medida[])[], color: number): Pieza => ({
  forma: 'casco',
  cortes,
  color,
});

/** Una calcomanía: vidrio, luz, placa o junta que va casi pegada a otra pieza. */
export const pegado = (filas: readonly (readonly Medida[])[], color: number): Pieza => ({
  forma: 'lamina',
  filas,
  color,
});

/** Lo mismo, pero solo se dibuja la cara que le da la espalda a ese punto: en un carro, la de afuera. */
export const calco = (
  filas: readonly (readonly Medida[])[],
  color: number,
  desde: Medida = [0, 0.6, 0],
): Pieza => ({ forma: 'lamina', filas, color, desde });

export const enCirculo = ([x, y, z]: Medida, radio: number, vuelta: number): Medida => {
  const angulo = vuelta * Math.PI * 2;
  return [x, y + Math.sin(angulo) * radio, z + Math.cos(angulo) * radio];
};

/** Algo redondo con tapas: pares de metros desde el centro, a lo ancho, y radio. */
export const torneado = (
  [x, y, z]: Medida,
  perfil: readonly (readonly [corre: number, radio: number])[],
  lados: number,
  color: number,
): Pieza =>
  casco(
    perfil.map(([corre, radio]) =>
      Array.from({ length: lados }, (_, i) =>
        enCirculo([x + corre, y, z], radio, (i + 0.5) / lados),
      ),
    ),
    color,
  );

/** Lo mismo mirando al frente, echado hacia arriba esos radianes: un farol, un reloj. */
export const alFrente = (
  [x, y, z]: Medida,
  perfil: readonly (readonly [corre: number, radio: number])[],
  lados: number,
  color: number,
  sube = 0,
): Pieza => {
  const [sen, cos] = [Math.sin(sube), Math.cos(sube)];
  return casco(
    perfil.map(([corre, radio]) =>
      Array.from({ length: lados }, (_, i): Medida => {
        const angulo = ((i + 0.5) / lados) * Math.PI * 2;
        const alto = Math.sin(angulo) * radio;
        return [
          x + Math.cos(angulo) * radio,
          y + alto * cos + corre * sen,
          z + corre * cos - alto * sen,
        ];
      }),
    ),
    color,
  );
};

/** Un cilindro acostado, con el eje a lo ancho. */
export const cilindro = (
  centro: Medida,
  radio: number,
  ancho: number,
  lados: number,
  color: number,
): Pieza =>
  torneado(
    centro,
    [
      [-ancho / 2, radio],
      [ancho / 2, radio],
    ],
    lados,
    color,
  );

/** Un redondel de ocho lados, de canto como una rueda o de frente como un farol. */
export const redondel = (
  [x, y, z]: Medida,
  radio: number,
  color: number,
  deFrente = false,
): Pieza => {
  const [corto, largo] = [radio * 0.38, radio * 0.92];
  const en = (alto: number, corre: number): Medida =>
    deFrente ? [x + corre, y + alto, z] : [x, y + alto, z + corre];
  return pegado(
    [
      [largo, corto],
      [corto, largo],
      [-corto, largo],
      [-largo, corto],
    ].map(([alto = 0, medio = 0]): Medida[] => [en(alto, -medio), en(alto, medio)]),
    color,
  );
};

/** El aro de un rin: una cinta en redondo, a lo ancho. */
export const aro = (medio: number, radio: number, partes: number, color: number): Pieza =>
  pegado(
    [-medio, medio].map((x) =>
      Array.from({ length: partes + 1 }, (_, i) => enCirculo([x, 0, 0], radio, i / partes)),
    ),
    color,
  );

/** Brazos que salen del centro de un rin, más angostos hacia afuera. */
export const radios = (
  [x, y, z]: Medida,
  largo: number,
  medio: number,
  cuantos: number,
  color: number,
): Pieza[] =>
  Array.from({ length: cuantos }, (_, i) => {
    const angulo = ((i + 0.25) / cuantos) * Math.PI * 2;
    const [sen, cos] = [Math.sin(angulo), Math.cos(angulo)];
    const en = (lejos: number, lado: number): Medida => [
      x,
      y + sen * lejos + cos * lado,
      z + cos * lejos - sen * lado,
    ];
    return pegado(
      [
        [en(0.02, -medio), en(0.02, medio)],
        [en(largo, -medio * 0.7), en(largo, medio * 0.7)],
      ],
      color,
    );
  });

/** La banda de caucho de una moto: se ve al otro lado por entre los radios. */
export const caucho = (radio: number, grueso: number, rin: number, partes: number): Pieza => ({
  forma: 'lamina',
  color: LLANTA,
  desde: [0, 0, 0],
  filas: (
    [
      [-0.8, rin],
      [-1, radio - grueso * 0.85],
      [-0.5, radio],
      [0.5, radio],
      [1, radio - grueso * 0.85],
      [0.8, rin],
    ] as const
  ).map(([parte, suyo]) =>
    Array.from({ length: partes + 1 }, (_, i) =>
      enCirculo([parte * grueso, 0, 0], suyo, i / partes),
    ),
  ),
});

/** Un tubo y su reflejo al otro lado. */
export const varas = (
  puntos: readonly Medida[],
  radio: number,
  color: number,
  lados: number,
): Pieza[] =>
  aLosLados(1, (lado) =>
    vara(
      puntos.map(([x, y, z]): Medida => [lado * x, y, z]),
      radio,
      color,
      lados,
    ),
  );

/** La misma pieza a los dos lados. */
export const aLosLados = (x: number, poner: (x: number) => Pieza): Pieza[] => [poner(-x), poner(x)];
