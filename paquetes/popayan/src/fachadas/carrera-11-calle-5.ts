import type { Cuerpo, Detalle } from '@popatown/core';
import { desagues, faroles } from './adornos.ts';
import {
  balcones,
  barandas,
  casona,
  desdeLaIzquierda,
  parejos,
  puertas,
  rejas,
  ventanas,
} from './casona.ts';
import { HIERRO, TEJA } from './colores.ts';
import { ESQUINA_DE_LA_CARRERA_11 } from './lotes-de-la-calle-5.ts';
import { asomar, canal, conMarco, LADRILLO, MADERA, pintada, relieve, zocalo } from './piezas.ts';
import type { Receta } from './receta.ts';

// Carrera 11, de la calle 6 a la calle 5. Se miró en dos series de Mapillary de kaxtillo, en carro: hacia el norte
// (18-02-2016) y de la calle 5A hacia el sur (05-08-2016), que trae de frente la acera oriental de esa esquina. El orden de las casas, los pisos y los colores son vistos; los puestos (±2 m) y las alturas (±0,5 m) son
// estimados. Los andenes tenían carros y toldos: parte de los primeros pisos no se ve. Los letreros de esas fotos no
// van: nadie ha confirmado que esos locales sigan. En el occidente el mapa dibuja tres rectángulos iguales: cuál casa
// es cada uno sale del orden de la foto.
// Los puestos son metros desde la izquierda, vistos desde la calle: en la acera oriental, desde el norte; en la
// occidental, desde el sur.

const BLANCO = 0xf2f0ea;
const CREMA = 0xe9dcb8;
const BEIGE = 0xdcc99f;
const OSCURA = 0x2a2320;
const VIDRIO = 0x3c4850;
const PERSIANA = 0x8d8b86;
const UN_PISO = 4.4;
const MURO_DEL_CAFE = 1;
const DOS_PISOS = 7;

/** Persiana metálica de local. */
const persianas = (en: readonly number[], ancho: number, color = PERSIANA) =>
  ventanas(en, 0, 2.7, ancho, color);

/** El tejado de estos edificios no se ve desde la calle. */
const deTechoPlano = (receta: Receta): Receta => ({
  ...receta,
  fachada: { ...receta.fachada, techo: 'plano' },
});

// --- Acera oriental, de sur a norte ---

const LARGO_DE_LA_DROGUERIA = 4.4;
const TEJADO = 6.4;
/** Angosta y alta, de tejado a dos aguas con el piñón a la calle. */
const casaDelPinon: Cuerpo = {
  ...casona(
    TEJADO,
    { muro: 0xe9deb8, techo: 0x7d5a48, hierro: HIERRO },
    {
      occidente: [
        conMarco(desdeLaIzquierda(LARGO_DE_LA_DROGUERIA, [2.2]), {
          ancho: 1.6,
          base: 4,
          alto: 1.3,
          marco: 0.1,
          piedra: 0x5a2c25,
          hoja: 0xb59a68,
        }),
        ventanas(desdeLaIzquierda(LARGO_DE_LA_DROGUERIA, [2.2]), 0, 2.4, 1.7, VIDRIO),
        relieve(desdeLaIzquierda(LARGO_DE_LA_DROGUERIA, [2.3]), 3.7, 2.65, 0.9, 0.6, 0xe9e5da),
        {
          tipo: 'silueta',
          en: [0],
          base: TEJADO,
          puntos: [
            [-LARGO_DE_LA_DROGUERIA / 2, 0],
            [0, 1.15],
            [LARGO_DE_LA_DROGUERIA / 2, 0],
          ],
          vuelo: 0,
          fondo: 7.5,
        },
        {
          tipo: 'silueta',
          en: [0],
          base: TEJADO,
          puntos: [
            [-2.75, -0.24],
            [-2.75, -0.08],
            [0, 1.36],
            [2.75, -0.08],
            [2.75, -0.24],
            [0, 1.18],
          ],
          vuelo: 0.6,
          fondo: 7.6,
          color: 0x7d5a48,
        },
      ],
    },
  ).fachada,
  techo: 'plano',
  altura: TEJADO,
  // Medido sobre el frente del mapa: 3 m para el café y 4,4 para esta.
  contorno: asomar([
    [-76.6112476, 2.4424151],
    [-76.611261, 2.4423774],
    [-76.6111975, 2.4423548],
    [-76.611184, 2.4423925],
  ]),
};

/** El café de techo de zinc, la casa del piñón y, al sur, los locales de reja y la puertica de arco amarillo. */
const localesDelArco: Receta = (() => {
  const base = casona(
    UN_PISO,
    { muro: 0xd9d2c2, techo: 0x77706a, hierro: HIERRO },
    {
      occidente: [
        conMarco(desdeLaIzquierda(10, [8]), {
          ancho: 1.2,
          base: 0,
          alto: 2.8,
          marco: 0.4,
          piedra: 0xd2ae5c,
          hoja: 0x55565a,
          forma: 'arco',
        }),
        ventanas(desdeLaIzquierda(10, [4.8, 1.8]), 0, 2.6, 2.3, OSCURA),
        rejas(desdeLaIzquierda(10, [4.8, 1.8]), 0, 2.6, 2.3),
        // El tejadillo de zinc.
        relieve(desdeLaIzquierda(10, [3.4]), 6.4, 2.95, 0.12, 0.9, 0x6d6862),
        canal(10, UN_PISO),
      ],
    },
  );
  const cafe: readonly Detalle[] = [
    {
      tipo: 'vano',
      en: [0],
      ancho: 2.3,
      base: 0,
      alto: 2.4,
      fondo: 1.4,
      color: 0x5f2f28,
      dentro: [relieve([-0.4], 1.1, 0, 0.95, 0.6, 0x9a6b43)],
    },
    relieve([0], 2.7, 2.5, 0.1, 0.55, 0x8a5e55),
  ];
  return {
    ...base,
    fachada: {
      ...base.fachada,
      cuerpos: [casaDelPinon],
      frentes: [
        ...base.fachada.frentes,
        { mira: 'occidente', muro: MURO_DEL_CAFE, pisos: [], detalles: cafe },
      ],
    },
  };
})();

const LARGO_DE_LA_ESCALONADA = 6.8;
const enLaEscalonada = (puestos: readonly number[]) =>
  desdeLaIzquierda(LARGO_DE_LA_ESCALONADA, puestos);
/** Blanca, con la entrada bajo el balcón y un cuerpo que sale a la derecha. */
const casaEscalonada: Receta = casona(
  DOS_PISOS,
  { muro: 0xf0ebdd, techo: TEJA, hierro: 0xe2ded2 },
  {
    occidente: [
      {
        tipo: 'vano',
        en: enLaEscalonada([1.95]),
        ancho: 2,
        base: 0,
        alto: 2.9,
        fondo: 1.1,
        color: 0xe4decd,
        dentro: [ventanas([0.45], 0, 2.3, 0.9, 0x6b6a64)],
      },
      ventanas(enLaEscalonada([2.5]), 3.6, 2.1, 0.8, VIDRIO),
      relieve(enLaEscalonada([1.9]), 2.6, 3.35, 0.2, 0.85, 0xf0ebdd),
      barandas(enLaEscalonada([1.9]), 2.4, 3.55, 0.9, 0.8),
      ...pintada({ desde: -0.2, hasta: 3.38, alto: 6.3, vuelo: 0.3, color: 0xf0ebdd }, [
        ventanas(enLaEscalonada([4.3, 5.85]), 1.4, 1.4, 1, VIDRIO),
        ventanas(enLaEscalonada([5.1]), 4.4, 1.5, 2.2, VIDRIO),
      ]),
      canal(LARGO_DE_LA_ESCALONADA, DOS_PISOS),
    ],
  },
);

/** Baja y amarilla. En la foto tiene delante un antejardín con reja blanca, que aquí falta: el mapa no lo trae. */
const casaAmarilla: Receta = casona(
  UN_PISO,
  { muro: 0xdcc183, techo: TEJA, hierro: 0xe8e5dc },
  {
    occidente: [
      ventanas(desdeLaIzquierda(10.3, [2.2, 3.9]), 1, 1.7, 1.3, VIDRIO),
      rejas(desdeLaIzquierda(10.3, [2.2, 3.9]), 1, 1.7, 1.3),
      ventanas(desdeLaIzquierda(10.3, [7.6]), 0, 2.7, 3, 0x9c7f4c),
      canal(10.3, UN_PISO),
    ],
  },
);

const EN_LA_BLANCA = desdeLaIzquierda(11.3, [2.4, 8.8]);
const EN_LA_DE_COLUMNAS = desdeLaIzquierda(16.6, [2.4, 5.8]);
const ENTRADA = desdeLaIzquierda(16.6, [11.4]);
/** Dos casas en un contorno: la blanca y la del balcón entre columnas. */
const casaDeColumnas: Receta = (() => {
  const base = casona(DOS_PISOS, { muro: BLANCO, techo: TEJA, hierro: HIERRO }, {});
  const deLaBlanca: readonly Detalle[] = [
    ventanas(EN_LA_BLANCA, 4.2, 1.5, 1.4, VIDRIO),
    persianas(desdeLaIzquierda(11.3, [3, 8]), 3, 0x6e6d6a),
    relieve([0], 11.3, 3, 0.16, 0.6, 0x4a4643),
    canal(11.3, DOS_PISOS),
  ];
  const COLOR = { desde: -8.3, hasta: 8.3, alto: DOS_PISOS - 0.5, color: 0xd8c8a4 };
  const deColumnas = pintada(COLOR, [
    ventanas(EN_LA_DE_COLUMNAS, 0.3, 2.6, 1.9, VIDRIO),
    ventanas(EN_LA_DE_COLUMNAS, 3.9, 2.3, 1.9, VIDRIO),
    ventanas(ENTRADA, 0, 2.8, 3.4, VIDRIO),
    ventanas(ENTRADA, 3.9, 2.3, 2.2, VIDRIO),
    // La losa del balcón, su baranda y las dos columnas.
    relieve(ENTRADA, 6, 3.1, 0.7, 1.2, BLANCO),
    barandas(ENTRADA, 5.8, 3.8, 0.9, 1.1),
    {
      tipo: 'adorno',
      en: desdeLaIzquierda(16.6, [8.7, 14.1]),
      base: 0,
      piezas: [
        { forma: 'caja', centro: [0, 3.1, 1.05], medidas: [0.4, 6.2, 0.4], color: 0xd8c8a4 },
      ],
    },
    canal(16.6, DOS_PISOS),
  ]);
  return {
    ...base,
    fachada: {
      ...base.fachada,
      frentes: [
        { mira: 'occidente', muro: 0, pisos: [], detalles: deLaBlanca },
        { mira: 'occidente', muro: 1, pisos: [], detalles: deColumnas },
      ],
    },
  };
})();

const BALCONES_ANGOSTOS = desdeLaIzquierda(12.5, [8.4, 10.9]);
/** La beige de ventanas anchas, la blanca angosta de dos balcones y la esquina. Las casas que siguen por la calle 5 van aparte. */
const esquinaDeLaCalle5: Receta = (() => {
  const base = casona(DOS_PISOS, { muro: BLANCO, techo: TEJA, hierro: HIERRO }, {});
  const beige = pintada({ desde: -7.9, hasta: 7.9, alto: DOS_PISOS - 0.5, color: BEIGE }, [
    ventanas(desdeLaIzquierda(15.8, [2, 5.6, 9.2]), 4, 1.9, 2.1, VIDRIO),
    ...balcones(desdeLaIzquierda(15.8, [13.4]), { piso: 3.7, ancho: 2.8, ovalos: true }),
    persianas(desdeLaIzquierda(15.8, [2, 5.4]), 2.2),
    ventanas(desdeLaIzquierda(15.8, [8]), 0.7, 2, 1.2, OSCURA),
    persianas(desdeLaIzquierda(15.8, [10.6, 13.8]), 2.4, 0xa58f63),
    canal(15.8, DOS_PISOS),
    desagues(desdeLaIzquierda(15.8, [11.8]), DOS_PISOS),
  ]);
  const blanca: readonly Detalle[] = [
    ...balcones(BALCONES_ANGOSTOS, { piso: 3.7, ancho: 1.6, barrotes: 7 }),
    puertas(BALCONES_ANGOSTOS, 1.2, OSCURA),
    persianas(desdeLaIzquierda(12.5, [3.6]), 3),
    canal(12.5, DOS_PISOS),
  ];
  return {
    ...base,
    ...ESQUINA_DE_LA_CARRERA_11,
    fachada: {
      ...base.fachada,
      frentes: [
        { mira: 'occidente', muro: 8, pisos: [], detalles: beige },
        { mira: 'occidente', muro: 10, pisos: [], detalles: blanca },
      ],
    },
  };
})();

// --- Acera occidental, de sur a norte ---

const ALTO_DE_TRES = 9.4;
const enElDePiedra = (puestos: readonly number[]) => desdeLaIzquierda(22.8, puestos);
/** Por la calle 5A, del fondo hacia la carrera. */
const porLaCalle5A = (puestos: readonly number[]) => desdeLaIzquierda(15.9, puestos);
const PIEDRA_CLARA = 0xd5cfc2;
/**
 * Tres pisos de piedra clara: dos cuerpos con ventanas angostas y uno ciego en el medio. Por la calle 5A la piedra
 * es lisa abajo y rugosa arriba, en dos paños. Es la sede del Banco Mundo Mujer en OpenStreetMap; va sin letrero
 * porque el de hoy no se ha visto.
 */
const edificioDePiedra: Receta = deTechoPlano(
  casona(
    ALTO_DE_TRES,
    { muro: PIEDRA_CLARA, techo: 0xb9b5ab, hierro: HIERRO },
    {
      oriente: [
        ...[0.8, 3.7, 6.6].map((base) =>
          ventanas(enElDePiedra([2, 5, 16.6, 18.8]), base, 1.9, 0.9, VIDRIO),
        ),
        ...[3.7, 6.6].map((base) => ventanas(enElDePiedra([21.2]), base, 1.7, 1.8, VIDRIO)),
        ventanas(enElDePiedra([10.6]), 0.4, 2.4, 3.2, VIDRIO),
        puertas(enElDePiedra([14.2, 21.2]), 1.3, VIDRIO),
        // Los dos cuerpos salen un poco del del medio.
        relieve(enElDePiedra([7.1, 15.2]), 0.4, 0, ALTO_DE_TRES, 0.35, PIEDRA_CLARA),
      ],
      sur: [
        ...[
          { desde: -7.6, hasta: -2.4, ejes: [1.8, 4] },
          { desde: -0.6, hasta: 7.2, ejes: [8.3, 9.8, 12.4, 13.9] },
        ].flatMap(({ desde, hasta, ejes }) =>
          pintada(
            { desde, hasta, base: 3.4, alto: 5.8, vuelo: 0.06, color: 0xb9ae9d },
            [3.7, 6.6].map((base) => ventanas(porLaCalle5A(ejes), base, 1.9, 0.8, VIDRIO)),
          ),
        ),
        puertas(porLaCalle5A([9.2]), 1.2, OSCURA),
        ventanas(porLaCalle5A([13.4]), 0.3, 2.5, 2.8, VIDRIO),
      ],
    },
  ),
);

const edificioCrema: Receta = deTechoPlano(
  casona(
    ALTO_DE_TRES,
    { muro: CREMA, techo: 0xa59c88, hierro: HIERRO },
    {
      oriente: [
        ...[3.7, 6.6].flatMap((base) => [
          ventanas(desdeLaIzquierda(10.9, [2.6, 6]), base, 1.8, 2.2, VIDRIO),
          barandas(desdeLaIzquierda(10.9, [6]), 2.6, base - 0.3, 1, 0.3),
        ]),
        ventanas(desdeLaIzquierda(10.9, [9.2]), 3.7, 1.6, 1.2, VIDRIO),
        persianas(desdeLaIzquierda(10.9, [3.4, 7.6]), 3, 0x77797a),
        relieve([0], 10.9, 3.2, 0.2, 0.25, BLANCO),
      ],
    },
  ),
);

/** Ladrillo a la vista con el frente de arriba blanco. */
const casaDeLadrillo: Receta = casona(
  DOS_PISOS,
  { muro: 0x9a6a52, techo: 0x7a5a49, hierro: HIERRO },
  {
    oriente: [
      ...pintada({ desde: -0.15, hasta: 5.45, alto: DOS_PISOS - 0.5, color: BLANCO }, [
        ventanas(desdeLaIzquierda(10.9, [8]), 4.2, 1.6, 1.4, OSCURA),
        persianas(desdeLaIzquierda(10.9, [8]), 3, 0x3a3633),
      ]),
      ventanas(desdeLaIzquierda(10.9, [2.8]), 4.2, 1.4, 1.4, OSCURA),
      persianas(desdeLaIzquierda(10.9, [2.8]), 3, 0x3a3633),
      canal(10.9, DOS_PISOS),
    ],
  },
);

const localesBajos: Receta = casona(
  4.8,
  { muro: BEIGE, techo: 0x7a5a49, hierro: HIERRO },
  {
    oriente: [
      relieve([0], 10.9, 3, 1.2, 0.08, BLANCO),
      persianas(desdeLaIzquierda(10.9, [2, 5.4, 8.9]), 2.6, 0x55524f),
      canal(10.9, 4.8),
    ],
  },
);

const EN_LOS_BALCONES = parejos(20.7, 4);
/** Casas de dos pisos con balcón, vistas de lejos: el reparto es estimado. */
const casasDeBalcon: Receta = casona(
  DOS_PISOS,
  { muro: 0xe8e2d4, techo: TEJA, hierro: HIERRO },
  {
    oriente: [
      ...balcones(EN_LOS_BALCONES, { piso: 3.7, ancho: 2, barrotes: 7 }),
      persianas(EN_LOS_BALCONES, 3, 0x6f6c68),
      canal(20.7, DOS_PISOS),
      desagues([0], DOS_PISOS),
    ],
  },
);

const EN_LA_CALLE_5 = desdeLaIzquierda(13, [1.8, 5, 8.2, 11.4]);
const EN_LA_PUNTA = desdeLaIzquierda(9.4, [2.1, 5, 7.7]);
/** La esquina de pilastras: vidrieras abajo y arriba, entre fajas de ladrillo. */
const esquinaDePilastras: Receta = (() => {
  const base = casona(DOS_PISOS, { muro: BEIGE, techo: TEJA, hierro: HIERRO }, {});
  const entrePilastras = (
    ejes: readonly number[],
    pilastras: readonly number[],
    ancho: number,
  ): readonly Detalle[] => [
    ventanas(ejes, 1, 2, ancho, VIDRIO),
    ventanas(ejes, 4.5, 1.6, ancho, VIDRIO),
    relieve(pilastras, 0.45, 0, DOS_PISOS - 0.5, 0.18, 0xb48f5f),
    { tipo: 'relieve', base: 3.3, alto: 0.9, vuelo: 0.22, color: BLANCO },
    zocalo(LADRILLO, 0.9),
  ];
  return {
    ...base,
    fachada: {
      ...base.fachada,
      frentes: [
        {
          mira: 'sur',
          muro: 1,
          pisos: [],
          detalles: [
            ...entrePilastras(EN_LA_CALLE_5, desdeLaIzquierda(13, [0.3, 3.4, 6.6, 9.8, 12.7]), 2.5),
            canal(13, DOS_PISOS),
          ],
        },
        {
          mira: 'sur',
          muro: 0,
          pisos: [],
          detalles: [
            ...entrePilastras(EN_LA_PUNTA.slice(0, 2), desdeLaIzquierda(9.4, [0.4, 3.6, 6.4]), 1.4),
            ventanas(EN_LA_PUNTA.slice(2), 4.5, 1.6, 1.6, VIDRIO),
            puertas(EN_LA_PUNTA.slice(2), 1.2, MADERA),
            faroles(desdeLaIzquierda(9.4, [9.1]), 2.4, 0.7),
            canal(9.4, DOS_PISOS),
          ],
        },
      ],
    },
  };
})();

export const carrera11Calle5: Readonly<Record<string, Receta>> = {
  'edificio-754717539': localesDelArco,
  'edificio-754717538': casaEscalonada,
  'edificio-754717536': casaAmarilla,
  'edificio-754717518': casaDeColumnas,
  'conjunto-10400734': esquinaDeLaCalle5,
  'edificio-545124355': edificioDePiedra,
  'edificio-1001267752': edificioCrema,
  'edificio-1001267753': casaDeLadrillo,
  'edificio-1001267754': localesBajos,
  'edificio-1001267750': casasDeBalcon,
  'edificio-754705547': esquinaDePilastras,
};
