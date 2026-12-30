import type { Coordenada, Detalle, Medida, Pieza } from '@popatown/core';
import { estatua, faroles } from './adornos.ts';
import type { Receta } from './receta.ts';

// Medidas de la ficha 05 y de dos fotos de Bernard Gagnon (19 y 20-01-2020), escaladas con el ancho de
// OpenStreetMap: 87 píxeles por metro en la de frente. Error esperado: 7 % en la fachada y 3 m en la cúpula.
// Lo que dice «estimado» no se pudo medir.

/** Molduras, marcos y recuadros. En 2005 y 2008 casi no se veían grises; en 2020, sí. */
const GRIS = 0x95959e;
/** Ladrillo a la vista y teja oscura. */
const NAVES = { muro: 0xb99a78, techo: 0x6b4a38 };

/**
 * El muro del frente es un solo plano. OpenStreetMap adelanta 3,6 m el centro, pero en las fotos lo
 * único que avanza son las columnas.
 */
const ORIENTE: Coordenada = [-76.6063845, 2.4413057];
const OCCIDENTE: Coordenada = [-76.6066128, 2.4413804];
/** Donde terminan los dos cuerpos blancos y empiezan las naves: 4 m atrás. Estimado. */
const CORTE_ORIENTE: Coordenada = [-76.6063962, 2.4412717];
const CORTE_OCCIDENTE: Coordenada = [-76.6066245, 2.4413464];
/** El ábside, de occidente a oriente. En OpenStreetMap mide 11,7 m de ancho y trae dos puntos más. */
const ABSIDE: readonly Coordenada[] = [
  [-76.6066939, 2.440928],
  [-76.6066899, 2.440895],
  [-76.6066669, 2.4408708],
  [-76.6066467, 2.4408648],
  [-76.6066258, 2.4408671],
  [-76.6066075, 2.4408774],
  [-76.6065945, 2.440894],
];
/** De occidente a oriente por detrás: costados, crucero y ábside. */
const ATRAS: readonly Coordenada[] = [
  [-76.6067601, 2.4409507],
  ...ABSIDE,
  [-76.6065328, 2.4408729],
  [-76.6064399, 2.4411441],
];
/**
 * La nave alta, del mismo ancho que el ábside: estimado. En la foto de frente no asoma a los lados
 * del segundo cuerpo, así que no puede ser más ancha que él.
 */
const NAVE_CENTRAL: readonly Coordenada[] = [
  [-76.6065599, 2.4413253],
  ...ABSIDE,
  [-76.6064599, 2.4412925],
];
/** Alero de las naves laterales. Estimado: más altas, de frente se les vería la teja. */
const ALTO_LATERALES = 10.5;
/** 13,9 m de ancho, centrado sobre la puerta. Medio metro detrás del muro y 3,4 m de fondo: estimado. */
const SEGUNDO_CUERPO: readonly Coordenada[] = [
  [-76.6065594, 2.4413582],
  [-76.6064407, 2.4413194],
  [-76.6064502, 2.4412903],
  [-76.6065689, 2.4413292],
];

/** Hasta la bola. Medido en la foto de Alejandro (29-12-2026) a partir del radio de la cúpula: ±1 m. */
const ALTO_LINTERNA = 39.7;

/** Las seis columnas exentas, de a tres por lado. Las dos del centro avanzan más. */
const CENTRALES = [-3.1, 3.1];
const LATERALES = [-9.7, -6.3, 6.3, 9.7];
/** Medias columnas a los lados de cada columna central. */
const MEDIAS = [-4, -2, 2, 4];
const PUERTAS = [-7.8, 7.8];
const ALTO_PUERTA = 4.7;
/** Pilastras del primer cuerpo en las esquinas, y las del segundo. */
const ESQUINAS = [-12.3, 12.3];
const PILASTRAS = [-6.15, -3, 3, 6.15];
/** Dados del antepecho, vistos en la foto de frente y en la de Alejandro (29-12-2026). */
const REMATES = [-11.9, -9.4, 9.4, 11.9];
const PLACA = 0xdad8d4;
/** Lo que se hunden las puertas y el vitral. Estimado: la foto es de frente. */
const FONDO_PUERTA = 0.5;
const PORTON = { hoja: 0x6b3826, talla: 0x552b1d };
const BLANCO = 0xf2f1f0;

/** La bola y la aguja de la linterna, sobre el centro de la cúpula. */
const PUNTA_DE_LA_CUPULA: Detalle = {
  tipo: 'torneado',
  en: [1.917],
  base: ALTO_LINTERNA - 0.1,
  separacion: -38.867,
  perfil: [
    [0, 0],
    [0.3, 0.3],
    [0.06, 0.6],
    [0.03, 2.6],
  ],
  color: 0x4b4c4e,
};

/** El cuello acampanado de la aguja, en medio del cono de la linterna. */
const CUELLO_DE_LA_AGUJA: Detalle = {
  tipo: 'torneado',
  en: [1.917],
  base: 37.25,
  separacion: -38.867,
  perfil: [
    [0.42, 0],
    [0.72, 0.35],
    [0.3, 0.5],
  ],
  color: BLANCO,
};

type Trazo = readonly (readonly [lado: number, alto: number])[];

/** Recuadros grises del segundo cuerpo y del frontón, los de la derecha. En orden: sube, cruza y baja. */
const JUNTO_AL_VITRAL: Trazo = [
  [1.35, 0],
  [1.32, 1.75],
  [1.1, 2.35],
  [0.72, 2.7],
  [2.15, 2.7],
  [2.15, 0],
];
const TRAPECIO: Trazo = [
  [0.72, 0],
  [0.72, 1.18],
  [2.05, 0.8],
  [2.05, 0],
];
const TRIANGULO: Trazo = [
  [3.8, 0],
  [3.8, 0.33],
  [4.95, 0],
];

const primerCuerpo: readonly Detalle[] = [
  PUNTA_DE_LA_CUPULA,
  CUELLO_DE_LA_AGUJA,
  // De pie sobre la cornisa de las columnas centrales, cada una con un brazo en alto hacia afuera.
  estatua(-3.1, 11.45, 1.6, -1),
  estatua(3.1, 11.45, 1.6, 1),
  reflectores([-4.7, -1.4, 1.4, 4.7], 11.45),
  faroles([-8, 0, 8], 6.55, 0.85),
  // Columnas, cada una con el recuadro de su pedestal.
  ...columna(CENTRALES, 0.92, 1.3),
  ...columna(LATERALES, 0.92, 0.55),
  ...columna(MEDIAS, 0.8, 0),
  // Pilastra detrás de cada columna de los lados y en las esquinas, estas con su basa.
  { tipo: 'relieve', en: LATERALES, ancho: 1.3, base: 0, alto: 9.2, vuelo: 0.12 },
  { tipo: 'relieve', en: ESQUINAS, ancho: 1.2, base: 0, alto: 10.3, vuelo: 0.15 },
  { tipo: 'relieve', en: ESQUINAS, ancho: 1.4, base: 0, alto: 1.35, vuelo: 0.25 },
  {
    tipo: 'relieve',
    en: [...ESQUINAS, ...LATERALES],
    ancho: 1.4,
    base: 8.55,
    alto: 0.28,
    vuelo: 0.24,
    color: GRIS,
  },
  // Línea gris a la altura de los cuellos y arquitrabe por encima de los capiteles.
  { tipo: 'relieve', base: 8.33, alto: 0.12, vuelo: 0.05, color: GRIS },
  { tipo: 'relieve', base: 9.2, alto: 0.32, vuelo: 0.14 },
  // Dados sobre las columnas, cada uno con su moldura.
  ...dado(CENTRALES, 1.15, 1.87),
  ...dado(LATERALES, 1.15, 1.12),
  ...dado(MEDIAS, 1, 0.5),
  // Cornisa que se quiebra encima de las columnas. Los dientes son de 7 cm: de lejos se leen como una línea.
  ...cornisa(undefined, undefined, 0.8),
  ...cornisa(CENTRALES, 3.4, 1.2),
  ...cornisa(CENTRALES, 1.6, 2.3),
  ...cornisa(LATERALES, 1.6, 1.55),
  // Dados del antepecho, con tapa en punta baja.
  { tipo: 'relieve', en: REMATES, ancho: 1.4, base: 11.45, alto: 0.7, vuelo: 0.12 },
  {
    tipo: 'adorno',
    en: REMATES,
    base: 12.15,
    separacion: -0.15,
    piezas: [
      {
        forma: 'caja',
        centro: [0, 0.13, 0],
        medidas: [1.5, 0.26, 0.6],
        tapa: [0.3, 0.1],
        color: BLANCO,
      },
    ],
  },
  // Puerta mayor: jambas blancas con imposta y solo el arco en gris.
  {
    tipo: 'vano',
    en: [0],
    ancho: 2.35,
    base: 0,
    alto: ALTO_PUERTA,
    forma: 'arco',
    marco: { ancho: 0.18, color: BLANCO },
    fondo: FONDO_PUERTA,
    color: PORTON.hoja,
    dentro: hojas(2.35, [1.15, 2.3, 3.45], [0.6, 1.75, 2.9]),
  },
  { tipo: 'relieve', en: [-1.45, 1.45], ancho: 0.55, base: 3.3, alto: 0.2, vuelo: 0.18 },
  banda([0], ALTO_PUERTA - 1.175, arco(1.52, 1.52, 8), arco(1.29, 1.29, 8), 0.13),
  {
    tipo: 'vano',
    en: PUERTAS,
    ancho: 1.5,
    base: 0,
    alto: 3,
    forma: 'rebajado',
    fondo: FONDO_PUERTA,
    color: PORTON.hoja,
    dentro: hojas(1.5, [0.95, 1.9], [0.5, 1.45]),
  },
  {
    tipo: 'relieve',
    en: PUERTAS,
    ancho: 2.1,
    base: 0,
    alto: 3.9,
    vuelo: 0.1,
    borde: 0.2,
    color: GRIS,
  },
  banda(PUERTAS, 2.83, arco(0.86, 0.45, 4), arco(0.84, 0.31, 4), 0.06),
  // Placas de mármol, sin su texto.
  { tipo: 'relieve', en: [-7.8], ancho: 0.5, base: 4.1, alto: 0.62, vuelo: 0.04, color: PLACA },
  { tipo: 'relieve', en: [7.8], ancho: 0.36, base: 4.15, alto: 0.42, vuelo: 0.04, color: PLACA },
  { tipo: 'relieve', en: [11], ancho: 0.7, base: 3.3, alto: 0.55, vuelo: 0.04, color: 0xb9b8bb },
];

/** Lo alto del frontón, del centro a la orilla derecha, desde 16,8 m. Se quiebra sobre las pilastras. */
const CAIDA: Trazo = [
  [0, 2.5],
  [0.65, 2.35],
  [0.72, 2.08],
  [2, 1.72],
  [2.1, 1.86],
  [3.5, 1.5],
  [3.6, 1.3],
  [6.95, 0.35],
];

const segundoCuerpo: readonly Detalle[] = [
  // El vitral.
  {
    tipo: 'vano',
    en: [0],
    ancho: 1.6,
    base: 11.95,
    alto: 2.6,
    forma: 'arco',
    marco: { ancho: 0.3 },
    fondo: 0.3,
    color: 0x2a2b30,
    dentro: [vitral(11.95)],
  },
  // Ménsula sobre el vitral.
  {
    tipo: 'silueta',
    en: [0],
    base: 15.05,
    puntos: [
      [-0.2, 0],
      [-0.3, 0.45],
      [-0.5, 0.6],
      [-0.5, 1.1],
      [0.5, 1.1],
      [0.5, 0.6],
      [0.3, 0.45],
      [0.2, 0],
    ],
    vuelo: 0.4,
    fondo: 0,
  },
  // Pilastras con otra más ancha detrás. La línea gris va de un lado al otro.
  { tipo: 'relieve', en: PILASTRAS, ancho: 1.3, base: 11.9, alto: 4.6, vuelo: 0.12 },
  { tipo: 'relieve', en: PILASTRAS, ancho: 0.8, base: 11.9, alto: 4.6, vuelo: 0.24 },
  { tipo: 'relieve', base: 15.1, alto: 0.08, vuelo: 0.06, color: GRIS },
  { tipo: 'relieve', en: PILASTRAS, ancho: 1.4, base: 15.55, alto: 0.12, vuelo: 0.34, color: GRIS },
  { tipo: 'relieve', en: PILASTRAS, ancho: 1.55, base: 15.67, alto: 0.25, vuelo: 0.42 },
  { tipo: 'relieve', base: 15.72, alto: 0.12, vuelo: 0.1 },
  { tipo: 'relieve', base: 16.45, alto: 0.35, vuelo: 0.42 },
  { tipo: 'relieve', en: [...PILASTRAS, 0], ancho: 1.5, base: 16.45, alto: 0.35, vuelo: 0.6 },
  { tipo: 'relieve', base: 16.36, alto: 0.09, vuelo: 0.25, color: GRIS },
  // Paneles de esquinas recortadas, y los dos que siguen la curva del vitral.
  filete([-4.6, 4.6], 12.2, recortado(1.5, 2.75, 0.24)),
  filete([0], 12.2, JUNTO_AL_VITRAL),
  filete([0], 12.2, espejo(JUNTO_AL_VITRAL)),
  // Frontón: la pared, plana hacia las orillas, y la cornisa inclinada por delante.
  {
    tipo: 'silueta',
    en: [0],
    base: 16.8,
    puntos: [
      [-6.95, 0],
      ...ambosLados([
        [0, 2.4],
        [0.7, 2],
        [3.5, 1.25],
        [4.6, 1],
        [6.95, 1],
      ]),
      [6.95, 0],
    ],
    vuelo: 0.08,
  },
  {
    tipo: 'silueta',
    en: [0],
    base: 16.8,
    puntos: [
      ...ambosLados(CAIDA),
      ...ambosLados(CAIDA)
        .toReversed()
        .map(([x, y]) => [x, y - 0.33] as const),
    ],
    vuelo: 0.55,
    fondo: 0,
  },
  { tipo: 'relieve', en: [-5.85, 5.85], ancho: 2.18, base: 17.65, alto: 0.18, vuelo: 0.3 },
  { tipo: 'relieve', en: [0], ancho: 1, base: 16.8, alto: 2.05, vuelo: 0.3 },
  { tipo: 'relieve', en: [-3, 3], ancho: 1.1, base: 16.8, alto: 1.25, vuelo: 0.3 },
  filete([0], 17.05, TRAPECIO, 0.11),
  filete([0], 17.05, espejo(TRAPECIO), 0.11),
  filete([0], 16.95, TRIANGULO, 0.11),
  filete([0], 16.95, espejo(TRIANGULO), 0.11),
  ...voluta(-7.3, 1),
  ...voluta(7.3, -1),
];

export const catedral: Receta = {
  contorno: [ORIENTE, OCCIDENTE, CORTE_OCCIDENTE, ...ATRAS, CORTE_ORIENTE],
  altura: 11.45,
  fachada: {
    techo: 'plano',
    antepecho: 0.6,
    colores: { muro: BLANCO, carpinteria: 0x24221f, piedra: GRIS },
    frentes: [{ mira: 'norte', pisos: [], detalles: primerCuerpo }],
    cuerpos: [
      // Naves laterales y crucero, de ladrillo sin revoque.
      {
        contorno: [CORTE_OCCIDENTE, ...ATRAS, CORTE_ORIENTE],
        altura: ALTO_LATERALES,
        techo: 'teja',
        colores: NAVES,
        frentes: [],
      },
      // Nave central y ábside. Alturas estimadas: alero a 14 m, cumbrera a 16 m.
      {
        contorno: NAVE_CENTRAL,
        desde: ALTO_LATERALES,
        altura: 14,
        techo: 'teja',
        colores: NAVES,
        frentes: [],
      },
      {
        contorno: SEGUNDO_CUERPO,
        desde: 11.45,
        altura: 16.8,
        techo: 'plano',
        colores: { muro: BLANCO, piedra: GRIS },
        frentes: [{ mira: 'norte', pisos: [], detalles: segundoCuerpo }],
      },
    ],
    cupula: {
      centro: [-76.6066238, 2.4410166],
      radio: 6.5,
      arranque: 24,
      tope: 31.8,
      tambor: { radio: 7.5, desde: 20, ventanas: 8 },
      // Contadas y medidas en la foto de Alejandro (29-12-2026), a partir del radio.
      costillas: { cantidad: 16, par: 0.76, color: 0x7f8085 },
      linterna: { radio: 1.4, lados: 8, hasta: ALTO_LINTERNA },
    },
  },
};

/** Columna toscana hasta el arranque de la cornisa, y el recuadro gris de su pedestal. */
function columna(en: readonly number[], ancho: number, separacion: number): Detalle[] {
  const pedestal = ancho * 1.5;
  return [
    { tipo: 'columna', en, ancho, base: 0, alto: 9.2, pedestal: 1.4, separacion },
    filete(en, 0.2, recortado(pedestal * 0.78, 1, 0.13), separacion + pedestal / 2 + 0.02),
  ];
}

/** El dado de una columna y la moldura que lo ciñe. */
function dado(en: readonly number[], ancho: number, vuelo: number): Detalle[] {
  return [
    { tipo: 'relieve', en, ancho, base: 9.2, alto: 1.1, vuelo },
    { tipo: 'relieve', en, ancho: ancho + 0.2, base: 9.5, alto: 0.14, vuelo: vuelo + 0.1 },
  ];
}

/** Tres escalones que salen hacia arriba, sobre un filete gris. */
function cornisa(
  en: readonly number[] | undefined,
  ancho: number | undefined,
  vuelo: number,
): Detalle[] {
  const escalon = (base: number, alto: number, entra: number, color?: number): Detalle => ({
    tipo: 'relieve',
    ...(en && ancho ? { en, ancho: ancho - entra * 2 } : {}),
    base,
    alto,
    vuelo: vuelo - entra,
    ...(color === undefined ? {} : { color }),
  });
  return [
    escalon(10.3, 0.12, 0.6, GRIS),
    escalon(10.42, 0.38, 0.3),
    escalon(10.8, 0.4, 0.1),
    escalon(11.2, 0.25, 0),
  ];
}

/** Cierra el costado del segundo cuerpo con un rollo abajo. `lado` dice hacia dónde queda lo alto. */
function voluta(en: number, lado: 1 | -1): Detalle[] {
  const puntos: Trazo = [
    [-0.25, 0],
    [-0.5, 0.18],
    [-0.58, 0.45],
    [-0.45, 0.78],
    [-0.15, 0.92],
    [-0.02, 1.2],
    [0.1, 1.75],
    [0.35, 2.3],
    [0.35, 0],
  ];
  return [
    {
      tipo: 'silueta',
      en: [en],
      base: 11.9,
      puntos: lado === 1 ? puntos : espejo(puntos),
      vuelo: 0.05,
    },
    // El ojo del rollo.
    {
      tipo: 'silueta',
      en: [en - 0.12 * lado],
      base: 12.36,
      puntos: rueda(0.2),
      vuelo: 0.12,
      fondo: 0,
      color: 0xcfcfd3,
    },
  ];
}

function espejo(puntos: Trazo): Trazo {
  return puntos.map(([x, y]) => [-x, y] as const).toReversed();
}

/** De la orilla izquierda a la derecha, a partir de la mitad derecha. */
function ambosLados(derecha: Trazo): Trazo {
  return [...espejo(derecha.slice(1)), ...derecha];
}

/** Un rectángulo sin esquinas, desde el centro de su base. */
function recortado(ancho: number, alto: number, corte: number): Trazo {
  const x = ancho / 2;
  return [
    [corte - x, 0],
    [-x, corte],
    [-x, alto - corte],
    [corte - x, alto],
    [x - corte, alto],
    [x, alto - corte],
    [x, corte],
    [x - corte, 0],
  ];
}

function arco(ancho: number, alto: number, lados: number): Trazo {
  return Array.from({ length: lados + 1 }, (_, i) => {
    const angulo = Math.PI * (1 - i / lados);
    return [Math.cos(angulo) * ancho, Math.sin(angulo) * alto] as const;
  });
}

function rueda(radio: number): Trazo {
  return Array.from({ length: 8 }, (_, i) => {
    const angulo = (-i / 8) * Math.PI * 2;
    return [Math.cos(angulo) * radio, Math.sin(angulo) * radio] as const;
  });
}

/** Lo que queda entre dos líneas con los mismos puntos, pintado de gris por delante del muro. */
function banda(
  en: readonly number[],
  base: number,
  afuera: Trazo,
  adentro: Trazo,
  separacion: number,
): Detalle {
  const fila = (puntos: Trazo) => puntos.map(([x, y]): Medida => [x, y, 0]);
  return {
    tipo: 'adorno',
    en,
    base,
    separacion,
    piezas: [{ forma: 'lamina', filas: [fila(adentro), fila(afuera)], color: GRIS }],
  };
}

/** El borde gris de un recuadro. Los puntos van en el sentido del reloj. */
function filete(en: readonly number[], base: number, puntos: Trazo, separacion = 0.03): Detalle {
  const GROSOR = 0.085;
  const adentro = puntos.map(([x, y], i) => {
    const [ax, ay] = puntos.at(i - 1) ?? [x, y];
    const [bx, by] = puntos[(i + 1) % puntos.length] ?? [x, y];
    const [antes, despues] = [Math.hypot(x - ax, y - ay), Math.hypot(bx - x, by - y)];
    // Hacia adentro de cada lado; juntas dan la esquina.
    const [nx, ny] = [(y - ay) / antes, (ax - x) / antes];
    const [mx, my] = [(by - y) / despues, (x - bx) / despues];
    const parte = GROSOR / (1 + nx * mx + ny * my);
    return [x + (nx + mx) * parte, y + (ny + my) * parte] as const;
  });
  const cerrar = (trazo: Trazo) => [...trazo, ...trazo.slice(0, 1)];
  return banda(en, base, cerrar(puntos), cerrar(adentro), separacion);
}

/** Las dos hojas de una puerta: peinazos y un rombo tallado en cada tablero. La talla es simplificada. */
function hojas(ancho: number, peinazos: readonly number[], rombos: readonly number[]): Detalle[] {
  const talla = { vuelo: 0.04, color: PORTON.talla };
  return [
    { tipo: 'relieve', en: [0], ancho: 0.07, base: 0.05, alto: peinazos.at(-1) ?? 0, ...talla },
    ...peinazos.map(
      (base): Detalle => ({ tipo: 'relieve', en: [0], ancho, base, alto: 0.1, ...talla }),
    ),
    ...rombos.map(
      (base): Detalle => ({
        tipo: 'silueta',
        en: [-ancho / 4, ancho / 4],
        base,
        puntos: [
          [0, -0.34],
          [-ancho * 0.15, 0],
          [0, 0.34],
          [ancho * 0.15, 0],
        ],
        fondo: 0,
        ...talla,
      }),
    ),
  ];
}

/** Vidrios apagados, como se ven de día desde afuera. El dibujo real no se distingue: es estimado. */
function vitral(base: number): Detalle {
  const vidrio = (x: number, y: number, ancho: number, alto: number, color: number): Pieza => ({
    forma: 'lamina',
    filas: [
      [
        [x, y, 0],
        [x + ancho, y, 0],
      ],
      [
        [x, y + alto, 0],
        [x + ancho, y + alto, 0],
      ],
    ],
    color,
  });
  return {
    tipo: 'adorno',
    en: [0],
    base,
    separacion: 0.02,
    piezas: [
      vidrio(-0.72, 0.08, 0.44, 0.5, 0x4a4552),
      vidrio(-0.24, 0.08, 0.46, 0.7, 0x5c4a4e),
      vidrio(0.26, 0.08, 0.46, 0.42, 0x44505a),
      vidrio(-0.72, 0.62, 0.44, 0.6, 0x566068),
      vidrio(-0.24, 0.82, 0.46, 0.75, 0x7a5c60),
      vidrio(0.26, 0.54, 0.46, 0.75, 0x54484f),
      vidrio(-0.66, 1.26, 0.38, 0.6, 0x4c4a58),
      vidrio(-0.24, 1.62, 0.46, 0.7, 0x86696a),
      vidrio(0.26, 1.33, 0.4, 0.55, 0x5a5f66),
    ],
  };
}

/** Reflectores negros sobre la cornisa, vueltos hacia el segundo cuerpo. */
function reflectores(en: readonly number[], base: number): Detalle {
  return {
    tipo: 'adorno',
    en,
    base,
    separacion: 0.7,
    piezas: [{ forma: 'caja', centro: [0, 0.16, 0], medidas: [0.26, 0.2, 0.16], color: 0x2b2b2d }],
  };
}
