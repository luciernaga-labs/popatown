import type { Rumbo } from '../ciudad/contrato.ts';
import type { Malla, Vector } from '../malla/malla.ts';
import { type Anillo, alinear } from '../malla/poligonos.ts';
import type { Punto } from '../mapa/proyeccion.ts';

export const HACIA: Readonly<Record<Rumbo, Punto>> = {
  norte: { x: 0, z: -1 },
  sur: { x: 0, z: 1 },
  oriente: { x: 1, z: 0 },
  occidente: { x: -1, z: 0 },
};
const LARGO_MINIMO = 2;

/** Pedazo recto de muro. `n` va hacia la calle y `u` a lo largo, hacia la izquierda de quien mira de frente. */
export interface Tramo {
  readonly origen: Punto;
  readonly u: Punto;
  readonly n: Punto;
  readonly largo: number;
}

/** Un mismo contorno se pregunta por cada rumbo y por cada frente, y enderezarlo es lo que más tarda. */
const enderezados = new WeakMap<Anillo, Anillo>();

function enderezar(contorno: Anillo): Anillo {
  const listo = enderezados.get(contorno) ?? alinear(contorno);
  enderezados.set(contorno, listo);
  return listo;
}

/** Los tramos del contorno que miran hacia un rumbo, en orden de un extremo al otro. */
export function buscarTramos(contorno: Anillo, mira: Rumbo): Tramo[] {
  const rumbo = HACIA[mira];
  const rectos = enderezar(contorno);
  return rectos
    .flatMap((a, i): Tramo[] => {
      const b = rectos[(i + 1) % rectos.length] ?? a;
      const largo = Math.hypot(b.x - a.x, b.z - a.z);
      if (largo < LARGO_MINIMO) return [];
      const u = { x: (b.x - a.x) / largo, z: (b.z - a.z) / largo };
      const n = { x: u.z, z: -u.x };
      return n.x * rumbo.x + n.z * rumbo.z > 0.7 ? [{ origen: a, u, n, largo }] : [];
    })
    .sort((a, b) => avance(a, rumbo) - avance(b, rumbo));
}

const avance = ({ origen }: Tramo, rumbo: Punto) => origen.x * -rumbo.z + origen.z * rumbo.x;

/** Donde se miden los detalles: un muro quebrado los correría si contaran todos sus pedazos. */
export const elMasLargo = (tramos: readonly Tramo[]): Tramo | undefined =>
  tramos.reduce<Tramo | undefined>(
    (mayor, tramo) => (mayor && mayor.largo >= tramo.largo ? mayor : tramo),
    undefined,
  );

/** Lleva una posición del muro (a lo largo, altura, hacia la calle) al mundo. */
export function ubicar({ origen, u, n }: Tramo, largo: number, y: number, fuera: number): Vector {
  return [origen.x + u.x * largo + n.x * fuera, y, origen.z + u.z * largo + n.z * fuera];
}

/** El mismo sitio visto desde arriba. */
export function enPlanta(tramo: Tramo, largo: number, fuera: number): Punto {
  const [x, , z] = ubicar(tramo, largo, 0, fuera);
  return { x, z };
}

export type Rango = readonly [desde: number, hasta: number];

export function ponerCaja(
  malla: Malla,
  tramo: Tramo,
  [s0, s1]: Rango,
  [y0, y1]: Rango,
  [d0, d1]: Rango,
  color: number,
  /** Las caras que quedan contra otra pieza o contra el piso no hace falta dibujarlas. */
  {
    arriba = true,
    abajo = true,
    puntas = true,
    atras = false,
  }: {
    readonly arriba?: boolean;
    readonly abajo?: boolean;
    readonly puntas?: boolean;
    readonly atras?: boolean;
  } = {},
): void {
  const p = (s: number, y: number, d: number) => ubicar(tramo, s, y, d);
  const { u, n } = tramo;
  const corte = (y: number) => [p(s0, y, d0), p(s0, y, d1), p(s1, y, d1), p(s1, y, d0)];
  malla.bloques.push([corte(y0), corte(y1)]);
  malla.cuadro(p(s0, y0, d1), p(s0, y1, d1), p(s1, y1, d1), p(s1, y0, d1), [n.x, 0, n.z], color);
  if (puntas) {
    malla.cuadro(
      p(s0, y0, d0),
      p(s0, y1, d0),
      p(s0, y1, d1),
      p(s0, y0, d1),
      [-u.x, 0, -u.z],
      color,
    );
    malla.cuadro(p(s1, y0, d0), p(s1, y1, d0), p(s1, y1, d1), p(s1, y0, d1), [u.x, 0, u.z], color);
  }
  if (atras)
    malla.cuadro(
      p(s0, y0, d0),
      p(s0, y1, d0),
      p(s1, y1, d0),
      p(s1, y0, d0),
      [-n.x, 0, -n.z],
      color,
    );
  if (arriba)
    malla.cuadro(p(s0, y1, d0), p(s0, y1, d1), p(s1, y1, d1), p(s1, y1, d0), [0, 1, 0], color);
  if (abajo)
    malla.cuadro(p(s0, y0, d0), p(s0, y0, d1), p(s1, y0, d1), p(s1, y0, d0), [0, -1, 0], color);
}

export function ponerAbanico(
  malla: Malla,
  tramo: Tramo,
  centro: number,
  y: number,
  radio: number,
  fuera: number,
  angulo: number,
  lados: number,
  color: number,
): void {
  const { n } = tramo;
  const p = (i: number) => {
    const a = (i / lados) * angulo;
    return ubicar(tramo, centro + Math.cos(a) * radio, y + Math.sin(a) * radio, fuera);
  };
  for (let i = 0; i < lados; i++) {
    malla.triangulo(ubicar(tramo, centro, y, fuera), p(i), p(i + 1), [n.x, 0, n.z], color);
  }
}
