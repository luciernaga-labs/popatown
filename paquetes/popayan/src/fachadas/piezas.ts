import { type Coordenada, crearProyeccion, type Detalle, type Pieza } from '@popatown/core';
import { ORIGEN } from '../origen.ts';
import { barandas, rejas, ventanas } from './casona.ts';
import { HIERRO } from './colores.ts';

// Piezas y medidas que comparten cuadras de varias calles. Las de una casona del parque están en `casona.ts`.

export const PIEDRA_CAFE = 0x8a7864;
export const LADRILLO = 0x7a4f40;
/** Hojas de madera oscura. */
export const MADERA = 0x46291d;

const { aMetros, aCoordenada } = crearProyeccion(ORIGEN);

/**
 * Pasa puntos medidos sobre un frente a coordenadas: metros desde la punta occidental de la calle hacia el
 * oriente, y metros hacia el sur. Sirve para partir un contorno que junta varias casas.
 */
export function sobreLaCalle(occidente: Coordenada, oriente: Coordenada) {
  const [a, b] = [aMetros(occidente), aMetros(oriente)];
  const largo = Math.hypot(b.x - a.x, b.z - a.z);
  const u = { x: (b.x - a.x) / largo, z: (b.z - a.z) / largo };
  return (alOriente: number, alSur: number): Coordenada =>
    aCoordenada({
      x: a.x + u.x * alOriente - u.z * alSur,
      z: a.z + u.z * alOriente + u.x * alSur,
    });
}

/**
 * Agranda un cuerpo 6 mm por cada lado. Si su muro queda justo sobre el del contorno, el redondeo de las
 * coordenadas deja por delante un hilo del edificio de atrás, con su propio alero.
 */
export function asomar(contorno: readonly Coordenada[], cuanto = 0.006): Coordenada[] {
  const puntos = contorno.map(aMetros);
  const lados = puntos.map((a, i) => {
    const b = puntos[(i + 1) % puntos.length] ?? a;
    const largo = Math.hypot(b.x - a.x, b.z - a.z);
    return { x: (b.x - a.x) / largo, z: (b.z - a.z) / largo };
  });
  const area = puntos.reduce((suma, a, i) => {
    const b = puntos[(i + 1) % puntos.length] ?? a;
    return suma + a.x * b.z - b.x * a.z;
  }, 0);
  const lejos = cuanto * Math.sign(area);
  return puntos.map(({ x, z }, i) => {
    const antes = lados.at(i - 1) ?? { x: 1, z: 0 };
    const luego = lados[i] ?? antes;
    const abre = 1 + antes.x * luego.x + antes.z * luego.z;
    return aCoordenada({
      x: x + ((antes.z + luego.z) * lejos) / abre,
      z: z - ((antes.x + luego.x) * lejos) / abre,
    });
  });
}

export const relieve = (
  en: readonly number[],
  ancho: number,
  base: number,
  alto: number,
  vuelo: number,
  color?: number,
): Detalle => ({
  tipo: 'relieve',
  en,
  ancho,
  base,
  alto,
  vuelo,
  ...(color !== undefined && { color }),
});

/** Un rectángulo a ras, de un solo color. */
export const cuadro = (
  x: number,
  y: number,
  ancho: number,
  alto: number,
  color: number,
): Pieza => ({
  forma: 'lamina',
  filas: [y, y + alto].map((altura) => [
    [x - ancho / 2, altura, 0],
    [x + ancho / 2, altura, 0],
  ]),
  color,
});

/** Los de la arenisca vieja: seguidos, dejan ver dónde acaba cada piedra. */
export const TONOS_DE_ARENISCA = [0x8f7a5c, 0x7c6c58, 0xa08a66, 0x6f6455] as const;

/**
 * Piedras de una esquina que asoman bajo el revoque, en hiladas de abajo hacia arriba: ancho y alto de cada
 * una. La junta es el relieve de atrás, que se ve entre las piedras.
 */
export const piedrasDeEsquina = (
  orilla: number,
  hacia: 1 | -1,
  hiladas: readonly (readonly [ancho: number, alto: number])[],
): readonly Detalle[] => {
  const junta = 0.012;
  let base = 0;
  return hiladas.flatMap(([ancho, alto], i): Detalle[] => {
    const cuantas = Math.max(1, Math.round(ancho / 0.55));
    // Una hilada empieza con piedra corta y la otra con larga, para que las juntas no queden en fila.
    const primera = cuantas === 1 ? ancho : (ancho / cuantas) * (i % 2 === 0 ? 1.2 : 0.8);
    const resto = (ancho - primera) / Math.max(1, cuantas - 1);
    let desde = 0;
    const piezas = Array.from({ length: cuantas }, (_, j): Pieza => {
      const largo = j === 0 ? primera : resto;
      const x = hacia * (desde + largo / 2 - ancho / 2);
      desde += largo;
      const tono = TONOS_DE_ARENISCA[(i * 3 + j) % TONOS_DE_ARENISCA.length] ?? PIEDRA_CAFE;
      return cuadro(x, junta, largo - junta * 2, alto - junta * 2, tono);
    });
    const en = [orilla + (hacia * ancho) / 2];
    const hilada: Detalle[] = [
      relieve(en, ancho, base, alto, 0.03, 0x574d43),
      { tipo: 'adorno', en, base, separacion: 0.04, piezas },
    ];
    base += alto;
    return hilada;
  });
};
export type Trazo = readonly (readonly [lado: number, alto: number])[];

export const tabla = (ancho: number, alto: number, x = 0, y = 0): Trazo => [
  [x - ancho / 2, y],
  [x - ancho / 2, y + alto],
  [x + ancho / 2, y + alto],
  [x + ancho / 2, y],
];

/** Solo la cara de una forma, a esa distancia del muro: sin cantos ni espalda cuesta muy pocos triángulos. */
export const plano = (
  en: readonly number[],
  base: number,
  vuelo: number,
  puntos: Trazo,
  color: number,
): Detalle => ({ tipo: 'silueta', en, base, puntos, vuelo, soloCara: true, color });

export const circulo = (radio: number, lados = 8): Trazo =>
  Array.from({ length: lados }, (_, i) => {
    const angulo = (i / lados) * Math.PI * 2;
    return [Math.cos(angulo) * radio, Math.sin(angulo) * radio] as const;
  });

export const arcoDe = (radio: number, partes: number, alto = radio): Trazo =>
  Array.from({ length: partes + 1 }, (_, i) => {
    const giro = Math.PI * (1 - i / partes);
    return [radio * Math.cos(giro), alto * Math.sin(giro)] as const;
  });
/** Franja en medio punto, del radio de afuera al de adentro. */
export const rosca = (afuera: number, adentro: number, partes: number): Trazo => [
  ...arcoDe(afuera, partes),
  ...arcoDe(adentro, partes).toReversed(),
];
/** Barra delgada entre dos puntos. */
export const barra = ([x0, y0]: Trazo[number], [x1, y1]: Trazo[number], grueso: number): Trazo => {
  const largo = Math.hypot(x1 - x0, y1 - y0);
  const [nx, ny] = [(-(y1 - y0) / largo) * (grueso / 2), ((x1 - x0) / largo) * (grueso / 2)];
  return [
    [x0 + nx, y0 + ny],
    [x1 + nx, y1 + ny],
    [x1 - nx, y1 - ny],
    [x0 - nx, y0 - ny],
  ];
};

/** La franja pintada o de piedra al pie del muro. */
export const zocalo = (color: number, alto = 0.9): Detalle => ({
  tipo: 'relieve',
  base: 0,
  alto,
  vuelo: 0.05,
  color,
});

interface Pintada {
  /** Metros desde el centro del frente. */
  readonly desde: number;
  readonly hasta: number;
  readonly base?: number;
  /** Hasta dónde sube, contado desde `base`. */
  readonly alto: number;
  readonly vuelo?: number;
  readonly color: number;
}

/**
 * Un pedazo de muro de otro color, con sus detalles encima. Un relieve con puestos tapa las puertas y ventanas que
 * tenga detrás: aquí la pintura va por pedazos alrededor de cada vano.
 */
export function pintada(
  { desde, hasta, base = 0, alto, vuelo = 0.02, color }: Pintada,
  detalles: readonly Detalle[],
): readonly Detalle[] {
  const huecos = detalles.flatMap((detalle) =>
    detalle.tipo === 'vano'
      ? detalle.en.map((en) => ({
          lados: [en - detalle.ancho / 2, en + detalle.ancho / 2] as const,
          alturas: [detalle.base, detalle.base + detalle.alto] as const,
        }))
      : [],
  );
  const cortes = [desde, ...huecos.flatMap(({ lados }) => lados), hasta]
    .filter((x) => x >= desde && x <= hasta)
    .toSorted((a, b) => a - b);
  const pedazos = cortes.slice(1).flatMap((x1, i): Detalle[] => {
    const x0 = cortes[i] ?? x1;
    if (x1 - x0 < 0.01) return [];
    const medio = (x0 + x1) / 2;
    const encima = huecos
      .filter(({ lados }) => lados[0] < medio && medio < lados[1])
      .toSorted((a, b) => a.alturas[0] - b.alturas[0]);
    let y = base;
    const libres: [number, number][] = [];
    for (const { alturas } of encima) {
      libres.push([y, Math.min(alturas[0], base + alto)]);
      y = Math.max(y, alturas[1]);
    }
    libres.push([y, base + alto]);
    return libres
      .filter(([y0, y1]) => y1 - y0 > 0.01)
      .map(([y0, y1]) => relieve([medio], x1 - x0, y0, y1 - y0, vuelo, color));
  });
  return [...pedazos, ...detalles];
}

/** El canal que bordea el alero. Casi siempre es oscuro. */
export const canal = (largo: number, altura: number, color = HIERRO, en = 0): Detalle => ({
  tipo: 'adorno',
  en: [en],
  // El borde de la teja baja 0,38 m respecto al muro y sale 0,9 m.
  base: altura - 0.46,
  piezas: [{ forma: 'caja', centro: [0, 0.07, 0.93], medidas: [largo, 0.14, 0.12], color }],
});

/** Ventana de reja salida, con una cornisa de madera encima. */
export const deRejaSalida = (en: readonly number[]): readonly Detalle[] => [
  ventanas(en, 1.15, 1.95, 1.2),
  rejas(en, 1.15, 1.95, 1.2),
  relieve(en, 1.55, 3.12, 0.12, 0.24, 0x2e2621),
];

interface DeBarriga {
  readonly ancho?: number;
  readonly base?: number;
  readonly alto?: number;
  /** El de la madera: cornisa, travesaños y marco. */
  readonly madera: number;
  /** El de los postigos que se ven entre los barrotes. */
  readonly postigos?: number;
}

/** Ventana de reja salida que se abomba abajo, con cornisa y dos travesaños de madera. */
export const deBarriga = (
  en: readonly number[],
  { ancho = 1.25, base = 0.95, alto = 2.3, madera, postigos = 0x33211b }: DeBarriga,
): readonly Detalle[] => {
  const travesano = (y: number, sale: number, grueso: number, sobra: number): Pieza => ({
    forma: 'caja',
    centro: [0, y, sale / 2],
    medidas: [ancho + sobra, grueso, sale],
    color: madera,
  });
  return [
    {
      tipo: 'vano',
      en,
      ancho,
      base,
      alto,
      fondo: 0.2,
      marco: { ancho: 0.08, color: madera },
      color: postigos,
    },
    {
      tipo: 'adorno',
      en,
      base,
      piezas: [
        travesano(alto + 0.07, 0.42, 0.14, 0.4),
        travesano(alto * 0.68, 0.3, 0.08, 0.16),
        travesano(alto * 0.34, 0.34, 0.08, 0.16),
        travesano(-0.05, 0.3, 0.1, 0.24),
        ...Array.from({ length: 5 }, (_, i): Pieza => {
          const lado = (i / 4 - 0.5) * (ancho - 0.04);
          return {
            forma: 'tubo',
            puntos: [
              [[lado, 0, 0.24], 0.016],
              [[lado, alto * 0.18, 0.38], 0.016],
              [[lado, alto, 0.28], 0.016],
            ],
            lados: 3,
            color: HIERRO,
          };
        }),
      ],
    },
  ];
};

interface VanoConMarco {
  readonly ancho: number;
  readonly base: number;
  readonly alto: number;
  /** Ancho del marco. */
  readonly marco: number;
  readonly piedra: number;
  readonly hoja?: number;
  readonly forma?: 'arco' | 'rebajado';
}

/** Puerta o ventana con marco de color. */
export const conMarco = (
  en: readonly number[],
  { ancho, base, alto, marco, piedra, hoja, forma }: VanoConMarco,
): Detalle => ({
  tipo: 'vano',
  en,
  ancho,
  base,
  alto,
  fondo: 0.3,
  marco: { ancho: marco, color: piedra },
  ...(hoja !== undefined && { color: hoja }),
  ...(forma !== undefined && { forma }),
});

/** Balcón de hierro con marco de piedra liso, sin las orejas blancas de los del parque. */
export const balconesConMarco = (
  en: readonly number[],
  {
    piso,
    ancho,
    barrotes,
    marco,
    piedra,
  }: {
    readonly piso: number;
    /** El de la baranda. */
    readonly ancho: number;
    readonly barrotes: number;
    readonly marco: number;
    readonly piedra: number;
  },
): readonly Detalle[] => [
  conMarco(en, { ancho: 1.05, base: piso, alto: 2.4, marco, piedra }),
  { ...barandas(en, ancho, piso, 1, 0.5), cantidad: barrotes },
];

/** Puerta-balcón con las jambas de ladrillo dejado a la vista, como en la esquina de la calle 4 con la carrera 8. */
export const balconesDeLadrillo = (en: readonly number[]): readonly Detalle[] => [
  conMarco(en, { ancho: 1.05, base: 4.4, alto: 2.4, marco: 0.32, piedra: LADRILLO }),
  { ...barandas(en, 1.9, 4.4, 1, 0.5), mensula: true, cantidad: 8 },
];

interface PortadaDeArco {
  /** Altura del umbral. El alto se sigue contando desde la calle. */
  readonly piso?: number;
  /** El del vano. */
  readonly ancho?: number;
  /** Hasta lo más alto del arco. */
  readonly alto?: number;
  /** Ancho de la piedra que rodea el arco. */
  readonly marco?: number;
  readonly pilastra?: number;
  readonly friso?: number;
  readonly piedra?: number;
  readonly hoja?: number;
}

/** Arco de medio punto entre dos pilastras, con friso y cornisa. */
export function portadaDeArco(
  en: number,
  {
    piso = 0,
    ancho = 1.8,
    alto = 3,
    marco = 0.28,
    pilastra = 0.5,
    friso = 0.35,
    piedra = PIEDRA_CAFE,
    hoja = MADERA,
  }: PortadaDeArco = {},
): readonly Detalle[] {
  const orilla = ancho / 2 + marco;
  const tope = alto + marco;
  const total = (orilla + pilastra) * 2;
  const radio = ancho / 2;
  return [
    {
      tipo: 'vano',
      en: [en],
      ancho,
      base: piso,
      alto: alto - piso,
      forma: 'arco',
      fondo: 0.4,
      color: hoja,
      marco: { ancho: marco, color: piedra },
    },
    // La piedra que queda entre el arco y las pilastras.
    ...([-1, 1] as const).map(
      (lado): Detalle => ({
        tipo: 'silueta',
        en: [en],
        base: alto - radio,
        puntos: [
          [lado * orilla * 0.98, 0],
          [lado * orilla, 0],
          [lado * orilla, radio + marco],
          [0, radio + marco],
          [lado * orilla * 0.7, orilla * 0.7],
        ],
        // Casi a ras del marco, que sale 10 cm: con más escalón, el sol dibuja una raya clara sobre el arco.
        vuelo: 0.098,
        fondo: 0,
        color: piedra,
      }),
    ),
    relieve(
      [en - orilla - pilastra / 2, en + orilla + pilastra / 2],
      pilastra,
      0,
      tope,
      0.2,
      piedra,
    ),
    relieve([en], total, tope, friso, 0.22, piedra),
    relieve([en], total + 0.35, tope + friso, 0.16, 0.4, piedra),
  ];
}

/** Pináculos de piedra sobre la cornisa de una portada. */
export const pinaculos = (
  en: readonly number[],
  base: number,
  piedra = PIEDRA_CAFE,
  separacion = 0.16,
): Detalle => ({
  tipo: 'adorno',
  en,
  base,
  separacion,
  piezas: [
    {
      forma: 'torno',
      pie: [0, 0, 0],
      perfil: [
        [0.16, 0],
        [0.09, 0.2],
        [0.17, 0.42],
        [0, 0.85],
      ],
      lados: 4,
      color: piedra,
    },
  ],
});
