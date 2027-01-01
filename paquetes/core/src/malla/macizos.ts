import type { Caja } from './cajas.ts';
import { type Bloque, type Malla, sumar, type Vector } from './malla.ts';

/** Un volumen cerrado y opaco: lo que quede todo adentro no se ve desde ninguna parte. */
export interface Macizo extends Caja {
  readonly y0: number;
  readonly y1: number;
  /** Solo se le pregunta por puntos de su caja. */
  contiene(x: number, y: number, z: number): boolean;
}

/** Metros. Una cara está tapada si lo que tiene justo al frente es macizo. */
const AL_FRENTE = 0.002;
/** Metros que se perdonan al comparar, para no confundir el redondeo con una rendija. */
const HOLGURA = 0.0005;
/** Metros de los cuadros donde se buscan los bloques. */
const LADO = 1;
/** Cuadros que puede ocupar un bloque. Los que ocupan más, como una cornisa larga, van en una lista aparte. */
const CUADROS_MAXIMOS = 64;
/** Metros entre los puntos que se miran de una cara: un macizo puede seguir donde termina otro. */
const PASO = 0.1;
const PASOS_MAXIMOS = 8;

/**
 * Quita de la malla, desde ese número de `posiciones`, los triángulos que quedaron metidos en un bloque suyo o en uno de
 * los `otros`: el extremo de una viga dentro del muro, la tapa de un zócalo bajo la pilastra. Devuelve a dónde fue a dar
 * cada vértice. Con `porLosDosLados`, solo los que tienen tapada también la espalda.
 */
export function quitarTapadas(
  { posiciones, normales, colores, bloques }: Malla,
  desde = 0,
  otros: readonly Macizo[] = [],
  porLosDosLados = false,
): (vertice: number) => number {
  const estaAdentro = buscador(bloques.map(aMacizo), otros);
  const quitados: number[] = [];
  let queda = desde;
  for (let i = desde; i < posiciones.length; i += 9) {
    const tapado =
      estaTapado(posiciones, i, estaAdentro, AL_FRENTE) &&
      (!porLosDosLados || estaTapado(posiciones, i, estaAdentro, -AL_FRENTE));
    if (tapado) {
      quitados.push(i / 3);
      continue;
    }
    if (queda !== i) {
      for (let k = 0; k < 9; k++) {
        posiciones[queda + k] = posiciones[i + k] ?? 0;
        normales[queda + k] = normales[i + k] ?? 0;
        colores[queda + k] = colores[i + k] ?? 0;
      }
    }
    queda += 9;
  }
  if (quitados.length > 0) posiciones.length = normales.length = colores.length = queda;
  return (vertice) => vertice - 3 * quitados.filter((quitado) => quitado < vertice).length;
}

type Buscador = (x: number, y: number, z: number) => boolean;

function buscador(bloques: readonly Macizo[], otros: readonly Macizo[]): Buscador {
  const grandes = [...otros];
  const cuadros = new Map<number, Macizo[]>();
  for (const bloque of bloques) {
    const [i0, i1] = [Math.floor(bloque.x0 / LADO), Math.floor(bloque.x1 / LADO)];
    const [j0, j1] = [Math.floor(bloque.z0 / LADO), Math.floor(bloque.z1 / LADO)];
    if ((i1 - i0 + 1) * (j1 - j0 + 1) > CUADROS_MAXIMOS) {
      grandes.push(bloque);
      continue;
    }
    for (let i = i0; i <= i1; i++) {
      for (let j = j0; j <= j1; j++) {
        const vecinos = cuadros.get(i * 65_536 + j);
        if (vecinos) vecinos.push(bloque);
        else cuadros.set(i * 65_536 + j, [bloque]);
      }
    }
  }
  const enAlguno = (macizos: readonly Macizo[], x: number, y: number, z: number) => {
    for (const uno of macizos) {
      if (y < uno.y0 || y > uno.y1 || x < uno.x0 || x > uno.x1 || z < uno.z0 || z > uno.z1)
        continue;
      if (uno.contiene(x, y, z)) return true;
    }
    return false;
  };
  return (x, y, z) => {
    const cerca = cuadros.get(Math.floor(x / LADO) * 65_536 + Math.floor(z / LADO));
    return (cerca !== undefined && enAlguno(cerca, x, y, z)) || enAlguno(grandes, x, y, z);
  };
}

/** Si todo lo que la cara tiene a esos metros hacia el frente queda dentro de algún macizo. */
function estaTapado(
  posiciones: readonly number[],
  i: number,
  estaAdentro: Buscador,
  metros: number,
): boolean {
  // Sin listas de paso: esto corre en cada triángulo de la ciudad, y casi todos salen en la primera pregunta.
  const ax = posiciones[i] ?? 0;
  const ay = posiciones[i + 1] ?? 0;
  const az = posiciones[i + 2] ?? 0;
  const ux = (posiciones[i + 3] ?? 0) - ax;
  const uy = (posiciones[i + 4] ?? 0) - ay;
  const uz = (posiciones[i + 5] ?? 0) - az;
  const vx = (posiciones[i + 6] ?? 0) - ax;
  const vy = (posiciones[i + 7] ?? 0) - ay;
  const vz = (posiciones[i + 8] ?? 0) - az;
  const nx = uy * vz - uz * vy;
  const ny = uz * vx - ux * vz;
  const nz = ux * vy - uy * vx;
  const frente = metros / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1);
  const x = ax + nx * frente;
  const y = ay + ny * frente;
  const z = az + nz * frente;
  // El centro primero: las puntas suelen caer en el borde de otra pieza.
  if (!estaAdentro(x + (ux + vx) / 3, y + (uy + vy) / 3, z + (uz + vz) / 3)) return false;
  if (!estaAdentro(x, y, z) || !estaAdentro(x + ux, y + uy, z + uz)) return false;
  if (!estaAdentro(x + vx, y + vy, z + vz)) return false;
  const largo = Math.sqrt(Math.max(ux * ux + uy * uy + uz * uz, vx * vx + vy * vy + vz * vz));
  const pasos = Math.min(Math.ceil(largo / PASO) + 1, PASOS_MAXIMOS);
  for (let j = 0; j <= pasos; j++) {
    for (let k = 0; k <= pasos - j; k++) {
      const u = j / pasos;
      const v = k / pasos;
      if (!estaAdentro(x + ux * u + vx * v, y + uy * u + vy * v, z + uz * u + vz * v)) return false;
    }
  }
  return true;
}

/** Sus caras se calculan solo si alguien cae cerca: a casi ningún bloque le pasa. */
function aMacizo(bloque: Bloque): Macizo {
  let x0 = Number.POSITIVE_INFINITY;
  let y0 = Number.POSITIVE_INFINITY;
  let z0 = Number.POSITIVE_INFINITY;
  let x1 = Number.NEGATIVE_INFINITY;
  let y1 = Number.NEGATIVE_INFINITY;
  let z1 = Number.NEGATIVE_INFINITY;
  for (const corte of bloque) {
    for (const punto of corte) {
      const x = punto[0];
      const y = punto[1];
      const z = punto[2];
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
      if (z < z0) z0 = z;
      if (z > z1) z1 = z;
    }
  }
  let planos: readonly number[] | undefined;
  return {
    x0: x0 - HOLGURA,
    x1: x1 + HOLGURA,
    y0: y0 - HOLGURA,
    y1: y1 + HOLGURA,
    z0: z0 - HOLGURA,
    z1: z1 + HOLGURA,
    contiene(x, y, z) {
      planos ??= planosDe(bloque);
      return planos.length > 0 && detrasDeTodos(planos, x, y, z);
    },
  };
}

function detrasDeTodos(planos: readonly number[], x: number, y: number, z: number): boolean {
  for (let i = 0; i < planos.length; i += 4) {
    const fuera = (planos[i] ?? 0) * x + (planos[i + 1] ?? 0) * y + (planos[i + 2] ?? 0) * z;
    if (fuera > (planos[i + 3] ?? 0)) return false;
  }
  return true;
}

/**
 * Las caras del bloque, de a cuatro números: hacia dónde mira y a qué distancia queda. Ninguna si no tiene grosor o
 * tiene entradas: ahí no se puede asegurar que lo de adentro no se vea.
 */
function planosDe([abajo, arriba]: Bloque): readonly number[] {
  const puntos = [...abajo, ...arriba];
  const medio = puntos.reduce<Vector>(
    (suma, punto) => sumar(suma, punto, 1 / puntos.length),
    [0, 0, 0],
  );
  const planos: number[] = [];
  let aplastado = false;
  const poner = (x: number, y: number, z: number, [px, py, pz]: Vector) => {
    const largo = Math.sqrt(x * x + y * y + z * z);
    if (largo < 1e-9) return;
    const lejos = (x * (px - medio[0]) + y * (py - medio[1]) + z * (pz - medio[2])) / largo;
    if (Math.abs(lejos) < HOLGURA) aplastado = true;
    const parte = (lejos < 0 ? -1 : 1) / largo;
    planos.push(x * parte, y * parte, z * parte, (x * px + y * py + z * pz) * parte + HOLGURA);
  };
  for (const corte of [abajo, arriba]) {
    let [x, y, z] = [0, 0, 0];
    for (const [i, a] of corte.entries()) {
      const b = corte[(i + 1) % corte.length] ?? a;
      x += (a[1] - b[1]) * (a[2] + b[2]);
      y += (a[2] - b[2]) * (a[0] + b[0]);
      z += (a[0] - b[0]) * (a[1] + b[1]);
    }
    if (corte[0]) poner(x, y, z, corte[0]);
  }
  for (const [i, a] of abajo.entries()) {
    const k = (i + 1) % abajo.length;
    const [b, c, d] = [abajo[k], arriba[k], arriba[i]];
    if (!b || !c || !d) return [];
    const [ux, uy, uz] = sumar(c, a, -1);
    const [vx, vy, vz] = sumar(d, b, -1);
    poner(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx, a);
  }
  const sinEntradas = puntos.every(([x, y, z]) => detrasDeTodos(planos, x, y, z));
  return sinEntradas && !aplastado ? planos : [];
}
