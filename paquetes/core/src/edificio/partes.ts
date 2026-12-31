import { alturaDe } from '../ciudad/altura.ts';
import type {
  Acabado,
  Detalle,
  Edificio,
  Estilo,
  Fachada,
  Frente,
  Rumbo,
} from '../ciudad/contrato.ts';
import { cajaDe } from '../malla/cajas.ts';
import { type Lado, ladosDe } from '../malla/planos.ts';
import { type Anillo, cruzar, desplazar, giro, orientar, restar } from '../malla/poligonos.ts';
import type { Proyeccion, Punto } from '../mapa/proyeccion.ts';
import { buscarTramos, elMasLargo, type Tramo } from './tramo.ts';

/** Un volumen con altura y acabado propios: el edificio, o lo que queda de él, y cada uno de sus cuerpos. */
export interface Parte {
  /** El contorno y sus patios, ya orientados. Un edificio recortado puede quedar en varios pedazos. */
  readonly anillos: readonly Anillo[];
  readonly desde: number;
  readonly altura: number;
  readonly acabado?: Acabado;
  /** El contorno del edificio entero, si a esta parte le salieron muros nuevos al cortar. */
  readonly entero?: Anillo;
  /** Es lo que quedó del edificio después de quitarle sus cuerpos. */
  readonly recortada?: boolean;
}

/** Metros que un muro puede apartarse del contorno original y seguir siendo el mismo. */
const MISMO_MURO = 0.05;

/** Separa el edificio en sus cuerpos. Los que nacen del piso le quitan su lugar; los montados no. */
export function partir(edificio: Edificio, estilo: Estilo, { aMetros }: Proyeccion): Parte[] {
  const { contorno, patios = [], fachada } = edificio;
  const anillos = orientar([contorno, ...patios].map((anillo) => anillo.map(aMetros)));
  const propia = {
    desde: 0,
    altura: alturaDe(edificio, estilo),
    ...(fachada && { acabado: fachada }),
  };
  if (!fachada?.cuerpos) return [{ anillos, ...propia }];

  const entero = anillos[0] ?? [];
  const cuerpos = fachada.cuerpos.map((cuerpo): Parte => {
    const { desde, altura } = cuerpo;
    const propios = orientar([cuerpo.contorno.map(aMetros)]);
    if (desde !== undefined) return { anillos: propios, desde, altura, acabado: cuerpo };
    return { anillos: propios, desde: 0, altura, acabado: cuerpo, entero };
  });
  const recorte = cuerpos.filter((cuerpo) => cuerpo.entero).flatMap((cuerpo) => cuerpo.anillos);
  if (recorte.length === 0) return [{ anillos, ...propia }, ...cuerpos];
  return [
    { anillos: sinTiras(restar(anillos, recorte)), ...propia, entero, recortada: true },
    ...cuerpos,
  ];
}

/** Metros. Hay muros de 10 cm puestos a propósito; más angosto que esto ya es un error del corte. */
const TIRA = 0.05;
/** Metros que se perdonan al comparar, para no confundir el redondeo con una tira. */
const HOLGURA = 0.002;

/**
 * Quita las tiras que deja un cuerpo cuyo borde no cae justo sobre el del edificio. Miden milímetros, pero
 * cada una saca su muro y su alero completo por delante del cuerpo.
 */
function sinTiras(anillos: readonly Anillo[]): readonly Anillo[] {
  const conCuerpo = desplazar(desplazar(anillos, -TIRA / 2), TIRA / 2 + HOLGURA);
  const hayTiras = restar(anillos, conCuerpo).some((sobra) => largoDe(sobra) > 1);
  return hayTiras ? cruzar(anillos, conCuerpo) : anillos;
}

function largoDe(anillo: Anillo): number {
  const { x0, x1, z0, z1 } = cajaDe(anillo);
  return Math.hypot(x1 - x0, z1 - z0);
}

/** Hasta dónde sube el muro que da a la calle. */
export const topeDelMuro = ({ altura, acabado }: Parte) => altura + (acabado?.antepecho ?? 0);

export const contornosDe = ({ anillos }: Parte) => anillos.filter((anillo) => giro(anillo) > 0);

/** Los muros de la parte que miran a ese rumbo y dan a la calle. Los que nacieron al cortar no cuentan. */
export function frentesDe(parte: Parte, mira: Rumbo): Tramo[] {
  const { entero } = parte;
  const tramos = contornosDe(parte).flatMap((contorno) => buscarTramos(contorno, mira));
  if (!entero) return tramos;
  const muros = ladosDe(entero);
  return tramos.filter(({ origen, u, largo }) => {
    const mitad = { x: origen.x + (u.x * largo) / 2, z: origen.z + (u.z * largo) / 2 };
    return muros.some((muro) => distancia(mitad, muro) < MISMO_MURO);
  });
}

/** El muro donde van los detalles de un frente. */
export function tramoDe(parte: Parte, { mira, muro }: Frente): Tramo | undefined {
  const tramos = frentesDe(parte, mira);
  return muro === undefined ? elMasLargo(tramos) : tramos[muro];
}

/** Si alguien diseñó al menos un lado, en el edificio o en uno de sus cuerpos. */
export const estaDisenada = ({ frentes, cuerpos = [] }: Fachada) =>
  [frentes, ...cuerpos.map((cuerpo) => cuerpo.frentes)].flat().some(({ estimado }) => !estimado);

/** Cada frente con receta: sus detalles y el tramo donde se miden. */
export const conDetalles = (
  parte: Parte,
): { readonly tramo: Tramo; readonly detalles: readonly Detalle[] }[] =>
  (parte.acabado?.frentes ?? []).flatMap((frente) => {
    const tramo = tramoDe(parte, frente);
    return tramo ? [{ tramo, detalles: frente.detalles ?? [] }] : [];
  });

/** La franja de ese ancho que pasa por la calle, por delante de unos cuerpos que le quitaron sitio a la parte. */
export function delanteDe(
  { entero = [] }: Parte,
  cuerpos: readonly Anillo[],
  ancho: number,
): Anillo[] {
  const muros = ladosDe(entero);
  return cuerpos.flatMap(ladosDe).flatMap(([a, b]): Anillo[] => {
    const mitad = { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 };
    if (!muros.some((muro) => distancia(mitad, muro) < MISMO_MURO)) return [];
    const largo = Math.hypot(b.x - a.x, b.z - a.z);
    const [x, z] = [((b.z - a.z) / largo) * ancho, ((a.x - b.x) / largo) * ancho];
    return orientar([[a, b, { x: b.x + x, z: b.z + z }, { x: a.x + x, z: a.z + z }]]);
  });
}

function distancia({ x, z }: Punto, [a, b]: Lado): number {
  const [dx, dz] = [b.x - a.x, b.z - a.z];
  const parte = ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz || 1);
  const t = Math.min(Math.max(parte, 0), 1);
  return Math.hypot(a.x + dx * t - x, a.z + dz * t - z);
}
