import type { Punto } from '../mapa/proyeccion.ts';
import { dondeEsta } from './caminata.ts';
import { agrupar, type Caminante } from './persona.ts';

/** Metros que hay que moverse, y segundos que tienen que pasar, para volver a buscar. */
const PASO = 10;
const CADA = 6;
/** Metros por segundo: en ese tiempo nadie entra al radio sin que lo hayan tenido en cuenta. */
const RAPIDO = 1.7;

/** Quiénes caminan cerca de un punto. */
export interface Cercanos {
  agregar(personas: readonly Caminante[]): void;
  /**
   * A lo sumo `cupo`, los que van más cerca en ese segundo. Un grupo sale completo o no sale. Devuelve la misma
   * lista mientras no cambie.
   */
  buscar(punto: Punto, segundos?: number): readonly Caminante[];
}

/**
 * Así, dibujar cuesta igual con dos calles que con veinte. Como el lugar de cada quien sale del tiempo,
 * quien vuelve a entrar va donde debía ir.
 */
export function crearCercanos(radio: number, cupo: number): Cercanos {
  const grupos: ReturnType<typeof agrupar<Caminante>> = [];
  let centro: (Punto & { readonly segundos: number }) | undefined;
  let elegidos: readonly Caminante[] = [];
  return {
    agregar(personas) {
      if (personas.length === 0) return;
      grupos.push(...agrupar(personas));
      centro = undefined;
    },
    buscar({ x, z }, segundos = 0) {
      if (
        centro &&
        Math.hypot(centro.x - x, centro.z - z) < PASO &&
        Math.abs(centro.segundos - segundos) < CADA
      )
        return elegidos;
      centro = { x, z, segundos };
      const nuevos: Caminante[] = [];
      const cerca = grupos
        .map((quienes) => {
          const va = dondeEsta(quienes[0], segundos);
          return { quienes, lejos: Math.hypot(va.x - x, va.z - z) };
        })
        // Con un paso de más, nadie que ya esté a `radio` falta mientras no se vuelve a buscar.
        .filter(({ lejos }) => lejos < radio + PASO + CADA * RAPIDO)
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
