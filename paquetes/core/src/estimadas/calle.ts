import type { Ciudad } from '../ciudad/contrato.ts';
import { type Rango, type Tramo, ubicar } from '../edificio/tramo.ts';
import { type Caja, cajaDe, seTocan } from '../malla/cajas.ts';
import type { Proyeccion, Punto } from '../mapa/proyeccion.ts';

/** Metros. Cada cuánto se mira hacia la calle desde un muro. */
const CADA = 0.5;
/** Metros del muro al sitio desde donde se mira. Una casa pegada queda a menos. */
const DELANTE = 0.05;
/** Metros de cada cuadro donde se guardan muros y calles. */
const LADO = 24;

interface Linea {
  readonly a: Punto;
  readonly b: Punto;
  /** Metros de la línea al borde de lo que representa. */
  readonly borde: number;
}

/** Dice qué pedazos de un muro dan a la calle, en metros a lo largo de él: los que tienen una vía al frente y nada en medio. */
export type HaciaLaCalle = (tramo: Tramo) => Rango[];

export function mirarALaCalle(
  { edificios, vias }: Pick<Ciudad, 'edificios' | 'vias'>,
  { aMetros }: Proyeccion,
  retiro: number,
): HaciaLaCalle {
  const calles = vias.flatMap(({ trazado, ancho }) =>
    enLineas(trazado.map(aMetros), ancho / 2 + retiro),
  );
  const alcance = calles.reduce((mayor, { borde }) => Math.max(mayor, borde), 0);
  const callesCerca = repartir(calles);
  const murosCerca = repartir(
    edificios.flatMap(({ contorno }) => {
      const puntos = contorno.map(aMetros);
      return enLineas([...puntos, ...puntos.slice(0, 1)], 0);
    }),
  );

  return (tramo) => {
    const { largo, n } = tramo;
    const enElMuro = (metros: number): Punto => {
      const [x, , z] = ubicar(tramo, metros, 0, DELANTE);
      return { x, z };
    };
    // Lo de todo el muro se busca una vez: buscarlo en cada mirada es lo que más tarda.
    const orillas = [enElMuro(0), enElMuro(largo)];
    const alFrente = cajaDe([
      ...orillas,
      ...orillas.map(({ x, z }) => ({ x: x + n.x * alcance, z: z + n.z * alcance })),
    ]);
    const callesAlFrente = callesCerca(alFrente);
    if (callesAlFrente.length === 0) return [];
    const murosAlFrente = murosCerca(alFrente);
    const daALaCalle = (desde: Punto) => {
      const calle = callesAlFrente.reduce((cerca, linea) => {
        const metros = alcanzar(desde, n, linea);
        return metros <= linea.borde ? Math.min(cerca, metros) : cerca;
      }, Number.POSITIVE_INFINITY);
      return calle <= alcance && !murosAlFrente.some((muro) => alcanzar(desde, n, muro) < calle);
    };

    const cuantos = Math.ceil(largo / CADA);
    const paso = largo / cuantos;
    const libres: [number, number][] = [];
    for (let i = 0; i < cuantos; i++) {
      if (!daALaCalle(enElMuro((i + 0.5) * paso))) continue;
      const ultimo = libres.at(-1);
      if (ultimo && i * paso - ultimo[1] < paso / 2) ultimo[1] = (i + 1) * paso;
      else libres.push([i * paso, (i + 1) * paso]);
    }
    return libres;
  };
}

const enLineas = (puntos: readonly Punto[], borde: number): Linea[] =>
  puntos.slice(1).flatMap((b, i) => {
    const a = puntos[i];
    return a ? [{ a, b, borde }] : [];
  });

/** Metros desde un punto, en esa dirección, hasta donde cruza la línea. Infinito si no la cruza. */
function alcanzar({ x, z }: Punto, n: Punto, { a, b }: Linea): number {
  const [dx, dz] = [b.x - a.x, b.z - a.z];
  const cruz = n.x * dz - n.z * dx;
  if (Math.abs(cruz) < 1e-9) return Number.POSITIVE_INFINITY;
  const metros = ((a.x - x) * dz - (a.z - z) * dx) / cruz;
  const parte = ((a.x - x) * n.z - (a.z - z) * n.x) / cruz;
  return metros >= 0 && parte >= 0 && parte <= 1 ? metros : Number.POSITIVE_INFINITY;
}

/** Guarda las líneas por cuadros, para no revisar toda la ciudad con cada muro. */
function repartir(lineas: readonly Linea[]): (caja: Caja) => readonly Linea[] {
  const cuadros = new Map<string, { readonly linea: Linea; readonly caja: Caja }[]>();
  for (const linea of lineas) {
    const caja = cajaDe([linea.a, linea.b]);
    for (const clave of cuadrosDe(caja)) {
      const cuadro = cuadros.get(clave);
      if (cuadro) cuadro.push({ linea, caja });
      else cuadros.set(clave, [{ linea, caja }]);
    }
  }
  return (alFrente) => {
    const halladas = cuadrosDe(alFrente)
      .flatMap((clave) => cuadros.get(clave) ?? [])
      .filter(({ caja }) => seTocan(caja, alFrente));
    return [...new Set(halladas.map(({ linea }) => linea))];
  };
}

function cuadrosDe({ x0, x1, z0, z1 }: Caja): string[] {
  const claves: string[] = [];
  for (let i = Math.floor(x0 / LADO); i <= Math.floor(x1 / LADO); i++)
    for (let j = Math.floor(z0 / LADO); j <= Math.floor(z1 / LADO); j++) claves.push(`${i},${j}`);
  return claves;
}
