import { expect, test } from 'vitest';
import { type Macizo, quitarTapadas } from './macizos.ts';
import { Malla, type Vector } from './malla.ts';

/** Un cubo cerrado de un metro, con su bloque, desde esa esquina. */
function ponerCubo(malla: Malla, [x, y, z]: Vector, lado = 1) {
  const corte = (alto: number): Vector[] => [
    [x, alto, z],
    [x + lado, alto, z],
    [x + lado, alto, z + lado],
    [x, alto, z + lado],
  ];
  const [abajo, arriba] = [corte(y), corte(y + lado)];
  malla.bloques.push([abajo, arriba]);
  const cara = (puntas: readonly (Vector | undefined)[], afuera: Vector) => {
    const [a, b, c, d] = puntas;
    if (a && b && c && d) malla.cuadro(a, b, c, d, afuera, 0);
  };
  cara(abajo, [0, -1, 0]);
  cara(arriba, [0, 1, 0]);
  const lados: Vector[] = [
    [0, 0, -1],
    [1, 0, 0],
    [0, 0, 1],
    [-1, 0, 0],
  ];
  for (const [i, afuera] of lados.entries()) {
    const k = (i + 1) % 4;
    cara([abajo[i], abajo[k], arriba[k], arriba[i]], afuera);
  }
}

const caras = (malla: Malla) => malla.posiciones.length / 9;

test('un cubo suelto queda completo', () => {
  const malla = new Malla();
  ponerCubo(malla, [0, 0, 0]);
  quitarTapadas(malla);
  expect(caras(malla)).toBe(12);
});

test('entre dos cubos pegados sobran las dos caras que se tocan', () => {
  const malla = new Malla();
  ponerCubo(malla, [0, 0, 0]);
  ponerCubo(malla, [1, 0, 0]);
  quitarTapadas(malla);
  expect(caras(malla)).toBe(20);
});

test('una cara tapada a medias se queda', () => {
  const malla = new Malla();
  ponerCubo(malla, [0, 0, 0]);
  ponerCubo(malla, [1, 0.5, 0]);
  quitarTapadas(malla);
  expect(caras(malla)).toBe(24);
});

test('un cubo metido en otro desaparece, y el de afuera no', () => {
  const malla = new Malla();
  ponerCubo(malla, [0.25, 0.25, 0.25], 0.5);
  ponerCubo(malla, [0, 0, 0]);
  const mover = quitarTapadas(malla);
  expect(caras(malla)).toBe(12);
  expect(Math.max(...malla.posiciones)).toBe(1);
  // Lo que seguía después de lo que se quitó corre hasta el principio.
  expect(mover(12 * 3)).toBe(0);
  expect(mover(24 * 3)).toBe(12 * 3);
  expect(malla.normales).toHaveLength(malla.posiciones.length);
  expect(malla.colores).toHaveLength(malla.posiciones.length);
});

test('un bloque sin grosor no tapa nada', () => {
  const malla = new Malla();
  ponerCubo(malla, [0, 0, 0]);
  const aro: Vector[] = [
    [-5, 1, -5],
    [5, 1, -5],
    [5, 1, 5],
    [-5, 1, 5],
  ];
  malla.bloques.push([aro, aro]);
  quitarTapadas(malla);
  expect(caras(malla)).toBe(12);
});

test('tapa también lo que viene de afuera, y respeta lo que ya estaba', () => {
  const piso: Macizo = {
    ...{ x0: -9, x1: 9, y0: -0.1, y1: 0, z0: -9, z1: 9 },
    contiene: () => true,
  };
  const malla = new Malla();
  ponerCubo(malla, [0, 0, 0]);
  const antes = malla.posiciones.length;
  ponerCubo(malla, [3, 0, 0]);
  quitarTapadas(malla, antes, [piso]);
  expect(caras(malla)).toBe(12 + 10);
});

test('lo que se ve por los dos lados se queda si uno está al aire', () => {
  const pegada = (z: number, porLosDosLados: boolean) => {
    const malla = new Malla();
    ponerCubo(malla, [0, 0, 0]);
    const antes = malla.posiciones.length;
    malla.trianguloSuave(
      [
        { en: [0.2, 0.2, z], hacia: [0, 0, 1], color: 0 },
        { en: [0.8, 0.2, z], hacia: [0, 0, 1], color: 0 },
        { en: [0.5, 0.8, z], hacia: [0, 0, 1], color: 0 },
      ],
      0,
    );
    quitarTapadas(malla, antes, [], porLosDosLados);
    return caras(malla) - 12;
  };
  expect(pegada(0, false)).toBe(0);
  expect(pegada(0, true)).toBe(1);
  expect(pegada(0.5, true)).toBe(0);
});
