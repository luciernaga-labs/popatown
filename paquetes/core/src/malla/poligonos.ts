import {
  areaD,
  differenceD,
  EndType,
  FillRule,
  inflatePathsD,
  JoinType,
  type PathsD,
  PointInPolygonResult,
  pointInPolygonD,
  simplifyPathD,
} from 'clipper2-ts';
import earcut from 'earcut';
import type { Punto } from '../mapa/proyeccion.ts';

export type Anillo = readonly Punto[];

const DECIMALES = 3;
/** En metros. Debe ser menor que lo que sobresalen los vanos, o el muro los taparía. */
const TOLERANCIA_RECTA = 0.02;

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
export function alinear(anillo: Anillo): Anillo {
  const [ruta = []] = aRutas([anillo]);
  return aAnillos([simplifyPathD(ruta, TOLERANCIA_RECTA, true)])[0] ?? anillo;
}

/** Triángulos que cubren la zona de `mayor` que no está en `menor`. */
export function triangular(mayor: readonly Anillo[], menor: readonly Anillo[]): Punto[][] {
  const franja = differenceD(aRutas(mayor), aRutas(menor), FillRule.NonZero, DECIMALES);
  const bordes = franja.filter((ruta) => areaD(ruta) > 0);
  const huecos = franja.filter((ruta) => areaD(ruta) < 0);
  return bordes.flatMap((borde) => {
    const propios = huecos.filter((hueco) => contiene(borde, hueco, bordes));
    const rutas = [borde, ...propios];
    const puntos = rutas.flat();
    let total = borde.length;
    const inicios = propios.map((hueco) => {
      const inicio = total;
      total += hueco.length;
      return inicio;
    });
    const indices = earcut(
      puntos.flatMap(({ x, y }) => [x, y]),
      inicios,
    );
    return Array.from({ length: indices.length / 3 }, (_, i) =>
      indices.slice(i * 3, i * 3 + 3).flatMap((indice) => {
        const p = puntos[indice];
        return p ? [{ x: p.x, z: p.y }] : [];
      }),
    );
  });
}

/** Un hueco es del borde más pequeño que lo contiene. */
function contiene(borde: PathsD[number], hueco: PathsD[number], bordes: PathsD): boolean {
  const dentro = (ruta: PathsD[number]) =>
    hueco.every((p) => pointInPolygonD(p, ruta, DECIMALES) !== PointInPolygonResult.IsOutside);
  const candidatos = bordes.filter(dentro).sort((a, b) => areaD(a) - areaD(b));
  return candidatos[0] === borde;
}

const aRutas = (anillos: readonly Anillo[]): PathsD =>
  anillos.map((anillo) => anillo.map(({ x, z }) => ({ x, y: z })));
const aAnillos = (rutas: PathsD): Anillo[] =>
  rutas.map((ruta) => ruta.map(({ x, y }) => ({ x, z: y })));
