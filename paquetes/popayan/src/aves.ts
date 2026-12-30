import { type Ave, type Coordenada, crearProyeccion, type Parada } from '@popatown/core';
import { arbolesDelMolino } from './arboles/molino.ts';
import { arboles } from './arboles/parque-caldas.ts';
import { objetos } from './objetos/parque-caldas.ts';
import { ORIGEN } from './origen.ts';

// Las cuatro tienen registros en el centro; las fuentes están en CREDITOS.md. El largo sale de ellas. Las
// demás medidas, por dónde andan y cada cuánto salen es estimado. Para agregar otra basta con su receta.

const { aCoordenada, aMetros } = crearProyeccion(ORIGEN);
const en = (x: number, z: number) => aCoordenada({ x, z });

/** Aclara a las 5:45 y a las 6:15 de la tarde se va la luz. */
const DE_DIA = { desde: 5.9, hasta: 18.1 } as const;

interface Puesto {
  readonly en: Coordenada;
  readonly altura: number;
  readonly escondida?: boolean;
}

/** Entre las hojas de un árbol. */
const arbol = (id: string): Puesto => {
  const uno = [...arboles, ...arbolesDelMolino].find((otro) => otro.id === id);
  if (!uno) throw new Error(`No existe el árbol ${id}`);
  const { alturaLibre, altura } = uno;
  return {
    en: uno.en,
    altura: alturaLibre + Math.min((altura - alturaLibre) * 0.35, 2.5),
    escondida: true,
  };
};
/** En la punta de un farol del parque. */
const farol = (numero: number): Puesto => {
  const uno = objetos.find(({ id }) => id === `farol-parque-${numero}`);
  if (!uno) throw new Error(`No existe el farol ${numero}`);
  return { en: uno.en, altura: uno.modelo === 'farol-esfera' ? 4.18 : 4.38 };
};
/** En los faroles del occidente del Puente del Humilladero, contando desde el pasto. */
const FAROLES_DEL_PUENTE = {
  sur: { en: en(133.51, -242), altura: 8.59 },
  medio: { en: en(132.71, -263.6), altura: 8.33 },
  norte: { en: en(132.9, -296), altura: 9.07 },
} as const satisfies Record<string, Puesto>;

/** Arma las paradas con el camino de cada ave. En cada una mira hacia la que sigue. */
function recorrer(...caminos: readonly (readonly Puesto[])[]): Parada[] {
  const [primero = []] = caminos;
  return primero.map(({ escondida = false }, i) => ({
    escondida,
    puestos: caminos.flatMap((camino) => {
      const [puesto, sigue] = [camino[i], camino[(i + 1) % camino.length]];
      if (!puesto || !sigue) return [];
      const [de, a] = [aMetros(puesto.en), aMetros(sigue.en)];
      const giro = (Math.atan2(a.x - de.x, de.z - a.z) * 180) / Math.PI;
      return [{ en: puesto.en, altura: puesto.altura, giro }];
    }),
  }));
}

/** *Momotus aequatorialis*. Poco frecuente: sale una o dos veces en un día del juego. */
const barranquero = {
  cuerpo: {
    largo: 0.47,
    envergadura: 0.46,
    grueso: 0.042,
    cabeza: 0.029,
    pico: { largo: 0.036, grueso: 0.01 },
    cola: { largo: 0.27, ancho: 0.062, forma: 'raquetas' },
    ala: { ancho: 0.1, afilada: 0.1 },
    patas: 0.03,
    colores: {
      lomo: 0x3a8a48,
      pecho: 0x6f9a45,
      vientre: 0x86a04a,
      alas: 0x2f7f55,
      puntaDeAlas: 0x2b6f95,
      cola: 0x2b7f8f,
      raquetas: 0x1f4a94,
      pico: 0x1d1b1a,
      patas: 0x4a4540,
      garganta: 0x4f9a50,
      antifaz: 0x17171a,
      ceja: 0x35b5e0,
      gorro: 0x1a1a1f,
    },
  },
  aumento: 1.5,
  velocidad: 7,
  aleteo: { ritmo: 5, fuerza: 0.8, tanda: 1.1, parte: 0.65, planeo: 0.05 },
  horario: DE_DIA,
} as const satisfies Partial<Ave>;

const delBarranquero = {
  clase: 'posa',
  cada: [25, 50],
  escondida: [200, 420],
  susto: 7,
  // Más levantado, la cola se metería en el globo del farol.
  erguida: 40,
  // Mueve la cola como un péndulo.
  colea: { hacia: 'lados', grados: 32, segundos: 1.5 },
} as const;

export const aves: readonly Ave[] = [
  {
    id: 'barranquero-del-parque',
    ...barranquero,
    rutina: {
      ...delBarranquero,
      paradas: recorrer([arbol('fro-6'), farol(22), arbol('fro-5'), farol(12)]),
    },
  },
  {
    id: 'barranquero-del-rio',
    ...barranquero,
    rutina: {
      ...delBarranquero,
      paradas: recorrer([
        // Al oriente del puente: al occidente la arboleda le cierra el paso.
        arbol('humilladero-prado-1'),
        // Junto al puente: por la mitad de la plaza se metería en la araucaria.
        FAROLES_DEL_PUENTE.norte,
        FAROLES_DEL_PUENTE.sur,
        FAROLES_DEL_PUENTE.medio,
        FAROLES_DEL_PUENTE.norte,
        arbol('humilladero-prado-3'),
      ]),
    },
  },
  {
    // El titiribí, *Pyrocephalus rubinus*: el macho, que es el rojo. Anda solo.
    id: 'titiribi',
    cuerpo: {
      largo: 0.14,
      envergadura: 0.245,
      grueso: 0.018,
      cabeza: 0.0135,
      pico: { largo: 0.012, grueso: 0.0035 },
      cola: { largo: 0.053, ancho: 0.026, forma: 'recta' },
      ala: { ancho: 0.05, afilada: 0.3 },
      patas: 0.014,
      colores: {
        lomo: 0x3b2c29,
        pecho: 0xe0241b,
        alas: 0x3b2c29,
        cola: 0x33271f,
        pico: 0x1b1716,
        patas: 0x2a2422,
        garganta: 0xe0241b,
        antifaz: 0x33241f,
        ceja: 0xe0241b,
        gorro: 0xe0241b,
      },
    },
    aumento: 1.8,
    velocidad: 6,
    aleteo: { ritmo: 9, fuerza: 0.95, tanda: 0.7, parte: 0.75, planeo: 0 },
    horario: DE_DIA,
    rutina: {
      clase: 'posa',
      cada: [12, 30],
      escondida: [170, 400],
      susto: 5,
      erguida: 45,
      colea: { hacia: 'arriba', grados: 12, segundos: 0.8 },
      paradas: recorrer([arbol('fro-2'), farol(7), farol(3), arbol('fro-10'), farol(9), farol(13)]),
    },
  },
  {
    // El bichofué, *Pitangus sulphuratus*. Andan en pareja.
    id: 'bichofues',
    cuerpo: {
      largo: 0.26,
      envergadura: 0.4,
      grueso: 0.033,
      cabeza: 0.025,
      pico: { largo: 0.028, grueso: 0.007 },
      cola: { largo: 0.085, ancho: 0.045, forma: 'recta' },
      ala: { ancho: 0.085, afilada: 0.2 },
      patas: 0.024,
      colores: {
        lomo: 0x7d5c37,
        pecho: 0xf7d21a,
        alas: 0x85552f,
        cola: 0x7a4f2c,
        pico: 0x181614,
        patas: 0x2a2624,
        garganta: 0xf6f3ea,
        antifaz: 0x1a1817,
        ceja: 0xf6f3ea,
        gorro: 0x1f1c1a,
      },
    },
    aumento: 1.5,
    velocidad: 7,
    aleteo: { ritmo: 7, fuerza: 0.85, tanda: 0.9, parte: 0.75, planeo: 0 },
    horario: DE_DIA,
    rutina: {
      clase: 'posa',
      cada: [15, 35],
      escondida: [190, 420],
      susto: 5,
      erguida: 40,
      paradas: recorrer(
        [arbol('fro-4'), farol(14), farol(10), farol(14)],
        [arbol('ral-1'), farol(15), farol(11), farol(15)],
      ),
    },
  },
  {
    // *Pygochelidon cyanoleuca*, la golondrina azul y blanca.
    id: 'golondrinas',
    cuerpo: {
      largo: 0.12,
      envergadura: 0.27,
      grueso: 0.016,
      cabeza: 0.013,
      pico: { largo: 0.006, grueso: 0.004 },
      cola: { largo: 0.045, ancho: 0.044, forma: 'horqueta' },
      ala: { ancho: 0.048, afilada: 0.95 },
      patas: 0.008,
      colores: {
        lomo: 0x2c3c5c,
        pecho: 0xf7f5ee,
        alas: 0x2c3c5c,
        cola: 0x2c3c5c,
        pico: 0x23211f,
        patas: 0x23211f,
        garganta: 0xf7f5ee,
      },
    },
    aumento: 2.2,
    velocidad: 9,
    aleteo: { ritmo: 6, fuerza: 0.7, tanda: 1.7, parte: 0.6, planeo: -0.08 },
    horario: { desde: 6, hasta: 17.75 },
    rutina: {
      clase: 'cruza',
      cantidad: [5, 9],
      altura: [25, 30],
      cada: [90, 240],
      // Por donde corren las calles.
      rumbo: 108.7,
      desvio: 8,
      // El parque, visto por encima de la Catedral, y el Puente del Humilladero.
      sitios: [en(20, 70), en(137, -262)],
      llegada: 90,
      vueltas: [2, 4],
      radio: [10, 15],
      separacion: [16, 7, 4],
      quiebro: 2.2,
    },
  },
];
