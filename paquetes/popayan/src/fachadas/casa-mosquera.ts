import type { Cuerpo, Detalle, Medida, Pieza } from '@popatown/core';
import { desagues, faroles } from './adornos.ts';
import { alNorte, barandas, casona, desdeLaIzquierda, puertas, ventanas } from './casona.ts';
import { HIERRO, TEJA } from './colores.ts';
import { asomar, canal, MADERA, PIEDRA_CAFE, relieve, sobreLaCalle } from './piezas.ts';
import type { Receta } from './receta.ts';

// Casa Mosquera, calle 3 con carrera 5. La mandó hacer José María Mosquera y Figueroa entre 1780 y 1788. En 1864
// se partió en dos: la esquina (n.º 5-14) es hoy el museo y el occidente (n.º 5-38), el archivo histórico.
// Fotos: DavidSMSilva (Commons, 16-01-2022), alejo1595 (Mapillary, 12-08-2016) y kaxtillo (11-07-2015 y 6-02-2017).
// Los puestos de la calle 3 tienen ±1,5 m; los de la carrera 5, ±2,5 m; las alturas, ±10 %.

const BLANCO = 0xf5f4f0;
const POSTIGO = 0x3d231c;
const REJA = 0x272220;
const LAPIDA = 0xb9b4a8;
const PLACA_OSCURA = 0x55504b;

const calle = sobreLaCalle([-76.6049274, 2.442948], [-76.6045359, 2.4428118]);
const LARGO = 46.1;
const POR_LA_CARRERA = 58.37;
/** Donde se parten archivo y museo: el alero da un escalón junto a la ventana ovalada. */
const LINDERO = 25.8;
/** Hasta el patio. */
const HONDO = 10.6;
const ALTO_DEL_MUSEO = 4.4;
/** El escalón se ve en las fotos; lo que mide es estimado. */
const ALTO_DEL_ARCHIVO = 4.7;

/** Metros desde la carrera 6. La casa empieza en el 53,7. */
const enElArchivo = alNorte(53.7, 53.7 + LINDERO);
const enElMuseo = alNorte(53.7 + LINDERO, 53.7 + LARGO);
/** Metros desde la esquina con la calle 3. */
const enLaCarrera = (puestos: readonly number[]) => desdeLaIzquierda(POR_LA_CARRERA, puestos);

const cuadro = (x: number, y: number, ancho: number, alto: number, color: number): Pieza => ({
  forma: 'lamina',
  filas: [y, y + alto].map((altura) => [
    [x - ancho / 2, altura, 0],
    [x + ancho / 2, altura, 0],
  ]),
  color,
});

/** Reja de caja: sale del muro y sus travesaños vuelven a él por los lados. Es lo que le da sombra a la ventana. */
function rejaDeCaja(
  en: readonly number[],
  ancho: number,
  base: number,
  alto: number,
  [barrotes, travesanos]: readonly [number, number],
): Detalle {
  const sale = 0.15;
  const orilla = ancho / 2;
  const repartir = (cantidad: number, i: number, largo: number) => (i / (cantidad - 1)) * largo;
  const tubo = (puntos: readonly Medida[]): Pieza => ({
    forma: 'tubo',
    puntos: puntos.map((punto) => [punto, 0.017] as const),
    lados: 3,
    color: REJA,
  });
  return {
    tipo: 'adorno',
    en,
    base,
    piezas: [
      ...Array.from({ length: barrotes }, (_, i) => {
        const x = repartir(barrotes, i, ancho) - orilla;
        return tubo([
          [x, 0, sale],
          [x, alto, sale],
        ]);
      }),
      ...Array.from({ length: travesanos }, (_, i) => {
        const y = repartir(travesanos, i, alto);
        return tubo([
          [-orilla, y, 0],
          [-orilla, y, sale],
          [orilla, y, sale],
          [orilla, y, 0],
        ]);
      }),
    ],
  };
}

const VENTANA = { ancho: 1.2, base: 1.4, alto: 2.1 };
const ventanasDeCaja = (en: readonly number[]): readonly Detalle[] => [
  ventanas(en, VENTANA.base, VENTANA.alto, VENTANA.ancho, POSTIGO),
  rejaDeCaja(en, VENTANA.ancho + 0.14, VENTANA.base - 0.06, VENTANA.alto + 0.12, [6, 6]),
];

/** Bloques de arenisca de distinto tono, uno sobre otro. */
const sillares = (x: number, ancho: number, altos: readonly number[]): readonly Pieza[] => {
  const tonos = [0x8f7a5c, 0x7c6c58, 0xa08a66, 0x6f6455];
  let y = 0;
  return altos.map((alto, i) => {
    const pieza = cuadro(x, y + 0.01, ancho, alto - 0.02, tonos[i % tonos.length] ?? PIEDRA_CAFE);
    y += alto;
    return pieza;
  });
};

const PUERTA = { ancho: 1.75, alto: 3.05, jamba: 0.36 };

/** La puerta de dos hojas, con sus tableros: el fondo es el tablero y las láminas, la madera que los separa. */
const hojas: Detalle = {
  tipo: 'adorno',
  en: [0],
  base: 0,
  separacion: 0.03,
  piezas: [
    ...[-0.8, -0.42, 0, 0.42, 0.8].map((x) =>
      cuadro(x, 0, x === 0 ? 0.16 : 0.1, PUERTA.alto, 0x5d2d22),
    ),
    ...Array.from({ length: 8 }, (_, i) =>
      cuadro(0, (i / 7) * (PUERTA.alto - 0.11), PUERTA.ancho, 0.11, 0x5d2d22),
    ),
  ],
};

/** Dos jambas de sillares y un dintel de una sola piedra, más ancho que ellas. No tiene cornisa. */
function portadaDeSillares(en: readonly number[]): readonly Detalle[] {
  const { ancho, alto, jamba } = PUERTA;
  const lado = (ancho + jamba) / 2;
  return [
    {
      tipo: 'vano',
      en,
      ancho,
      base: 0,
      alto,
      fondo: 0.35,
      marco: { ancho: jamba, color: 0x7c6c58 },
      color: 0x431f18,
      dentro: [hojas],
    },
    {
      tipo: 'adorno',
      en,
      base: 0,
      separacion: 0.115,
      piezas: [
        ...sillares(-lado, jamba, [0.5, 0.4, 0.46, 0.36, 0.5, 0.42, 0.41]),
        ...sillares(lado, jamba, [0.4, 0.48, 0.36, 0.5, 0.4, 0.46, 0.45]),
      ],
    },
    relieve(en, ancho + jamba * 2 + 0.3, alto, 0.4, 0.15, 0x6b6257),
  ];
}

/** El hueco es ovalado y la reja, cuadrada. */
const ventanaOvalada = (en: readonly number[]): readonly Detalle[] => [
  {
    tipo: 'silueta',
    en,
    base: 2.65,
    puntos: Array.from({ length: 12 }, (_, i) => {
      const angulo = (i / 12) * Math.PI * 2;
      return [Math.cos(angulo) * 0.3, Math.sin(angulo) * 0.45] as const;
    }),
    vuelo: 0.015,
    fondo: 0,
    color: 0x2b1d19,
  },
  rejaDeCaja(en, 0.85, 2.1, 1.1, [5, 5]),
];

/** Losa de mármol que termina en punta. */
const lapida = (en: readonly number[]): Detalle => ({
  tipo: 'silueta',
  en,
  base: 1.65,
  puntos: [
    [-0.36, 0],
    [0.36, 0],
    [0.36, 1],
    [0, 1.22],
    [-0.36, 1],
  ],
  vuelo: 0.05,
  fondo: 0,
  color: LAPIDA,
});

/** La esquina de piedra a la vista, del andén al alero. `orilla` es el filo del muro y `lado`, hacia dónde queda. */
const esquinaDePiedra = (orilla: number, lado: 1 | -1): readonly Detalle[] => {
  const alto = ALTO_DEL_MUSEO - 0.4;
  const centro = orilla - lado * 0.16;
  return [
    relieve([centro], 0.32, 0, alto, 0.04, PIEDRA_CAFE),
    {
      tipo: 'adorno',
      en: [centro],
      base: 0,
      separacion: 0.055,
      piezas: sillares(0, 0.32, [0.7, 0.6, 0.72, 0.62, 0.7, 0.66]),
    },
  ];
};

/** El canal del museo dobla en la esquina: cada lado sigue hasta la punta del alero. `lado` es hacia dónde queda. */
const canalHastaLaEsquina = (largo: number, lado: 1 | -1): Detalle => ({
  tipo: 'adorno',
  en: [0],
  base: ALTO_DEL_MUSEO - 0.46,
  piezas: [
    {
      forma: 'caja',
      centro: [lado * 0.495, 0.07, 0.93],
      medidas: [largo + 0.99, 0.14, 0.12],
      color: HIERRO,
    },
  ],
});

const archivo: readonly Detalle[] = [
  canal(LINDERO, ALTO_DEL_ARCHIVO),
  ...ventanasDeCaja(enElArchivo([58, 67.7, 74.1])),
  puertas(enElArchivo([62.4]), 1.2, MADERA),
  ventanas(enElArchivo([60.7]), 2.4, 0.5, 0.5),
  ...ventanaOvalada(enElArchivo([78.2])),
  lapida(enElArchivo([70.8])),
  faroles(enElArchivo([65.4]), 2.4, 0.75),
  desagues(enElArchivo([60, 71.7]), ALTO_DEL_ARCHIVO),
];

const museo: readonly Detalle[] = [
  canalHastaLaEsquina(LARGO - LINDERO, 1),
  ...ventanasDeCaja(enElMuseo([80.8, 90.9, 97.2])),
  ...portadaDeSillares(enElMuseo([86])),
  // Placas conmemorativas, sin lo que dicen.
  relieve(enElMuseo([82.6, 94]), 0.62, 2.3, 0.44, 0.03, LAPIDA),
  relieve(enElMuseo([98.5]), 0.4, 2.2, 0.5, 0.03, LAPIDA),
  relieve(enElMuseo([87.9]), 0.42, 1.75, 0.5, 0.03, PLACA_OSCURA),
  faroles(enElMuseo([88.6]), 2.4, 0.75),
  desagues(enElMuseo([82, 88.4, 92.6, 98.4]), ALTO_DEL_MUSEO),
  ...esquinaDePiedra((LARGO - LINDERO) / 2, 1),
];

// De verdad la carrera 5 baja y los tres balcones quedan sobre un sótano con ventanitas. Aquí la calle es plana:
// los balcones van a su altura y el sótano no se ve. Salen menos de 30 cm para no estorbar en el andén.
const BALCONES = enLaCarrera([41, 50, 54.5]);
const carrera5: readonly Detalle[] = [
  canalHastaLaEsquina(POR_LA_CARRERA, -1),
  ...ventanasDeCaja(enLaCarrera([9, 21, 30.5])),
  faroles(enLaCarrera([25.5]), 2.4, 0.75),
  ventanas(BALCONES, 1.25, 2.25, 1, POSTIGO),
  { ...barandas(BALCONES, 1.3, 1.25, 0.95, 0.28), cantidad: 7 },
  desagues(enLaCarrera([12, 19, 28, 37, 46, 55]), ALTO_DEL_MUSEO),
  ...esquinaDePiedra(-POR_LA_CARRERA / 2, -1),
];

const colores = { muro: BLANCO, techo: TEJA, carpinteria: 0x33261f, hierro: HIERRO };
const delMuseo = casona(ALTO_DEL_MUSEO, colores, { sur: museo, oriente: carrera5 });

const alaDelArchivo: Cuerpo = {
  ...casona(ALTO_DEL_ARCHIVO, colores, { sur: archivo }).fachada,
  contorno: asomar([calle(0, 0), calle(LINDERO, 0), calle(LINDERO, -HONDO), calle(0, -HONDO)]),
  altura: ALTO_DEL_ARCHIVO,
};

export const casaMosquera: Receta = {
  ...delMuseo,
  fachada: { ...delMuseo.fachada, cuerpos: [alaDelArchivo] },
};
