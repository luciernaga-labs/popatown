import type { Ciudad, Detalle } from '../ciudad/contrato.ts';
import { GROSOR_MURO } from '../edificio/pared.ts';
import { partir, tramoDe } from '../edificio/partes.ts';
import { type Tramo, ubicar } from '../edificio/tramo.ts';
import type { Proyeccion } from '../mapa/proyeccion.ts';

/** Una copia de un detalle con el muro donde va. `centro` se mide a lo largo de ese muro. */
export interface DetallePuesto {
  readonly id: string;
  readonly edificio: string;
  readonly detalle: Detalle;
  readonly tramo: Tramo;
  readonly centro: number;
}

/** Todos los detalles de las fachadas, también los que van dentro de un portal. */
export const recorrerDetalles = (
  { edificios, estilo }: Pick<Ciudad, 'edificios' | 'estilo'>,
  proyeccion: Proyeccion,
): DetallePuesto[] =>
  edificios
    .filter(({ fachada }) => fachada)
    .flatMap((edificio) =>
      partir(edificio, estilo, proyeccion).flatMap((parte, i) =>
        (parte.acabado?.frentes ?? []).flatMap((frente) => {
          const { mira, muro, detalles = [] } = frente;
          const tramo = tramoDe(parte, frente);
          const id = [edificio.id, i, mira, ...(muro === undefined ? [] : [muro])].join('-');
          return tramo ? ponerEnElMuro(edificio.id, id, tramo, detalles) : [];
        }),
      ),
    );

function ponerEnElMuro(
  edificio: string,
  prefijo: string,
  tramo: Tramo,
  detalles: readonly Detalle[],
): DetallePuesto[] {
  return detalles.flatMap((detalle, i) =>
    (detalle.en ?? []).flatMap((en, j) => {
      const id = `${prefijo}-${i}-${j}`;
      const centro = tramo.largo / 2 - en;
      const puesto = { id, edificio, detalle, tramo, centro };
      if (detalle.tipo !== 'vano' || !detalle.dentro) return [puesto];
      const { ancho, fondo = GROSOR_MURO, dentro } = detalle;
      const [x, , z] = ubicar(tramo, centro - ancho / 2, 0, -fondo);
      const atras: Tramo = { ...tramo, origen: { x, z }, largo: ancho };
      return [puesto, ...ponerEnElMuro(edificio, id, atras, dentro)];
    }),
  );
}
