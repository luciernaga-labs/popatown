import type { Medida, Pieza, Rodaje } from '@popatown/core';
import { aLosLados, casco, cilindro, HUECO, LLANTA, RIN, redondel } from './formas.ts';
import { costadoEn, forroDelHueco, HOLGURA, type Piel } from './piel.ts';

/** Lo que se ve de una rueda. */
export interface Rin {
  readonly brazos: number;
  readonly color: number;
  /** Cada brazo se abre en dos. */
  readonly doble?: boolean;
  /** Medio ancho de cada brazo, en partes del radio. */
  readonly grueso?: number;
}

const enRueda = ([x, y, z]: Medida, radio: number, lados: number): Medida[] =>
  Array.from({ length: lados }, (_, i): Medida => {
    const angulo = ((i + 0.5) / lados) * Math.PI * 2;
    return [x, y + Math.sin(angulo) * radio, z + Math.cos(angulo) * radio];
  });

/** Una lámina que solo se ve desde afuera de la rueda. */
const deFrente = (filas: readonly (readonly Medida[])[], color: number): Pieza => ({
  forma: 'lamina',
  filas,
  color,
  desde: [-1, 0, 0],
});
const redondelDe = (radio: number): Medida[][] =>
  [
    [0.92, 0.38],
    [0.38, 0.92],
    [-0.38, 0.92],
    [-0.92, 0.38],
  ].map(([alto = 0, medio = 0]) => [
    [-0.01, alto * radio, -medio * radio],
    [-0.01, alto * radio, medio * radio],
  ]);

/** Una rueda con el eje en el origen y la cara de afuera hacia +x, para que pueda girar. */
export function rueda(
  radio: number,
  ancho: number,
  { brazos, color, doble, grueso = 0.1 }: Rin,
): Pieza[] {
  const LADOS = 16;
  const aro = (x: number, parte: number) => enRueda([x, 0, 0], radio * parte, LADOS);
  const cerrar = (puntos: readonly Medida[]) => [...puntos, ...puntos.slice(0, 1)];
  const [borde, fondo] = [0.69, -0.075];
  /** Un punto de un brazo: a qué distancia del centro, en qué ángulo, y qué tan salido. */
  const en = (lejos: number, angulo: number, corre: number, x: number): Medida => [
    x,
    Math.sin(angulo) * lejos * radio + Math.cos(angulo) * corre,
    Math.cos(angulo) * lejos * radio - Math.sin(angulo) * corre,
  ];
  const brazo = (angulo: number, abre: number, medio: number): Pieza =>
    deFrente(
      [
        { lejos: 0.12, x: -0.022, parte: 0.2, ancha: 1 },
        { lejos: 0.42, x: -0.014, parte: 0.7, ancha: 0.85 },
        { lejos: borde - 0.02, x: -0.012, parte: 1, ancha: 1.05 },
      ].map(({ lejos, x, parte, ancha }) =>
        // El borde de cada brazo dobla hacia adentro: sin ese canto parecería recortado en papel.
        [
          [-1.15, -0.03],
          [-1, 0],
          [1, 0],
          [1.15, -0.03],
        ].map(([lado = 0, atras = 0]) =>
          en(lejos, angulo + abre * parte, medio * ancha * lado, x + atras),
        ),
      ),
      color,
    );
  const medio = (doble ? 0.062 : grueso) * radio;
  return [
    casco(
      [
        aro(-ancho, 0.98),
        aro(-0.03, 1),
        aro(-0.004, 0.94),
        aro(0.003, 0.82),
        aro(-0.003, 0.72),
        aro(fondo, 0.66),
      ],
      LLANTA,
    ),
    // El borde del rin y su pared, que se hunde.
    deFrente(
      [
        [0.0, 0.735],
        [0.002, 0.7],
        [-0.012, 0.655],
      ].map(([x = 0, parte = 0]) => cerrar(aro(x, parte))),
      color,
    ),
    deFrente(
      [0.14, 0.46].map((parte) => cerrar(enRueda([fondo + 0.012, 0, 0], radio * parte, 12))),
      0x3f4245,
    ),
    ...Array.from({ length: brazos }, (_, i) => (i / brazos) * Math.PI * 2 + 0.3).flatMap(
      (angulo) =>
        doble ? [brazo(angulo, -0.2, medio), brazo(angulo, 0.2, medio)] : [brazo(angulo, 0, medio)],
    ),
    casco([aro8(-0.05, radio * 0.17), aro8(-0.012, radio * 0.15)], color),
    deFrente(redondelDe(radio * 0.09), 0x4a4e51),
  ];
}
const aro8 = (x: number, radio: number) => enRueda([x, 0, 0], radio, 8);

/** Las dos ruedas de un eje. Redondas también de lejos, pero sin brazos. */
export const ejeDeLejos = (medio: number, z: number, radio: number, color = RIN): Pieza[] => {
  const ancho = radio * 0.68;
  return [
    ...aLosLados(medio - ancho / 2, (x) => cilindro([x, radio, z], radio, ancho, 12, LLANTA)),
    ...aLosLados(medio + 0.012, (x) => redondel([x, radio, z], radio * 0.66, color)),
  ];
};

/** La cara de afuera de la llanta de un eje, a cuánto del centro queda. */
const medioDe = (piel: Piel, z: number) => {
  const { llanta } = piel.forma;
  return costadoEn(piel, z, llanta * 2 + HOLGURA + 0.06) - 0.02;
};

/** Las cuatro, todas iguales. */
export const rodajeDe = (piel: Piel, rin: Rin): Rodaje => {
  const { ejes, llanta } = piel.forma;
  const piezas = rueda(llanta, llanta * 0.68, rin);
  return {
    radio: llanta,
    brazos: rin.brazos,
    ruedas: ejes.flatMap((z, i) =>
      [-1, 1].map((lado) => ({
        centro: [lado * medioDe(piel, z), llanta, z] as const,
        dobla: i === ejes.length - 1,
        piezas,
      })),
    ),
  };
};

/** Lo oscuro que se ve detrás de cada llanta. De lejos trae también las llantas, que ahí no giran. */
export const huecos = (piel: Piel): Pieza[] => {
  const { ejes, llanta } = piel.forma;
  const radio = llanta + HOLGURA;
  return ejes.flatMap((z) => {
    const medio = medioDe(piel, z);
    const tapa = medio - llanta * 0.68 * 0.9;
    return [
      ...(piel.fino ? [] : ejeDeLejos(medio, z, llanta, 0x85898c)),
      casco(
        [-radio, radio].map((corre): Medida[] => [
          [-tapa, llanta * 0.7, z + corre],
          [tapa, llanta * 0.7, z + corre],
          [tapa, llanta + radio, z + corre],
          [-tapa, llanta + radio, z + corre],
        ]),
        HUECO,
      ),
      ...(piel.fino ? [forroDelHueco(piel, z, HUECO)] : []),
    ];
  });
};
