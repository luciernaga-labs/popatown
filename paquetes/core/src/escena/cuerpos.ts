import { type Material, type Matrix4, Vector3, type Vector3Like } from 'three';
import type { Hueso } from '../gente/andar.ts';
import type { Aspecto } from '../gente/aspecto.ts';
import { escogerOpciones } from './arcilla.ts';
import { crearCopia, crearCopias } from './copias.ts';
import { orientarHueso } from './huesos.ts';
import type { Escala, ModeloDeCuerpo } from './piezas.ts';

/** Una malla por parte del cuerpo, repetida para todos, y lo que cada quien pone en ellas. */
export function crearCuerpos(
  { partes, piezas }: ModeloDeCuerpo,
  material: Material,
  /** A cuántas personas les debe caber algo que solo llevan algunas. */
  cuantas: (lleva: (aspecto: Aspecto) => boolean) => number,
) {
  const cupos = new Map<string, number>();
  for (const { parte, par, lleva = () => true } of piezas) {
    const personas = cuantas(lleva);
    if (personas > 0) cupos.set(parte, (cupos.get(parte) ?? 0) + personas * (par ? 2 : 1));
  }
  const mallas = new Map(
    [...cupos].flatMap(([parte, cupo]) => {
      const suya = partes[parte];
      return suya
        ? [[parte, crearCopias(suya.malla, material, { cupo, conRasgos: true })] as const]
        : [];
    }),
  );
  const armar = (aspecto: Aspecto) =>
    piezas.flatMap(({ parte, par, lleva = () => true, opciones, colores, huesos, escala }) => {
      const [suya, copias] = [partes[parte], mallas.get(parte)];
      if (!suya || !copias || !lleva(aspecto)) return [];
      const puestas = escogerOpciones(suya, opciones?.(aspecto) ?? []);
      const copia = crearCopia(par ? 2 : 1, colores(aspecto), [
        puestas,
        aspecto.barriga,
        aspecto.curvas,
      ]);
      return [{ huesos, escala, copias, copia }];
    });
  return { mallas: [...mallas.values()], armar };
}

/** Las piezas de una persona, con la malla en la que va cada una. */
export type Armado = ReturnType<ReturnType<typeof crearCuerpos>['armar']>;

const estirar = new Vector3();

/** Pone una pieza en su hueso, corrido a donde esté la persona. */
export function acomodar(
  matriz: Matrix4,
  hueso: Hueso,
  altura: number,
  [ancho, alto, fondo]: Escala,
  corrido: Vector3Like,
): Matrix4 {
  orientarHueso(matriz, hueso).scale(estirar.set(altura * ancho, altura * alto, altura * fondo));
  const [x, y, z] = hueso.origen;
  return matriz.setPosition(x + corrido.x, y + corrido.y, z + corrido.z);
}
