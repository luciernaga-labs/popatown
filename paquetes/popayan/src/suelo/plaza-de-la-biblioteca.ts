import { crearProyeccion, engrosar, type Punto, type Rampa, type Suelo } from '@popatown/core';
import { ORIGEN } from '../origen.ts';
import { PLANTA } from './biblioteca.ts';
import { partirDondeCruza } from './cruces.ts';
import {
  CESPED,
  coordenada,
  DE_PIEDRA,
  GRADAS_ALTAS,
  type Metros,
  planoPor,
} from './humilladero.ts';

// La plaza empedrada al norte de la biblioteca, entre ella, las gradas que bajan al Humilladero y el patio del Museo
// Guillermo Valencia. Cómo es sale de fotos propias del proyecto, del 30 de diciembre de 2026. Los sitios se
// calcularon por perspectiva, con ±2 m.
//
// La plazoleta, el patio del museo y el puente están en cero, y la plaza queda más abajo que los tres. Las gradas
// largas se cuentan en una foto: son tres junto a la biblioteca y mueren hacia el norte. Que cuatro gradas atraviesan
// la carrera 6 lo contó Alejandro (31-12-2026); en la foto apenas asoman. Todas las alturas son estimadas. Lo que
// queda por debajo del terreno no trae costados: van en `caras-de-la-biblioteca.ts`.

const { aMetros } = crearProyeccion(ORIGEN);
const punto = ([x, z]: Metros): Punto => ({ x, z });

/** Metros desde un punto, a lo largo de una línea y hacia su derecha. */
export type EnLinea = (avance: number, aLaDerecha: number) => Metros;
export interface Linea {
  readonly en: EnLinea;
  readonly largo: number;
  /** Hacia dónde va, en grados: 0 es el norte y 90 el oriente. */
  readonly rumbo: number;
}
export const linea = ([x0, z0]: Metros, [x1, z1]: Metros): Linea => {
  const largo = Math.hypot(x1 - x0, z1 - z0);
  const [dx, dz] = [(x1 - x0) / largo, (z1 - z0) / largo];
  return {
    largo,
    rumbo: (Math.atan2(dx, -dz) * 180) / Math.PI,
    en: (avance, aLaDerecha) => [
      x0 + dx * avance - dz * aLaDerecha,
      z0 + dz * avance + dx * aLaDerecha,
    ],
  };
};

const [, , nororiente, noroccidente] = PLANTA.map(aMetros).map(({ x, z }): Metros => [x, z]);
if (!nororiente || !noroccidente) throw new Error('Falta el costado norte de la biblioteca');
/** El borde norte de la plataforma, desde la esquina de la plazoleta. La plaza queda a su derecha. */
export const BORDE_DE_LA_BIBLIOTECA = linea(nororiente, noroccidente);
const { en: juntoALaBiblioteca } = BORDE_DE_LA_BIBLIOTECA;

/** Lo que cierra el patio del museo. El patio queda a la derecha. Cada pedazo mide un número entero de tramos de reja. */
export const TRAMO_DE_REJA = 4.15;
const seguir = ([x, z]: Metros, [dx, dz]: Metros, tramos: number): Metros => {
  const largo = (tramos * TRAMO_DE_REJA) / Math.hypot(dx, dz);
  return [x + dx * largo, z + dz * largo];
};
const DESDE_EL_MUSEO: Metros = [126.6, -178.2];
const ESQUINA_DEL_PATIO = seguir(DESDE_EL_MUSEO, [0.32, -1], 4);
const FIN_DEL_PATIO = seguir(ESQUINA_DEL_PATIO, [0.6, -1], 3);
const PUNTA_DEL_PATIO = seguir(FIN_DEL_PATIO, [0.52, -1], 2);
const QUIEBRES_DE_LA_REJA = [DESDE_EL_MUSEO, ESQUINA_DEL_PATIO, FIN_DEL_PATIO, PUNTA_DEL_PATIO];
export const REJA_DEL_PATIO: readonly Linea[] = QUIEBRES_DE_LA_REJA.slice(1).map((hasta, i) =>
  linea(QUIEBRES_DE_LA_REJA[i] ?? hasta, hasta),
);

const CANTOS = 0x7f7f7d;
export const PIEDRA = 0x6b6a68;
const LOSA_CLARA = 0xa7a297;

const zona = (
  id: string,
  superficie: Suelo['superficie'],
  contorno: readonly Metros[],
  resto: Partial<Suelo> = {},
): Suelo =>
  partirDondeCruza({
    id: `plaza-biblioteca-${id}`,
    superficie,
    contorno: contorno.map(coordenada),
    cota: 0,
    ...resto,
  });
const franja = (id: string, eje: readonly Metros[], ancho: number, resto: Partial<Suelo>) =>
  engrosar([eje.map(punto)], ancho, 'rectas').map((anillo, i) =>
    zona(
      `${id}-${i + 1}`,
      'piedra',
      anillo.map(({ x, z }): Metros => [x, z]),
      resto,
    ),
  );
const rampa = (desde: Metros, alta: number, hasta: Metros, baja: number): Rampa => ({
  desde: { en: coordenada(desde), altura: alta },
  hasta: { en: coordenada(hasta), altura: baja },
});

const [PRIMERA] = REJA_DEL_PATIO;
if (!PRIMERA) throw new Error('Falta la reja del patio');

// --- Los niveles ---

/** Una altura en cada punto. Todas aquí son planos inclinados. */
export type Plano = (en: Metros) => number;
const plano = (...puntas: readonly [Alto, Alto, Alto]): Plano => {
  const [[x0, z0, y0], [x1, z1, y1], [x2, z2, y2]] = puntas;
  const area = (x1 - x0) * (z2 - z0) - (z1 - z0) * (x2 - x0);
  return ([x, z]) => {
    const parte1 = ((x - x0) * (z2 - z0) - (z - z0) * (x2 - x0)) / area;
    const parte2 = ((x1 - x0) * (z - z0) - (z1 - z0) * (x - x0)) / area;
    return y0 + (y1 - y0) * parte1 + (y2 - y0) * parte2;
  };
};
type Alto = readonly [x: number, z: number, altura: number];
const mas =
  (una: Plano, metros: number): Plano =>
  (en) =>
    una(en) + metros;
const comoCota = (una: Plano): Rampa => {
  const alto = (x: number, z: number): Alto => [x, z, una([x, z])];
  return planoPor(alto(110, -200), alto(130, -200), alto(110, -180));
};

/** Lo que sube cada grada de la plaza. */
export const CONTRAHUELLA = 0.13;
export const HUELLA = 0.4;
/** Las que atraviesan la carrera 6 y las largas que bajan de la losa al empedrado. */
const [ATRAVESADAS, LARGAS] = [4, 3];
export const FRANJA = -CONTRAHUELLA * ATRAVESADAS;

/** La línea de la primera grada: el costado norte de la biblioteca, seguido hasta la reja del museo. */
export const PRIMERA_GRADA = linea(noroccidente, nororiente);
/** Metros a lo largo de esa línea desde la esquina de la biblioteca, y hacia el norte. */
export const enLasAtravesadas: EnLinea = (avance, alNorte) =>
  PRIMERA_GRADA.en(PRIMERA_GRADA.largo + avance, -alNorte);
/** Hasta la reja, donde la tapa la base de piedra. */
export const LARGO_DE_LAS_ATRAVESADAS = 16.7;

/** El borde de la losa: arranca al pie de las gradas atravesadas y termina donde se junta con el empedrado. */
const ESQUINA_DE_LA_LOSA = enLasAtravesadas(0, HUELLA * (ATRAVESADAS - 1));
const BAJA: Metros = [127.1, -209];
export const BORDE_DE_LA_LOSA = linea(ESQUINA_DE_LA_LOSA, BAJA);

/** Al norte, la losa sube suave hasta el puente. */
const LARGO_DE_LA_SUBIDA = 7.4;
const [, SEGUNDA, TERCERA] = REJA_DEL_PATIO;
if (!SEGUNDA || !TERCERA) throw new Error('Falta la reja del patio');
const REJA_AL_SUBIR = SEGUNDA.en(SEGUNDA.largo - 1.2, 0);
const PIE_DE_LA_SUBIDA = linea(BAJA, REJA_AL_SUBIR);
const FIN = PIE_DE_LA_SUBIDA.en(0, -LARGO_DE_LA_SUBIDA);
const OTRO_FIN = PIE_DE_LA_SUBIDA.en(PIE_DE_LA_SUBIDA.largo, -LARGO_DE_LA_SUBIDA);
const subida = plano([...BAJA, FRANJA], [...REJA_AL_SUBIR, FRANJA], [...FIN, 0]);
/** Donde la reja llega al nivel del puente. */
const REJA_ARRIBA = (() => {
  const parte = subida(FIN_DEL_PATIO) / (subida(FIN_DEL_PATIO) - subida(PUNTA_DEL_PATIO));
  return TERCERA.en(TERCERA.largo * parte, 0);
})();
/** A qué altura queda la losa junto a la reja. */
export const alturaDeLaLosa: Plano = (en) => Math.min(Math.max(subida(en), FRANJA), 0);

/** Donde terminan las ocho gradas que suben del Humilladero, que son de `humilladero.ts`. */
export const CIMA = { occidente: GRADAS_ALTAS.x0, oriente: GRADAS_ALTAS.x1, z: GRADAS_ALTAS.cima };
const [CIMA_OCCIDENTE, CIMA_ORIENTE]: readonly [Metros, Metros] = [
  [CIMA.occidente, CIMA.z],
  [CIMA.oriente, CIMA.z],
];
const PUNTA_DEL_JARDIN: Metros = [127.4, -213.6];
/** El borde del jardín del norte, desde las gradas. */
export const BORDE_DEL_JARDIN_NORTE: readonly Metros[] = [
  CIMA_ORIENTE,
  [109.4, -205.7],
  [110.4, -208.8],
  PUNTA_DEL_JARDIN,
];
const OCCIDENTE_DE_LA_PUERTA = juntoALaBiblioteca(23.6, -0.05);
const [EN_LA_PUERTA, EN_LAS_GRADAS, EN_LA_ESQUINA] = [
  -0.2,
  GRADAS_ALTAS.arriba,
  FRANJA - CONTRAHUELLA * LARGAS,
];
/** El empedrado son cuatro planos que se juntan sin escalón, y lo más hondo es la esquina de la biblioteca. */
const junto = {
  losa: plano(
    [...CIMA_ORIENTE, EN_LAS_GRADAS],
    [...ESQUINA_DE_LA_LOSA, EN_LA_ESQUINA],
    [...BAJA, FRANJA],
  ),
  biblioteca: plano(
    [...CIMA_ORIENTE, EN_LAS_GRADAS],
    [...ESQUINA_DE_LA_LOSA, EN_LA_ESQUINA],
    [...OCCIDENTE_DE_LA_PUERTA, EN_LA_PUERTA],
  ),
  muro: plano(
    [...CIMA_ORIENTE, EN_LAS_GRADAS],
    [...CIMA_OCCIDENTE, EN_LAS_GRADAS],
    [...OCCIDENTE_DE_LA_PUERTA, EN_LA_PUERTA],
  ),
  jardin: plano(
    [...CIMA_ORIENTE, EN_LAS_GRADAS],
    [...BAJA, FRANJA],
    [...PUNTA_DEL_JARDIN, subida(PUNTA_DEL_JARDIN)],
  ),
};
/** A qué altura queda el empedrado al pie de la biblioteca, al del muro alto y al de las gradas largas. */
export const { biblioteca: alPieDeLaBiblioteca, muro: alPieDelMuro, losa: alPieDeLaLosa } = junto;

const EMPEDRADO = {
  color: CANTOS,
  dibujo: {
    cual: 'canto-de-rio',
    eje: [[100, -205] as const, [122, -197] as const].map(coordenada),
  },
} as const;
const empedrado: readonly Suelo[] = (
  [
    ['junto-a-la-losa', junto.losa, [CIMA_ORIENTE, ESQUINA_DE_LA_LOSA, BAJA]],
    [
      'junto-a-la-biblioteca',
      junto.biblioteca,
      [CIMA_ORIENTE, OCCIDENTE_DE_LA_PUERTA, juntoALaBiblioteca(0, -0.05), ESQUINA_DE_LA_LOSA],
    ],
    ['junto-al-muro', junto.muro, [CIMA_ORIENTE, CIMA_OCCIDENTE, OCCIDENTE_DE_LA_PUERTA]],
    ['junto-al-jardin', junto.jardin, [...BORDE_DEL_JARDIN_NORTE, BAJA]],
    ['que-sube', subida, [BAJA, PUNTA_DEL_JARDIN, [129.2, -215.8], FIN]],
  ] as const
).map(([id, altura, contorno]) =>
  zona(`empedrado-${id}`, 'piedra', contorno, { ...EMPEDRADO, cota: comoCota(altura) }),
);

// --- Las gradas y la franja de losa clara ---

export const CONCRETO = [0x8b8883, 0x827f7a] as const;
/** Metros a lo largo del borde de la losa donde el empedrado alcanza esa altura. */
const dondeMuere = (altura: number, afuera: number) => {
  const { en, largo } = BORDE_DE_LA_LOSA;
  const [a, b] = [alPieDeLaLosa(en(0, -afuera)), alPieDeLaLosa(en(largo, -afuera))];
  return (largo * (altura - a)) / (b - a);
};
/** Las gradas largas empiezan antes de la esquina de la losa, para que no quede un hueco contra el muro. */
export const ANTES_DE_LA_ESQUINA = -0.6;
export interface GradaLarga {
  readonly cota: number;
  /** Metros desde el borde de la losa hasta donde empieza y termina su huella. */
  readonly huella: readonly [number, number];
  /** Metros a lo largo del borde donde el empedrado la tapa, en cada orilla de la huella. */
  readonly muere: readonly [number, number];
}
/** Las que se ven: la última contrahuella llega al empedrado. */
export const gradasLargas: readonly GradaLarga[] = Array.from({ length: LARGAS - 1 }, (_, i) => {
  const cota = FRANJA - CONTRAHUELLA * (i + 1);
  const huella = [HUELLA * i, HUELLA * (i + 1)] as const;
  return { cota, huella, muere: [dondeMuere(cota, huella[0]), dondeMuere(cota, huella[1])] };
});

const DE_LOSA = {
  color: LOSA_CLARA,
  dibujo: { cual: 'losa', eje: [coordenada(ESQUINA_DE_LA_LOSA), coordenada(BAJA)] },
} as const;

const losaYGradas: readonly Suelo[] = [
  ...gradasLargas.map(({ cota, huella: [cerca, lejos], muere: [acaba, termina] }, i) => {
    const { en } = BORDE_DE_LA_LOSA;
    return zona(
      `grada-larga-${i + 1}`,
      'piedra',
      [
        en(ANTES_DE_LA_ESQUINA, -cerca),
        en(acaba, -cerca),
        en(termina, -lejos),
        en(ANTES_DE_LA_ESQUINA, -lejos),
      ],
      { cota, color: CONCRETO[i % 2] ?? CONCRETO[0] },
    );
  }),
  zona(
    'franja',
    'piedra',
    [
      ESQUINA_DE_LA_LOSA,
      enLasAtravesadas(LARGO_DE_LAS_ATRAVESADAS, HUELLA * (ATRAVESADAS - 1)),
      ESQUINA_DEL_PATIO,
      REJA_AL_SUBIR,
      BAJA,
    ],
    { ...DE_LOSA, cota: FRANJA },
  ),
  zona('subida-al-puente', 'piedra', [BAJA, REJA_AL_SUBIR, FIN_DEL_PATIO, REJA_ARRIBA, FIN], {
    ...DE_LOSA,
    cota: comoCota(subida),
  }),
  zona('punta-norte', 'piedra', [FIN, REJA_ARRIBA, PUNTA_DEL_PATIO, OTRO_FIN], {
    ...DE_LOSA,
    cota: 0,
  }),
  // Van después de la franja: su primera huella empieza en la línea de la biblioteca.
  ...Array.from({ length: ATRAVESADAS - 1 }, (_, i) =>
    zona(
      `grada-atravesada-${i + 1}`,
      'piedra',
      [
        enLasAtravesadas(0, HUELLA * i),
        enLasAtravesadas(LARGO_DE_LAS_ATRAVESADAS, HUELLA * i),
        enLasAtravesadas(LARGO_DE_LAS_ATRAVESADAS, HUELLA * (i + 1)),
        enLasAtravesadas(0, HUELLA * (i + 1)),
      ],
      { cota: -CONTRAHUELLA * (i + 1), color: CONCRETO[i % 2] ?? CONCRETO[0] },
    ),
  ),
];
/** El borde de arriba de cada contrahuella atravesada, con su altura y la de abajo. */
export const contrahuellasAtravesadas = Array.from({ length: ATRAVESADAS }, (_, i) => ({
  alNorte: HUELLA * i,
  arriba: -CONTRAHUELLA * i,
  abajo: -CONTRAHUELLA * (i + 1),
}));

/** La base de piedra que sostiene el patio del museo y su reja. La losa queda más abajo. */
export const BASE_DEL_PATIO = { alto: 0.04, afuera: 0.2, adentro: 0.6 } as const;
/** Metros desde el museo hasta donde empieza: antes, la plazoleta está al mismo nivel. */
export const COMIENZO_DE_LA_BASE = 2.4;
export const EJE_DE_LA_BASE: readonly Metros[] = [
  PRIMERA.en(COMIENZO_DE_LA_BASE, 0),
  ...QUIEBRES_DE_LA_REJA.slice(1),
];

// --- Junto a la biblioteca ---

const HUELLA_DE_LA_PUERTA = 0.35;
/** Metros a lo largo del borde. Entre los dos queda la entrada. */
export const JARDIN_DE_LAS_PALMAS = { desde: 0.25, hasta: 17.4, fondo: 3.4, sobre: 0.14 } as const;
export const ANCHO_DEL_BORDILLO = 0.25;
export const ENTRADA = { desde: 18, hasta: 23 };
/** Las gradas de la puerta, de abajo hacia arriba. La primera se entierra hacia el muro alto, donde el piso sube. */
export const GRADAS_DE_LA_PUERTA = [-0.2, 0, 0.2, 0.4].map((cota, i, todas) => ({
  cota,
  fondo: HUELLA_DE_LA_PUERTA * (todas.length - i),
}));
/** El muro alto de piedra que viene de las gradas. */
export const FIN_DEL_MURO = juntoALaBiblioteca(23.3, 0.1);

/** La base de piedra de la reja negra, un dedo por encima de la plataforma. */
export const BASE_DE_LA_REJA = { desde: 3, ancho: 0.36 } as const;
const ALTO_DE_LA_BASE = 0.68;

const deLaBiblioteca: readonly Suelo[] = [
  zona(
    'jardin-de-las-palmas',
    'pasto',
    [
      juntoALaBiblioteca(0, -0.05),
      juntoALaBiblioteca(0, JARDIN_DE_LAS_PALMAS.fondo),
      juntoALaBiblioteca(JARDIN_DE_LAS_PALMAS.hasta, JARDIN_DE_LAS_PALMAS.fondo),
      juntoALaBiblioteca(JARDIN_DE_LAS_PALMAS.hasta, -0.05),
    ],
    { ...CESPED, cota: comoCota(mas(alPieDeLaBiblioteca, JARDIN_DE_LAS_PALMAS.sobre)) },
  ),
  ...franja(
    'bordillo-de-las-palmas',
    [
      juntoALaBiblioteca(JARDIN_DE_LAS_PALMAS.desde, JARDIN_DE_LAS_PALMAS.fondo),
      juntoALaBiblioteca(JARDIN_DE_LAS_PALMAS.hasta, JARDIN_DE_LAS_PALMAS.fondo),
      juntoALaBiblioteca(JARDIN_DE_LAS_PALMAS.hasta, 0.2),
    ],
    ANCHO_DEL_BORDILLO,
    {
      cota: comoCota(mas(alPieDeLaBiblioteca, JARDIN_DE_LAS_PALMAS.sobre)),
      color: PIEDRA,
    },
  ),
  ...franja(
    'base-de-la-reja',
    [
      juntoALaBiblioteca(BASE_DE_LA_REJA.desde, 0),
      juntoALaBiblioteca(JARDIN_DE_LAS_PALMAS.hasta, 0),
    ],
    BASE_DE_LA_REJA.ancho,
    { ...DE_PIEDRA, cota: ALTO_DE_LA_BASE },
  ),
  ...GRADAS_DE_LA_PUERTA.map(({ cota, fondo }, i) =>
    zona(
      `grada-de-la-puerta-${i + 1}`,
      'piedra',
      [
        juntoALaBiblioteca(ENTRADA.desde, -0.05),
        juntoALaBiblioteca(ENTRADA.desde, fondo),
        juntoALaBiblioteca(ENTRADA.hasta, fondo),
        juntoALaBiblioteca(ENTRADA.hasta, -0.05),
      ],
      { cota, color: PIEDRA },
    ),
  ),
  ...franja('muro-alto', [[CIMA.occidente, CIMA.z - 0.25], FIN_DEL_MURO], 0.5, {
    ...DE_PIEDRA,
    cota: rampa([CIMA.occidente, CIMA.z], 2.1, FIN_DEL_MURO, 2.9),
  }),
];

/** Parejo de oriente a occidente, y sube con el empedrado hacia el puente. */
const jardinDelNorte = plano(
  [...CIMA_ORIENTE, EN_LAS_GRADAS + 0.08],
  [104.6, -218.4, EN_LAS_GRADAS + 0.08],
  [...PUNTA_DEL_JARDIN, subida(PUNTA_DEL_JARDIN) + 0.08],
);

function engrosarBase(): readonly Suelo[] {
  const { alto, afuera, adentro } = BASE_DEL_PATIO;
  return EJE_DE_LA_BASE.slice(1).map((hasta, i) => {
    const { en, largo } = linea(EJE_DE_LA_BASE[i] ?? hasta, hasta);
    return zona(
      `base-del-patio-${i + 1}`,
      'piedra',
      // Cada pedazo se mete en el siguiente: en los quiebres no queda una cuña.
      [en(0, -afuera), en(largo + 0.1, -afuera), en(largo + 0.1, adentro), en(0, adentro)],
      { ...DE_PIEDRA, cota: alto },
    );
  });
}

/** Donde se cruzan dos gana la última. Va después del Humilladero: tapa el prado que él deja aquí. */
export const suelosDeLaPlaza: readonly Suelo[] = [
  zona(
    'patio-del-museo',
    'pasto',
    [
      [124.4, -174.8],
      ...QUIEBRES_DE_LA_REJA,
      [143.4, -212.6],
      [160, -207.5],
      [166.2, -188.8],
      [163.4, -180.9],
      [154.8, -184],
      [148.5, -166.3],
    ],
    CESPED,
  ),
  ...empedrado,
  zona(
    'jardin-norte',
    'pasto',
    [...BORDE_DEL_JARDIN_NORTE, [129.2, -215.8], [127, -219], [106.2, -224], [104.6, -218.4]],
    { ...CESPED, cota: comoCota(jardinDelNorte) },
  ),
  ...franja('bordillo-del-norte', BORDE_DEL_JARDIN_NORTE, 0.3, {
    cota: comoCota(mas(junto.jardin, 0.14)),
    color: PIEDRA,
  }),
  // Primero lo de la biblioteca: las gradas largas se meten en la punta del jardín.
  ...deLaBiblioteca,
  ...losaYGradas,
  ...engrosarBase(),
];
