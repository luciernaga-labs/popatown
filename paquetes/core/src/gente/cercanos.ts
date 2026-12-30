import type { Punto } from '../mapa/proyeccion.ts';
import { agrupar, type Caminante } from './persona.ts';
import { lejosDe } from './rutas.ts';

/** Metros que hay que moverse para volver a buscar. */
const PASO = 10;

/** Quiénes caminan cerca de un punto. */
export interface Cercanos {
  agregar(personas: readonly Caminante[]): void;
  /**
   * A lo sumo `cupo`, los de las rutas más cercanas. Un grupo sale completo o no sale. Devuelve la misma
   * lista mientras no cambie.
   */
  buscar(punto: Punto): readonly Caminante[];
}

/**
 * Así, dibujar cuesta igual con dos calles que con veinte. Como el lugar de cada quien sale del tiempo,
 * quien vuelve a entrar va donde debía ir.
 */
export function crearCercanos(radio: number, cupo: number): Cercanos {
  const grupos: ReturnType<typeof agrupar<Caminante>> = [];
  let centro: Punto | undefined;
  let elegidos: readonly Caminante[] = [];
  return {
    agregar(personas) {
      if (personas.length === 0) return;
      grupos.push(...agrupar(personas));
      centro = undefined;
    },
    buscar({ x, z }) {
      if (centro && Math.hypot(centro.x - x, centro.z - z) < PASO) return elegidos;
      centro = { x, z };
      const nuevos: Caminante[] = [];
      const cerca = grupos
        .map((quienes) => ({
          quienes,
          lejos: Math.min(...quienes.map(({ recorrido }) => lejosDe(recorrido, { x, z }))),
        }))
        // Con un paso de más, nadie que ya esté a `radio` falta mientras no se vuelve a buscar.
        .filter(({ lejos }) => lejos < radio + PASO)
        .sort((a, b) => a.lejos - b.lejos);
      for (const { quienes } of cerca) {
        if (nuevos.length + quienes.length > cupo) break;
        nuevos.push(...quienes);
      }
      const antes = new Set(elegidos);
      const iguales = nuevos.length === elegidos.length && nuevos.every((uno) => antes.has(uno));
      if (!iguales) elegidos = nuevos;
      return elegidos;
    },
  };
}
