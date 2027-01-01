import { readFile } from 'node:fs/promises';
import type { Plugin } from 'vite';

/** Las formas de pintar de Three.js que usa el juego, por su nombre en `ShaderLib`. Lo demás no se baja. */
const SE_USAN: Readonly<Record<string, string>> = {
  basic: 'meshbasic',
  lambert: 'meshlambert',
  depth: 'depth',
  distance: 'distance',
};
/** Lo que pide alguno de los programas que se quitan. `ShaderMaterial` trae el suyo y no está aquí. */
const PIDE_OTRO =
  /\b(?:Mesh(?!Basic|Lambert|Depth|Distance)\w+Material|(?:Points|Sprite|Shadow|LineDashed)Material|PMREMGenerator|CubeTexture\w*|envMap)\b|\.environment\b/;

const THREE = /\/three\/build\/three\.module\.js$/;
const DE_THREE = /\/three\/build\//;
const TEXTO = /^(?:var|const) ([\w$]+) = ("(?:[^"\\]|\\.)*");$/gm;
const TABLA = /^const ShaderChunk = \{([^}]*)\};$/m;
/** Solo la lee el material físico. */
const LUZ_DEL_FISICO = /^const DATA = new Uint16Array\( \[[^\]]*\] \);$/m;
/** Así la tarjeta se queja, en vez de no pintar nada. */
const QUITADO = '"#error quitado en herramientas/three.ts"';
/** Un trozo que pide el código mismo de Three.js, al armar cualquier programa. */
const PEDIDO_A_MANO = /\bShaderChunk\[ ?'(\w+)' ?\]/g;
const PEDIDO = /#include <(\w+)>/g;

/** Los trozos de programa que trae Three.js: cómo se llama cada uno y qué dice. */
export function leerTrozos(codigo: string): ReadonlyMap<string, string> {
  const textos = new Map(
    [...codigo.matchAll(TEXTO)].map(([, variable = '', texto = '']) => [variable, texto]),
  );
  const [, tabla = ''] = TABLA.exec(codigo) ?? [];
  return new Map(
    [...tabla.matchAll(/(\w+): ([\w$]+)/g)].map(([, nombre = '', variable = '']) => {
      const texto = textos.get(variable);
      if (texto === undefined) throw new Error(`Three.js cambió: no se halla el trozo ${nombre}`);
      return [nombre, JSON.parse(texto)];
    }),
  );
}

/** Los trozos de las formas que se usan y los que pide el código de Three.js, con todos los que piden por dentro. */
export function losQueSeUsan(codigo: string): ReadonlySet<string> {
  const trozos = leerTrozos(codigo);
  const hacenFalta = new Set<string>();
  const sumar = (nombre: string) => {
    if (hacenFalta.has(nombre)) return;
    const texto = trozos.get(nombre);
    if (texto === undefined) throw new Error(`Three.js cambió: no trae el trozo ${nombre}`);
    hacenFalta.add(nombre);
    for (const [, otro = ''] of texto.matchAll(PEDIDO)) sumar(otro);
  };
  for (const forma of Object.values(SE_USAN)) {
    sumar(`${forma}_vert`);
    sumar(`${forma}_frag`);
  }
  const sinTextos = codigo.replace(TEXTO, '');
  for (const pedido of [PEDIDO_A_MANO, PEDIDO]) {
    for (const [, nombre = ''] of sinTextos.matchAll(pedido)) sumar(nombre);
  }
  return hacenFalta;
}

/** Three.js sin el texto de los programas que el juego no usa. El código queda igual. */
export function aligerarThree(codigo: string): string {
  const trozos = leerTrozos(codigo);
  const hacenFalta = losQueSeUsan(codigo);
  if (hacenFalta.size === trozos.size || !LUZ_DEL_FISICO.test(codigo)) {
    throw new Error('Three.js cambió: no se halla lo que sobra');
  }
  const sobran = new Set(
    [...trozos].flatMap(([nombre, texto]) => (hacenFalta.has(nombre) ? [] : [texto])),
  );
  return codigo
    .replace(TEXTO, (linea, variable: string, texto: string) =>
      sobran.has(JSON.parse(texto)) ? `const ${variable} = ${QUITADO};` : linea,
    )
    .replace(LUZ_DEL_FISICO, 'const DATA = new Uint16Array( 0 );');
}

/** Lo primero que usa ese código y ya no se baja, si usa algo. */
export function loQueFalta(codigo: string, hay: ReadonlySet<string>): string | undefined {
  const pedidos = [...codigo.matchAll(PEDIDO)].map(([, nombre = '']) => nombre);
  const formas = [...codigo.matchAll(/\bShaderLib\.(\w+)/g)].map(([, nombre = '']) => nombre);
  return (
    PIDE_OTRO.exec(codigo)?.[0] ??
    pedidos.find((nombre) => !hay.has(nombre)) ??
    formas.find((nombre) => !(nombre in SE_USAN))
  );
}

/**
 * Quita de Three.js, solo al publicar, los programas que el juego no usa: son texto, y el empaquetador no sabe que
 * sobran. Detiene la compilación si alguien empieza a usar uno.
 */
export const aligerarThreeAlPublicar = (): Plugin => {
  const usos = new Map<string, string>();
  return {
    name: 'aligerar-three',
    apply: 'build',
    applyToEnvironment: ({ name }) => name === 'client',
    transform(codigo, id) {
      if (THREE.test(id)) return { code: aligerarThree(codigo), map: null };
      if (!DE_THREE.test(id)) usos.set(id, codigo);
      return null;
    },
    async buildEnd(error) {
      if (error) return;
      const three = [...this.getModuleIds()].find((id) => THREE.test(id));
      if (!three) this.error('No se halló Three.js');
      const hay = losQueSeUsan(await readFile(three, 'utf8'));
      for (const [id, codigo] of usos) {
        const falta = loQueFalta(codigo, hay);
        if (falta) {
          this.error(`${id} usa ${falta}, que se quita de la descarga en herramientas/three.ts`);
        }
      }
    },
  };
};
