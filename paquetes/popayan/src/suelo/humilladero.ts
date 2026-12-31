import {
  type Coordenada,
  crearProyeccion,
  crearTerreno,
  type DibujoPuesto,
  engrosar,
  type Puente,
  type Punto,
  type Rampa,
  restar,
  rodea,
  type Sendero,
  type Suelo,
  type Via,
} from '@popatown/core';
import { ORIGEN } from '../origen.ts';
import { terreno } from '../terreno.ts';
import { partirDondeCruza } from './cruces.ts';

// El Puente del Humilladero, el de la Custodia y la explanada que queda entre ellos y la biblioteca. Dónde queda
// cada cosa sale de OpenStreetMap; cómo es, de fotos propias del proyecto, de diciembre de 2026: en ellas se
// contaron las gradas y las terrazas. Las alturas y los anchos son estimados, por perspectiva. Todo va en metros
// desde el parque: x al oriente, z al sur.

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
  [134.8, -275.9, -1.35],
  [135.7, -303.7, -1.85],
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
  /** Metros del piso del puente a la clave. Si falta, `CLAVE`. */
  readonly clave?: number;
  /** Altura de lo que se pisa por debajo. Si falta, la del terreno. */
  readonly suelo?: number;
}

/** El piso empedrado bajo el primer arco, más alto que la plaza. */
const PLATAFORMA = -5;
const PRIMERA_PILA = -229.8;
const PILA_DEL_RIO = -294.6;
const IGUALES = 6;
const LARGO_DE_LOS_IGUALES = (PRIMERA_PILA - PILA_DEL_RIO) / IGUALES;
/**
 * Doce, como los cuentan la Alcaldía y Colombia Reports. El primero es muy ancho y rebajado; los seis que siguen son
 * del mismo tamaño, medidos en las fotos. Por el octavo pasa el río y por el décimo, la calle 1.
 */
export const ARCOS: readonly Arco[] = [
  { desde: -217.2, hasta: PRIMERA_PILA, luz: 10.8, clave: 1.1, suelo: PLATAFORMA },
  ...Array.from({ length: IGUALES }, (_, i) => {
    const desde = PRIMERA_PILA - LARGO_DE_LOS_IGUALES * i;
    return { desde, hasta: desde - LARGO_DE_LOS_IGUALES, luz: 8.8, clave: 1.1 - i * 0.05 };
  }),
  { desde: PILA_DEL_RIO, hasta: -304.3, luz: 7.4 },
  { desde: -304.3, hasta: -315.2, luz: 7.4 },
  { desde: -315.2, hasta: -325.8, luz: 9 },
  { desde: -325.8, hasta: -330.6, luz: 3.4 },
  { desde: -330.6, hasta: -335.2, luz: 3 },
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

/** Metros del piso del puente a la clave de un arco chico. */
const CLAVE = 0.65;
/** Metros de la rosca a la cornisa. */
const SOBRE_LA_ROSCA = 0.3;
/** Metros que quedan libres junto a una pila, para que nadie meta la cabeza en el arco. */
const LIBRE = 1.95;

/** Media luz, cuánto sube y a qué altura arranca un arco que pasa por debajo de un piso. */
export function formaDe(
  eje: Eje,
  { desde, hasta, luz, clave: hastaLaClave = CLAVE, suelo: propio }: Arco,
) {
  const { en, enZ } = medirEje(eje);
  const centro = (enZ(desde) + enZ(hasta)) / 2;
  const sitio = en(centro);
  const suelo = propio ?? Math.min(terrenoEn(sitio), terrenoEn(en(centro - luz / 2)));
  const clave = Math.min(en(centro - luz / 2).altura, en(centro + luz / 2).altura) - hastaLaClave;
  // Medio punto si cabe. En los bajitos, el arco se aplana.
  const sube = Math.min(luz / 2, (clave - suelo) * 0.82);
  const rosca = hastaLaClave - SOBRE_LA_ROSCA;
  return { centro, medio: luz / 2, sube, arranque: clave - sube, suelo, rosca };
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

const PIEDRA = 0x6f6b65;
const PRADO = 0x7f8152;
const MURO = 0x7a7367;
/** El muro de piedra del costado oriental. */
const MURO_ORIENTAL_OSCURO = 0x5b6067;

export const zona = (
  id: string,
  superficie: Suelo['superficie'],
  contorno: readonly Metros[],
  resto: Partial<Suelo> = {},
): Suelo => ({ id: `humilladero-${id}`, superficie, contorno: contorno.map(coordenada), ...resto });

export const CESPED = { color: PRADO, dibujo: { cual: 'cesped' } } as const;
/** El del costado oriental, más verde y parejo que el de la plaza. */
export const CESPED_VERDE = { color: 0x86995c, dibujo: { cual: 'cesped-tupido' } } as const;

/** Un camino de cantos de río, con sus hiladas a lo largo. */
export const camino = (id: string, eje: readonly Metros[], ancho: number): Suelo[] =>
  engrosar([eje.map(punto)], ancho, 'rectas').map((anillo, i) => ({
    id: `humilladero-camino-${id}-${i + 1}`,
    superficie: 'piedra',
    contorno: anillo.map(proyeccion.aCoordenada),
    color: CANTOS,
    dibujo: { cual: 'empedrado', eje: eje.map(coordenada) },
  }));

/** Piedra gris partida, también por los costados. */
export const DE_PIEDRA = {
  color: 0x7d7b77,
  dibujo: { cual: 'mamposteria', costados: true },
} as const;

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
export function escalera(
  id: string,
  { desde, hasta, ancho, alturas, gradas }: Escalera,
  dibujo?: DibujoPuesto,
): Suelo[] {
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
      ...(dibujo ? { dibujo } : {}),
    });
  });
}

/** Metros que el muro alto pasa del piso de la plaza. */
const SOBRE_LA_PLAZA = 2.1;
/**
 * El que sostiene la plaza de la biblioteca, del Colegio Mayor a las gradas. Pasa por delante de la casa que en el mapa
 * se asoma a la terraza.
 */
const MURO_ALTO: readonly Metros[] = [
  [72.6, -215.8],
  [80.1, -215.5],
  [85.8, -213.8],
  [97.6, -211.4],
];
/** Las gradas que suben a la plaza de la biblioteca, vistas desde el norte. */
export const GRADAS_ALTAS = {
  x0: 97.6,
  x1: 104.4,
  pie: -211.4,
  cima: -205.4,
  arriba: -0.45,
  cota: -1.45,
} as const;
/** El murete que baja de esas gradas y sigue sobre el talud hasta el puente. */
const PRETIL_ALTO: readonly Metros[] = [
  [104.4, -211.4],
  [104.4, -218.4],
  [106, -224.2],
  [127, -219.2],
];

/** El muro de piedra: de aquí hacia el sur todo está a la altura del centro. */
export const MURO_ORIENTAL = [
  [142.7, -214.1],
  [183.1, -204.6],
] as const satisfies readonly Metros[];
const ALTO: readonly Metros[] = [
  [80, -199.9],
  [79, -205],
  [70.4, -208],
  ...MURO_ALTO,
  [GRADAS_ALTAS.x0, GRADAS_ALTAS.cima],
  [GRADAS_ALTAS.x1, GRADAS_ALTAS.cima],
  ...PRETIL_ALTO,
  [129.3, -216],
  [142.7, -216.8],
  // Un poco adentro del muro: si van al mismo ras, el pasto asoma por la piedra.
  ...MURO_ORIENTAL.map(([x, z]): Metros => [x, z + 0.15]),
  [177.9, -190.5],
  [150, -180],
  [140, -199.9],
];

const ALTO_DEL_PRETIL = 0.5;
/** El borde del muro oriental sube por escalones hacia la casa. Metros sobre el piso de arriba. */
const ALMENAS = [0.6, 0.9, 1.3, 1.6, 2, 2.3];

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

/** El plano que pasa por tres puntos. */
export function planoPor(...puntas: readonly [Alto, Alto, Alto]): Rampa {
  const [[x0, z0, y0], [x1, z1, y1], [x2, z2, y2]] = puntas;
  const [ax, az, ay] = [x1 - x0, z1 - z0, y1 - y0];
  const [bx, bz, by] = [x2 - x0, z2 - z0, y2 - y0];
  const area = ax * bz - az * bx;
  const [porX, porZ] = [(ay * bz - az * by) / area, (ax * by - ay * bx) / area];
  const sube = Math.hypot(porX, porZ);
  return {
    desde: { en: coordenada([x0, z0]), altura: y0 },
    hasta: {
      en: coordenada([x0 + (porX / sube) * 10, z0 + (porZ / sube) * 10]),
      altura: y0 + sube * 10,
    },
  };
}
type Alto = readonly [x: number, z: number, altura: number];

const LOSA_DE_PIEDRA = { ...DE_PIEDRA, color: 0x8c8982 };

/** Arriba de la gradería, el plano sur de la plaza y el que le sigue al norte. Más allá va con el terreno. */
const [EXPLANADA, PLAZA, ESCALON] = [-2.55, -5.7, -5.88];
/** Los pies y la cima de la escalera ancha. */
const GRADAS = { pie: 122.6, cima: 109, sur: -232, norte: -237 };

/** Diecisiete peldaños, contados en la foto. */
const escaleraAncha = escalera(
  'escalera-ancha',
  {
    desde: [GRADAS.cima, (GRADAS.sur + GRADAS.norte) / 2],
    hasta: [GRADAS.pie, (GRADAS.sur + GRADAS.norte) / 2],
    ancho: GRADAS.sur - GRADAS.norte,
    alturas: [EXPLANADA, PLAZA],
    gradas: 16,
  },
  DE_PIEDRA.dibujo,
);
/** El murete inclinado que la separa de la gradería. */
const murete = zona(
  'murete',
  'piedra',
  [
    [GRADAS.cima - 0.2, GRADAS.norte + 0.05],
    [GRADAS.pie + 0.5, GRADAS.norte + 0.05],
    [GRADAS.pie + 0.5, GRADAS.norte - 0.45],
    [GRADAS.cima - 0.2, GRADAS.norte - 0.45],
  ],
  {
    cota: planoPor(
      [GRADAS.pie, GRADAS.sur, PLAZA + 0.5],
      [GRADAS.pie, GRADAS.norte, PLAZA + 0.5],
      [GRADAS.cima, GRADAS.sur, EXPLANADA + 0.5],
    ),
    ...DE_PIEDRA,
    color: 0xaaa598,
  },
);

/** Metros de fondo de cada terraza, medidos en la foto desde lo alto. */
const HUELLA = 1.7;
const FILO = 0.36;
const MUROS_DE_PASTO = 8;
/**
 * La gradería mira al puente y después voltea hacia el río: por eso la plaza se angosta al llegar al puente. Aquí van
 * sus tres quiebres, metidos esos metros.
 */
const VOLTEA = { x: -0.819, z: -0.574 } as const;
const quiebres = (adentro: number, costado = 7): readonly [Metros, Metros, Metros] => {
  const [x, z] = [GRADAS.pie, -265];
  const LARGO = 22.3;
  const esquina: Metros = [
    x + VOLTEA.x * LARGO + (VOLTEA.z - VOLTEA.x) * adentro,
    z + VOLTEA.z * LARGO - (VOLTEA.x + VOLTEA.z) * adentro,
  ];
  return [
    [x - adentro, z + ((1 + VOLTEA.z) / -VOLTEA.x) * adentro],
    esquina,
    [esquina[0] + VOLTEA.z * costado, esquina[1] - VOLTEA.x * costado],
  ];
};
/** Lo que queda entre dos frentes de la gradería. */
const franja = (afuera: number, adentro: number): readonly Metros[] => [
  [GRADAS.pie - afuera, GRADAS.norte - 0.4],
  ...quiebres(afuera),
  ...quiebres(adentro).toReversed(),
  [GRADAS.pie - adentro, GRADAS.norte - 0.4],
];
/** Dónde se sienta uno en la gradería: el borde de ese muro, contado desde abajo. */
export const asientoDeLaGraderia = (muro: number) => ({
  x: GRADAS.pie - HUELLA * (muro - 1) - 0.16,
  altura: PLAZA + ((EXPLANADA - PLAZA) * muro) / MUROS_DE_PASTO,
});
/** Los nueve muros, del más bajo al más alto. Cada uno mide lo que alcanza a subir quien camina. El primero es una grada de piedra; los demás llevan pasto encima. */
const graderia = [
  zona(
    'grada-de-piedra',
    'piedra',
    [
      [GRADAS.pie - 0.5, GRADAS.norte - 0.4],
      [GRADAS.pie, GRADAS.norte - 0.4],
      [125.5, -239],
      ...quiebres(-2.9, 5),
      ...quiebres(0.5).toReversed(),
    ],
    { cota: PLAZA, ...LOSA_DE_PIEDRA },
  ),
  ...Array.from({ length: MUROS_DE_PASTO }, (_, i) => {
    const cota = PLAZA + ((EXPLANADA - PLAZA) * (i + 1)) / MUROS_DE_PASTO;
    const [afuera, adentro] = [HUELLA * i, HUELLA * (i + 1) + 0.4];
    return [
      zona(`muro-${i + 1}`, 'piedra', franja(afuera, adentro), { cota, ...DE_PIEDRA }),
      zona(`terraza-${i + 1}`, 'pasto', franja(afuera + FILO, adentro), {
        // La de más arriba empata con el prado.
        cota: i === MUROS_DE_PASTO - 1 ? cota : cota + 0.08,
        ...CESPED,
      }),
    ];
  }).flat(),
];
const [, , PIE_DEL_CIERRE] = quiebres(0);
const [, , CIMA_DEL_CIERRE] = quiebres(HUELLA * MUROS_DE_PASTO);
const FIN_DEL_CIERRE: Metros = [99.5, -247.3];
/** El muro inclinado que cierra las terrazas por el occidente, y lo que sigue de él junto al prado. */
const cierre = [
  zona('cierre', 'piedra', orillas([PIE_DEL_CIERRE, CIMA_DEL_CIERRE], 0.45), {
    cota: planoPor(
      [...PIE_DEL_CIERRE, PLAZA + 0.65],
      [PIE_DEL_CIERRE[0] - 1, PIE_DEL_CIERRE[1] + 0.18, PLAZA + 0.65],
      [...CIMA_DEL_CIERRE, EXPLANADA + 0.25],
    ),
    ...DE_PIEDRA,
  }),
  zona('cierre-de-arriba', 'piedra', orillas([CIMA_DEL_CIERRE, FIN_DEL_CIERRE], 0.45), {
    cota: EXPLANADA + 0.25,
    ...DE_PIEDRA,
  }),
];

const CANTO: DibujoPuesto = {
  cual: 'canto-de-rio',
  eje: [coordenada([126, -226]), coordenada([125, -272])],
};
const CANTOS_DE_COLORES = { color: 0x898d8f, dibujo: CANTO } as const;
/** Lo empedrado que queda más alto que la plaza lleva el borde de piedra. */
const CON_BORDE = { ...CANTOS_DE_COLORES, dibujo: { ...CANTO, costados: true } } as const;

/** Las cuatro gradas bajas del oriente, donde la gente se sienta. */
const gradasDelArco = escalera(
  'gradas-del-arco',
  {
    desde: [139.6, -223.9],
    hasta: [141.7, -223.9],
    ancho: 10,
    alturas: [PLATAFORMA, -5.95],
    gradas: 3,
  },
  DE_PIEDRA.dibujo,
);

/** El muro de ladrillo que acompaña el talud y sube hasta el puente, con la altura de su borde. */
export const ALA: Eje = [
  [131, -232, -5.15],
  [131.2, -222.4, 0.55],
  [131.7, -219.6, 0.8],
  [134, -217.6, 0.86],
];
/** El macizo que va por dentro del ladrillo: es lo que detiene a la gente. */
const macizoDelAla = ALA.slice(1).map((b, i) => {
  const a = ALA[i] ?? b;
  const [dx, dz] = [b[0] - a[0], b[1] - a[1]];
  const largo = Math.hypot(dx, dz);
  const [nx, nz] = [(-dz / largo) * 0.18, (dx / largo) * 0.18];
  return zona(
    `ala-${i + 1}`,
    'piedra',
    [
      [a[0] - nx, a[1] - nz],
      [b[0] - nx, b[1] - nz],
      [b[0] + nx, b[1] + nz],
      [a[0] + nx, a[1] + nz],
    ],
    {
      cota: planoPor(
        [a[0], a[1], a[2] - 0.1],
        [b[0], b[1], b[2] - 0.1],
        [a[0] + nx, a[1] + nz, a[2] - 0.1],
      ),
      color: 0xa08a77,
    },
  );
});

/** El prado empinado entre el muro de arriba, la escalera y el ala. */
const talud = [
  zona(
    'talud',
    'pasto',
    [
      [GRADAS.pie, GRADAS.sur],
      [131, GRADAS.sur],
      [131.7, -217],
      [129.3, -216],
      [127, -219],
      [GRADAS.pie, -220],
    ],
    {
      cota: planoPor(
        [GRADAS.pie, GRADAS.sur, -5.5],
        [131, GRADAS.sur, -5.5],
        [GRADAS.pie, -221, -1.5],
      ),
      ...CESPED,
    },
  ),
  zona(
    'talud-de-la-escalera',
    'pasto',
    [
      [GRADAS.pie, GRADAS.sur],
      [GRADAS.pie, -220],
      [GRADAS.cima, GRADAS.sur],
    ],
    {
      cota: planoPor(
        [GRADAS.pie, GRADAS.sur, -5.5],
        [GRADAS.pie, -221, -1.5],
        [GRADAS.cima, GRADAS.sur, EXPLANADA],
      ),
      ...CESPED,
    },
  ),
  zona(
    'talud-de-arriba',
    'pasto',
    [
      [GRADAS.cima, GRADAS.sur],
      [GRADAS.pie, -220],
      [GRADAS.cima, -222],
    ],
    {
      cota: planoPor(
        [GRADAS.cima, GRADAS.sur, EXPLANADA],
        [GRADAS.pie, -221, -1.5],
        [GRADAS.cima, -222.5, -1.55],
      ),
      ...CESPED,
    },
  ),
];

/** Metros del puente en los que hay una tarima o una jardinera bajo un arco. */
const bajoElArco = (i: number, alOccidente: number, alOriente: number): readonly Metros[] => {
  const { en, enZ } = medirEje(HUMILLADERO);
  const { desde, hasta } = ARCOS[i] ?? fallar();
  const [a, b] = [enZ(desde) + 0.3, enZ(hasta) - 0.3];
  return [en(a, -alOccidente), en(a, alOriente), en(b, alOriente), en(b, -alOccidente)].map(
    ({ x, z }) => [x, z] as const,
  );
};
const bajoLosArcos = [
  ...[1, 2].map((i) =>
    zona(`tarima-${i + 1}`, 'piedra', bajoElArco(i, 3.2, 3.6), {
      nivel: 0.16,
      ...CANTOS_DE_COLORES,
    }),
  ),
  ...[3, 4, 5].flatMap((i) => [
    zona(`borde-de-jardinera-${i + 1}`, 'piedra', bajoElArco(i, 3.4, 3.6), {
      nivel: 0.24,
      color: LOSA_DE_PIEDRA.color,
    }),
    zona(`jardinera-${i + 1}`, 'pasto', bajoElArco(i, 3.1, 3.3), { nivel: 0.2, ...CESPED }),
  ]),
];

/** El cuadro de pasto de la araucaria. */
export const CUADRO = { x0: 127, x1: 130.6, sur: -249, norte: -262 };
const cuadro = (crece: number): readonly Metros[] => [
  [CUADRO.x0 - crece, CUADRO.sur + crece],
  [CUADRO.x1 + crece, CUADRO.sur + crece],
  [CUADRO.x1 + crece, CUADRO.norte - crece],
  [CUADRO.x0 - crece, CUADRO.norte - crece],
];

/** La matera redonda de las flores rojas. */
export const MATERA: Metros = [122, -274.5];
const redondo = ([x, z]: Metros, radio: number): readonly Metros[] =>
  Array.from({ length: 14 }, (_, i) => {
    const angulo = (i / 14) * Math.PI * 2;
    return [x + Math.cos(angulo) * radio, z + Math.sin(angulo) * radio] as const;
  });

/** Donde termina el empedrado y empieza el bosque del río, de oriente a occidente. */
const ORILLA_DEL_BOSQUE: readonly Metros[] = [
  [128, -279],
  [112, -289.4],
  [99.5, -288.4],
];

const PIE_DE_LA_FALDA: Metros = [90, -247];
/** El borde del puente por el occidente, donde se encuentra con la plaza. */
const ORILLA_DE_LA_PLAZA = 133.4;
const plaza = [
  zona(
    'explanada',
    'pasto',
    [
      [99.4, -222],
      [GRADAS.cima + 0.3, -218],
      [GRADAS.cima + 0.3, -238],
      ...quiebres(HUELLA * MUROS_DE_PASTO - 0.3),
      FIN_DEL_CIERRE,
      [99.4, -238],
    ],
    { cota: EXPLANADA, ...CESPED },
  ),
  // El prado que baja del occidente de la explanada al camino.
  zona('falda', 'pasto', [[99.5, -237.6], FIN_DEL_CIERRE, PIE_DE_LA_FALDA], {
    cota: planoPor(
      [99.4, -237.6, EXPLANADA],
      [...FIN_DEL_CIERRE, EXPLANADA],
      [...PIE_DE_LA_FALDA, terrenoEn(punto(PIE_DE_LA_FALDA)) + 0.02],
    ),
    ...CESPED,
  }),
  zona('falda-norte', 'pasto', [FIN_DEL_CIERRE, [97, -254], PIE_DE_LA_FALDA], {
    cota: planoPor(
      [...FIN_DEL_CIERRE, EXPLANADA],
      [97, -254, terrenoEn({ x: 97, z: -254 }) + 0.02],
      [...PIE_DE_LA_FALDA, terrenoEn(punto(PIE_DE_LA_FALDA)) + 0.02],
    ),
    ...CESPED,
  }),
  zona(
    'explanada-empedrada',
    'piedra',
    [
      [99.4, GRADAS.sur + 0.6],
      [GRADAS.cima + 0.2, GRADAS.sur],
      [GRADAS.cima + 0.2, GRADAS.norte],
      [99.4, GRADAS.sur - 5.4],
    ],
    { cota: EXPLANADA, ...CANTOS_DE_COLORES },
  ),
  zona(
    'plaza-norte',
    'piedra',
    [
      [118, -239],
      [ORILLA_DE_LA_PLAZA + 1, -239],
      [132.4, -272],
      ...ORILLA_DEL_BOSQUE,
      [98.5, -282.6],
      [101, -277],
      [118, -262],
    ],
    CANTOS_DE_COLORES,
  ),
  zona('orilla-del-bosque', 'piedra', orillas(ORILLA_DEL_BOSQUE, 0.35), {
    nivel: 0.16,
    ...LOSA_DE_PIEDRA,
  }),
  zona('tapa', 'piedra', redondo([107, -287.2], 0.42), { color: 0x7f7b73 }),
  zona('borde-de-la-matera', 'piedra', redondo(MATERA, 1.15), { nivel: 0.3, ...LOSA_DE_PIEDRA }),
  zona('matera', 'pasto', redondo(MATERA, 0.92), { nivel: 0.26, ...CESPED }),
  zona(
    'plaza-escalon',
    'piedra',
    [
      [GRADAS.cima, -237],
      [ORILLA_DE_LA_PLAZA + 1, -237],
      [ORILLA_DE_LA_PLAZA + 1, -239.4],
      [125.5, -241.2],
      [120, -241.2],
    ],
    { cota: ESCALON, ...CON_BORDE },
  ),
  zona(
    'plaza-sur',
    'piedra',
    [
      [GRADAS.cima, -231.9],
      [ORILLA_DE_LA_PLAZA + 1, -231.9],
      [ORILLA_DE_LA_PLAZA + 1, -238.3],
      [125.5, -240],
      [120, -240],
    ],
    { cota: PLAZA, ...CON_BORDE },
  ),
  // Un escalón más alta, junto al talud.
  zona(
    'descanso',
    'piedra',
    [
      [GRADAS.pie - 0.4, -231.9],
      [130.6, -231.9],
      [130.6, -233.4],
      [GRADAS.pie - 0.4, -234.3],
    ],
    { cota: PLAZA + 0.2, ...CON_BORDE },
  ),
  zona(
    'bordillo-del-talud',
    'piedra',
    [
      [GRADAS.pie, GRADAS.sur + 0.1],
      [130.8, GRADAS.sur + 0.1],
      [130.8, GRADAS.sur - 0.2],
      [GRADAS.pie, GRADAS.sur - 0.2],
    ],
    { cota: PLAZA + 0.42, ...LOSA_DE_PIEDRA },
  ),
  // Entre el ala y la primera pila, al pie de la plataforma.
  zona(
    'rincon',
    'piedra',
    [
      [130.6, -229.4],
      [135, -229.4],
      [135, -232.2],
      [130.6, -232.2],
    ],
    { cota: PLAZA, ...CANTOS_DE_COLORES },
  ),
  zona('borde-del-cuadro', 'piedra', cuadro(0.15), { nivel: 0.16, color: LOSA_DE_PIEDRA.color }),
  zona('cuadro', 'pasto', cuadro(0), { nivel: 0.12, ...CESPED }),
  zona(
    'plataforma',
    'piedra',
    [
      [131, -217],
      [139.7, -217],
      [139.7, -229.6],
      [131.1, -229.6],
    ],
    { cota: PLATAFORMA, ...CON_BORDE },
  ),
];

// --- La subida y la terraza del Colegio Mayor ---

const TERRAZA = -1.35;
/** Donde la rampa termina y empiezan las cinco gradas anchas. */
const ALTO_DE_LA_RAMPA = -2.1;
/** Un muro bajo de piedra. Si va inclinado, `cota` es una rampa. */
const muretes = (id: string, eje: readonly Metros[], cota: number | Rampa, ancho = 0.45) =>
  engrosar([eje.map(punto)], ancho, 'rectas').map((anillo, i) =>
    zona(
      `${id}-${i + 1}`,
      'piedra',
      anillo.map(({ x, z }): Metros => [x, z]),
      { cota, ...DE_PIEDRA, color: 0x8f8b82 },
    ),
  );
const GRADAS_DEL_RELOJ: Escalera = {
  desde: [87, -231.6],
  hasta: [84.1, -235.7],
  ancho: 4,
  alturas: [TERRAZA, -2.85],
  gradas: 8,
};
const terrazaDelColegio: readonly Suelo[] = [
  // El pasto que baja del cruce a la rampa.
  zona(
    'cuna',
    'pasto',
    [
      [90.6, -220.6],
      [104.4, -218.4],
      [106, -224.2],
      [GRADAS.cima + 0.3, -223.2],
      [GRADAS.cima + 0.3, GRADAS.sur],
      [99.4, GRADAS.sur + 0.7],
      [94.4, -227],
      [90.4, -225.4],
    ],
    {
      cota: planoPor([91, -219.5, -1.2], [106, -219.5, -1.2], [98, GRADAS.sur, -2.5]),
      ...CESPED,
    },
  ),
  ...escalera(
    'gradas-altas',
    {
      desde: [(GRADAS_ALTAS.x0 + GRADAS_ALTAS.x1) / 2, GRADAS_ALTAS.cima],
      hasta: [(GRADAS_ALTAS.x0 + GRADAS_ALTAS.x1) / 2, GRADAS_ALTAS.pie],
      ancho: GRADAS_ALTAS.x1 - GRADAS_ALTAS.x0,
      alturas: [GRADAS_ALTAS.arriba, GRADAS_ALTAS.cota],
      gradas: 7,
    },
    CANTO,
  ).map(partirDondeCruza),
  zona(
    'rampa',
    'piedra',
    [
      [94.2, -227],
      [99.6, -231.3],
      [99.6, -237.4],
      [94.6, -232.4],
      [92.6, -232],
      [92.6, -227.5],
    ],
    {
      cota: planoPor(
        [94.4, -227, ALTO_DE_LA_RAMPA],
        [94.4, -232, ALTO_DE_LA_RAMPA],
        [99.4, -232, EXPLANADA + 0.02],
      ),
      ...CANTOS_DE_COLORES,
    },
  ),
  ...escalera(
    'gradas-de-la-terraza',
    {
      desde: [90, -228.4],
      hasta: [94.4, -229.6],
      ancho: 5.6,
      alturas: [TERRAZA, ALTO_DE_LA_RAMPA],
      gradas: 4,
    },
    CANTO,
  ),
  zona(
    'terraza',
    'piedra',
    [
      [72.7, -215.2],
      [89.4, -212.4],
      [90.6, -220.6],
      [90.6, -231.2],
      [88.8, -232.8],
      [85.4, -230.4],
      [82.4, -234.4],
      [76.3, -228.4],
    ],
    { cota: TERRAZA, ...CON_BORDE },
  ),
  // Baja apenas, junto al muro alto, hasta el pie de las gradas de la biblioteca.
  zona(
    'cruce',
    'piedra',
    [
      [89.2, -212.6],
      [GRADAS_ALTAS.x0, GRADAS_ALTAS.pie + 0.1],
      [GRADAS_ALTAS.x1, GRADAS_ALTAS.pie + 0.1],
      [GRADAS_ALTAS.x1, -218.5],
      [90.4, -220.7],
    ],
    {
      cota: planoPor(
        [89.4, -214, TERRAZA],
        [89.4, -220, TERRAZA],
        [GRADAS_ALTAS.x0, -214, GRADAS_ALTAS.cota],
      ),
      ...CON_BORDE,
    },
  ),
  zona(
    'pie-de-las-gradas-altas',
    'piedra',
    [
      [GRADAS_ALTAS.x0, GRADAS_ALTAS.pie + 0.1],
      [GRADAS_ALTAS.x1, GRADAS_ALTAS.pie + 0.1],
      [GRADAS_ALTAS.x1, -218.5],
      [GRADAS_ALTAS.x0, -219.6],
    ],
    { cota: GRADAS_ALTAS.cota, ...CON_BORDE },
  ),
  ...escalera('gradas-del-reloj', GRADAS_DEL_RELOJ, CANTO),
  ...muretes(
    'bordillo-de-la-cuna',
    [
      [104.2, -218.7],
      [90.7, -220.9],
      [90.5, -225.2],
    ],
    TERRAZA + 0.35,
    0.3,
  ),
  ...muretes(
    'bordillo-de-la-rampa',
    [
      [90.5, -225.2],
      [94.4, -226.8],
      [99.5, -231.1],
      [GRADAS.cima, GRADAS.sur + 0.15],
    ],
    planoPor(
      [90.5, -225, TERRAZA + 0.35],
      [90.5, -230, TERRAZA + 0.35],
      [99.5, -230, EXPLANADA + 0.3],
    ),
    0.3,
  ),
  ...muretes(
    'murete-de-la-rampa',
    [
      [90.8, -231.4],
      [94.6, -232.7],
      [99.6, -237.5],
      [GRADAS.cima, GRADAS.norte - 0.2],
    ],
    planoPor(
      [90.8, -231, TERRAZA + 0.5],
      [90.8, -236, TERRAZA + 0.5],
      [99.6, -231, EXPLANADA + 0.55],
    ),
  ),
  ...muretes(
    'pretil-de-la-terraza',
    [
      [76.4, -228.5],
      [82.4, -234.5],
      [85.2, -230.6],
    ],
    TERRAZA + 0.45,
  ),
  ...muretes(
    'murete-de-las-gradas-del-reloj',
    [
      [90.8, -231.4],
      [88.8, -232.9],
      [85.9, -237],
    ],
    planoPor([88.8, -232.9, TERRAZA + 0.5], [89.6, -232.3, TERRAZA + 0.5], [85.9, -237, -2.35]),
  ),
];

/** El camino que baja a la plaza por el occidente de la gradería, con doce escalones largos y muy bajos arriba. */
const BAJADA: Escalera = {
  desde: [80.5, -240.5],
  hasta: [82, -258],
  ancho: 4.4,
  alturas: [-2.85, -3.8],
  gradas: 12,
};
export const BORDE_DEL_JARDIN: readonly Metros[] = [
  [77.9, -243],
  [79.5, -258.4],
  [84.4, -268.4],
  [89.3, -276],
];
const caminosDelColegio: readonly Suelo[] = [
  // Lo que une el pie de las gradas, el camino del Colegio y la bajada.
  zona(
    'pie-de-las-gradas-del-reloj',
    'piedra',
    [
      [82.3, -234.4],
      [85.9, -237],
      [84.6, -240.6],
      [78.4, -241],
      [77.6, -237.4],
    ],
    {
      color: CANTOS,
      dibujo: { cual: 'empedrado', eje: [coordenada([84.1, -235.7]), coordenada([80, -241])] },
    },
  ),
  ...camino(
    'del-colegio',
    [
      [43.5, -248.6],
      [47.6, -246],
      [60, -241.4],
      [80, -238.4],
      [84.4, -236.4],
    ],
    3.4,
  ),
  ...camino(
    'bajada',
    [
      [82, -257.6],
      [87, -268],
      [98, -283],
    ],
    4.4,
  ),
  ...escalera('bajada', BAJADA, {
    cual: 'empedrado',
    eje: [coordenada([80, -240]), coordenada([82, -258])],
  }),
  zona('murete-del-jardin', 'piedra', orillas(BORDE_DEL_JARDIN, 0.4), {
    nivel: 0.36,
    ...DE_PIEDRA,
  }),
];

export const AGUA = 0x5f6a58;
export const NIVEL_DEL_AGUA = -8.6;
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

/** El camino empedrado que corre junto al puente hasta el de la Custodia. */
const SENDERO_ORIENTAL: readonly Metros[] = [
  [142.2, -227.5],
  [141.3, -240],
  [140.9, -252],
  [142.8, -262],
  [148, -274],
  [153.6, -283],
  [155.57, -290.4],
];

const sendero = (eje: readonly Metros[], ancho: number): Sendero => ({
  trazado: eje.map(coordenada),
  ancho,
});
/** Por dónde se pasea: la plaza, alrededor del cuadro de pasto, y el camino que va a la Custodia. */
export const senderosDelHumilladero: readonly Sendero[] = [
  sendero(
    [
      [124.4, -236.3],
      [131.4, -236.3],
    ],
    2.6,
  ),
  sendero(
    [
      [131.7, -243],
      [131.7, -271],
    ],
    1.2,
  ),
  sendero(
    [
      [126.4, -265.5],
      [131, -265.5],
    ],
    3.4,
  ),
  sendero(
    [
      [157, -216.6],
      [146, -224],
    ],
    3,
  ),
  sendero(SENDERO_ORIENTAL, 3),
];

export const suelosDelHumilladero: readonly Suelo[] = [
  ...camino('oriente', SENDERO_ORIENTAL, 3.6),
  ...caminoDeAbajo(),
  ...caminosDelColegio,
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
  // Los andenes de la calle 2 llegan hasta las casas y el muro. Se meten un poco: las puertas van hundidas.
  zona('anden-norte-del-oriente', 'anden', [
    [170.4, -220.2],
    [193.8, -211.8],
    [205.05, -207.75],
    [214.35, -204.45],
    [232.1, -201.05],
    [229.6, -195.3],
    [164, -214.4],
    [165, -218],
  ]),
  zona('anden-sur-del-oriente', 'anden', [
    [158.4, -211],
    [164, -214.4],
    [203, -203],
    [200.95, -197.9],
    [183.5, -203.95],
  ]),
  zona(
    'orilla-del-empedrado',
    'piedra',
    orillas(
      [
        [159.7, -219],
        [151.3, -224.5],
        [147.3, -228.9],
      ],
      0.3,
    ),
    LOSA_DE_PIEDRA,
  ),
  // Donde muere la calle 2.
  zona(
    'empedrado-del-oriente',
    'piedra',
    [
      [160, -218.9],
      [158.2, -212.8],
      [157.4, -213.6],
      [142, -216.6],
      [139.7, -216.6],
      [139.7, -230],
      [141, -230],
      [147.4, -228.8],
      [151.4, -224.4],
    ],
    {
      color: CANTOS,
      dibujo: { cual: 'empedrado', eje: [coordenada([160, -216]), coordenada([141, -222])] },
    },
  ),
  ...plaza,
  ...bajoLosArcos,
  ...gradasDelArco,
  ...graderia,
  ...cierre,
  ...escaleraAncha,
  murete,
  ...talud,
  ...terrazaDelColegio,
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
    { cota: 0, color: CANTOS, dibujo: { cual: 'empedrado' } },
  ),
  ...caminoAlto(),
  // Después del camino: si no, él lo cortaría en la esquina.
  ...bordeDelMuro(),
  ...escalera('escalera-oriental', ESCALERA_ORIENTAL, DE_PIEDRA.dibujo),
  ...macizoDelAla,
  zona('rio-molino', 'agua', orillas(RIO, ANCHO_DEL_RIO, { alFinal: seCierra }), {
    cota: NIVEL_DEL_AGUA,
    color: AGUA,
  }),
];

/** El pretil de piedra que cierra lo de arriba. Queda abierto en el puente y en la escalera. */
function bordeDelMuro(): Suelo[] {
  const pretiles: readonly (readonly Metros[])[] = [
    [
      [127, -219.2],
      [129.3, -216],
      [134.1, -216.1],
    ],
    [MURO_ORIENTAL[1], [177.9, -190.5]],
  ];
  const [[x0, z0], [x1, z1]] = MURO_ORIENTAL;
  const en = (parte: number): Metros => [x0 + (x1 - x0) * parte, z0 + (z1 - z0) * parte];
  const almenas = ALMENAS.flatMap((alto, i): [readonly Metros[], number][] => {
    const [a, b] = [i / ALMENAS.length, (i + 1) / ALMENAS.length];
    // Cada una termina en un diente más bajo.
    const diente = b - 0.03;
    return [
      [[en(a), en(diente + 0.004)], alto],
      [[en(diente), en(b)], alto - 0.35],
    ];
  });
  const bajos = [
    ...pretiles.map((eje) => [eje, ALTO_DEL_PRETIL] as const),
    // El que va junto al jardín de la plaza, que queda más abajo.
    [
      [[104.4, GRADAS_ALTAS.cima], ...PRETIL_ALTO],
      GRADAS_ALTAS.arriba + ALTO_DEL_PRETIL + 0.1,
    ] as const,
    [[...MURO_ALTO, [97.6, GRADAS_ALTAS.cima]], SOBRE_LA_PLAZA] as const,
  ];
  const muros = [...bajos, ...almenas];
  return muros.flatMap(([eje, alto], i) =>
    engrosar([eje.map(punto)], 0.5, 'rectas').map(
      (anillo): Suelo => ({
        id: `humilladero-pretil-${i + 1}`,
        superficie: 'piedra',
        contorno: anillo.map(proyeccion.aCoordenada),
        cota: alto,
        color: i < bajos.length ? MURO : MURO_ORIENTAL_OSCURO,
        dibujo: { cual: 'mamposteria', costados: true },
      }),
    ),
  );
}

/** El que llega a la plaza por el lado del río, con su bordillo de piedra y unos quiebres de cemento muy bajos. */
function caminoDeAbajo(): Suelo[] {
  const eje: readonly Metros[] = [
    [46.5, -280.6],
    [51, -279.5],
    [79, -279.5],
    [100, -285.4],
  ];
  const ancho = 4.6;
  return [
    ...camino('de-abajo', eje, ancho),
    ...[-1, 1].map((lado) =>
      zona(
        `bordillo-de-abajo-${lado < 0 ? 'norte' : 'sur'}`,
        'piedra',
        orillas(
          [
            [55, -279.5 + (lado * ancho) / 2],
            [79 - lado * 0.3, -279.5 + (lado * ancho) / 2],
            [99 - lado * 0.6, -285.1 + (lado * ancho) / 2],
          ],
          0.3,
        ),
        { nivel: 0.14, ...LOSA_DE_PIEDRA },
      ),
    ),
    ...[60, 69, 78].map((x) =>
      zona(
        `quiebre-${x}`,
        'piedra',
        [
          [x, -279.5 - ancho / 2],
          [x + 0.35, -279.5 - ancho / 2],
          [x + 0.35, -279.5 + ancho / 2],
          [x, -279.5 + ancho / 2],
        ],
        { nivel: 0.05, color: 0xa39d92 },
      ),
    ),
  ];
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
        [128, -214.5],
      ],
      3.4,
    ),
  ];
  return partes.map((parte) => ({ ...parte, cota: 0 }));
}

/** Metros del borde de una calle hasta donde llega el pasto: ahí van el bordillo y el andén. */
const HASTA_EL_PASTO = 1.7;

/** El prado que cubre todo lo que no es calle, de la carrera 8 a la 5 y hasta el barrio Bolívar. */
export const laderaDelMolino = (vias: readonly Via[]): Suelo[] => [
  ...prado('ladera', vias, [LADERA.map(punto)]),
  ...prado('prado-del-oriente', vias, [PRADO_DEL_ORIENTE.map(punto)], CESPED_VERDE),
];

/** Pasto en esos contornos, menos las calles con su andén. */
export function prado(
  id: string,
  vias: readonly Via[],
  contornos: readonly (readonly Punto[])[],
  cesped: Pick<Suelo, 'color' | 'dibujo'> = CESPED,
): Suelo[] {
  const deCarros = vias.filter(({ superficie = 'calzada' }) => superficie === 'calzada');
  const calles = deCarros.flatMap(({ trazado, ancho }) =>
    engrosar([trazado.map(proyeccion.aMetros)], ancho + HASTA_EL_PASTO * 2),
  );
  const anillos = restar(contornos, calles);
  const adentroDe = (hueco: readonly Punto[]) =>
    anillos.filter((otro) => otro !== hueco && hueco[0] && rodea(otro, hueco[0]));
  return anillos
    .filter((anillo) => adentroDe(anillo).length === 0)
    .map((anillo, i) => ({
      id: `humilladero-${id}-${i + 1}`,
      superficie: 'pasto',
      contorno: anillo.map(proyeccion.aCoordenada),
      huecos: anillos
        .filter((otro) => adentroDe(otro).includes(anillo))
        .map((hueco) => hueco.map(proyeccion.aCoordenada)),
      ...cesped,
    }));
}

/** Del puente a la carrera 5 y del muro al río: el cambio de verde queda en el agua y bajo los arcos. */
const PRADO_DEL_ORIENTE: readonly Metros[] = [
  [136, -216],
  [134.8, -276],
  ...RIO.filter(([x]) => x > 135),
  [240, -292],
  [226, -196],
];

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
