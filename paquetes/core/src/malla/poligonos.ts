import {
  booleanOpDWithPolyTree,
  ClipType,
  differenceD,
  EndType,
  FillRule,
  inflatePathsD,
  intersectD,
  JoinType,
  type PathsD,
  type PolyPathD,
  PolyTreeD,
  simplifyPathD,
  unionD,
} from 'clipper2-ts';
import earcut from 'earcut';
import type { Punto } from '../mapa/proyeccion.ts';
import { cajaDe, seTocan } from './cajas.ts';

export type Anillo = readonly Punto[];

const DECIMALES = 3;
/** En metros. Debe ser menor que lo que sobresalen los vanos, o el muro los taparía. */
const TOLERANCIA_RECTA = 0.02;
/** Metros que una curva puede apartarse del círculo: más fino solo suma triángulos. */
const TOLERANCIA_ARCO = 0.15;

/** Doble del área con signo: positiva si el anillo gira como los contornos del core. */
export function giro(anillo: Anillo): number {
  return anillo.reduce((suma, a, i) => {
    const b = anillo[(i + 1) % anillo.length] ?? a;
    return suma + a.x * b.z - b.x * a.z;
  }, 0);
}

/** Pone el contorno en un sentido y los patios en el contrario, para que "afuera" sea siempre el mismo lado. */
export function orientar([contorno = [], ...patios]: readonly Anillo[]): Anillo[] {
  return [
    giro(contorno) < 0 ? contorno.toReversed() : contorno,
    ...patios.map((patio) => (giro(patio) > 0 ? patio.toReversed() : patio)),
  ];
}

/** Agranda (positivo) o encoge (negativo) los anillos. Queda vacío si ya no caben. */
export function desplazar(anillos: readonly Anillo[], metros: number): Anillo[] {
  const rutas = inflatePathsD(
    aRutas(anillos),
    metros,
    JoinType.Miter,
    EndType.Polygon,
    2,
    DECIMALES,
  );
  return aAnillos(rutas);
}

/** Quita los puntos que casi no doblan la línea: un muro recto partido en dos vuelve a ser uno. */
export function alinear(anillo: Anillo, tolerancia = TOLERANCIA_RECTA): Anillo {
  const [ruta = []] = aRutas([anillo]);
  return aAnillos([simplifyPathD(ruta, tolerancia, true)])[0] ?? anillo;
}

/**
 * La zona que cubren las líneas con ese ancho en metros. Las esquinas quedan redondas. Las puntas
 * también, y se pasan medio ancho del final; las rectas terminan justo allí.
 */
export function engrosar(
  lineas: readonly Anillo[],
  ancho: number,
  puntas: 'redondas' | 'rectas' = 'redondas',
): Anillo[] {
  const rutas = inflatePathsD(
    aRutas(lineas),
    ancho / 2,
    JoinType.Round,
    puntas === 'rectas' ? EndType.Butt : EndType.Round,
    2,
    DECIMALES,
    TOLERANCIA_ARCO,
  );
  return aAnillos(rutas);
}

/** Si una línea hacia el oriente cruza el anillo un número impar de veces, el punto está adentro. */
export function rodea(anillo: Anillo, { x, z }: Punto): boolean {
  let adentro = false;
  let a = anillo.at(-1);
  for (const b of anillo) {
    if (a && a.z > z !== b.z > z && x < a.x + ((z - a.z) / (b.z - a.z)) * (b.x - a.x)) {
      adentro = !adentro;
    }
    a = b;
  }
  return adentro;
}

export function unir(anillos: readonly Anillo[]): Anillo[] {
  return aAnillos(unionD(aRutas(anillos), [], FillRule.NonZero, DECIMALES));
}

/** La zona de `mayor` que no está en `menor`. */
export function restar(
  mayor: readonly Anillo[],
  menor: readonly Anillo[],
  decimales = DECIMALES,
): Anillo[] {
  return aAnillos(differenceD(aRutas(mayor), aRutas(menor), FillRule.NonZero, decimales));
}

/** Como `restar`, sin repasar los anillos que no tocan la zona: no la cambian. */
export function restarCercanos(mayor: readonly Anillo[], menor: readonly Anillo[]): Anillo[] {
  if (mayor.length === 0) return [];
  const caja = cajaDe(mayor.flat());
  return restar(
    mayor,
    menor.filter((anillo) => seTocan(cajaDe(anillo), caja)),
  );
}

/** La parte de la zona que cae dentro de un contorno. */
export function recortar(zona: readonly Anillo[], contorno: Anillo): Anillo[] {
  return aAnillos(intersectD(aRutas(zona), aRutas([contorno]), FillRule.NonZero, DECIMALES));
}

/** Triángulos que cubren la zona de `mayor` que no está en `menor`. */
export function triangular(mayor: readonly Anillo[], menor: readonly Anillo[]): Punto[][] {
  const [unico = []] = mayor;
  if (mayor.length === 1 && menor.length === 0 && unico.length === 3) return [unico.map(redondear)];
  // El árbol ya dice de qué borde es cada hueco; buscarlo comparándolos todos es muy lento en el suelo.
  const arbol = new PolyTreeD();
  booleanOpDWithPolyTree(
    ClipType.Difference,
    aRutas(mayor),
    aRutas(menor),
    arbol,
    FillRule.NonZero,
    DECIMALES,
  );
  return hijos(arbol).flatMap(triangularBorde);
}

/** Un borde con sus huecos, y las islas que haya dentro de esos huecos. */
function triangularBorde(borde: PolyPathD): Punto[][] {
  const huecos = hijos(borde);
  const rutas = [borde, ...huecos].map(({ poly }) => poly ?? []);
  const puntos = rutas.flat();
  let total = 0;
  const inicios = rutas.map((ruta) => {
    const inicio = total;
    total += ruta.length;
    return inicio;
  });
  const indices = earcut(
    puntos.flatMap(({ x, y }) => [x, y]),
    inicios.slice(1),
  );
  const triangulos = Array.from({ length: indices.length / 3 }, (_, i) =>
    indices.slice(i * 3, i * 3 + 3).flatMap((indice) => {
      const p = puntos[indice];
      return p ? [{ x: p.x, z: p.y }] : [];
    }),
  );
  return [...triangulos, ...huecos.flatMap(hijos).flatMap(triangularBorde)];
}

/** Como quedan los puntos después de cualquier recorte. Sin esto, dos zonas vecinas no compartirían sus puntas. */
export const redondear = ({ x, z }: Punto): Punto => ({
  x: Math.round(x * 10 ** DECIMALES) / 10 ** DECIMALES,
  z: Math.round(z * 10 ** DECIMALES) / 10 ** DECIMALES,
});

const hijos = (nodo: PolyPathD): PolyPathD[] =>
  Array.from({ length: nodo.count }, (_, i) => nodo.child(i));

const aRutas = (anillos: readonly Anillo[]): PathsD =>
  anillos.map((anillo) => anillo.map(({ x, z }) => ({ x, y: z })));
const aAnillos = (rutas: PathsD): Anillo[] =>
  rutas.map((ruta) => ruta.map(({ x, y }) => ({ x, z: y })));
