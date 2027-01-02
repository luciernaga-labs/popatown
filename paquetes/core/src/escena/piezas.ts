import { CUERPO, type Hueso, type Postura } from '../gente/andar.ts';
import type { Aspecto } from '../gente/aspecto.ts';
import { sumar, type Vector } from '../malla/malla.ts';
import type { ParteDelCuerpo } from './arcilla.ts';
import type { Tres } from './copias.ts';
import { abrirFalda, crearPartesDeCerca } from './cuerpo.ts';
import { crearPartesDeLejos } from './cuerpoDeLejos.ts';

export type Escala = readonly [ancho: number, alto: number, fondo: number];

/** Qué hueso sigue cada parte, de qué colores es y quién la lleva. */
export interface Pieza<Parte extends string = string> {
  /** Varias piezas pueden usar la misma parte: salen en la misma llamada. */
  readonly parte: Parte;
  /** Si es un par, uno a cada lado. */
  readonly par?: true;
  readonly huesos: (postura: Postura) => readonly Hueso[];
  readonly colores: (aspecto: Aspecto) => Tres;
  readonly opciones?: (aspecto: Aspecto) => readonly string[];
  readonly lleva?: (aspecto: Aspecto) => boolean;
  /** Cuánto se estira frente a la altura: 1 es lo normal. */
  readonly escala: (aspecto: Aspecto, postura: Postura) => Escala;
}

const deUnColor = (color: number): Tres => [color, color, color];
/** El fondo cambia menos que el ancho: así nadie parece un barril. */
const delTronco = ({ ancho }: Aspecto): Escala => [ancho, 1, 0.5 + ancho / 2];
const deExtremidad = ({ grosor }: Aspecto): Escala => [grosor, 1, grosor];
/** La pantaloneta va suelta: si queda al ras de la rodilla, el ruedo sale dentado. Bajo la falda no hay tela que abulte. */
const delMuslo = ({ grosor, falda, pantaloneta }: Aspecto): Escala => {
  const ancho = grosor * (falda ? 0.82 : pantaloneta ? 1.12 : 1);
  return [ancho, 1, ancho];
};
const igual = (): Escala => [1, 1, 1];
/** Quien es más grueso también lo es de cara. */
const deLaCabeza = ({ cabeza, barriga, grosor }: Aspecto): Escala => {
  const cachetes = 1 + barriga * 0.05 + Math.max(grosor - 1, 0) * 0.25;
  return [cabeza * cachetes, cabeza, cabeza * (1 + (cachetes - 1) / 2)];
};

const conPiernasDescubiertas = ({ falda, pantaloneta }: Aspecto) => falda || pantaloneta;
const deLaPierna = (aspecto: Aspecto): Tres =>
  conPiernasDescubiertas(aspecto)
    ? [aspecto.piel, aspecto.medias, aspecto.medias]
    : deUnColor(aspecto.abajo);
const delMusloDe = ({ falda, piel, abajo }: Aspecto): Tres => [abajo, falda ? piel : abajo, piel];
const delBrazo = ({ arriba, mangaLarga, piel }: Aspecto): Tres => [
  arriba,
  mangaLarga ? arriba : piel,
  piel,
];
const delAntebrazo = ({ arriba, mangaLarga, piel }: Aspecto): Tres => [
  mangaLarga ? arriba : piel,
  piel,
  piel,
];

const tronco = {
  parte: 'tronco',
  huesos: ({ tronco }) => [tronco],
  colores: ({ arriba, abajo, carga }) => [arriba, abajo, carga?.color ?? 0],
  opciones: ({ carga, ropa }) => [ropa, ...(carga ? [carga.tipo] : [])],
  escala: delTronco,
} as const satisfies Pieza;
/** Peinados que son pelo corto y algo más. */
const SOBRE_EL_CORTO: ReadonlySet<Aspecto['peinado']> = new Set([
  'medio',
  'largo',
  'cola',
  'mono',
  'trenzas',
]);
const cabeza = {
  parte: 'cabeza',
  huesos: ({ cabeza }) => [cabeza],
  colores: ({ piel, pelo, tocado }) => [piel, pelo, tocado?.color ?? 0],
  opciones: ({ peinado, tocado, gafas, vello }) => [
    ...(SOBRE_EL_CORTO.has(peinado) ? ['corto', peinado] : [peinado]),
    ...(tocado ? [tocado.tipo] : []),
    ...(gafas ? ['gafas'] : []),
    ...(vello ? [vello] : []),
  ],
  escala: deLaCabeza,
} as const satisfies Pieza;
const falda = {
  parte: 'falda',
  huesos: faldaDe,
  colores: ({ abajo }) => deUnColor(abajo),
  lleva: ({ falda }) => falda,
  escala: ({ ancho }, postura) => [ancho, 1, ancho * abrirFalda(postura)],
} as const satisfies Pieza;
const pie = {
  parte: 'pie',
  par: true,
  huesos: ({ pies }) => pies,
  colores: ({ zapatos, suela }) => [zapatos, suela, suela],
  opciones: ({ suela, zapatos }) => (suela === zapatos ? [] : ['cordones']),
  escala: igual,
} as const satisfies Pieza;

type ParteDeCerca = keyof ReturnType<typeof crearPartesDeCerca>;
const DE_CERCA: readonly Pieza<ParteDeCerca>[] = [
  tronco,
  cabeza,
  falda,
  {
    parte: 'muslo',
    par: true,
    huesos: ({ muslos }) => muslos,
    colores: delMusloDe,
    escala: delMuslo,
  },
  {
    parte: 'pierna',
    par: true,
    huesos: ({ piernas }) => piernas,
    colores: deLaPierna,
    opciones: (aspecto) => [conPiernasDescubiertas(aspecto) ? 'descubierta' : 'pantalon'],
    escala: deExtremidad,
  },
  pie,
  {
    parte: 'brazo',
    par: true,
    huesos: ({ brazos }) => brazos,
    colores: delBrazo,
    opciones: ({ mangaLarga }) => [mangaLarga ? 'larga' : 'corta'],
    escala: deExtremidad,
  },
  // Una por lado: solo una mano sostiene el celular.
  {
    parte: 'antebrazo',
    huesos: ({ antebrazos: [izquierdo] }) => [izquierdo],
    colores: delAntebrazo,
    opciones: ({ mangaLarga }) => (mangaLarga ? ['puno'] : []),
    escala: deExtremidad,
  },
  {
    parte: 'antebrazo',
    huesos: ({ antebrazos: [, derecho] }) => [derecho],
    colores: delAntebrazo,
    opciones: ({ mangaLarga, celular }) => [
      ...(mangaLarga ? ['puno'] : []),
      ...(celular ? ['celular'] : []),
    ],
    escala: deExtremidad,
  },
];

/** Los peinados que de lejos se ven igual que otro. */
const PEINADO_DE_LEJOS: Readonly<Partial<Record<Aspecto['peinado'], readonly string[]>>> = {
  crespo: ['corto'],
  copete: ['corto'],
  medio: ['corto', 'largo'],
  largo: ['corto', 'largo'],
  cola: ['corto', 'cola'],
  mono: ['corto', 'mono'],
  trenzas: ['corto'],
  calvo: [],
};
/** El tubo de lejos mide 1 de largo y de radio. */
const tubo =
  (radio: number, largo: number) =>
  ({ grosor }: Aspecto): Escala => [radio * grosor, largo, radio * grosor];

type ParteDeLejos = keyof ReturnType<typeof crearPartesDeLejos>;
const DE_LEJOS: readonly Pieza<ParteDeLejos>[] = [
  { ...tronco, opciones: ({ carga, ropa }) => [ropa, ...(carga ? [carga.tipo] : [])] },
  {
    ...cabeza,
    opciones: ({ peinado, tocado }) => [
      ...(PEINADO_DE_LEJOS[peinado] ?? [peinado]),
      ...(tocado ? [tocado.tipo] : []),
    ],
  },
  falda,
  {
    parte: 'miembro',
    par: true,
    huesos: ({ muslos }) => muslos,
    colores: delMusloDe,
    escala: (aspecto) => tubo(aspecto.falda ? 0.039 : 0.046, CUERPO.muslo)(aspecto),
  },
  {
    parte: 'miembro',
    par: true,
    huesos: ({ piernas }) => piernas,
    colores: deLaPierna,
    escala: (aspecto) =>
      tubo(conPiernasDescubiertas(aspecto) ? 0.029 : 0.035, CUERPO.pierna)(aspecto),
  },
  {
    parte: 'miembro',
    par: true,
    huesos: ({ brazos }) => brazos,
    colores: delBrazo,
    escala: tubo(0.034, CUERPO.brazo),
  },
  {
    parte: 'miembro',
    par: true,
    huesos: ({ antebrazos }) => antebrazos,
    colores: delAntebrazo,
    escala: tubo(0.0235, 0.215),
  },
  pie,
];

export type Nivel = 'cerca' | 'lejos';

/** Con qué se arma a alguien. */
export interface ModeloDeCuerpo {
  readonly partes: Readonly<Record<string, ParteDelCuerpo>>;
  readonly piezas: readonly Pieza[];
}

export const crearModeloDeCerca = (): ModeloDeCuerpo => ({
  partes: crearPartesDeCerca(),
  piezas: DE_CERCA,
});

/** Uno según lo lejos que esté. */
export const crearModelos = (): Readonly<Record<Nivel, ModeloDeCuerpo>> => ({
  lejos: { partes: crearPartesDeLejos(), piezas: DE_LEJOS },
  cerca: crearModeloDeCerca(),
});

/** Sigue a las dos piernas por igual: de pie cae derecha, y sentada descansa sobre ellas. */
function faldaDe({ sentada, tronco, muslos: [izquierdo, derecho] }: Postura): readonly Hueso[] {
  const promedio = (a: Vector, b: Vector): Vector => [
    (a[0] + b[0]) / 2,
    (a[1] + b[1]) / 2,
    (a[2] + b[2]) / 2,
  ];
  const suben = promedio(izquierdo.arriba, derecho.arriba);
  const [fx, , fz] = tronco.frente;
  // Al caminar la rodilla de adelante se dobla y el promedio se inclina: la tela casi no lo sigue.
  const inclinada = sentada ? 0 : (suben[0] * fx + suben[2] * fz) * 0.8;
  const arriba = sumar(suben, tronco.frente, -inclinada);
  return [
    {
      origen: tronco.origen,
      // Las dos piernas abiertas dan un promedio más corto que 1.
      arriba: sumar([0, 0, 0], arriba, 1 / Math.hypot(...arriba)),
      frente: sentada ? promedio(izquierdo.frente, derecho.frente) : tronco.frente,
    },
  ];
}
