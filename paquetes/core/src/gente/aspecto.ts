import { crearAzar } from '../azar/azar.ts';
import type { Gente, Peinado, Personaje, Prenda, Ropa } from '../ciudad/contrato.ts';
import { type Caja, cajaDe, seTocan } from '../malla/cajas.ts';
import { metrosEntre } from '../mapa/medir.ts';
import type { Punto } from '../mapa/proyeccion.ts';
import type { Cuerpo } from './andar.ts';
import { PASO, repartirPuntos } from './linea.ts';
import type { Persona } from './persona.ts';

export interface Aspecto extends Cuerpo {
  /** Cuánto se ensanchan los brazos y las piernas: 1 es lo normal. */
  readonly grosor: number;
  /** De 0 a 1. */
  readonly barriga: number;
  /** Tamaño de la cabeza frente a la de un adulto de esa altura. */
  readonly cabeza: number;
  readonly piel: number;
  readonly pelo: number;
  readonly arriba: number;
  readonly abajo: number;
  readonly peinado: Peinado;
  readonly vello?: 'bigote' | 'barba';
  readonly gafas: boolean;
  readonly ropa: Ropa;
  readonly mangaLarga: boolean;
  readonly zapatos: number;
  readonly suela: number;
  readonly medias: number;
  /** De 0 a 1. */
  readonly curvas: number;
  readonly falda: boolean;
  readonly pantaloneta: boolean;
  readonly tocado?: { readonly tipo: 'gorra' | 'sombrero'; readonly color: number };
  readonly carga?: { readonly tipo: Carga; readonly color: number };
}

export type Carga = 'morral' | 'bolso' | 'delantal';

type Rango = readonly [minimo: number, maximo: number];

/**
 * Las contexturas y qué tan comunes son. El tronco cambia más que los brazos y las piernas: si todo
 * se ensancha igual, alguien grueso parece inflado. Son estimados.
 */
const CONTEXTURAS: readonly {
  readonly parte: number;
  readonly ancho: Rango;
  readonly grosor: Rango;
  readonly barriga: Rango;
}[] = [
  { parte: 0.28, ancho: [0.86, 0.95], grosor: [0.84, 0.94], barriga: [0, 0] },
  { parte: 0.37, ancho: [0.96, 1.06], grosor: [0.95, 1.05], barriga: [0, 0.2] },
  { parte: 0.2, ancho: [1.08, 1.17], grosor: [1.08, 1.18], barriga: [0.45, 0.75] },
  { parte: 0.15, ancho: [1.03, 1.12], grosor: [1.02, 1.1], barriga: [0.8, 1] },
];

/** Metros. Por debajo es un niño, y su cabeza se ve más grande. */
const ALTO_DE_NINO = 1.4;
const CABEZA_DE_NINO = 1.24;

export const esNino = ({ altura }: Pick<Personaje, 'altura'>) => altura < ALTO_DE_NINO;

const ZAPATOS = [0x2a2725];
const MEDIAS = [0xf0efea];
/** Unos zapatos claros o de color son tenis, y llevan suela blanca. */
const SUELA_BLANCA = 0xe9e6df;
const SUELA_OSCURA = 0x1f1c1b;
/** Qué parte de las camisas es de manga larga. */
const CAMISA_LARGA = 0.45;
/** Qué parte de quienes están solos y sin oficio mira el celular. */
const CON_CELULAR = 0.3;
/** Lo que no cabe debajo de una gorra se recoge. */
const BAJO_LA_GORRA: Readonly<Partial<Record<Peinado, Peinado>>> = {
  crespo: 'corto',
  copete: 'corto',
  mono: 'cola',
};

/** Metros: desde más lejos no se nota que dos personas llevan la misma ropa. */
const CERCA = 6;
const INTENTOS = 24;

interface Vestida {
  readonly persona: Persona;
  readonly aspecto: Aspecto;
}

/** Escoge cuerpo y ropa para cada quien. Quienes pueden cruzarse, entre ellos o con `otras`, no salen vestidos igual. */
export function vestir(
  { personajes, semilla }: Gente,
  personas: readonly Persona[],
  otras: readonly Vestida[] = [],
): Aspecto[] {
  const vestidas = [...otras];
  for (const persona of personas) {
    const personaje = personajes[persona.personaje];
    if (!personaje) throw new Error(`No existe el personaje ${persona.personaje}`);
    const { altura, colores, sombrero, falda = false } = personaje;
    const suerte = (uso: string) => crearAzar(semilla, uso, persona.id)();
    const entre = (uso: string, [minimo, maximo]: Rango) =>
      minimo + suerte(uso) * (maximo - minimo);
    const color = (uso: string, opciones: readonly number[]) => {
      const elegido = opciones[Math.floor(suerte(uso) * opciones.length)];
      if (elegido === undefined) throw new Error(`${persona.personaje} no tiene colores de ${uso}`);
      return elegido;
    };
    const lleva = (uso: string, prenda: Prenda | undefined) =>
      prenda && suerte(`lleva ${uso}`) < prenda.parte ? color(uso, prenda.colores) : undefined;

    const contextura = escogerContextura(suerte('contextura'));
    const gorra = sombrero ?? lleva('gorra', personaje.gorra);
    const carga = (['delantal', 'morral', 'bolso'] as const)
      .map((tipo) => ({ tipo, color: lleva(tipo, personaje[tipo]) }))
      .find((una): una is { tipo: Carga; color: number } => una.color !== undefined);
    const uno = <Opcion>(uso: string, opciones: readonly Opcion[], siNo: Opcion): Opcion =>
      opciones[Math.floor(suerte(uso) * opciones.length)] ?? siNo;
    const peinado = uno<Peinado>('peinado', personaje.peinados ?? [], 'corto');
    const ropa = uno<Ropa>('prenda', personaje.ropa ?? [], 'camiseta');
    const zapatos = color('zapatos', personaje.zapatos ?? ZAPATOS);
    const vello = velloDe(personaje, suerte('vello'));
    const cuerpo = {
      altura: altura * entre('altura', [0.945, 1.055]),
      ancho: entre('ancho', contextura.ancho),
      grosor: entre('grosor', contextura.grosor),
      barriga: entre('barriga', contextura.barriga),
      cabeza: altura < ALTO_DE_NINO ? CABEZA_DE_NINO : 1,
      // Con la edad los pasos se acortan, y una falda no deja abrirlos tanto.
      soltura:
        entre('soltura', [0.95, 1.05]) *
        (1 - 0.14 * (personaje.encorvado ?? 0)) *
        (falda ? 0.92 : 1),
      braceo: entre('braceo', [0.88, 1.1]),
      peinado: (gorra === undefined ? undefined : BAJO_LA_GORRA[peinado]) ?? peinado,
      ...(vello ? { vello } : {}),
      gafas: suerte('gafas') < (personaje.gafas ?? 0),
      ropa,
      mangaLarga:
        ropa === 'saco' ||
        ropa === 'chaqueta' ||
        (ropa === 'camisa' && suerte('manga') < CAMISA_LARGA),
      zapatos,
      suela: suelaDe(zapatos),
      medias: color('medias', personaje.medias ?? MEDIAS),
      curvas: personaje.curvas ?? 0,
      encorvado: personaje.encorvado ?? 0,
      manera: suerte('manera'),
      celular: estaDesocupada(persona) && altura >= ALTO_DE_NINO && suerte('celular') < CON_CELULAR,
      falda,
      pantaloneta: suerte('pantaloneta') < (personaje.pantaloneta ?? 0),
      ...(gorra === undefined
        ? {}
        : {
            tocado: { tipo: sombrero === undefined ? 'gorra' : 'sombrero', color: gorra } as const,
          }),
      ...(carga ? { carga } : {}),
    };
    const elegir = (intento: number): Aspecto => {
      const de = (uso: keyof typeof colores) => color(`${uso} ${intento}`, colores[uso]);
      return {
        ...cuerpo,
        piel: de('piel'),
        pelo: de('pelo'),
        arriba: de('arriba'),
        abajo: de('abajo'),
      };
    };
    let aspecto = elegir(0);
    for (let i = 1; i < INTENTOS; i++) {
      // Primero la ropa: saber si dos se cruzan tarda mucho más.
      const repite = (otra: Vestida) =>
        mismaRopa(otra.aspecto, aspecto) && puedenCruzarse(otra.persona, persona);
      if (!vestidas.some(repite)) break;
      aspecto = elegir(i);
    }
    vestidas.push({ persona, aspecto });
  }
  return vestidas.slice(otras.length).map(({ aspecto }) => aspecto);
}

function velloDe({ bigote = 0, barba = 0 }: Personaje, suerte: number): Aspecto['vello'] {
  if (suerte < bigote) return 'bigote';
  return suerte < bigote + barba ? 'barba' : undefined;
}

export const suelaDe = (zapatos: number) => (esOscuro(zapatos) ? SUELA_OSCURA : SUELA_BLANCA);

const esOscuro = (color: number) => Math.max(color >> 16, (color >> 8) & 0xff, color & 0xff) < 0x70;

/** Quien está en un sitio sin trabajar, conversar ni bailar. */
const estaDesocupada = (persona: Persona) =>
  persona.recorrido.tipo === 'sitio' &&
  !['rutina', 'charla', 'baile', 'compra'].some((oficio) => oficio in persona);

function escogerContextura(suerte: number) {
  let suma = 0;
  const elegida = CONTEXTURAS.find(({ parte }) => {
    suma += parte;
    return suerte < suma;
  });
  return elegida ?? { ancho: [1, 1], grosor: [1, 1], barriga: [0, 0] };
}

const mismaRopa = (a: Aspecto, b: Aspecto) => a.arriba === b.arriba && a.abajo === b.abajo;

/** A veces dice que sí de más, nunca de menos. */
function puedenCruzarse(una: Persona, otra: Persona): boolean {
  const [a, b] = [huellaDe(una.recorrido), huellaDe(otra.recorrido)];
  if (!seTocan(a.caja, b.caja)) return false;
  return a.puntos.some((punto) =>
    b.puntos.some((otro) => metrosEntre(punto, otro) < CERCA + SALTEADOS * PASO),
  );
}

/** De una ruta basta uno de cada tantos puntos. */
const SALTEADOS = 4;
const huellas = new WeakMap<Persona['recorrido'], { caja: Caja; puntos: readonly Punto[] }>();

/** Por dónde pasa alguien, a grandes rasgos. La comparten quienes van por la misma ruta. */
function huellaDe(recorrido: Persona['recorrido']) {
  const suya = huellas.get(recorrido);
  if (suya) return suya;
  const todos =
    recorrido.tipo === 'sitio'
      ? [recorrido]
      : (recorrido.linea?.puntos ?? repartirPuntos([recorrido.desde, recorrido.hasta], false));
  const { x0, x1, z0, z1 } = cajaDe(todos);
  const aire = CERCA / 2;
  const nueva = {
    caja: { x0: x0 - aire, x1: x1 + aire, z0: z0 - aire, z1: z1 + aire },
    puntos: todos.filter((_, i) => i % SALTEADOS === 0),
  };
  huellas.set(recorrido, nueva);
  return nueva;
}
