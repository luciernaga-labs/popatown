import { MAXIMO_DE_GRUPOS as CANALES } from '../ciudad/limites.ts';
import type { FocoPuesto } from './focos.ts';

/** Puntos por lado. */
export const PUNTOS = 256;
/** Metros por lado, centrados en el origen de la ciudad. */
export const METROS = 224;
/** Qué tan abierto es el círculo de luz: a esta parte del radio ya bajó a un tercio. */
const ABERTURA = 0.3;

/**
 * La luz de todos los focos vista desde arriba. Cada grupo usa un canal. Se guarda la raíz: así lo
 * oscuro tiene más tonos y el borde del círculo no se ve por escalones.
 */
export function crearMapa() {
  const suma = new Float32Array(PUNTOS * PUNTOS * CANALES);
  const datos = new Uint8Array(PUNTOS * PUNTOS * CANALES);
  return {
    datos,
    /** Suma esa parte de la luz del foco, o la quita si es negativa. Solo toca su recuadro. */
    sumar({ en, radio, fuerza }: FocoPuesto, canal: number, parte: number): void {
      const aPuntos = (metros: number) => (metros / METROS + 0.5) * PUNTOS - 0.5;
      // El borde queda siempre en negro: es lo que se lee fuera del mapa.
      const desde = (metros: number) => Math.max(Math.ceil(aPuntos(metros - radio)), 1);
      const hasta = (metros: number) => Math.min(Math.floor(aPuntos(metros + radio)), PUNTOS - 2);
      const aMetros = (punto: number) => ((punto + 0.5) / PUNTOS - 0.5) * METROS;
      for (let j = desde(en.z); j <= hasta(en.z); j++) {
        for (let i = desde(en.x); i <= hasta(en.x); i++) {
          const distancia = Math.hypot(aMetros(i) - en.x, aMetros(j) - en.z) / radio;
          if (distancia >= 1) continue;
          const luz = (1 + (distancia / ABERTURA) ** 2) ** -1.5 * (1 - distancia) * fuerza * parte;
          const punto = j * PUNTOS + i;
          const total = (suma[punto * CANALES + canal] ?? 0) + luz;
          suma[punto * CANALES + canal] = total;
          datos[punto * CANALES + canal] = Math.round(
            Math.sqrt(Math.min(Math.max(total, 0), 1)) * 255,
          );
        }
      }
    },
  };
}
