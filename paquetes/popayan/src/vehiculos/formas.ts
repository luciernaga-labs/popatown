import type { Medida, Pieza } from '@popatown/core';
import { vara } from '../objetos/formas.ts';

export const NEGRO = 0x1b1c1e;
export const LLANTA = 0x2a2b2d;
/** El hueco de la llanta: más oscuro que el caucho, o no se distinguen. */
export const HUECO = 0x0b0c0d;
export const RIN = 0x94999c;
/** Casi negros, como se ven de día. Arriba entra luz por el otro lado del carro y se aclaran un poco. */
export const VIDRIO = 0x07090b;
export const VIDRIO_ARRIBA = 0x2a343b;
export const LUZ = 0xfff3d6;
/** Como el policarbonato de una farola apagada. */
export const FAROLA = 0xdde3e6;
export const FRENO = 0xb5141b;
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

/** Lo mismo, sobre la lata de un carro: solo se dibuja por fuera. */
export const calco = (filas: readonly (readonly Medida[])[], color: number): Pieza => ({
  forma: 'lamina',
  filas,
  color,
  desde: [0, 0.6, 0],
});

const enCirculo = ([x, y, z]: Medida, radio: number, vuelta: number): Medida => {
  const angulo = vuelta * Math.PI * 2;
  return [x, y + Math.sin(angulo) * radio, z + Math.cos(angulo) * radio];
};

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
      Array.from({ length: lados }, (_, i) =>
        enCirculo([x + lado * ancho, y, z], radio, (i + 0.5) / lados),
      ),
    ),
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

/** Una cinta en redondo, de canto: el borde de un rin. */
export const aro = (
  centro: Medida,
  [adentro, afuera]: readonly [number, number],
  lados: number,
  color: number,
): Pieza =>
  pegado(
    [adentro, afuera].map((radio) =>
      Array.from({ length: lados + 1 }, (_, i) => enCirculo(centro, radio, i / lados)),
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

/** Un aro de caucho por el que se ve al otro lado, como el de una moto. */
export const caucho = (
  centro: Medida,
  radio: number,
  grueso: number,
  partes: number,
  lados: number,
): Pieza =>
  vara(
    Array.from({ length: partes + 1 }, (_, i) => enCirculo(centro, radio - grueso, i / partes)),
    grueso,
    LLANTA,
    lados,
  );

/** La misma pieza a los dos lados. */
export const aLosLados = (x: number, poner: (x: number) => Pieza): Pieza[] => [poner(-x), poner(x)];
