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
  rectClipD,
  simplifyPathD,
  unionD,
} from 'clipper2-ts';
import earcut from 'earcut';
import type { Punto } from '../mapa/proyeccion.ts';
import { type Caja, cajaDe, seTocan } from './cajas.ts';

export type Anillo = readonly Punto[];

const DECIMALES = 3;
/** Metros cuadrados. Un doblez menor es solo el redondeo de los números. */
const DERECHO = 1e-9;
/** En metros. Debe ser menor que lo que sobresalen los vanos, o el muro los taparía. */
const TOLERANCIA_RECTA = 0.02;
/** Metros que una curva puede apartarse del círculo: más fino solo suma triángulos. */
const TOLERANCIA_ARCO = 0.15;

/** Lo mismo en una esquina redondeada, que se ve de cerca. */
const TOLERANCIA_ESQUINA = 0.06;

/** Doble del área con signo: positiva si el anillo gira como los contornos del core. */
export function giro(anillo: Anillo): number {
  return anillo.reduce((suma, a, i) => {
    const b = anillo[(i + 1) % anillo.length] ?? a;
    return suma + a.x * b.z - b.x * a.z;
  }, 0);
}

/** Si no tiene entradas y gira como los contornos del core. */
export const esConvexo = (anillo: Anillo) =>
  giro(anillo) > 0 && dobleces(anillo).every((uno) => uno >= 0);

/** Sin los puntos repetidos y seguidos, a menos de esos metros. */
export const sinRepetir = (anillo: Anillo, metros = 0): Anillo =>
  anillo.filter((p, i) => {
    const antes = anillo.at(i - 1) ?? p;
    return Math.hypot(p.x - antes.x, p.z - antes.z) > metros;
  });

/** Cuánto dobla en cada punto: positivo si sale, cero si sigue derecho y negativo si es una entrada. */
const dobleces = (anillo: Anillo): number[] =>
  anillo.map((b, i) => {
    const [a, c] = [anillo.at(i - 1) ?? b, anillo[(i + 1) % anillo.length] ?? b];
    const doblez = (b.x - a.x) * (c.z - b.z) - (b.z - a.z) * (c.x - b.x);
    return Math.abs(doblez) < DERECHO ? 0 : doblez;
  });

/** Pone el contorno en un sentido y los patios en el contrario, para que "afuera" sea siempre el mismo lado. */
export function orientar([contorno = [], ...patios]: readonly Anillo[]): Anillo[] {
  return [
    giro(contorno) < 0 ? contorno.toReversed() : contorno,
    ...patios.map((patio) => (giro(patio) > 0 ? patio.toReversed() : patio)),
  ];
}

/** Agranda (positivo) o encoge (negativo) los anillos. Queda vacío si ya no caben. */
export function desplazar(
  anillos: readonly Anillo[],
  metros: number,
  esquinas: 'en punta' | 'redondas' = 'en punta',
): Anillo[] {
  const rutas = inflatePathsD(
    aRutas(anillos),
    metros,
    esquinas === 'redondas' ? JoinType.Round : JoinType.Miter,
    EndType.Polygon,
    2,
    DECIMALES,
    TOLERANCIA_ESQUINA,
  );
  return aAnillos(rutas);
}

/** Quita los puntos que casi no doblan la línea: un muro recto partido en dos vuelve a ser uno. */
export function alinear(anillo: Anillo, tolerancia = TOLERANCIA_RECTA): Anillo {
  const [ruta = []] = aRutas([anillo]);
  return aAnillos([simplifyPathD(ruta, tolerancia, true)])[0] ?? anillo;
}

/** Metros. Más angosto que esto no es una zona: son dos bordes que no cayeron en el mismo centímetro. */
const HILO = 0.01;

/**
 * Quita los anillos sin cuerpo y las púas, donde el borde va y se devuelve por el mismo sitio. No se ven
 * desde arriba, pero el costado que nace de ellos sí.
 */
export function sinHilos(anillos: readonly Anillo[]): Anillo[] {
  return anillos
    .map((anillo) => {
      const limpio = [...anillo];
      for (let i = 0; i < limpio.length && limpio.length > 2; ) {
        const [a, b, c] = [limpio.at(i - 1), limpio[i], limpio[(i + 1) % limpio.length]];
        if (!a || !b || !c || !seDevuelve(a, b, c)) {
          i++;
          continue;
        }
        limpio.splice(i, 1);
        // Sin la punta, el punto de antes puede ser ahora la punta de lo que queda de la púa.
        i = Math.max(0, i - 2);
      }
      return limpio;
    })
    .filter((anillo) => {
      const borde = anillo.reduce((suma, a, i) => {
        const b = anillo[(i + 1) % anillo.length] ?? a;
        return suma + Math.hypot(b.x - a.x, b.z - a.z);
      }, 0);
      return Math.abs(giro(anillo)) > borde * HILO;
    });
}

function seDevuelve(a: Punto, b: Punto, c: Punto): boolean {
  const [ux, uz, vx, vz] = [a.x - b.x, a.z - b.z, c.x - b.x, c.z - b.z];
  const lejos = Math.max(Math.hypot(ux, uz), Math.hypot(vx, vz));
  return ux * vx + uz * vz >= 0 && Math.abs(ux * vz - uz * vx) <= lejos * (HILO / 2);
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

/** Lo que las dos zonas tienen en común. */
export function cruzar(una: readonly Anillo[], otra: readonly Anillo[]): Anillo[] {
  return aAnillos(intersectD(aRutas(una), aRutas(otra), FillRule.NonZero, DECIMALES));
}

/** La parte de cada anillo que cae en la caja. Es mucho más rápido que `recortar`. */
export function recortarACaja(anillos: readonly Anillo[], { x0, x1, z0, z1 }: Caja): Anillo[] {
  return aAnillos(
    rectClipD({ left: x0, right: x1, top: z0, bottom: z1 }, aRutas(anillos), DECIMALES),
  );
}

/** Triángulos que cubren la zona de `mayor` que no está en `menor`. */
export function triangular(mayor: readonly Anillo[], menor: readonly Anillo[]): Punto[][] {
  const [unico = []] = mayor;
  if (mayor.length === 1 && menor.length === 0 && unico.length === 3) return [unico.map(redondear)];
  const entero = mayor.length === 1 && menor.length === 0;
  const sencillo = entero && (partirRectangulo(unico) ?? partirConvexo(unico));
  if (sencillo) return sencillo;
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

/** Casi todas las puertas y ventanas son rectángulos derechos. Salen los mismos triángulos, sin buscarlos. */
function partirRectangulo(anillo: Anillo): Punto[][] | undefined {
  if (anillo.length !== 4) return undefined;
  const { x0, x1, z0, z1 } = cajaDe(anillo);
  const [a, b, c, d] = [
    { x: x0, z: z0 },
    { x: x1, z: z0 },
    { x: x1, z: z1 },
    { x: x0, z: z1 },
  ].map(redondear);
  if (!a || !b || !c || !d || a.x === b.x || a.z === d.z) return undefined;
  const puntos = anillo.map(redondear);
  const derecho = [a, b, c, d].every(({ x, z }) => puntos.some((p) => p.x === x && p.z === z));
  // Si el primero y el tercero no son esquinas opuestas, el borde se cruza como un moño.
  const [primero, , tercero] = puntos;
  if (!derecho || primero?.x === tercero?.x || primero?.z === tercero?.z) return undefined;
  return [
    [a, b, c],
    [a, c, d],
  ];
}

/** Sin entradas basta un abanico desde la primera punta. */
function partirConvexo(anillo: Anillo): Punto[][] | undefined {
  const puntos = sinRepetir(anillo.map(redondear));
  const dobla = dobleces(puntos);
  const puntas = puntos.filter((_, i) => dobla[i] !== 0);
  const [primera] = puntas;
  if (!primera || !esConvexo(puntos)) return undefined;
  return puntas.slice(1, -1).flatMap((punta, i) => {
    const otra = puntas[i + 2];
    return otra ? [[primera, punta, otra]] : [];
  });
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
