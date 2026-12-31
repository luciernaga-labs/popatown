import type { Detalle } from '@popatown/core';
import { desagues, faroles } from './adornos.ts';
import {
  barandas,
  casona,
  desdeLaIzquierda,
  entre,
  portada,
  puertas,
  rejas,
  ventanas,
} from './casona.ts';
import { HIERRO, TEJA } from './colores.ts';
import { canal, deBarriga, MADERA, relieve, zocalo } from './piezas.ts';
import type { Receta } from './receta.ts';

// Carrera 11, de la calle 4 a la calle 3: las casas del occidente y, al oriente, la Casa de la Moneda. Se miró
// en dos series de Mapillary de kaxtillo (24-06-2016 y 06-02-2017), en carro hacia el norte. El orden de casas, puertas y ventanas
// es visto; los puestos (±1,5 m) y las alturas (±0,5 m) son estimados.
// Los puestos son metros desde la izquierda, vistos desde la calle: de la calle 4 hacia la 3 en las casas.

const BLANCO = 0xf3f1ea;
const OSCURA = 0x2a2320;
const VERDE = 0x3f5a48;
const ZOCALO = 0x8f8b84;
const UN_PISO = 4.3;

const enLaVerde = (puestos: readonly number[]) => desdeLaIzquierda(15.4, puestos);
/** Larga, baja y verde claro, con portada labrada verde oscura. */
const casaVerde: Receta = casona(
  UN_PISO,
  { muro: 0xc3d3ba, techo: TEJA, hierro: HIERRO },
  {
    oriente: [
      ...deBarriga(enLaVerde([1.4, 3.5, 5.6]), { ancho: 1.05, alto: 1.9, madera: 0x3b2a21 }),
      ...portada(enLaVerde([8.2])[0] ?? 0, {
        alto: 2.6,
        dintel: 0.3,
        piedra: VERDE,
        hoja: 0x2f4437,
      }),
      ventanas(enLaVerde([10.5]), 1.5, 0.9, 0.7),
      puertas(enLaVerde([11.9, 13.4]), 0.9, MADERA),
      ventanas(enLaVerde([14.7]), 1, 1.8, 0.9),
      rejas(enLaVerde([14.7]), 1, 1.8, 0.9),
      canal(15.4, UN_PISO),
      desagues(enLaVerde([6.6]), UN_PISO),
    ],
  },
);

const enLaOcre = (puestos: readonly number[]) => desdeLaIzquierda(7.8, puestos);
const TRES_VANOS = enLaOcre([1.6, 3.9, 6.2]);
/** De aire republicano: remate escalonado con bolas, que tapa el tejado. */
const casaRepublicana: Receta = (() => {
  const OCRE = 0xd3b98a;
  const base = casona(
    7.6,
    { muro: OCRE, techo: 0x7a5a49, hierro: HIERRO },
    {
      oriente: [
        { tipo: 'vano', en: TRES_VANOS, ancho: 1.1, base: 4.2, alto: 2, fondo: 0.3 },
        {
          tipo: 'vano',
          en: enLaOcre([5.6]),
          ancho: 2,
          base: 0,
          alto: 3,
          fondo: 0.35,
          forma: 'arco',
        },
        puertas(enLaOcre([2]), 1.3, MADERA),
        { tipo: 'relieve', base: 3.5, alto: 0.22, vuelo: 0.16, color: 0xe3d2ab },
        { tipo: 'relieve', base: 7.1, alto: 0.25, vuelo: 0.24, color: 0xe3d2ab },
        relieve([0], 4.2, 7.6, 0.45, 0.02, OCRE),
        relieve([0], 2, 8.05, 0.4, 0.02, OCRE),
        {
          tipo: 'torneado',
          en: enLaOcre([0.4, 2, 5.8, 7.4]),
          base: 7.6,
          separacion: -0.2,
          perfil: [
            [0.1, 0],
            [0.24, 0.22],
            [0.16, 0.42],
            [0, 0.48],
          ],
          color: 0xe3d2ab,
        },
      ],
    },
  );
  return { ...base, fachada: { ...base.fachada, techo: 'plano' } };
})();

const enLaDelBalcon = (puestos: readonly number[]) => desdeLaIzquierda(13.1, puestos);
const PUERTAS_DE_ARRIBA = enLaDelBalcon([2, 4.6, 7.2]);
/** Balcón corrido de madera y otro pequeño a la derecha. */
const casaDelBalconCorrido: Receta = casona(
  7,
  // Las barandas y la reja son de madera.
  { muro: BLANCO, techo: TEJA, hierro: MADERA },
  {
    oriente: [
      zocalo(ZOCALO, 1),
      ventanas([...PUERTAS_DE_ARRIBA, ...enLaDelBalcon([11.2])], 3.8, 2.3, 1.05, MADERA),
      barandas(enLaDelBalcon([4.6]), 7.4, 3.8, 0.95, 0.75),
      barandas(enLaDelBalcon([11.2]), 1.7, 3.8, 0.95, 0.5),
      puertas(enLaDelBalcon([2, 7.2, 11.2]), 1.25, MADERA),
      ventanas(enLaDelBalcon([4.6]), 1, 1.8, 1.2),
      rejas(enLaDelBalcon([4.6]), 1, 1.8, 1.2),
      canal(13.1, 7),
      desagues(enLaDelBalcon([9.4]), 7),
    ],
  },
);

const enLasBajas = (puestos: readonly number[]) => desdeLaIzquierda(39.1, puestos);
const REJAS = enLasBajas([30.2, 37]);
/** Fila de casas bajas y blancas, hasta la esquina de la calle 3. */
const casasBajas: Receta = casona(
  UN_PISO,
  { muro: BLANCO, techo: 0x855a45, hierro: HIERRO },
  {
    oriente: [
      puertas(enLasBajas([2, 14.6]), 2.4, 0x4a2a22),
      ...deBarriga(enLasBajas([6.2, 10.4]), { ancho: 1.35, alto: 1.8, madera: 0x3a2a20 }),
      ventanas(enLasBajas([17.6, 19.8, 24.6]), 0.9, 1.8, 1.2, OSCURA),
      puertas(enLasBajas([22.2, 27, 33.4]), 1.1, MADERA),
      ventanas(REJAS, 0.7, 2, 2),
      rejas(REJAS, 0.7, 2, 2),
      relieve(REJAS, 2.3, 2.75, 0.12, 0.25, 0x2e2621),
      faroles(enLasBajas([8.4, 35.2]), 2.4, 0.7),
      canal(39.1, UN_PISO),
      desagues(enLasBajas([12.6, 28.6]), UN_PISO),
    ],
  },
);

const VIDRIO = 0x39424a;
const PERSIANA = 0xb9ad92;
const GRIS = 0x9b9a96;
const LETRA = 0x3b3632;
const ALTO_DE_LA_MONEDA = 9.5;
const ENTRE_PISOS = 4.4;

/** Dos vidrios altos con un parteluz blanco en medio. Los que están cerca de la entrada llevan persianas abajo. */
const ventanal = (
  en: readonly number[],
  {
    base,
    alto,
    hoja,
    persianas = false,
  }: { base: number; alto: number; hoja: number; persianas?: boolean },
): Detalle => ({
  tipo: 'vano',
  en: en.flatMap((x) => [x - hoja / 2 - 0.16, x + hoja / 2 + 0.16]),
  ancho: hoja,
  base,
  alto,
  fondo: 0.25,
  color: VIDRIO,
  ...(persianas && { dentro: [relieve([0], hoja, base, alto * 0.45, 0.03, PERSIANA)] }),
});
/** El de cuatro vidrios: al parteluz se le suma un travesaño. */
const deCuatro = (en: readonly number[]): readonly Detalle[] => [
  ventanal(en, { base: ENTRE_PISOS, alto: 3.4, hoja: 1.6, persianas: true }),
  relieve(en, 3.52, ENTRE_PISOS + 1.6, 0.18, 0.01, BLANCO),
];

/** La moldura que corre bajo el remate y la cornisa de dos cuerpos. */
const remate: readonly Detalle[] = [
  { tipo: 'relieve', base: 8, alto: 0.22, vuelo: 0.14, color: BLANCO },
  { tipo: 'relieve', base: 8.95, alto: 0.22, vuelo: 0.18, color: BLANCO },
  { tipo: 'relieve', base: 9.17, alto: 0.33, vuelo: 0.36, color: GRIS },
];
/** La placa ovalada que va bajo el letrero. Lisa: el escudo no se copia. */
const medallon = (en: readonly number[]): Detalle => ({
  tipo: 'adorno',
  en,
  base: 4.55,
  separacion: 0.06,
  piezas: [
    {
      forma: 'lamina',
      filas: Array.from({ length: 7 }, (_, i) => {
        const angulo = (i / 6) * Math.PI;
        const ancho = 0.32 * Math.sin(angulo);
        const y = 0.3 - 0.3 * Math.cos(angulo);
        return [
          [-ancho, y, 0],
          [ancho, y, 0],
        ];
      }),
      color: LETRA,
    },
  ],
});
/** Vidriera de cinco paños, con la puerta en el del medio. */
const vidriera: readonly Detalle[] = [
  relieve([-2.1, -0.75, 0.75, 2.1], 0.09, 0, 2.9, 0.06, BLANCO),
  relieve([-2.8, 2.8], 1.4, 0.95, 0.08, 0.05, BLANCO),
  relieve([0], 1.5, 2.2, 0.08, 0.06, BLANCO),
];

const LARGO_DE_LA_MONEDA = 70.9;
const enLaMoneda = (puestos: readonly number[]) => desdeLaIzquierda(LARGO_DE_LA_MONEDA, puestos);
const PAREJAS = enLaMoneda([9, 17, 25, 33, 41]);
const [ENTRADA = 0] = enLaMoneda([57]);
/**
 * Centro de Convenciones Casa de la Moneda. El letrero se ve en 2016 y el nombre sigue en uso en noviembre de 2026.
 * Va sin el escudo redondo que tiene debajo. Los puestos corren de la calle 3 hacia la 4.
 */
const casaDeLaMoneda: Receta = (() => {
  const base = casona(
    ALTO_DE_LA_MONEDA,
    { muro: 0xf0ebdf, techo: 0x8f8d88, hierro: HIERRO },
    {
      occidente: [
        zocalo(GRIS, 0.4),
        ventanal(PAREJAS, { base: 0.6, alto: 3.1, hoja: 1.4 }),
        ventanal(PAREJAS, { base: 5, alto: 2.8, hoja: 1.4 }),
        ...deCuatro(enLaMoneda([48.5, 65.6])),
        // Las luces de pared, entre ventanal y ventanal.
        relieve(entre(PAREJAS, [0, 1, 2, 3]), 0.22, 2.9, 0.26, 0.2, HIERRO),
        {
          tipo: 'vano',
          en: [ENTRADA],
          ancho: 7,
          base: 0,
          alto: 2.9,
          fondo: 0.8,
          color: VIDRIO,
          dentro: vidriera,
        },
        relieve([ENTRADA], 10.4, 3.2, 0.35, 1.5, BLANCO),
        medallon([ENTRADA]),
        ...(
          [
            ['CENTRO DE CONVENCIONES', 6.75, 0.5, 9],
            ['CASA DE LA MONEDA', 6.05, 0.5, 7.4],
            ['POPAYÁN', 5.35, 0.5, 4],
          ] as const
        ).map(
          ([texto, altura, alto, ancho]): Detalle => ({
            tipo: 'letrero',
            texto,
            en: [ENTRADA],
            base: altura,
            alto,
            ancho,
            color: LETRA,
          }),
        ),
        ...remate,
      ],
      // Por encima del muro del lote se ven dos ventanales; el resto de este lado nadie lo ha visto.
      sur: [...deCuatro(desdeLaIzquierda(42.4, [5.5, 12])), ...remate],
    },
  );
  return { ...base, fachada: { ...base.fachada, techo: 'plano' } };
})();

const ALTO_DEL_MURO = 3.2;
const LARGO_DEL_MURO = 35.9;
const enElMuro = (puestos: readonly number[]) => desdeLaIzquierda(LARGO_DEL_MURO, puestos);
/**
 * Lo que en el mapa es una casa del parqueadero, en las fotos es un muro blanco escalonado con reja encima en algunos
 * tramos; detrás no se ve ningún segundo piso. Las alturas y el largo de cada tramo son estimados.
 */
const muroDelParqueadero: Receta = (() => {
  const base = casona(
    ALTO_DEL_MURO,
    { muro: 0xf1eee6, techo: 0x8f8d88, hierro: HIERRO },
    {
      occidente: [
        zocalo(GRIS, 0.35),
        relieve(enElMuro([4, 12, 20, 28, 34]), 0.35, 0, ALTO_DEL_MURO, 0.1, 0xf1eee6),
        { tipo: 'relieve', base: ALTO_DEL_MURO - 0.12, alto: 0.12, vuelo: 0.08, color: GRIS },
        relieve(enElMuro([30]), 11.6, ALTO_DEL_MURO, 0.7, 0.02, 0xf1eee6),
        barandas(enElMuro([8, 16]), 7.6, ALTO_DEL_MURO, 0.9, 0),
      ],
    },
  );
  return { ...base, fachada: { ...base.fachada, techo: 'plano' } };
})();

export const carrera11Calle3: Readonly<Record<string, Receta>> = {
  'edificio-754705507': casaVerde,
  'edificio-754705506': casaRepublicana,
  'edificio-754705505': casaDelBalconCorrido,
  'conjunto-10400557': casasBajas,
  'edificio-556809931': casaDeLaMoneda,
  'edificio-745996583': muroDelParqueadero,
};
