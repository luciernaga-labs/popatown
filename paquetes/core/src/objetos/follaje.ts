import type { Azar } from '../azar/azar.ts';
import type { Vector } from '../malla/malla.ts';

/** Un color sRGB con sus partes de 0 a 1. */
export type Color = Vector;

/**
 * Un árbol en triángulos. Primero va la madera y después las hojas en desorden: dibujar solo las
 * primeras ralea toda la copa por igual.
 */
export interface Follaje {
  readonly posiciones: Float32Array<ArrayBuffer>;
  readonly normales: Float32Array<ArrayBuffer>;
  readonly colores: Float32Array<ArrayBuffer>;
  /** Por vértice: lo que falta para llegar al centro de su hoja y el turno de esa hoja, de 0 a 1. */
  readonly hojas: Float32Array<ArrayBuffer>;
  readonly triangulosDeMadera: number;
  readonly triangulosDeHojas: number;
}

type Triangulo = readonly [a: Vector, b: Vector, c: Vector, color: Color];

interface Hoja {
  readonly centro: Vector;
  readonly normal: Vector;
  readonly triangulos: readonly Triangulo[];
}

/** Va juntando la madera y las hojas de un árbol. */
export class Taller {
  readonly #madera: { readonly triangulo: Triangulo; readonly normal: Vector }[] = [];
  readonly #hojas: Hoja[] = [];

  /** La normal de una hoja no es la de su cara: así la luz modela la copa y no cada hoja. */
  hoja(centro: Vector, normal: Vector, ...triangulos: readonly Triangulo[]): void {
    this.#hojas.push({ centro, normal, triangulos });
  }

  /** Un tubo que pasa por cada punto con su radio. */
  tubo(
    puntos: readonly (readonly [punto: Vector, radio: number])[],
    lados: number,
    desde: Color,
    hasta: Color = desde,
  ): void {
    const aros = puntos.map(([punto, radio], i) => {
      const antes = puntos[i - 1]?.[0] ?? punto;
      const despues = puntos[i + 1]?.[0] ?? punto;
      const eje = unitario(sumar(despues, antes, -1));
      const u = unitario(cruz(eje, Math.abs(eje[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]));
      const v = cruz(eje, u);
      return Array.from({ length: lados }, (_, k) => {
        const angulo = (k / lados) * Math.PI * 2;
        const normal = sumar(sumar([0, 0, 0], u, Math.cos(angulo)), v, Math.sin(angulo));
        return { punto: sumar(punto, normal, radio), normal };
      });
    });
    for (const [i, arriba] of aros.entries()) {
      const abajo = aros[i - 1];
      if (!abajo) continue;
      const color = mezclar(desde, hasta, i / aros.length);
      for (const [k, a] of abajo.entries()) {
        const [b, c, d] = [arriba[k], arriba[(k + 1) % lados], abajo[(k + 1) % lados]];
        if (!b || !c || !d) continue;
        this.#madera.push(
          { triangulo: [a.punto, b.punto, c.punto, color], normal: a.normal },
          { triangulo: [a.punto, c.punto, d.punto, color], normal: a.normal },
        );
      }
    }
  }

  terminar(azar: Azar): Follaje {
    const triangulosDeMadera = this.#madera.length;
    const triangulosDeHojas = this.#hojas.reduce((suma, hoja) => suma + hoja.triangulos.length, 0);
    // Con el tamaño ya sabido se escribe una sola vez: crecer listas de este largo frena la carga.
    const vertices = (triangulosDeMadera + triangulosDeHojas) * 3;
    const posiciones = new Float32Array(vertices * 3);
    const normales = new Float32Array(vertices * 3);
    const colores = new Float32Array(vertices * 3);
    const hojas = new Float32Array(vertices * 4);
    let i = 0;
    const poner = ([a, b, c, color]: Triangulo, normal: Vector, centro?: Vector, turno = 0) => {
      for (const vertice of [a, b, c]) {
        for (const eje of EJES) {
          posiciones[i * 3 + eje] = vertice[eje];
          normales[i * 3 + eje] = normal[eje];
          colores[i * 3 + eje] = color[eje];
          if (centro) hojas[i * 4 + eje] = centro[eje] - vertice[eje];
        }
        hojas[i * 4 + 3] = turno;
        i++;
      }
    };
    for (const { triangulo, normal } of this.#madera) poner(triangulo, normal);
    const mezcladas = this.#hojas
      .map((hoja) => ({ hoja, orden: azar() }))
      .sort((a, b) => a.orden - b.orden);
    for (const [turno, { hoja }] of mezcladas.entries()) {
      for (const triangulo of hoja.triangulos) {
        poner(triangulo, hoja.normal, hoja.centro, turno / mezcladas.length);
      }
    }
    return { posiciones, normales, colores, hojas, triangulosDeMadera, triangulosDeHojas };
  }
}

const EJES = [0, 1, 2] as const;

export const sumar = (a: Vector, b: Vector, veces = 1): Vector => [
  a[0] + b[0] * veces,
  a[1] + b[1] * veces,
  a[2] + b[2] * veces,
];

export const cruz = (a: Vector, b: Vector): Vector => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];

export function unitario([x, y, z]: Vector): Vector {
  const largo = Math.hypot(x, y, z) || 1;
  return [x / largo, y / largo, z / largo];
}

export const mezclar = (a: Color, b: Color, parte: number): Color =>
  sumar(a, sumar(b, a, -1), parte);

export const aColor = (color: number): Color => [
  ((color >> 16) & 255) / 255,
  ((color >> 8) & 255) / 255,
  (color & 255) / 255,
];
