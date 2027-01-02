import { type Eleccion, leerEleccion } from '@popatown/core';
import { vestuario } from '@popatown/popayan/vestuario';
import { campo } from './campo.ts';

/** Lo que alguien deja ver de sí. El juego lo revisa para ayudar; la sala, porque no se puede confiar en el juego. */
export interface Presentacion {
  readonly apodo: string;
  /** Sin @. Lo escribió la persona: nadie comprobó que sea suyo. */
  readonly instagram?: string;
  /** Cómo se ve, si lo escogió. Solo con claves del vestuario. */
  readonly personaje?: Eleccion;
}

/** Letras de un apodo. */
export const LARGO_DE_APODO = { minimo: 2, maximo: 16 } as const;

/** Solo estas: así no pasan letras invisibles ni de otros alfabetos que se ven iguales. */
const DE_APODO = /^[a-zA-ZÀ-ÖØ-öø-ÿ0-9 ._-]+$/;
const ALGUNA_LETRA = /[a-zA-ZÀ-ÖØ-öø-ÿ]/;
const ENLACE =
  /(^|[^a-z])(www|https?)[ .]|[ ._-]*\.(com|co|net|org|io|me|ly|gg|tv|app|xyz|info|link|site|online|shop|store|club|es|mx|ru)(?![a-zà-ÿ])/i;
/** Como las pide Instagram. Además, uno de solo puntos llevaría a otra página. */
const DE_INSTAGRAM = /^(?!\.)(?!.*\.\.)[a-z0-9._]{1,30}(?<!\.)$/;
const ENLACE_A_INSTAGRAM = /^(www\.|instagram\.com)/;

/** El apodo limpio, o nada si no sirve. */
export function leerApodo(dato: unknown): string | undefined {
  if (typeof dato !== 'string' || dato.length > 100) return undefined;
  const apodo = dato.normalize('NFC').replace(/ +/g, ' ').replace(/^ | $/g, '');
  const { minimo, maximo } = LARGO_DE_APODO;
  if (apodo.length < minimo || apodo.length > maximo) return undefined;
  if (!DE_APODO.test(apodo) || !ALGUNA_LETRA.test(apodo)) return undefined;
  return ENLACE.test(apodo) || esGrosero(apodo) ? undefined : apodo;
}

/** El usuario, sin @ y en minúsculas, o nada si no sirve. */
export function leerInstagram(dato: unknown): string | undefined {
  if (typeof dato !== 'string' || dato.length > 100) return undefined;
  const usuario = dato
    .replace(/^ +| +$/g, '')
    .replace(/^@/, '')
    .toLowerCase();
  if (!DE_INSTAGRAM.test(usuario) || ENLACE_A_INSTAGRAM.test(usuario)) return undefined;
  return esGrosero(usuario) ? undefined : usuario;
}

/** Nada si algo no sirve. Lo que traiga de más se queda por fuera. */
export function leerPresentacion(dato: unknown): Presentacion | undefined {
  const apodo = leerApodo(campo(dato, 'apodo'));
  if (apodo === undefined) return undefined;
  const [suyo, escogido] = [campo(dato, 'instagram'), campo(dato, 'personaje')];
  const instagram = leerInstagram(suyo);
  if (suyo !== undefined && instagram === undefined) return undefined;
  return {
    apodo,
    ...(instagram !== undefined && { instagram }),
    ...(escogido !== undefined && { personaje: leerEleccion(vestuario, escogido) }),
  };
}

/** Se reconocen aunque vayan dentro de otra palabra: ninguna corriente las trae. */
const DONDE_SEA = [
  'hijueput',
  'jueput',
  'hijodeput',
  'gonorrea',
  'malparid',
  'mierda',
  'pendej',
  'carechimb',
  'careverg',
  'guevon',
  'huevon',
  'maricon',
  'hitler',
];
/** Solo enteras: «computador», «Vergara», «vehículo», «Penélope» o «Maricarmen» son normales. */
const ENTERAS = [
  'puta',
  'puto',
  'hpta',
  'marica',
  'verga',
  'culo',
  'coño',
  'pene',
  'vagina',
  'tetas',
  'cabron',
  'pirobo',
  'piroba',
  'cacorro',
  'violador',
  'porno',
  'nazi',
];
/** Con qué se suele cambiar cada letra. */
const CAMBIOS: Readonly<Record<string, string>> = {
  a: '[a4]',
  b: '[bv8]',
  c: '[ck]',
  e: '[e3]',
  g: '[g9]',
  i: '[i1!y]',
  l: '[l1]',
  o: '[o0]',
  s: '[s5z]',
  t: '[t7]',
  u: '[uv]',
  v: '[vb]',
  z: '[zs]',
};

const conCambios = (palabra: string, entre: string) =>
  [...palabra].map((letra) => `${CAMBIOS[letra] ?? letra}+`).join(entre);
/** Entera también es con las letras separadas, en plural o con números al lado. */
const entera = (palabra: string) => `(?<![a-zñ])${conCambios(palabra, '[ ._-]*')}s*(?![a-zñ])`;
const GROSERIAS = new RegExp(
  [
    ...DONDE_SEA.map((palabra) => conCambios(palabra, '')),
    ...[...DONDE_SEA, ...ENTERAS].map(entera),
  ].join('|'),
);

const esGrosero = (texto: string) => GROSERIAS.test(sinTildes(texto.toLowerCase()));

/** La ñ se queda: sin ella, una grosería sería «cono». */
const sinTildes = (texto: string) =>
  texto.replace(/[^ñ]/g, (letra) => letra.normalize('NFD').replace(/\p{M}/gu, ''));
