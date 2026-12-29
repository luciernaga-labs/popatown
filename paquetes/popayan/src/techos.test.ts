import {
  alturaDe,
  crearProyeccion,
  type Edificio,
  Malla,
  type Punto,
  ponerEdificio,
  type Vector,
} from '@popatown/core';
import { expect, test } from 'vitest';
import { popayan } from './index.ts';

const PENDIENTE = 0.42;
/** Metros que sube la teja del muro a la cima plana. */
const SUBIDA = 4.8 * PENDIENTE;

const ANCHO_MINIMO = 0.01;

type Cara = readonly [Vector, Vector, Vector];
interface Techo {
  readonly id: string;
  readonly altura: number;
  readonly teja: readonly Cara[];
  readonly muros: readonly Cara[];
  /** Lo que tapa la teja visto desde arriba, según el cielo raso del alero y la planta de la casa. */
  readonly planta: number;
}

const { estilo } = popayan;
const proyeccion = crearProyeccion(popayan.origen);
// Los detalles de la fachada estorban para reconocer los muros, y no cambian el techo.
const techos = popayan.edificios
  .filter(({ fachada }) => fachada?.techo !== 'plano')
  .map(({ fachada: _, ...edificio }) => medir(edificio));

test('hay techos que revisar', () => {
  expect(techos.length).toBeGreaterThan(500);
  for (const { teja, muros } of techos) {
    expect(teja.length).toBeGreaterThan(0);
    expect(muros.length).toBeGreaterThan(0);
  }
});

test('toda la teja tiene la misma pendiente o es cima plana', () => {
  const malos = techos.filter(({ altura, teja }) =>
    teja.some((cara) => {
      const pendiente = pendienteDe(cara);
      const esCima = pendiente < 0.001 && Math.abs(cara[0][1] - altura - SUBIDA) < 0.02;
      // Un triángulo de milímetros no se ve, y redondear sus puntas le tuerce la pendiente.
      return !esCima && Math.abs(pendiente - PENDIENTE) > 0.02 && enPlanta(cara) > 0.001;
    }),
  );
  expect(malos.map(({ id }) => id)).toEqual([]);
});

test('las caras que se tocan están a la misma altura', () => {
  const malos = techos.filter(({ teja }) => mayorEscalon(teja) > 0.05);
  expect(malos.map(({ id, teja }) => `${id}: ${mayorEscalon(teja).toFixed(2)} m`)).toEqual([]);
});

test('la teja cubre toda la casa sin repetirse', () => {
  const malos = techos.filter(({ teja, planta }) => Math.abs(sumar(teja) - planta) > 0.5);
  expect(malos.map(({ id }) => id)).toEqual([]);
});

test('ningún muro asoma sobre su techo', () => {
  const malos = techos.filter(({ teja, muros }) =>
    muros.some(([a, b, c]) => {
      const tope = Math.max(a[1], b[1], c[1]);
      const alto = [a, b, c].filter(([, y]) => y === tope);
      const [desde = a, hasta = desde] = alto;
      return [0.05, 0.25, 0.5, 0.75, 0.95].some((parte) => {
        const p = {
          x: desde[0] + (hasta[0] - desde[0]) * parte,
          z: desde[2] + (hasta[2] - desde[2]) * parte,
        };
        return teja.some((cara) => (alturaEn(cara, p, 0) ?? tope) < tope);
      });
    }),
  );
  expect(malos.map(({ id }) => id)).toEqual([]);
});

function medir(edificio: Edificio): Techo {
  const malla = new Malla();
  ponerEdificio(malla, edificio, estilo, proyeccion);
  const caras = Array.from({ length: malla.posiciones.length / 9 }, (_, i) => {
    const vertice = (j: number): Vector => {
      const [x = 0, y = 0, z = 0] = malla.posiciones.slice(i * 9 + j * 3, i * 9 + j * 3 + 3);
      return [x, y, z];
    };
    const cara: Cara = [vertice(0), vertice(1), vertice(2)];
    return { cara, mira: Math.sign(malla.normales[i * 9 + 1] ?? 0) };
  });
  const que = (mira: number) => caras.filter((una) => una.mira === mira).map(({ cara }) => cara);
  const { contorno, patios = [] } = edificio;
  return {
    id: edificio.id,
    altura: alturaDe(edificio, estilo),
    teja: que(1),
    muros: que(0),
    planta:
      sumar(que(-1)) + patios.reduce((resto, patio) => resto - areaDe(patio), areaDe(contorno)),
  };
}

function areaDe(contorno: Edificio['contorno']): number {
  const puntos = contorno.map(proyeccion.aMetros);
  const doble = puntos.reduce((suma, p, i) => {
    const q = puntos[(i + 1) % puntos.length] ?? p;
    return suma + p.x * q.z - q.x * p.z;
  }, 0);
  return Math.abs(doble) / 2;
}

function sumar(caras: readonly Cara[]): number {
  return caras.reduce((suma, cara) => suma + enPlanta(cara), 0);
}

function enPlanta([a, b, c]: Cara): number {
  return Math.abs((b[0] - a[0]) * (c[2] - a[2]) - (c[0] - a[0]) * (b[2] - a[2])) / 2;
}

function pendienteDe([a, b, c]: Cara): number {
  const [ux, uy, uz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const [vx, vy, vz] = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
  return Math.hypot(uy * vz - uz * vy, ux * vy - uy * vx) / Math.abs(uz * vx - ux * vz);
}

/** La menor altura del triángulo visto en planta. */
function anchoDe(cara: Cara): number {
  const lados = cara.map(([x, , z], i) => {
    const [otroX, , otroZ] = cara[(i + 1) % 3] ?? cara[0];
    return Math.hypot(otroX - x, otroZ - z);
  });
  return (2 * enPlanta(cara)) / Math.max(...lados);
}

/** El mayor salto de altura entre dos caras, medido en las puntas y la mitad de cada lado. */
function mayorEscalon(teja: readonly Cara[]): number {
  // En un triángulo casi sin ancho, el redondeo de las puntas inventa la altura fuera de él.
  const anchas = teja.filter((cara) => anchoDe(cara) > ANCHO_MINIMO);
  let mayor = 0;
  for (const cara of anchas) {
    for (const [i, a] of cara.entries()) {
      const b = cara[(i + 1) % 3] ?? a;
      const mitad: Vector = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
      for (const [x, y, z] of [a, mitad]) {
        for (const otra of anchas) {
          if (otra === cara) continue;
          mayor = Math.max(mayor, Math.abs((alturaEn(otra, { x, z }, 0.002) ?? y) - y));
        }
      }
    }
  }
  return mayor;
}

/** Altura de la cara en ese punto, si está encima o a menos de `margen` metros de su borde. */
function alturaEn([a, b, c]: Cara, { x, z }: Punto, margen: number): number | undefined {
  const doble = (b[0] - a[0]) * (c[2] - a[2]) - (c[0] - a[0]) * (b[2] - a[2]);
  if (Math.abs(doble) < 1e-9) return undefined;
  const peso = (p: Vector, q: Vector) => {
    const cruz = (q[0] - p[0]) * (z - p[2]) - (x - p[0]) * (q[2] - p[2]);
    const adentro = (cruz * Math.sign(doble)) / Math.hypot(q[0] - p[0], q[2] - p[2]);
    return adentro >= -margen ? cruz / doble : undefined;
  };
  const [enA, enB, enC] = [peso(b, c), peso(c, a), peso(a, b)];
  if (enA === undefined || enB === undefined || enC === undefined) return undefined;
  return enA * a[1] + enB * b[1] + enC * c[1];
}
