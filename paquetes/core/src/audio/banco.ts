import type { Ciudad } from '../ciudad/contrato.ts';
import { MUESTRAS, type Onda } from '../sonido/ondas.ts';
import { crearRecetas } from '../sonido/recetas.ts';

export interface Banco {
  /** La onda, si ya está fabricada. */
  pedir(onda: string): AudioBuffer | undefined;
}

/** Fabrica cada onda una sola vez y la guarda. `enElActo` no usa otro hilo: las hace al pedirlas. */
export function crearBanco(contexto: BaseAudioContext, ciudad: Ciudad, enElActo: boolean): Banco {
  const listas = new Map<string, AudioBuffer>();
  const guardar = (nombre: string, onda: Onda) => {
    const buffer = contexto.createBuffer(1, onda.length, MUESTRAS);
    buffer.copyToChannel(onda, 0);
    listas.set(nombre, buffer);
  };
  if (enElActo) {
    const recetas = crearRecetas(ciudad);
    return {
      pedir(nombre) {
        const fabricar = recetas.get(nombre);
        if (fabricar && !listas.has(nombre)) guardar(nombre, fabricar());
        return listas.get(nombre);
      },
    };
  }
  const taller = new Worker(new URL('./taller.ts', import.meta.url), { type: 'module' });
  taller.addEventListener('message', ({ data }: MessageEvent<{ nombre: string; onda: Onda }>) =>
    guardar(data.nombre, data.onda),
  );
  const { sonidos, gente } = ciudad;
  taller.postMessage({ sonidos, gente });
  return { pedir: (nombre) => listas.get(nombre) };
}
