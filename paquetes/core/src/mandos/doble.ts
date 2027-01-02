import type { Toque } from './dedos.ts';

/** Milisegundos entre los dos, y puntos de la página que se pueden separar. */
const SEGUIDOS = 350;
const CERCA = 60;

/** Dice si un toque corto completa dos seguidos en el mismo sitio. El tercero empieza a contar otra vez. */
export function crearDobleToque(): (en: Toque, ahora: number) => boolean {
  let antes: { readonly en: Toque; readonly ahora: number } | undefined;
  return (en, ahora) => {
    const seguido =
      antes !== undefined &&
      ahora - antes.ahora <= SEGUIDOS &&
      Math.hypot(en.x - antes.en.x, en.y - antes.en.y) <= CERCA;
    antes = seguido ? undefined : { en, ahora };
    return seguido;
  };
}
