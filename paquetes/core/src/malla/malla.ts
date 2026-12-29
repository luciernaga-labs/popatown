export type Vector = readonly [x: number, y: number, z: number];

/** Junta triángulos con su color en listas planas, listas para la tarjeta gráfica. */
export class Malla {
  readonly posiciones: number[] = [];
  readonly normales: number[] = [];
  readonly colores: number[] = [];

  /** El orden de los puntos no importa: la cara queda mirando hacia `afuera`. */
  triangulo(a: Vector, b: Vector, c: Vector, afuera: Vector, color: number): void {
    const normal = normalDe(a, b, c);
    if (!normal) return;
    const alReves = punto(normal, afuera) < 0;
    const [nx, ny, nz] = alReves ? invertir(normal) : normal;
    for (const vertice of alReves ? [a, c, b] : [a, b, c]) {
      this.posiciones.push(...vertice);
      this.normales.push(nx, ny, nz);
      this.colores.push(
        ((color >> 16) & 255) / 255,
        ((color >> 8) & 255) / 255,
        (color & 255) / 255,
      );
    }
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
  ): void {
    const giro = (i: number, [radio, y]: readonly [number, number]): Vector => {
      const angulo = (i / lados) * Math.PI * 2;
      return [cx + Math.cos(angulo) * radio, y, cz + Math.sin(angulo) * radio];
    };
    for (const [j, arriba] of perfil.entries()) {
      const abajo = perfil[j - 1];
      if (!abajo) continue;
      for (let i = 0; i < lados; i++) {
        const angulo = ((i + 0.5) / lados) * Math.PI * 2;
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

function normalDe(a: Vector, b: Vector, c: Vector): Vector | undefined {
  const [ux, uy, uz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const [vx, vy, vz] = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
  const [x, y, z] = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
  const largo = Math.hypot(x, y, z);
  return largo > 1e-9 ? [x / largo, y / largo, z / largo] : undefined;
}

const punto = (a: Vector, b: Vector) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const invertir = ([x, y, z]: Vector): Vector => [-x, -y, -z];
