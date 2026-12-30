import {
  type Coordenada,
  crearProyeccion,
  crearTerreno,
  engrosar,
  type Puente,
  type Punto,
  restar,
  rodea,
  type Sendero,
  type Suelo,
  type Via,
} from '@popatown/core';
import { ORIGEN } from '../origen.ts';
import { terreno } from '../terreno.ts';

// El Puente del Humilladero, el de la Custodia y la explanada que queda entre ellos y la biblioteca. Dónde queda
// cada cosa sale de OpenStreetMap; cómo es, de fotos de Wikimedia Commons (en CREDITOS.md). Las alturas, los anchos
// y cuántas gradas hay son estimados. Todo va en metros desde el parque: x al oriente, z al sur.

const proyeccion = crearProyeccion(ORIGEN);
const { terrenoEn } = crearTerreno(terreno, proyeccion);
export type Metros = readonly [x: number, z: number];
const punto = ([x, z]: Metros): Punto => ({ x, z });
export const coordenada = (en: Metros): Coordenada => proyeccion.aCoordenada(punto(en));

/** La punta de un puente queda a ras de lo que hay afuera. */
const aRas = (x: number, z: number) => [x, z, terrenoEn({ x, z })] as const;

/** El eje de un puente, con la altura de su piso en cada quiebre. */
export type Eje = readonly (readonly [x: number, z: number, altura: number])[];

/** Baja apenas mientras cruza el valle, y al final es una rampa hasta la carrera 6. */
export const HUMILLADERO: Eje = [
  [136.7, -214, 0],
  [136.7, -224.7, -0.2],
  [134.8, -275.9, -1.1],
  [135.7, -303.7, -1.7],
  [141.4, -322.7, -2.6],
  aRas(148.7, -347),
];
/** Metros entre las barandas y de afuera a afuera. */
export const ANCHO_DEL_HUMILLADERO = 4.7;
export const GRUESO_DEL_HUMILLADERO = 5.5;

export interface Arco {
  /** Entre las mitades de sus dos pilas, en metros del mapa. */
  readonly desde: number;
  readonly hasta: number;
  /** Metros de luz. */
  readonly luz: number;
}

const PRIMERA_PILA = -233;
const PILA_DEL_RIO = -294.6;
const IGUALES = 7;
/**
 * Doce, como los cuentan la Alcaldía y Colombia Reports. Por el primero, el más ancho, pasa la calle 2; por el
 * noveno, el río; por el undécimo, la calle 1. El ancho de cada uno es estimado.
 */
export const ARCOS: readonly Arco[] = [
  { desde: -223.4, hasta: PRIMERA_PILA, luz: 7.6 },
  ...Array.from({ length: IGUALES }, (_, i) => {
    const largo = (PILA_DEL_RIO - PRIMERA_PILA) / IGUALES;
    return { desde: PRIMERA_PILA + largo * i, hasta: PRIMERA_PILA + largo * (i + 1), luz: 6.5 };
  }),
  { desde: PILA_DEL_RIO, hasta: -304.3, luz: 7.4 },
  { desde: -304.3, hasta: -315.2, luz: 7.4 },
  { desde: -315.2, hasta: -325.8, luz: 9 },
  { desde: -325.8, hasta: -334.4, luz: 5.6 },
];

/** Corto y con lomo. De punta a punta sale del mapa; el resto es estimado. */
export const CUSTODIA: Eje = [
  aRas(155.57, -290),
  [155.54, -294, -6.5],
  [155.5, -298.5, -6.15],
  [155.46, -303.5, -6.5],
  aRas(155.42, -308.5),
];
export const ANCHO_DE_LA_CUSTODIA = 2.6;
export const GRUESO_DE_LA_CUSTODIA = 3.4;
export const ARCO_DE_LA_CUSTODIA: Arco = { desde: -291, hasta: -307, luz: 6.8 };

/** Metros a lo largo de un eje, y al revés. Los dos puentes van siempre hacia el norte. */
export function medirEje(eje: Eje) {
  const pedazos = eje.slice(1).flatMap((b, i) => {
    const a = eje[i];
    return a ? [{ a, b, largo: Math.hypot(b[0] - a[0], b[1] - a[1]) }] : [];
  });
  let suma = 0;
  const tramos = pedazos.map((pedazo) => {
    const inicio = suma;
    suma += pedazo.largo;
    const { a, b, largo } = pedazo;
    return { ...pedazo, inicio, u: { x: (b[0] - a[0]) / largo, z: (b[1] - a[1]) / largo } };
  });
  const tramoEn = (s: number) =>
    tramos.findLast(({ inicio }) => s >= inicio - 1e-9) ?? tramos[0] ?? fallar();
  return {
    largo: suma,
    quiebres: tramos.slice(1).map(({ inicio }) => inicio),
    /** El punto que está a esos metros del comienzo y corrido al oriente del eje, con la altura del piso. */
    en(s: number, alOriente = 0) {
      const { a, b, largo, inicio, u } = tramoEn(s);
      const antes = Math.abs(s - inicio) < 1e-6 ? tramos.find((uno) => uno.b === a) : undefined;
      // En un quiebre va por la mitad del ángulo: así los pedazos se juntan.
      const n = antes ? { x: u.x + antes.u.x, z: u.z + antes.u.z } : u;
      const lejos = alOriente / (n.x * u.x + n.z * u.z);
      const parte = (s - inicio) / largo;
      return {
        x: a[0] + (b[0] - a[0]) * parte - n.z * lejos,
        z: a[1] + (b[1] - a[1]) * parte + n.x * lejos,
        altura: a[2] + (b[2] - a[2]) * parte,
      };
    },
    /** Los metros del comienzo al sitio donde el eje pasa por esa `z`. */
    enZ(z: number) {
      const tramo = tramos.find(({ b }) => z >= b[1]) ?? tramos.at(-1) ?? fallar();
      return tramo.inicio + ((z - tramo.a[1]) / (tramo.b[1] - tramo.a[1])) * tramo.largo;
    },
  };
}

function fallar(): never {
  throw new Error('El eje no tiene tramos');
}

/** Metros del piso del puente a la clave del arco. */
export const CLAVE = 0.65;
/** Metros que quedan libres junto a una pila, para que nadie meta la cabeza en el arco. */
const LIBRE = 1.95;

/** Media luz, cuánto sube y a qué altura arranca un arco que pasa por debajo de un piso. */
export function formaDe(eje: Eje, { desde, hasta, luz }: Arco) {
  const { en, enZ } = medirEje(eje);
  const centro = (enZ(desde) + enZ(hasta)) / 2;
  const sitio = en(centro);
  const suelo = Math.min(terrenoEn(sitio), terrenoEn(en(centro - luz / 2)));
  const clave = Math.min(en(centro - luz / 2).altura, en(centro + luz / 2).altura) - CLAVE;
  // Medio punto si cabe. En los bajitos, el arco se aplana.
  const sube = Math.min(luz / 2, (clave - suelo) * 0.82);
  return { centro, medio: luz / 2, sube, arranque: clave - sube, suelo };
}

/** Lo macizo de un puente, visto desde arriba: del comienzo al primer arco, entre arcos, y del último al final. */
function apoyosDe(eje: Eje, arcos: readonly Arco[], grueso: number): Coordenada[][] {
  const { en, largo } = medirEje(eje);
  // En la entrada, medio metro: si no, el muro detendría a quien va a subir.
  const bordes = [0.5];
  for (const arco of arcos) {
    const { centro, medio, sube, arranque, suelo } = formaDe(eje, arco);
    const falta = Math.min(Math.max((suelo + LIBRE - arranque) / sube, 0), 1);
    const cabe = medio * Math.sqrt(1 - falta ** 2);
    bordes.push(centro - cabe, centro + cabe);
  }
  bordes.push(largo - 0.5);
  return Array.from({ length: bordes.length / 2 }, (_, i) => {
    const [a = 0, b = 0] = bordes.slice(i * 2, i * 2 + 2);
    return [en(a, -grueso / 2), en(a, grueso / 2), en(b, grueso / 2), en(b, -grueso / 2)].map(
      proyeccion.aCoordenada,
    );
  });
}

const CANTOS = 0x8b8579;
const aPuntas = (eje: Eje) => eje.map(([x, z, altura]) => ({ en: coordenada([x, z]), altura }));

export const puentes: readonly Puente[] = [
  {
    id: 'puente-del-humilladero',
    eje: aPuntas(HUMILLADERO),
    ancho: ANCHO_DEL_HUMILLADERO,
    apoyos: apoyosDe(HUMILLADERO, ARCOS, GRUESO_DEL_HUMILLADERO),
    color: CANTOS,
    dibujo: 'empedrado',
  },
  {
    id: 'puente-de-la-custodia',
    eje: aPuntas(CUSTODIA),
    ancho: ANCHO_DE_LA_CUSTODIA,
    apoyos: apoyosDe(CUSTODIA, [ARCO_DE_LA_CUSTODIA], GRUESO_DE_LA_CUSTODIA),
    color: CANTOS,
    dibujo: 'empedrado',
  },
];

// --- Lo que se pisa ---

const PIEDRA = 0x7d776c;
const FILO = 0xa39c8d;
const PRADO = 0x66703f;
/** El muro de piedra oscura del costado oriental. */
const MURO = 0x7a7367;

export const zona = (
  id: string,
  superficie: Suelo['superficie'],
  contorno: readonly Metros[],
  resto: Partial<Suelo> = {},
): Suelo => ({ id: `humilladero-${id}`, superficie, contorno: contorno.map(coordenada), ...resto });

export const CESPED = { color: PRADO, dibujo: { cual: 'cesped' } } as const;

/** Un camino de cantos de río, con sus hiladas a lo largo. */
export const camino = (id: string, eje: readonly Metros[], ancho: number): Suelo[] =>
  engrosar([eje.map(punto)], ancho, 'rectas').map((anillo, i) => ({
    id: `humilladero-camino-${id}-${i + 1}`,
    superficie: 'piedra',
    contorno: anillo.map(proyeccion.aCoordenada),
    color: CANTOS,
    dibujo: { cual: 'empedrado', eje: eje.map(coordenada) },
  }));

export interface Escalera {
  /** Las puntas del eje, de arriba hacia abajo. */
  readonly desde: Metros;
  readonly hasta: Metros;
  readonly ancho: number;
  readonly alturas: readonly [arriba: number, abajo: number];
  readonly gradas: number;
}

/** Metros que cada grada sigue por debajo de la que tiene encima: a ras quedaría una rendija. */
const SOLAPE = 0.1;

/** De abajo hacia arriba, porque donde dos se cruzan gana la última. */
export function escalera(id: string, { desde, hasta, ancho, alturas, gradas }: Escalera): Suelo[] {
  const largo = Math.hypot(hasta[0] - desde[0], hasta[1] - desde[1]);
  const u = [(hasta[0] - desde[0]) / largo, (hasta[1] - desde[1]) / largo] as const;
  const en = (avance: number, lado: number): Metros => [
    desde[0] + u[0] * avance - (u[1] * lado * ancho) / 2,
    desde[1] + u[1] * avance + (u[0] * lado * ancho) / 2,
  ];
  const huella = largo / gradas;
  return Array.from({ length: gradas }, (_, i) => gradas - 1 - i).map((i) => {
    const [a, b] = [huella * i - SOLAPE, huella * (i + 1)];
    const cota = alturas[0] + ((alturas[1] - alturas[0]) * (i + 1)) / (gradas + 1);
    return zona(`${id}-${i + 1}`, 'piedra', [en(a, -1), en(b, -1), en(b, 1), en(a, 1)], {
      cota,
      color: i % 2 ? PIEDRA : CANTOS,
    });
  });
}

/** El muro de piedra: de aquí hacia el sur todo está a la altura del centro. */
export const MURO_ORIENTAL = [
  [142.7, -214.1],
  [176.3, -206.2],
] as const satisfies readonly Metros[];
const ALTO: readonly Metros[] = [
  [80, -199.9],
  [80, -231],
  [86, -226.5],
  [100, -225.6],
  [127, -219.2],
  [129.3, -216],
  [142.7, -216.8],
  ...MURO_ORIENTAL,
  [177.6, -203],
  [177.6, -190],
  [150, -180],
  [140, -199.9],
];

const ALTO_DEL_PRETIL = 0.5;

/** Hacia dónde baja la escalera del oriente, pegada al muro. */
const BAJA = (() => {
  const [[x0, z0], [x1, z1]] = MURO_ORIENTAL;
  const largo = Math.hypot(x1 - x0, z1 - z0);
  return { x: (x1 - x0) / largo, z: (z1 - z0) / largo };
})();
const ANCHO_DE_ESCALERA = 2.6;
const junto = (avance: number, alNorte: number): Metros => [
  MURO_ORIENTAL[0][0] + BAJA.x * avance + BAJA.z * alNorte,
  MURO_ORIENTAL[0][1] + BAJA.z * avance - BAJA.x * alNorte,
];
export const ESCALERA_ORIENTAL: Escalera = {
  desde: junto(0, ANCHO_DE_ESCALERA / 2 - SOLAPE / 2),
  hasta: junto(15.5, ANCHO_DE_ESCALERA / 2 - SOLAPE / 2),
  ancho: ANCHO_DE_ESCALERA + SOLAPE,
  alturas: [0, -5.92],
  gradas: 31,
};
/** Metros. La rampa ancha que baja al patio y la gradería de pasto que la acompaña. */
const RAMPA = { sur: -226, norte: -232 };
const GRADERIA = { x0: 100, x1: 120, norte: -266, terrazas: 7 };
const [CIMA, PATIO] = [-0.8, -5.8];

const rampa = escalera('rampa', {
  desde: [GRADERIA.x0, (RAMPA.sur + RAMPA.norte) / 2],
  hasta: [GRADERIA.x1, (RAMPA.sur + RAMPA.norte) / 2],
  ancho: RAMPA.sur - RAMPA.norte,
  alturas: [CIMA, PATIO],
  gradas: 26,
});

/** Cada terraza es de pasto, con un filo de piedra hacia el patio. */
const graderia = Array.from({ length: GRADERIA.terrazas }, (_, i) => {
  const fondo = (GRADERIA.x1 - GRADERIA.x0) / GRADERIA.terrazas;
  const [a, b] = [GRADERIA.x0 + fondo * i, GRADERIA.x0 + fondo * (i + 1)];
  const cota = CIMA + ((PATIO - CIMA) * i) / GRADERIA.terrazas;
  const franja = (x0: number, x1: number): readonly Metros[] => [
    [x0, GRADERIA.norte],
    [x1, GRADERIA.norte],
    [x1, RAMPA.norte],
    [x0, RAMPA.norte],
  ];
  return [
    zona(`terraza-${i + 1}`, 'pasto', franja(a - SOLAPE, b - 0.3), { cota, ...CESPED }),
    zona(`filo-${i + 1}`, 'piedra', franja(b - 0.4, b), { cota: cota + 0.03, color: FILO }),
  ];
})
  .toReversed()
  .flat();

export const AGUA = 0x5f6a58;
const NIVEL_DEL_AGUA = -8.6;
/** Al occidente llega hasta el puente de la carrera 7: de ahí sigue en `ladera-del-reloj.ts`. */
export const RIO: readonly Metros[] = [
  [55.1, -304.1],
  [57.6, -303.4],
  [66, -305.8],
  [76, -306.3],
  [84, -304],
  [97, -303],
  [116, -300.6],
  [135.5, -299.4],
  [155.5, -298.8],
  [172, -296.6],
  [189, -295],
  [201, -292.6],
  [210, -288],
];
export const ANCHO_DEL_RIO = 5;
/** Se cierra al oriente, entre los árboles: el río sigue, pero el juego no. */
const seCierra = [0.15, 0.7];

/** La cinta de agua que sigue un eje. `partes` es qué tan ancha va en cada punta, de afuera hacia adentro. */
export function orillas(
  eje: readonly Metros[],
  ancho: number,
  partes: { readonly alComienzo?: readonly number[]; readonly alFinal?: readonly number[] } = {},
): Metros[] {
  const orilla = (lado: 1 | -1) =>
    eje.map(([x, z], i): Metros => {
      const [antes, despues] = [eje[i - 1] ?? [x, z], eje[i + 1] ?? [x, z]];
      const [dx, dz] = [despues[0] - antes[0], despues[1] - antes[1]];
      const parte = (partes.alComienzo?.[i] ?? 1) * (partes.alFinal?.[eje.length - 1 - i] ?? 1);
      const lejos = ((ancho / 2) * parte * lado) / Math.hypot(dx, dz);
      return [x - dz * lejos, z + dx * lejos];
    });
  return [...orilla(1), ...orilla(-1).toReversed()];
}

const SENDERO_ORIENTAL: readonly Metros[] = [
  [160, -216.2],
  [152, -221],
  [146.5, -224],
  [145, -229],
  [151.8, -276],
  [153.6, -283],
  [155.57, -290.4],
];

const sendero = (eje: readonly Metros[], ancho: number): Sendero => ({
  trazado: eje.map(coordenada),
  ancho,
});
/** Por dónde se pasea: las dos mitades del patio, junto al cuadro de pasto, y el camino que va a la Custodia. */
export const senderosDelHumilladero: readonly Sendero[] = [
  sendero(
    [
      [122.9, -232],
      [122.9, -261],
    ],
    5.4,
  ),
  sendero(
    [
      [129, -232],
      [129, -261],
    ],
    5.4,
  ),
  sendero(
    [
      [130.4, -261],
      [130.4, -271.5],
    ],
    2.8,
  ),
  sendero(SENDERO_ORIENTAL, 3),
];

export const suelosDelHumilladero: readonly Suelo[] = [
  ...camino('oriente', SENDERO_ORIENTAL, 3),
  ...camino(
    'rampa',
    [
      [79.9, -229],
      [100.2, -229],
    ],
    RAMPA.sur - RAMPA.norte,
  ),
  ...camino(
    'custodia',
    [
      [155.42, -308.1],
      [154.4, -314],
      [152.5, -322],
    ],
    2.6,
  ),
  ...camino(
    'llegada',
    [
      [148.5, -346.4],
      [150, -353],
    ],
    4,
  ),
  zona(
    'patio',
    'piedra',
    [
      [119.9, -226],
      [138, -226],
      // Sigue por debajo del primer arco hasta la calle 2.
      [146.3, -223.6],
      [147.6, -228.4],
      [138.6, -231.1],
      [133.45, -231.2],
      [132.2, -272],
      [119.9, -272],
    ],
    {
      color: CANTOS,
      dibujo: { cual: 'empedrado', eje: [coordenada([126, -226]), coordenada([125, -272])] },
    },
  ),
  zona(
    'cuadro',
    'pasto',
    [
      [121.5, -262],
      [128.5, -262],
      [128.5, -270],
      [121.5, -270],
    ],
    { nivel: 0.12, ...CESPED },
  ),
  // El prado empinado entre el camino de arriba y la rampa.
  zona(
    'talud',
    'pasto',
    [
      [100, -226.1],
      [120.2, -226],
      [127.2, -224.6],
      [127.2, -219],
      [100, -225.3],
    ],
    {
      cota: {
        desde: { en: coordenada([120, -226]), altura: -5.6 },
        hasta: { en: coordenada([118.92, -221.38]), altura: -0.6 },
      },
      ...CESPED,
    },
  ),
  zona('alto', 'pasto', ALTO, { cota: 0, ...CESPED }),
  zona(
    'umbral',
    'piedra',
    [
      [129, -216.2],
      [143.4, -217],
      [143.4, -213.9],
      [142.2, -213.9],
      [142.2, -215.5],
      [129, -215.2],
    ],
    { cota: 0, color: MURO },
  ),
  ...caminoAlto(),
  // Después del camino: si no, él lo cortaría en la esquina.
  ...bordeDelMuro(),
  ...escalera('escalera-oriental', ESCALERA_ORIENTAL),
  ...rampa,
  ...graderia,
  zona('rio-molino', 'agua', orillas(RIO, ANCHO_DEL_RIO, { alFinal: seCierra }), {
    cota: NIVEL_DEL_AGUA,
    color: AGUA,
  }),
];

/** El pretil de piedra que cierra lo de arriba. Queda abierto en el puente y en la escalera. */
function bordeDelMuro(): Suelo[] {
  const pretiles: readonly (readonly Metros[])[] = [
    [
      [100, -225.6],
      [127, -219.2],
      [129.3, -216],
      [134.1, -216.1],
    ],
    [...MURO_ORIENTAL, [177.6, -203], [177.6, -190]],
  ];
  return pretiles.flatMap((eje, i) =>
    engrosar([eje.map(punto)], 0.5, 'rectas').map(
      (anillo): Suelo => ({
        id: `humilladero-pretil-${i + 1}`,
        superficie: 'piedra',
        contorno: anillo.map(proyeccion.aCoordenada),
        cota: ALTO_DEL_PRETIL,
        color: MURO,
      }),
    ),
  );
}

/** De la plazoleta al puente, y el que sale hacia el occidente. */
function caminoAlto(): Suelo[] {
  const partes = [
    ...camino(
      'alto',
      [
        [120, -184],
        [126.1, -196],
        [135.5, -213],
        [136.4, -215.9],
      ],
      5.2,
    ),
    ...camino(
      'alto-occidente',
      [
        [135, -214],
        [112, -217.5],
        [95, -221],
        [87, -223],
        [79.5, -228.5],
      ],
      3.4,
    ),
  ];
  return partes.map((parte) => ({ ...parte, cota: 0 }));
}

/** Metros del borde de una calle hasta donde llega el pasto: ahí van el bordillo y el andén. */
const HASTA_EL_PASTO = 1.7;

/** El prado que cubre todo lo que no es calle, de la carrera 8 a la 5 y hasta el barrio Bolívar. */
export function laderaDelMolino(vias: readonly Via[]): Suelo[] {
  const deCarros = vias.filter(({ superficie = 'calzada' }) => superficie === 'calzada');
  const calles = deCarros.flatMap(({ trazado, ancho }) =>
    engrosar([trazado.map(proyeccion.aMetros)], ancho + HASTA_EL_PASTO * 2),
  );
  const anillos = restar([LADERA.map(punto)], calles);
  const adentroDe = (hueco: readonly Punto[]) =>
    anillos.filter((otro) => otro !== hueco && hueco[0] && rodea(otro, hueco[0]));
  return anillos
    .filter((anillo) => adentroDe(anillo).length === 0)
    .map((anillo, i) => ({
      id: `humilladero-ladera-${i + 1}`,
      superficie: 'pasto',
      contorno: anillo.map(proyeccion.aCoordenada),
      huecos: anillos
        .filter((otro) => adentroDe(otro).includes(anillo))
        .map((hueco) => hueco.map(proyeccion.aCoordenada)),
      ...CESPED,
    }));
}

const LADERA: readonly Metros[] = [
  [62, -196],
  [62, -210],
  [32, -245],
  [8, -254],
  [-24, -246],
  [-66, -252],
  [-66, -264],
  [-50, -321],
  [-62, -328],
  [-78, -334],
  [-140, -344],
  [-146, -362],
  [-60, -372],
  [-40, -420],
  [62, -470],
  [262, -470],
  [262, -312],
  [240, -292],
  [226, -196],
];
