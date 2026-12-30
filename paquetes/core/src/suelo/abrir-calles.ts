import type { Coordenada, Edificio, Via } from '../ciudad/contrato.ts';
import { cajaDe, seTocan } from '../malla/cajas.ts';
import { type Anillo, engrosar, giro, orientar, restar } from '../malla/poligonos.ts';
import { crearProyeccion } from '../mapa/proyeccion.ts';

/** Metros cuadrados. Un roce más pequeño no se ve y movería los vanos del muro. */
const ROCE = 0.05;

/**
 * Recorta las casas que se meten en una calle, para que quede libre su ancho de muro a muro. A las
 * `fijas` no las toca: sus detalles están medidos sobre el muro que ya tienen. Los patios quedan
 * igual. Si la calle parte una casa, sigue el pedazo mayor; si la tapa entera, la casa no cambia.
 */
export function abrirCalles(
  edificios: readonly Edificio[],
  calles: readonly Pick<Via, 'trazado' | 'ancho'>[],
  origen: Coordenada,
  fijas: ReadonlySet<string> = new Set(),
): Edificio[] {
  const { aMetros, aCoordenada } = crearProyeccion(origen);
  const franjas = calles.flatMap(({ trazado, ancho }) =>
    engrosar([trazado.map(aMetros)], ancho, 'rectas'),
  );
  const cajas = franjas.map(cajaDe);
  return edificios.map((edificio) => {
    if (fijas.has(edificio.id)) return edificio;
    const contorno = orientar([edificio.contorno.map(aMetros)]);
    const suya = cajaDe(contorno.flat());
    const cercanas = franjas.filter((_, i) => seTocan(cajas[i] ?? suya, suya));
    if (cercanas.length === 0) return edificio;
    const restos = restar(contorno, cercanas);
    const perdido = sumarAreas(contorno) - sumarAreas(restos);
    const [mayor] = restos.toSorted((a, b) => giro(b) - giro(a));
    if (perdido < ROCE || !mayor) return edificio;
    return { ...edificio, contorno: mayor.map(aCoordenada) };
  });
}

const sumarAreas = (anillos: readonly Anillo[]) =>
  anillos.reduce((suma, anillo) => suma + giro(anillo) / 2, 0);
