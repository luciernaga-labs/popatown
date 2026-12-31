import type { Ciudad } from '../ciudad/contrato.ts';
import { crearRecetas } from '../sonido/recetas.ts';

/** Corre en su propio hilo: fabrica todas las ondas, de a una, sin quitarle ni un cuadro al juego. */
addEventListener('message', ({ data }: MessageEvent<Pick<Ciudad, 'sonidos' | 'gente'>>) => {
  for (const [nombre, fabricar] of crearRecetas(data)) {
    const onda = fabricar();
    postMessage({ nombre, onda }, { transfer: [onda.buffer] });
  }
  close();
});
