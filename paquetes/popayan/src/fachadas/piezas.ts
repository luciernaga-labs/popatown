import { type Coordenada, crearProyeccion, type Detalle } from '@popatown/core';
import { ORIGEN } from '../origen.ts';
import { barandas, rejas, ventanas } from './casona.ts';
import { HIERRO } from './colores.ts';

// Piezas y medidas que comparten cuadras de varias calles. Las de una casona del parque están en `casona.ts`.

export const PIEDRA_CAFE = 0x8a7864;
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

/** La franja pintada o de piedra al pie del muro. */
export const zocalo = (color: number, alto = 0.9): Detalle => ({
  tipo: 'relieve',
  base: 0,
  alto,
  vuelo: 0.05,
  color,
});

/** El canal que bordea el alero. Casi siempre es oscuro. */
export const canal = (largo: number, altura: number, color = HIERRO): Detalle => ({
  tipo: 'adorno',
  en: [0],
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

interface VanoConMarco {
  readonly ancho: number;
  readonly base: number;
  readonly alto: number;
  /** Ancho del marco. */
  readonly marco: number;
  readonly piedra: number;
  readonly hoja?: number;
}

/** Puerta o ventana con marco de color. */
export const conMarco = (
  en: readonly number[],
  { ancho, base, alto, marco, piedra, hoja }: VanoConMarco,
): Detalle => ({
  tipo: 'vano',
  en,
  ancho,
  base,
  alto,
  fondo: 0.3,
  marco: { ancho: marco, color: piedra },
  ...(hoja !== undefined && { color: hoja }),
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

interface PortadaDeArco {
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
      base: 0,
      alto,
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
export const pinaculos = (en: readonly number[], base: number, piedra = PIEDRA_CAFE): Detalle => ({
  tipo: 'adorno',
  en,
  base,
  separacion: 0.16,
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
