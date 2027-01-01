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
import { type Bajada, conLaCalle } from './pendiente.ts';
import { canal, deBarriga, MADERA, relieve, zocalo } from './piezas.ts';
import type { Receta } from './receta.ts';

// Carrera 11, de la calle 4 a la calle 3: las casas del occidente y, al oriente, la Casa de la Moneda. Se miró
// en dos series de Mapillary de kaxtillo (24-06-2016 y 06-02-2017), en carro hacia el norte, y la Casa de la Moneda y las
// tres casas del frente, además, en dos fotos propias de diciembre de 2026: donde no coinciden, mandan estas. El orden
// de casas, puertas y ventanas es visto; los puestos (±1,5 m) y las alturas (±0,5 m) son estimados.
// Los puestos son metros desde la izquierda, vistos desde la calle: de la calle 4 hacia la 3 en las casas.

const BLANCO = 0xf3f1ea;
const OSCURA = 0x2a2320;
const VIDRIO = 0x39424a;
const UN_PISO = 4.3;

const enLaDeLaPortada = (puestos: readonly number[]) => desdeLaIzquierda(15.4, puestos);
const REJAS_DE_LA_PORTADA = enLaDeLaPortada([10.6, 14.2]);
const GRANATE = 0x6d5049;
/** Larga, baja y blanca, con portada de piedra. En 2016 era verde clara. */
const casaDeLaPortada: Receta = casona(
  UN_PISO,
  { muro: BLANCO, techo: 0x7d5747, hierro: HIERRO },
  {
    oriente: [
      ...deBarriga(enLaDeLaPortada([1.4, 3.5, 5.6]), { ancho: 1.05, alto: 1.9, madera: 0x3b2a21 }),
      ...portada(enLaDeLaPortada([8.2])[0] ?? 0, {
        alto: 2.6,
        dintel: 0.3,
        piedra: GRANATE,
        hoja: 0x3a221d,
      }),
      ventanas(REJAS_DE_LA_PORTADA, 1.1, 1.9, 1.35, 0x33302e),
      rejas(REJAS_DE_LA_PORTADA, 1.1, 1.9, 1.35),
      relieve(REJAS_DE_LA_PORTADA, 1.6, 0.98, 0.12, 0.12, BLANCO),
      puertas(enLaDeLaPortada([12.4]), 0.85, OSCURA),
      canal(15.4, UN_PISO),
      desagues(enLaDeLaPortada([6.6]), UN_PISO),
    ],
  },
);

const enLaAngosta = (puestos: readonly number[]) => desdeLaIzquierda(7.8, puestos);
const FRANJA_NEGRA = 0x23262d;
/** Dos pisos blancos con franjas oscuras de arriba abajo, zócalo de piedra y remate gris. En 2016 era ocre. */
const casaDeLasFranjas: Receta = (() => {
  const VENTANAS = enLaAngosta([1.2, 6.6]);
  const base = casona(
    7.2,
    { muro: BLANCO, techo: 0x5b5f64, hierro: HIERRO },
    {
      oriente: [
        ventanas([...VENTANAS, ...enLaAngosta([3.9])], 4, 2.3, 0.85, VIDRIO),
        ventanas(VENTANAS, 1.3, 1.8, 0.85, VIDRIO),
        ventanas(enLaAngosta([3.9]), 0, 2.9, 1.3, VIDRIO),
        relieve(enLaAngosta([2.35, 3, 4.8, 5.45]), 0.24, 1.15, 5.65, 0.04, FRANJA_NEGRA),
        ...[1.45, 6.35].map((en) => relieve(enLaAngosta([en]), 2.9, 0, 1.15, 0.07, 0xa28f7f)),
        relieve([0], 7.8, 6.8, 0.9, 0.35, 0x5b5f64),
      ],
    },
  );
  return { ...base, fachada: { ...base.fachada, techo: 'plano' } };
})();

const enLaDelBalcon = (puestos: readonly number[]) => desdeLaIzquierda(13.1, puestos);
const PUERTAS_DE_ARRIBA = enLaDelBalcon([2, 4.6, 7.2]);
/** Balcón corrido y otro pequeño a la derecha. */
const casaDelBalconCorrido: Receta = casona(
  7,
  { muro: BLANCO, techo: TEJA, hierro: HIERRO },
  {
    oriente: [
      zocalo(0xb4552f, 1),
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
const BAJA_LA_11: Bajada = [
  [-17.6, 0.04],
  [13.8, 0.96],
];
/** Fila de casas bajas y blancas, hasta la esquina de la calle 3. */
const casasBajas: Receta = casona(
  UN_PISO,
  { muro: BLANCO, techo: 0x855a45, hierro: HIERRO },
  {
    oriente: [
      ...conLaCalle(
        [
          puertas(enLasBajas([2, 14.6]), 2.4, 0x4a2a22),
          puertas(enLasBajas([22.2, 27, 33.4]), 1.1, MADERA),
        ],
        BAJA_LA_11,
      ),
      ...deBarriga(enLasBajas([6.2, 10.4]), { ancho: 1.35, alto: 1.8, madera: 0x3a2a20 }),
      ventanas(enLasBajas([17.6, 19.8, 24.6]), 0.9, 1.8, 1.2, OSCURA),
      ventanas(REJAS, 0.7, 2, 2),
      rejas(REJAS, 0.7, 2, 2),
      relieve(REJAS, 2.3, 2.75, 0.12, 0.25, 0x2e2621),
      faroles(enLasBajas([8.4, 35.2]), 2.4, 0.7),
      canal(39.1, UN_PISO),
      desagues(enLasBajas([12.6, 28.6]), UN_PISO),
    ],
  },
);

const GRIS = 0x74777a;
const LETRA = 0x77716a;
const ALTO_DE_LA_MONEDA = 9.5;

const HOJA = 0.78;
const PARTELUZ = 0.22;
/** Dos vidrios altos y angostos, hundidos en el muro, con un parteluz blanco en medio. */
const ventanal = (en: readonly number[], base: number, alto: number): Detalle => ({
  tipo: 'vano',
  en: en.flatMap((x) => [x - (HOJA + PARTELUZ) / 2, x + (HOJA + PARTELUZ) / 2]),
  ancho: HOJA,
  base,
  alto,
  fondo: 0.42,
  color: VIDRIO,
});
/** El de cuatro vidrios: al parteluz se le suma un travesaño. */
const deCuatro = (en: readonly number[]): readonly Detalle[] => [
  ventanal(en, 3.9, 1.85),
  ventanal(en, 5.9, 1.9),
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
  base: 4.6,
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
      color: 0x5d4a3c,
    },
  ],
});
const ACERO = 0xc3c7c8;
const JUNTAS = [-2.1, -0.7, 0.7, 2.1] as const;
/** De vidrio entero, de piso a techo, con las manijas largas a los dos lados de cada junta. */
const vidriera: readonly Detalle[] = [
  relieve(JUNTAS, 0.03, 0, 2.95, 0.02, 0x8fa09f),
  relieve(
    JUNTAS.slice(0, 3).flatMap((x) => [x - 0.12, x + 0.12]),
    0.04,
    0.55,
    1.25,
    0.09,
    ACERO,
  ),
];
const BAJO_LA_MARQUESINA = 3.2;
/** Las luces redondas embutidas en la marquesina. */
const lucesDeLaMarquesina = (en: readonly number[]): Detalle => ({
  tipo: 'adorno',
  en,
  base: BAJO_LA_MARQUESINA - 0.1,
  separacion: 0.85,
  piezas: [
    {
      forma: 'torno',
      pie: [0, 0.07, 0],
      perfil: [
        [0, 0],
        [0.13, 0],
        [0.13, 0.03],
      ],
      lados: 8,
      color: 0xf2f1ea,
    },
  ],
  foco: { grupo: 'calle', radio: 6, fuerza: 0.5, lampara: { altura: 0.07, radio: 0.12 } },
});

const LARGO_DE_LA_MONEDA = 70.9;
const enLaMoneda = (puestos: readonly number[]) => desdeLaIzquierda(LARGO_DE_LA_MONEDA, puestos);
const PAREJAS = enLaMoneda([9, 17, 25, 33, 41, 47.4]);
const [ENTRADA = 0] = enLaMoneda([57]);
/**
 * Centro de Convenciones Casa de la Moneda. El letrero real es de letra gótica; aquí va con la corriente, de su tamaño y
 * su color. Los puestos corren de la calle 3 hacia la 4.
 */
const casaDeLaMoneda: Receta = (() => {
  const base = casona(
    ALTO_DE_LA_MONEDA,
    { muro: 0xf8f8f6, techo: 0x8f8d88, hierro: HIERRO },
    {
      occidente: [
        ventanal(PAREJAS, 0.2, 3.1),
        ventanal(PAREJAS, 4.1, 3.6),
        ...deCuatro(enLaMoneda([50.2, 65.6])),
        // Las luces de pared, entre ventanal y ventanal.
        relieve(entre(PAREJAS, [0, 1, 2, 3]), 0.16, 2.9, 0.16, 0.12, 0xdad9d3),
        {
          tipo: 'vano',
          en: [ENTRADA],
          ancho: 7,
          base: 0,
          alto: 2.95,
          fondo: 0.45,
          color: VIDRIO,
          dentro: vidriera,
        },
        relieve([ENTRADA], 10.4, BAJO_LA_MARQUESINA, 0.5, 1.6, BLANCO),
        lucesDeLaMarquesina([-3.6, -1.2, 1.2, 3.6].map((x) => ENTRADA + x)),
        medallon([ENTRADA]),
        ...(
          [
            ['Centro de Convenciones', 6.35, 3.6],
            ['Casa de la Moneda', 5.9, 2.9],
            ['Popayán', 5.45, 1.4],
          ] as const
        ).map(
          ([texto, altura, ancho]): Detalle => ({
            tipo: 'letrero',
            texto,
            en: [ENTRADA],
            base: altura,
            alto: 0.29,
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
  'edificio-754705507': casaDeLaPortada,
  'edificio-754705506': casaDeLasFranjas,
  'edificio-754705505': casaDelBalconCorrido,
  'conjunto-10400557': casasBajas,
  'edificio-556809931': casaDeLaMoneda,
  'edificio-745996583': muroDelParqueadero,
};
