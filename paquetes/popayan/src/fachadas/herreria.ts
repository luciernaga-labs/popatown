import type { Cuerpo, Detalle, Medida, Pieza } from '@popatown/core';
import { faroles } from './adornos.ts';
import { barandas, rejas, ventanas } from './casona.ts';
import { TEJA } from './colores.ts';
import {
  CONTORNO,
  cuadroDe,
  ENTRADA,
  enLaHerreria,
  GARAJE,
  GRUESO,
  HONDO,
  MUROS,
  NORTE,
  PISO,
  PORTICO,
  PRINCIPAL,
  SUR,
  TORRE,
} from './herreria-planta.ts';
import { conMarco, plano, relieve } from './piezas.ts';
import type { Receta } from './receta.ts';

// Hotel La Herrería Colonial, en la esquina suroccidental de la calle 2 con la carrera 5. Lo que tiene cada frente se vio
// en las fotos de su ficha de Booking.com, consultada el 31-12-2026; el reparto y las medidas son estimados. No van la H
// del aviso, que es su logo, ni las banderas. El nombre tampoco: ya no cabe en la imagen de los letreros. Lo que da al patio y a los vecinos no se ha visto.

const BLANCO = 0xf4f1e8;
const VERDE = 0x263a30;
const HIERRO_VERDE = 0x1c2723;
const MADERA = 0x4d3324;
const VIDRIO = 0x2c3335;
const VUELO = 0.55;
const SUBE = 0.5;

const caja = (centro: Medida, medidas: Medida, color: number): Pieza => ({
  forma: 'caja',
  centro,
  medidas,
  color,
});
const desdeElMuro = (piezas: readonly Pieza[], base = 0): Detalle => ({
  tipo: 'adorno',
  en: [0],
  base,
  piezas,
});

/** Techo de dos aguas con el hastial hacia la calle: el relleno del muro y las dos hojas de teja. */
function dosAguas(ancho: number, hondo: number, alto: number): Detalle {
  const mitad = ancho / 2;
  const cima = mitad * SUBE;
  // Se monta un poco sobre el muro: si quedara a ras, se vería una rendija.
  const relleno = [0.015, -hondo].map((z): Medida[] => [
    [-mitad, -0.04, z],
    [mitad, -0.04, z],
    [0, cima, z],
  ]);
  const hoja = (lado: 1 | -1): Pieza => ({
    forma: 'casco',
    cortes: [VUELO, -hondo - 0.2].map((z): Medida[] => {
      const orilla = lado * (mitad + VUELO);
      const abajo = -VUELO * SUBE;
      return [
        [orilla, abajo, z],
        [0, cima, z],
        [0, cima + 0.16, z],
        [orilla, abajo + 0.16, z],
      ];
    }),
    color: TEJA,
  });
  return desdeElMuro([{ forma: 'casco', cortes: relleno, color: BLANCO }, hoja(1), hoja(-1)], alto);
}

/** Techo de una sola agua. Los puntos son sobre el muro: de lado a lado y de atrás hacia la calle. */
const unaAgua = (
  [x0, x1]: readonly [number, number],
  [atras, altoAtras]: readonly [number, number],
  [adelante, altoAdelante]: readonly [number, number],
): Pieza => ({
  forma: 'casco',
  cortes: [x0, x1].map((x): Medida[] => [
    [x, altoAtras, atras],
    [x, altoAdelante, adelante],
    [x, altoAdelante + 0.16, adelante],
    [x, altoAtras + 0.16, atras],
  ]),
  color: TEJA,
});

/** Las puntas de las vigas, que asoman en fila. */
const canes = (largo: number, alto: number, cuantos: number, sale = 0.32): Detalle =>
  desdeElMuro(
    Array.from({ length: cuantos }, (_, i) =>
      caja([((i + 0.5) / cuantos - 0.5) * largo, 0, sale / 2], [0.12, 0.14, sale], MADERA),
    ),
    alto,
  );

/** Los palos que cruzan una ventana de madera. */
const cruceros = (ancho: number, alto: number, columnas: number, color = VERDE): Pieza[] => [
  ...Array.from({ length: columnas - 1 }, (_, i) =>
    caja([((i + 1) / columnas - 0.5) * ancho, alto / 2, 0], [0.07, alto, 0.05], color),
  ),
  caja([0, alto * 0.62, 0], [ancho, 0.06, 0.05], color),
];

// --- Carrera 5: el cuerpo del hastial ---

const LARGO = PRINCIPAL.hasta - PRINCIPAL.desde;
const DE_ARCO = { ancho: 0.95, base: 0.85, alto: 1.55, marco: 0.13 } as const;
const PUESTOS_DE_ARCO = [-1.45, 0, 1.45] as const;
const TOPE_DE_LA_PIEDRA = 2.85;
const VENTANAL = { ancho: 2.9, base: 3.75, alto: 1.75 } as const;

const huecoDe = (
  centro: number,
  { ancho, base, alto, marco }: { ancho: number; base: number; alto: number; marco: number },
) =>
  [
    centro - ancho / 2 - marco,
    centro + ancho / 2 + marco,
    base === 0 ? 0 : base - marco,
    base + alto + marco,
  ] as const;

const hastialDeLaCarrera: readonly Detalle[] = [
  dosAguas(LARGO, PRINCIPAL.hondo, PRINCIPAL.alto),
  // La ventanita alta, con su cruz de hierro.
  plano(
    [0],
    PRINCIPAL.alto + 0.1,
    0.02,
    [
      [-0.24, 0],
      [0.24, 0],
      [0.24, 0.6],
      [-0.24, 0.6],
    ],
    VIDRIO,
  ),
  desdeElMuro(
    [
      caja([0, 0.3, 0.04], [0.04, 0.6, 0.04], HIERRO_VERDE),
      caja([0, 0.36, 0.04], [0.48, 0.04, 0.04], HIERRO_VERDE),
    ],
    PRINCIPAL.alto + 0.1,
  ),
  {
    tipo: 'vano',
    en: [0],
    ...VENTANAL,
    forma: 'rebajado',
    fondo: 0.22,
    color: VIDRIO,
    marco: { ancho: 0.1, color: VERDE },
    dentro: [desdeElMuro(cruceros(VENTANAL.ancho, VENTANAL.alto, 4), VENTANAL.base)],
  },
  relieve([0], VENTANAL.ancho + 0.5, VENTANAL.base - 0.2, 0.12, 0.28, BLANCO),
  canes(LARGO - 0.3, 3.05, 9),
  conMarco(PUESTOS_DE_ARCO, { ...DE_ARCO, piedra: BLANCO, hoja: VIDRIO, forma: 'arco' }),
  rejas(PUESTOS_DE_ARCO, DE_ARCO.base, DE_ARCO.alto - 0.25, DE_ARCO.ancho),
  {
    tipo: 'columna',
    en: [-0.725, 0.725],
    ancho: 0.17,
    base: DE_ARCO.base - 0.1,
    alto: 1.35,
    separacion: 0.1,
  },
];

// --- La esquina: pórtico y balcón cubierto ---

const FRENTE_NORTE = PORTICO.ancho;
const ARCO_ANCHO = { en: 0.3, ancho: 4 } as const;
/** De la planta al muro oriental del pórtico, para lo que no cabe en un solo frente. */
const desdeElPortico = (alOccidente: number, alSur: number, alto: number): Medida => [
  PORTICO.hondo / 2 - alSur,
  alto,
  -alOccidente,
];
const poste = (alOccidente: number, alSur: number): Pieza => {
  const [x, y, z] = desdeElPortico(alOccidente, alSur, (PORTICO.alto + 5.3) / 2);
  return caja([x, y, z], [0.14, 5.3 - PORTICO.alto, 0.14], MADERA);
};
const puertaDelBalcon = (alOccidente: number, ancho: number): Pieza[] => {
  const [x, y, z] = desdeElPortico(alOccidente, PORTICO.hondo - 0.02, PORTICO.alto + 1.1);
  return [
    caja([x, y, z], [0.05, 2.3, ancho + 0.2], VERDE),
    caja([x + 0.01, y, z], [0.06, 2.1, ancho], VIDRIO),
  ];
};

/** La rejita que va encima del muro bajo: barrotes de platina y un pasamanos. */
const rejitaDelMuro: Pieza[] = MUROS.slice(0, 4).flatMap(({ eje, cota }) => {
  const pie = cota - PISO;
  const alto = 0.5;
  return eje.slice(1).flatMap(([u1, v1], i): Pieza[] => {
    const [u0, v0] = eje[i] ?? [u1, v1];
    const [du, dv] = [u1 - u0, v1 - v0];
    const largo = Math.hypot(du, dv);
    // Por la mitad del muro.
    const en = (avance: number, y: number): Medida =>
      desdeElPortico(
        u0 + (du * avance - dv * (GRUESO / 2)) / largo,
        v0 + (dv * avance + du * (GRUESO / 2)) / largo,
        y,
      );
    const cuantos = Math.max(1, Math.round(largo / 0.23));
    return [
      {
        forma: 'tubo',
        puntos: [
          [en(0, pie + alto), 0.025],
          [en(largo, pie + alto), 0.025],
        ],
        lados: 3,
        color: HIERRO_VERDE,
      },
      ...Array.from({ length: cuantos }, (_, j): Pieza => {
        const avance = ((j + 0.5) / cuantos) * largo;
        return {
          forma: 'lamina',
          filas: [pie, pie + alto].map((y) => [en(avance - 0.014, y), en(avance + 0.014, y)]),
          color: HIERRO_VERDE,
        };
      }),
    ];
  });
});

const porticoDeLaCarrera: readonly Detalle[] = [
  {
    tipo: 'vano',
    en: [0],
    ancho: ENTRADA.ancho,
    base: 0,
    alto: 2.3,
    forma: 'arco',
    fondo: 1.05,
    color: BLANCO,
    dentro: [
      conMarco([0], { ancho: 1.05, base: 0, alto: 2, marco: 0.1, piedra: MADERA, hoja: 0x37241b }),
    ],
  },
  canes(PORTICO.hondo - 0.2, PORTICO.alto - 0.08, 5, 0.26),
  { ...barandas([0], PORTICO.hondo - 0.1, PORTICO.alto, 0.95, 0), cantidad: 14 },
  desdeElMuro([
    ...[0.12, PORTICO.ancho / 2, PORTICO.ancho - 0.15].map((u) => poste(u, 0.12)),
    poste(0.12, PORTICO.hondo - 0.15),
    caja(desdeElPortico(PORTICO.ancho / 2, 0.12, 5.3), [0.16, 0.16, PORTICO.ancho + 0.5], MADERA),
    caja(desdeElPortico(0.12, PORTICO.hondo / 2, 5.45), [PORTICO.hondo, 0.16, 0.16], MADERA),
    ...puertaDelBalcon(1.9, 1.3),
    ...puertaDelBalcon(4.4, 1.3),
    ...rejitaDelMuro,
  ]),
  // El techo del balcón cae hacia la calle 2, pegado al del hastial.
  desdeElMuro([
    {
      forma: 'casco',
      cortes: [-0.5, PORTICO.ancho].map((u): Medida[] => [
        desdeElPortico(u, PORTICO.hondo, 6.05),
        desdeElPortico(u, -0.55, 5.28),
        desdeElPortico(u, -0.55, 5.42),
        desdeElPortico(u, PORTICO.hondo, 6.2),
      ]),
      color: TEJA,
    },
  ]),
];
const porticoDeLaCalle: readonly Detalle[] = [
  {
    tipo: 'vano',
    en: [ARCO_ANCHO.en],
    ancho: ARCO_ANCHO.ancho,
    base: 0,
    alto: 2.55,
    forma: 'rebajado',
    fondo: 1.9,
    color: BLANCO,
    dentro: [
      conMarco([-1], {
        ancho: 1.1,
        base: 0,
        alto: 2.1,
        marco: 0.1,
        piedra: MADERA,
        hoja: 0x37241b,
      }),
      // El nicho con su farol, sin la imagen que tiene.
      conMarco([0.9], {
        ancho: 0.6,
        base: 0.9,
        alto: 1,
        marco: 0.08,
        piedra: 0x8a7864,
        forma: 'arco',
      }),
      faroles([0.05], 1.75, 0.4),
    ],
  },
  canes(FRENTE_NORTE - 0.2, PORTICO.alto - 0.08, 9, 0.26),
  { ...barandas([0], FRENTE_NORTE - 0.1, PORTICO.alto, 0.95, 0), cantidad: 26 },
];

// --- Calle 2: la torre y el segundo hastial ---

const ANCHO_DE_LA_TORRE = TORRE.hasta - TORRE.desde;
const torre: readonly Detalle[] = [
  desdeElMuro([
    unaAgua(
      [-ANCHO_DE_LA_TORRE / 2 - 0.35, ANCHO_DE_LA_TORRE / 2 + 0.35],
      [-PORTICO.hondo - 0.35, TORRE.alto + 0.95],
      [0.55, TORRE.alto - 0.1],
    ),
    // El muro que queda entre la caja y el techo inclinado.
    {
      forma: 'casco',
      cortes: [-1, 1].map((lado): Medida[] => [
        [(lado * ANCHO_DE_LA_TORRE) / 2, TORRE.alto, -PORTICO.hondo],
        [(lado * ANCHO_DE_LA_TORRE) / 2, TORRE.alto, -0.4],
        [(lado * ANCHO_DE_LA_TORRE) / 2, TORRE.alto + 0.88, -PORTICO.hondo],
      ]),
      color: BLANCO,
    },
  ]),
  canes(ANCHO_DE_LA_TORRE - 0.2, TORRE.alto - 0.22, 6, 0.45),
  conMarco([-0.85, 0, 0.85], {
    ancho: 0.4,
    base: 4.5,
    alto: 2,
    marco: 0.06,
    piedra: VERDE,
    hoja: VIDRIO,
  }),
  ventanas([0], 1.35, 0.85, 1.9, VIDRIO),
  { ...barandas([0], 1.9, 1.35, 0.85, 0), cantidad: 10 },
];

const LARGO_NORTE = NORTE.hasta - NORTE.desde;
const PUERTA = { ancho: 1.1, base: 0, alto: 2.25, marco: 0.12 } as const;
const ENREJADA = { ancho: 1.7, base: 0.95, alto: 1.35, marco: 0.12 } as const;
const [EN_LA_PUERTA, EN_LA_ENREJADA] = [-1.2, 1.1] as const;
const hastialDeLaCalle: readonly Detalle[] = [
  dosAguas(LARGO_NORTE, NORTE.hondo, NORTE.alto),
  conMarco([0], { ancho: 1.7, base: 3.95, alto: 1.4, marco: 0.09, piedra: VERDE, hoja: VIDRIO }),
  desdeElMuro(cruceros(1.7, 1.4, 3), 3.95),
  relieve([0], 2.2, 3.72, 0.1, 0.22, BLANCO),
  canes(LARGO_NORTE - 0.3, 3.05, 9),
  conMarco([EN_LA_PUERTA], { ...PUERTA, piedra: MADERA, hoja: 0x2b1c16 }),
  conMarco([EN_LA_ENREJADA], { ...ENREJADA, piedra: BLANCO, hoja: VIDRIO }),
  {
    ...barandas([EN_LA_ENREJADA], ENREJADA.ancho, ENREJADA.base, ENREJADA.alto, 0),
    cantidad: 9,
  },
  faroles([0], 1.9, 0.5),
];

/** El primer piso de los dos hastiales, forrado en canto de río. La piedra la pone el suelo, que sí lleva dibujo. */
export const PIEDRA_BAJA = {
  oriente: {
    hasta: PRINCIPAL.hasta,
    largo: LARGO,
    tope: TOPE_DE_LA_PIEDRA,
    huecos: PUESTOS_DE_ARCO.map((x) => huecoDe(LARGO / 2 + x, DE_ARCO)),
  },
  norte: {
    largo: LARGO_NORTE,
    tope: TOPE_DE_LA_PIEDRA,
    huecos: [
      huecoDe(LARGO_NORTE / 2 + EN_LA_PUERTA, PUERTA),
      huecoDe(LARGO_NORTE / 2 + EN_LA_ENREJADA, ENREJADA),
    ],
  },
} as const;

// --- El torreón redondo y el hastial del sur ---

const RADIO_DEL_TORREON = 1.4;
/** Una ventanita de arco pegada al muro curvo. */
const ventanita = (giro: number, base: number, alto: number, x: number): Pieza[] => {
  const cara = (ancho: number, sobra: number, sale: number, color: number): Pieza => {
    const fila = (y: number, parte: number): Medida[] =>
      [-1, 1].map((lado) => {
        const [a, r] = [(lado * ancho * parte) / 2, RADIO_DEL_TORREON + sale];
        return [
          x + Math.sin(giro) * r + Math.cos(giro) * a,
          y,
          Math.cos(giro) * r - Math.sin(giro) * a,
        ];
      });
    return {
      forma: 'lamina',
      filas: [
        fila(base - sobra, 1),
        fila(base + alto * 0.68, 1),
        fila(base + alto * 0.9 + sobra, 0.7),
        fila(base + alto + sobra, 0.2),
      ],
      color,
    };
  };
  return [cara(0.66, 0.08, 0.0, BLANCO), cara(0.46, 0, 0.02, VIDRIO)];
};
/** Va en el muro que queda entre los dos hastiales, que es muy corto para llevar detalles: se cuelga del de al lado. */
const EN_EL_TORREON = (SUR.desde + HONDO) / 2 - 9.1;
const torreon: readonly Detalle[] = [
  desdeElMuro([
    {
      forma: 'torno',
      pie: [EN_EL_TORREON, -0.4, 0],
      perfil: [
        [RADIO_DEL_TORREON, 0],
        [RADIO_DEL_TORREON, 5.7],
      ],
      lados: 14,
      color: BLANCO,
    },
    {
      forma: 'torno',
      pie: [EN_EL_TORREON, 5.15, 0],
      perfil: [
        [RADIO_DEL_TORREON - 0.1, 0.02],
        [RADIO_DEL_TORREON + 0.42, -0.02],
        [RADIO_DEL_TORREON + 0.42, 0.1],
        [0, 1.15],
      ],
      lados: 14,
      color: TEJA,
    },
    ...[-0.75, 0, 0.75].flatMap((giro) => [
      ...ventanita(giro, 1.1, 1.1, EN_EL_TORREON),
      ...ventanita(giro, 3.7, 0.95, EN_EL_TORREON),
    ]),
  ]),
];

const LARGO_SUR = HONDO - SUR.desde;
const hastialDelSur: readonly Detalle[] = [
  dosAguas(LARGO_SUR, SUR.hondo, SUR.alto),
  conMarco([0.1], { ancho: 1.2, base: 3.2, alto: 1.3, marco: 0.09, piedra: VERDE, hoja: VIDRIO }),
  conMarco([0.1], { ancho: 1.2, base: 0.95, alto: 1.35, marco: 0.09, piedra: VERDE, hoja: VIDRIO }),
  rejas([0.1], 0.95, 1.35, 1.2),
];

const garaje: readonly Detalle[] = [
  {
    tipo: 'vano',
    en: [0],
    ancho: 2.7,
    // La entrada de los carros llega un poco más alta que el piso de la casa.
    base: 0.2,
    alto: 2.3,
    forma: 'rebajado',
    fondo: 0.45,
    color: MADERA,
    marco: { ancho: 0.14, color: BLANCO },
  },
];

const ASOMA = 0.006;
const cuerpo = (
  [u0, u1]: readonly [number, number],
  [v0, v1]: readonly [number, number],
  altura: number,
  frentes: Cuerpo['frentes'],
  techo: Cuerpo['techo'] = 'plano',
): Cuerpo => ({
  // Sin asomar, el redondeo deja un hilo del cuerpo de atrás por delante. Solo hacia la calle: por dentro se montarían.
  contorno: enLaHerreria(cuadroDe([u0 || -ASOMA, u1], [v0 || -ASOMA, v1])),
  altura,
  techo,
  colores,
  frentes,
});
const colores = {
  muro: BLANCO,
  techo: TEJA,
  carpinteria: MADERA,
  hierro: HIERRO_VERDE,
  piedra: BLANCO,
} as const;

export const herreria: Readonly<Record<string, Receta>> = {
  'edificio-712154870': {
    contorno: enLaHerreria(CONTORNO),
    altura: 5.4,
    fachada: {
      techo: 'teja',
      colores,
      ciegos: ['sur', 'occidente'],
      frentes: [
        {
          mira: 'norte',
          pisos: [],
          // Este pedazo no se distingue bien en las fotos.
          detalles: [
            conMarco([0], {
              ancho: 1.2,
              base: 3.5,
              alto: 1.2,
              marco: 0.09,
              piedra: VERDE,
              hoja: VIDRIO,
            }),
            conMarco([0], {
              ancho: 1.2,
              base: 1.1,
              alto: 1.2,
              marco: 0.09,
              piedra: VERDE,
              hoja: VIDRIO,
            }),
            rejas([0], 1.1, 1.2, 1.2),
          ],
        },
      ],
      cuerpos: [
        cuerpo([0, PORTICO.ancho], [0, PORTICO.hondo], PORTICO.alto, [
          { mira: 'oriente', pisos: [], detalles: porticoDeLaCarrera },
          { mira: 'norte', pisos: [], detalles: porticoDeLaCalle },
        ]),
        cuerpo([0, PRINCIPAL.hondo], [PRINCIPAL.desde, PRINCIPAL.hasta], PRINCIPAL.alto, [
          { mira: 'oriente', pisos: [], detalles: hastialDeLaCarrera },
        ]),
        cuerpo([TORRE.desde, TORRE.hasta], [0, PORTICO.hondo], TORRE.alto, [
          { mira: 'norte', pisos: [], detalles: torre },
        ]),
        cuerpo([NORTE.desde, NORTE.hasta], [0, NORTE.hondo], NORTE.alto, [
          { mira: 'norte', pisos: [], detalles: hastialDeLaCalle },
        ]),
        cuerpo([0, SUR.hondo], [SUR.desde, HONDO], SUR.alto, [
          { mira: 'oriente', pisos: [], detalles: [...hastialDelSur, ...torreon] },
        ]),
        cuerpo(
          [GARAJE.desde, GARAJE.hasta],
          [HONDO, GARAJE.fin],
          GARAJE.alto,
          [{ mira: 'oriente', pisos: [], detalles: garaje }],
          'teja',
        ),
      ],
    },
  },
};
