export type Vector = readonly [x: number, y: number, z: number];

/** `a` más `veces` veces `b`. */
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

export const punto = (a: Vector, b: Vector) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** Dos cortes con los mismos puntos y en el mismo orden: lo que hay entre ellos es macizo. */
export type Bloque = readonly [abajo: readonly Vector[], arriba: readonly Vector[]];

/** Junta triángulos con su color en listas planas, listas para la tarjeta gráfica. */
export class Malla {
  readonly posiciones: number[] = [];
  readonly normales: number[] = [];
  readonly colores: number[] = [];
  /** Los volúmenes cerrados que se han puesto: `quitarTapadas` quita lo que haya quedado adentro. */
  readonly bloques: Bloque[] = [];

  /** El orden de los puntos no importa: la cara queda mirando hacia `afuera`. */
  triangulo(a: Vector, b: Vector, c: Vector, afuera: Vector, color: number): void {
    const normal = normalDe(a, b, c);
    if (!normal) return;
    const alReves = punto(normal, afuera) < 0;
    const hacia: Vector = alReves ? [-normal[0], -normal[1], -normal[2]] : normal;
    this.poner(a, hacia, color);
    this.poner(alReves ? c : b, hacia, color);
    this.poner(alReves ? b : c, hacia, color);
  }

  /** Una normal por punta: las caras vecinas se funden y parecen una sola curva. */
  trianguloSuave(puntas: readonly [Punta, Punta, Punta], color: number): void {
    const [a, b, c] = puntas;
    const normal = normalDe(a.en, b.en, c.en);
    if (!normal) return;
    const alReves = puntas.reduce((suma, { hacia }) => suma + punto(normal, hacia), 0) < 0;
    for (const { en, hacia, color: propio } of alReves ? [a, c, b] : [a, b, c]) {
      this.poner(en, hacia, propio ?? color);
    }
  }

  private poner(vertice: Vector, normal: Vector, color: number): void {
    this.posiciones.push(vertice[0], vertice[1], vertice[2]);
    this.normales.push(normal[0], normal[1], normal[2]);
    this.colores.push(((color >> 16) & 255) / 255, ((color >> 8) & 255) / 255, (color & 255) / 255);
  }

  cuadro(a: Vector, b: Vector, c: Vector, d: Vector, afuera: Vector, color: number): void {
    this.triangulo(a, b, c, afuera, color);
    this.triangulo(a, c, d, afuera, color);
  }

  /** Gira un perfil de radios y alturas alrededor de un eje vertical: columnas, cúpulas. */
  revolucion(
    [cx, , cz]: Vector,
    perfil: readonly (readonly [radio: number, y: number])[],
    lados: number,
    color: number,
    { suave = false, inicio = 0, vuelta = 1 }: Giro = {},
  ): void {
    const anguloDe = (i: number) => inicio + (i / lados) * Math.PI * 2 * vuelta;
    const giro = (i: number, [radio, y]: readonly [number, number]): Vector => {
      const angulo = anguloDe(i);
      return [cx + Math.cos(angulo) * radio, y, cz + Math.sin(angulo) * radio];
    };
    const corte = (en: readonly [number, number]) =>
      Array.from({ length: lados }, (_, i) => giro(i, en));
    const inclinaciones = suave ? suavizar(perfil) : [];
    for (const [j, arriba] of perfil.entries()) {
      const abajo = perfil[j - 1];
      if (!abajo) continue;
      if (vuelta === 1) this.bloques.push([corte(abajo), corte(arriba)]);
      const [enAbajo, enArriba] = inclinaciones[j - 1] ?? [];
      for (let i = 0; i < lados; i++) {
        if (enAbajo && enArriba) {
          const punta = (k: number, en: readonly [number, number], [r, y]: Inclinacion): Punta => ({
            en: giro(k, en),
            hacia: [Math.cos(anguloDe(k)) * r, y, Math.sin(anguloDe(k)) * r],
          });
          const [a, b] = [punta(i, abajo, enAbajo), punta(i, arriba, enArriba)];
          const [c, d] = [punta(i + 1, arriba, enArriba), punta(i + 1, abajo, enAbajo)];
          this.trianguloSuave([a, b, c], color);
          this.trianguloSuave([a, c, d], color);
          continue;
        }
        const angulo = anguloDe(i + 0.5);
        // La cara mira hacia afuera del eje y se inclina según el perfil.
        const dy = arriba[1] - abajo[1];
        const dr = arriba[0] - abajo[0];
        const afuera: Vector = [Math.cos(angulo) * dy, -dr, Math.sin(angulo) * dy];
        this.cuadro(
          giro(i, abajo),
          giro(i, arriba),
          giro(i + 1, arriba),
          giro(i + 1, abajo),
          afuera,
          color,
        );
      }
    }
  }
}

interface Giro {
  /** Funde las caras vecinas. Las aristas de más de 30° siguen marcadas. */
  readonly suave?: boolean;
  /** Ángulo donde empieza, en radianes: 0 es el oriente y crece hacia el sur. */
  readonly inicio?: number;
  /** De 0 a 1. Con 0,5 sale media columna. */
  readonly vuelta?: number;
}

export interface Punta {
  readonly en: Vector;
  readonly hacia: Vector;
  /** Si falta, usa el del triángulo. */
  readonly color?: number;
}

/** Hacia dónde mira un punto del perfil: cuánto hacia afuera del eje y cuánto hacia arriba. */
type Inclinacion = readonly [afuera: number, arriba: number];

const COSENO_ARISTA = Math.cos(Math.PI / 6);

/** Las inclinaciones de las dos puntas de cada tramo del perfil. */
function suavizar(
  perfil: readonly (readonly [radio: number, y: number])[],
): (readonly [Inclinacion, Inclinacion])[] {
  const propias = perfil.slice(1).map(([radio, y], i): Inclinacion => {
    const [radioAntes, yAntes] = perfil[i] ?? [radio, y];
    const largo = Math.hypot(y - yAntes, radio - radioAntes) || 1;
    return [(y - yAntes) / largo, (radioAntes - radio) / largo];
  });
  const fundir = (una: Inclinacion, otra: Inclinacion | undefined): Inclinacion => {
    if (!otra || una[0] * otra[0] + una[1] * otra[1] < COSENO_ARISTA) return una;
    const largo = Math.hypot(una[0] + otra[0], una[1] + otra[1]);
    return [(una[0] + otra[0]) / largo, (una[1] + otra[1]) / largo];
  };
  return propias.map((una, i) => [fundir(una, propias[i - 1]), fundir(una, propias[i + 1])]);
}

function normalDe(a: Vector, b: Vector, c: Vector): Vector | undefined {
  // Sin listas de paso y sin `Math.hypot`: esto corre en cada triángulo de la ciudad, y tardarían más que las cuentas.
  const ux = b[0] - a[0];
  const uy = b[1] - a[1];
  const uz = b[2] - a[2];
  const vx = c[0] - a[0];
  const vy = c[1] - a[1];
  const vz = c[2] - a[2];
  const x = uy * vz - uz * vy;
  const y = uz * vx - ux * vz;
  const z = ux * vy - uy * vx;
  const largo = Math.sqrt(x * x + y * y + z * z);
  return largo > 1e-9 ? [x / largo, y / largo, z / largo] : undefined;
}
