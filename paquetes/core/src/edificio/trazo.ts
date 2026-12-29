import type { Detalle } from '../ciudad/contrato.ts';
import type { Malla, Vector } from '../malla/malla.ts';
import { ladosDe } from '../malla/planos.ts';
import { type Anillo, orientar, triangular } from '../malla/poligonos.ts';
import type { Punto } from '../mapa/proyeccion.ts';
import { type Rango, type Tramo, ubicar } from './tramo.ts';

export type De<T extends Detalle['tipo']> = Extract<Detalle, { readonly tipo: T }>;
/** Un punto de una forma vista de frente: metros a la derecha de su centro y metros desde su base. */
export type Trazo = readonly (readonly [lado: number, alto: number])[];

/** Lados de un arco. Desde este ancho en metros lleva más, o se le notan; uno rebajado casi no dobla. */
const ARCO = { lados: 6, ladosAncho: 8, desde: 1.5, rebajado: 4 };
/** Un arco rebajado sube esta parte de su ancho. */
const FLECHA = 1 / 6;

export function ladosDelArco(forma: De<'vano'>['forma'], ancho: number): number {
  if (forma === 'rebajado') return ARCO.rebajado;
  return ancho < ARCO.desde ? ARCO.lados : ARCO.ladosAncho;
}

/** El borde de un vano, de abajo a la izquierda a abajo a la derecha. */
export function trazarVano(
  forma: De<'vano'>['forma'],
  ancho: number,
  alto: number,
  lados: number = ARCO.lados,
): Trazo {
  const mitad = ancho / 2;
  if (forma === 'recto') {
    return [
      [-mitad, 0],
      [-mitad, alto],
      [mitad, alto],
      [mitad, 0],
    ];
  }
  const flecha = forma === 'arco' ? mitad : ancho * FLECHA;
  const radio = (mitad * mitad + flecha * flecha) / (2 * flecha);
  const apertura = Math.asin(Math.min(mitad / radio, 1));
  const curva = Array.from({ length: lados + 1 }, (_, i) => {
    const angulo = ((i / lados) * 2 - 1) * apertura;
    return [Math.sin(angulo) * radio, alto - radio + Math.cos(angulo) * radio] as const;
  });
  return [[-mitad, 0], ...curva, [mitad, 0]];
}

/**
 * Un marco: la cara y el canto exterior de lo que queda entre dos trazos con los mismos puntos.
 * Si nace del piso queda abierto por debajo, como una puerta; si no, se cierra con el mismo grosor.
 */
export function ponerAro(
  malla: Malla,
  tramo: Tramo,
  [centro, base]: readonly [number, number],
  adentro: Trazo,
  afuera: Trazo,
  grosor: number,
  vuelo: number,
  color: number,
): void {
  const { u, n } = tramo;
  const cerrado = base > 0;
  const bajar = (trazo: Trazo) =>
    trazo.map(([x, y], i) => [x, i === 0 || i === trazo.length - 1 ? -grosor : y] as const);
  const borde = cerrado ? bajar(afuera) : afuera;
  const p = ([lado, alto]: Trazo[number], d: number) =>
    ubicar(tramo, centro - lado, base + alto, d);
  for (const [i, b] of borde.entries()) {
    const antes = i > 0 || !cerrado ? i - 1 : borde.length - 1;
    const [a, c, d] = [borde[antes], adentro[antes], adentro[i]];
    if (!a || !c || !d) continue;
    malla.cuadro(p(a, vuelo), p(b, vuelo), p(d, vuelo), p(c, vuelo), [n.x, 0, n.z], color);
    const [lado, sube] = [a[1] - b[1], b[0] - a[0]];
    const canto: Vector = [-u.x * lado, sube, -u.z * lado];
    malla.cuadro(p(a, 0), p(a, vuelo), p(b, vuelo), p(b, 0), canto, color);
  }
}

/** Una forma con su cara y, si tiene grosor, sus cantos. Con `dorso` también se ve por detrás. */
export function ponerTrazo(
  malla: Malla,
  tramo: Tramo,
  [centro, base]: readonly [number, number],
  trazo: Trazo,
  [d0, d1]: Rango,
  color: number,
  dorso = false,
): void {
  const { u, n } = tramo;
  // Prestado de la planta: `x` va a lo largo del muro y `z` es la altura.
  const [borde = []] = orientar([trazo.map(([x, z]): Punto => ({ x, z }))]);
  const p = ({ x, z }: Punto, d: number) => ubicar(tramo, centro - x, base + z, d);
  for (const [a, b, c] of triangular([borde], [])) {
    if (!a || !b || !c) continue;
    malla.triangulo(p(a, d1), p(b, d1), p(c, d1), [n.x, 0, n.z], color);
    if (dorso) malla.triangulo(p(a, d0), p(b, d0), p(c, d0), [-n.x, 0, -n.z], color);
  }
  if (d0 === d1) return;
  for (const [a, b] of ladosDe(borde as Anillo)) {
    // Lo que se apoya en el piso no se ve por debajo.
    if (base + a.z <= 0 && base + b.z <= 0) continue;
    const lado = b.z - a.z;
    const canto: Vector = [-u.x * lado, a.x - b.x, -u.z * lado];
    malla.cuadro(p(a, d0), p(a, d1), p(b, d1), p(b, d0), canto, color);
  }
}
