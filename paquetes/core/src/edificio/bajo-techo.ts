import type { Edificio, Estilo } from '../ciudad/contrato.ts';
import { type Caja, cajaDe } from '../malla/cajas.ts';
import { type Anillo, alinear, rodea } from '../malla/poligonos.ts';
import { metrosEntre } from '../mapa/medir.ts';
import type { Proyeccion, Punto } from '../mapa/proyeccion.ts';
import { tieneCuarto } from './cuerpos.ts';
import { muradasDe } from './pared.ts';
import { partir } from './partes.ts';

/** Metros de los cuadros donde se buscan las casas que tapan el piso. */
const LADO = 10;
/** Metros entre los sitios de un triángulo de piso donde se mira si hay casa. */
const CADA = 1;
const SITIOS_MAXIMOS = 12;
/** Metros. El piso llega justo hasta el muro: se mira un poco más adentro. */
const ADENTRO = 0.005;

/** Si una casa tapa todo ese triángulo de piso. */
export type BajoTecho = (puntas: readonly Punto[]) => boolean;

interface Casa extends Caja {
  readonly muros: readonly Anillo[];
}

/** Debajo de una casa cerrada nadie ve el piso. Las que dejan ver un cuarto no cuentan. */
export function buscarBajoTecho(
  edificios: readonly Edificio[],
  estilo: Estilo,
  proyeccion: Proyeccion,
): BajoTecho {
  const cuadros = new Map<number, Casa[]>();
  for (const edificio of edificios) {
    for (const parte of partir(edificio, estilo, proyeccion)) {
      const muradas = muradasDe(parte);
      if (parte.desde > 0 || tieneCuarto(muradas)) continue;
      // Un muro con huecos se levanta ya enderezado, y puede quedar más adentro que el contorno.
      const muros = muradas.length > 0 ? parte.anillos.map((uno) => alinear(uno)) : parte.anillos;
      const casa = { ...cajaDe(muros.flat()), muros };
      for (let i = Math.floor(casa.x0 / LADO); i <= Math.floor(casa.x1 / LADO); i++) {
        for (let j = Math.floor(casa.z0 / LADO); j <= Math.floor(casa.z1 / LADO); j++) {
          const suyas = cuadros.get(claveDe(i, j));
          if (suyas) suyas.push(casa);
          else cuadros.set(claveDe(i, j), [casa]);
        }
      }
    }
  }
  /** La última casa encontrada va primero: el sitio que sigue casi siempre cae en la misma. */
  let ultima: Casa | undefined;
  const hayCasa = (punto: Punto) => {
    if (ultima && estaEn(ultima, punto)) return true;
    const cerca = cuadros.get(claveDe(Math.floor(punto.x / LADO), Math.floor(punto.z / LADO)));
    const casa = cerca?.find((una) => estaEn(una, punto));
    if (casa) ultima = casa;
    return casa !== undefined;
  };
  return ([a, b, c]) => {
    if (!a || !b || !c) return false;
    const medio = { x: (a.x + b.x + c.x) / 3, z: (a.z + b.z + c.z) / 3 };
    if (!hayCasa(medio)) return false;
    const haciaAdentro = ({ x, z }: Punto): Punto => {
      const [dx, dz] = [medio.x - x, medio.z - z];
      const parte = Math.min(ADENTRO / (Math.hypot(dx, dz) || 1), 1);
      return { x: x + dx * parte, z: z + dz * parte };
    };
    const [p, q, r] = [haciaAdentro(a), haciaAdentro(b), haciaAdentro(c)];
    // Las puntas descartan casi todo lo que se asoma.
    if (!hayCasa(p) || !hayCasa(q) || !hayCasa(r)) return false;
    const largo = Math.max(metrosEntre(p, q), metrosEntre(q, r), metrosEntre(r, p));
    const sitios = Math.min(Math.ceil(largo / CADA) + 1, SITIOS_MAXIMOS);
    for (let i = 0; i <= sitios; i++) {
      for (let j = 0; j <= sitios - i; j++) {
        const [u, v] = [i / sitios, j / sitios];
        const x = p.x + (q.x - p.x) * u + (r.x - p.x) * v;
        const z = p.z + (q.z - p.z) * u + (r.z - p.z) * v;
        if (!hayCasa({ x, z })) return false;
      }
    }
    return true;
  };
}

/** Un solo número por cuadro: un texto costaría más que la búsqueda. */
const claveDe = (i: number, j: number) => i * 100_000 + j;

function estaEn({ muros, x0, x1, z0, z1 }: Casa, punto: Punto): boolean {
  if (punto.x < x0 || punto.x > x1 || punto.z < z0 || punto.z > z1) return false;
  // Un patio vuelve a quedar afuera.
  let adentro = false;
  for (const muro of muros) if (rodea(muro, punto)) adentro = !adentro;
  return adentro;
}
