import type { Detalle, Edificio, Estilo, Medida } from '../ciudad/contrato.ts';
import { esTela } from '../ciudad/tela.ts';
import type { Malla } from '../malla/malla.ts';
import type { Proyeccion } from '../mapa/proyeccion.ts';
import { armar } from '../objetos/modelo.ts';
import { copiarEnMuro } from './adorno.ts';
import { centroDe } from './detalle.ts';
import { conDetalles, partir } from './partes.ts';

/** Lo que mueve el viento en las fachadas. Va aparte de los muros para no cargarlos con estos datos. */
export interface Telas {
  readonly malla: Malla;
  /** Por vértice: metros de tela hasta la orilla cosida. En cero no se mueve. */
  readonly suelto: number[];
  /** Por vértice: x y z de la dirección que sale del muro hacia la calle. */
  readonly afuera: number[];
}

export function ponerTelas(
  { malla, suelto, afuera }: Telas,
  edificio: Edificio,
  estilo: Estilo,
  proyeccion: Proyeccion,
): void {
  const { fachada } = edificio;
  const acabados = fachada ? [fachada, ...(fachada.cuerpos ?? [])] : [];
  const todos = acabados.flatMap(({ frentes }) => frentes.flatMap(({ detalles = [] }) => detalles));
  if (!todos.some(tieneTelas)) return;
  for (const { tramo, detalles } of partir(edificio, estilo, proyeccion).flatMap(conDetalles)) {
    for (const detalle of detalles) {
      if (detalle.tipo !== 'adorno') continue;
      for (const tela of detalle.piezas.filter(esTela)) {
        const armada = armar([tela]);
        const metros = medirSuelto(tela.filas, armada);
        for (const en of detalle.en) {
          copiarEnMuro(malla, tramo, centroDe(tramo, en), detalle, armada);
          for (const uno of metros) {
            suelto.push(uno);
            afuera.push(tramo.n.x, tramo.n.z);
          }
        }
      }
    }
  }
}

const tieneTelas = (detalle: Detalle) => detalle.tipo === 'adorno' && detalle.piezas.some(esTela);

/**
 * Se mide sobre la propia fila. Dos franjas de una bandera comparten fila: si el mismo punto diera
 * otra medida en cada una, al moverse se abriría la costura.
 */
function medirSuelto(
  filas: readonly (readonly Medida[])[],
  { posiciones }: Pick<Malla, 'posiciones'>,
): number[] {
  const medidos = new Map<string, number>();
  for (const fila of filas) {
    let metros = 0;
    for (const [i, [x, y, z]] of fila.entries()) {
      const [ax, ay, az] = fila[i - 1] ?? [x, y, z];
      metros += Math.hypot(x - ax, y - ay, z - az);
      medidos.set(`${[x, y, z]}`, metros);
    }
  }
  return Array.from(
    { length: posiciones.length / 3 },
    (_, i) => medidos.get(`${posiciones.slice(i * 3, i * 3 + 3)}`) ?? 0,
  );
}
