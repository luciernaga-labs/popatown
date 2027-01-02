import { type Plugin, parseAst } from 'vite';

/** Los llama el navegador sin que nadie los nombre. `toJSON` no está: el juego no guarda objetos de ninguna librería. */
const DEL_NAVEGADOR = ['toString', 'valueOf', 'then', 'next', 'return', 'handleEvent'];
const NOMBRE = /[\p{L}_$][\p{L}\d_$]*/gu;

interface Nodo {
  readonly type: string;
  readonly start: number;
  readonly end: number;
  readonly [parte: string]: unknown;
}

interface Metodo {
  readonly nombre: string;
  readonly start: number;
  readonly end: number;
  /** Lo que nombra por dentro. Solo cuenta si alguien lo llama a él. */
  readonly nombra: ReadonlySet<string>;
}

const esNodo = (valor: unknown): valor is Nodo =>
  typeof valor === 'object' && valor !== null && 'type' in valor && typeof valor.type === 'string';

/** Todas las palabras de un código, también las de sus textos. */
export const palabrasDe = (codigo: string): string[] => codigo.match(NOMBRE) ?? [];

/** El nombre de un método de clase, si es uno que se puede quitar. */
function nombreDe({ type, kind, computed, key }: Nodo): string | undefined {
  if (type !== 'MethodDefinition' || kind === 'constructor' || computed || !esNodo(key)) return;
  return key.type === 'Identifier' ? String(key['name']) : undefined;
}

/** Anota lo que nombra un pedazo del código. Los métodos de sus clases van aparte, cada uno con lo suyo. */
function mirar(valor: unknown, nombra: Set<string>, metodos: Metodo[]): void {
  if (Array.isArray(valor)) {
    for (const uno of valor) mirar(uno, nombra, metodos);
    return;
  }
  if (!esNodo(valor)) return;
  const nombre = nombreDe(valor);
  if (nombre !== undefined) {
    const suyos = new Set<string>();
    mirar(valor['value'], suyos, metodos);
    metodos.push({ nombre, start: valor.start, end: valor.end, nombra: suyos });
    return;
  }
  if (valor.type === 'Identifier') nombra.add(String(valor['name']));
  const texto = valor.type === 'TemplateElement' ? JSON.stringify(valor['value']) : valor['value'];
  if (typeof texto === 'string') for (const palabra of palabrasDe(texto)) nombra.add(palabra);
  for (const parte of Object.values(valor)) {
    if (typeof parte === 'object') mirar(parte, nombra, metodos);
  }
}

/**
 * Quita los métodos de clase que nadie nombra: ni `afuera`, ni el resto del código, ni otro método que sí se use. Basta que
 * la palabra aparezca en cualquier parte, aunque sea en un texto, para dejarlos.
 */
export function podar(codigo: string, afuera: Iterable<string>): string {
  const nombra = new Set([...DEL_NAVEGADOR, ...afuera]);
  const metodos: Metodo[] = [];
  mirar(parseAst(codigo), nombra, metodos);
  let dudosos = metodos;
  for (let antes = Infinity; dudosos.length < antes; ) {
    antes = dudosos.length;
    dudosos = dudosos.filter((metodo) => {
      if (!nombra.has(metodo.nombre)) return true;
      for (const palabra of metodo.nombra) nombra.add(palabra);
      return false;
    });
  }
  // Uno que va dentro de otro se va con él: quitarlo antes correría el final del de afuera.
  const sobran = dudosos.filter(
    ({ start, end }) => !dudosos.some((otro) => otro.start < start && end < otro.end),
  );
  return sobran
    .toSorted((a, b) => b.start - a.start)
    .reduce((queda, { start, end }) => queda.slice(0, start) + queda.slice(end), codigo);
}

/**
 * Poda las clases de las librerías al publicar. El empaquetador quita una clase que nadie usa, pero no los métodos que
 * sobran de una que sí: no puede saber que nadie los llama.
 */
export const podarClases = (): Plugin => {
  const palabras = new Map<string, readonly string[]>();
  return {
    name: 'podar-clases',
    apply: 'build',
    applyToEnvironment: ({ name }) => name === 'client',
    transform: {
      order: 'post',
      handler(codigo, id) {
        palabras.set(id, [...new Set(palabrasDe(codigo))]);
        return null;
      },
    },
    renderChunk(codigo, { modules }) {
      if (!Object.keys(modules).some((id) => id.includes('/node_modules/'))) return null;
      const afuera = [...palabras].flatMap(([id, suyas]) => (id in modules ? [] : suyas));
      return { code: podar(codigo, afuera), map: null };
    },
  };
};
