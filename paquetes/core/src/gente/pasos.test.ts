import { describe, expect, test } from 'vitest';
import type { Vector } from '../malla/malla.ts';
import { giroCorto } from '../mapa/medir.ts';
import { CUERPO, type Cuerpo, type Hueso } from './andar.ts';
import { crearPasos } from './pasos.ts';

const CUADRO = 1 / 60;
const cuerpo: Cuerpo = { altura: 1.7, ancho: 1, soltura: 1, braceo: 1, manera: 0.8 };
const suela = ({ origen, arriba, frente }: Hueso, avance: number): Vector => {
  const poner = (i: 0 | 1 | 2) =>
    origen[i] + (frente[i] * avance - arriba[i] * CUERPO.tobillo) * cuerpo.altura;
  return [poner(0), poner(1), poner(2)];
};
const lejos = (a: Vector, b: Vector) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
/** Metros por segundo, hacia dónde y cuánto dura. */
type Tramo = readonly [rapidez: number, rumbo: number, dura: number];

/** Como en el juego: arranca, frena y dobla de una. */
function andar(tramos: readonly Tramo[], alturaEn = (_: { x: number; z: number }) => 0) {
  const pasos = crearPasos(cuerpo, alturaEn, { x: 0, z: 0, rumbo: 0, arriba: false });
  let [x, z] = [0, 0];
  return tramos.flatMap(([rapidez, rumbo, dura]) =>
    Array.from({ length: Math.round(dura / CUADRO) }, () => {
      const [vx, vz] = [Math.sin(rumbo) * rapidez, -Math.cos(rumbo) * rapidez];
      x += vx * CUADRO;
      z += vz * CUADRO;
      const [en, arriba] = [{ x, z }, false];
      const adelante = (t: number) => ({ x: en.x + vx * t, z: en.z + vz * t });
      const sigue = pasos.avanzar({ ...en, arriba, rapidez, rumbo, mira: rumbo, adelante }, CUADRO);
      return { sigue, lugar: pasos.lugar, postura: pasos.posar() };
    }),
  );
}

const { PI } = Math;
describe.each<[string, readonly Tramo[]]>([
  ['camina y para', [[0, 0, 0.5], [1.7, 0, 3.2], [0, 0, 2]]], // biome-ignore format: se lee como tabla
  ['dobla una esquina', [[1.7, 0, 2], [1.7, PI / 2, 2.1], [0, PI / 2, 2]]], // biome-ignore format: se lee como tabla
  ['se devuelve', [[1.7, 0, 2], [1.7, PI, 2], [0, PI, 2]]], // biome-ignore format: se lee como tabla
  ['corre, dobla y para', [[5.25, 0, 2], [5.25, 1.2, 2], [1.7, 1.2, 1], [0, 1.2, 2]]], // biome-ignore format: se lee como tabla
  ['gira en su sitio', [[0, 0, 0.5], [0, 2.4, 3]]], // biome-ignore format: se lee como tabla
  ['toca la tecla y la suelta', [[1.7, 0, 0.1], [0, 0, 1], [1.7, 1, 0.15], [0, 1, 2]]], // biome-ignore format: se lee como tabla
])('%s', (_, tramos) => {
  const cuadros = andar(tramos);

  test('el pie que está en el piso no resbala, y ninguno se hunde', () => {
    let peor = 0;
    for (const [i, { postura }] of cuadros.entries()) {
      const antes = cuadros[i - 1]?.postura;
      for (const lado of [0, 1] as const) {
        for (const avance of [-CUERPO.talon, CUERPO.punta]) {
          const b = suela(postura.pies[lado], avance);
          expect(b[1]).toBeGreaterThan(-0.02);
          const a = antes ? suela(antes.pies[lado], avance) : b;
          if (Math.max(a[1], b[1]) > 0.0005) continue;
          peor = Math.max(peor, Math.hypot(a[0] - b[0], a[2] - b[2]) / CUADRO);
        }
      }
    }
    // En metros por segundo.
    expect(peor).toBeLessThan(0.3);
  });

  test('las partes siguen unidas y ninguna salta', () => {
    for (const [i, { postura }] of cuadros.entries()) {
      const { muslos, piernas, pies, cabeza } = postura;
      for (const lado of [0, 1] as const) {
        const muslo = lejos(muslos[lado].origen, piernas[lado].origen) / cuerpo.altura;
        const pierna = lejos(piernas[lado].origen, pies[lado].origen) / cuerpo.altura;
        // Entre quieto y andando se corren un poco.
        expect(Math.abs(muslo - CUERPO.muslo)).toBeLessThan(0.025);
        expect(Math.abs(pierna - CUERPO.pierna)).toBeLessThan(0.025);
        const antes = cuadros[i - 1]?.postura;
        if (!antes) continue;
        expect(lejos(antes.pies[lado].origen, pies[lado].origen) / CUADRO).toBeLessThan(21);
        expect(lejos(antes.cabeza.origen, cabeza.origen) / CUADRO).toBeLessThan(8);
      }
    }
  });

  test('termina quieto, en su sitio y mirando hacia donde iba', () => {
    const ultimo = cuadros.at(-1);
    const [, rumbo] = tramos.at(-1) ?? [0, 0];
    expect(ultimo?.sigue).toBe(false);
    expect(Math.abs(giroCorto((ultimo?.lugar.rumbo ?? 9) - rumbo))).toBeLessThan(0.13);
  });
});

test('en una grada cada pie pisa su escalón', () => {
  const escalon = ({ z }: { z: number }) => Math.max(0, Math.floor(-z / 0.3)) * 0.16;
  const cuadros = andar([[1.7, 0, 3]], escalon);
  const final = cuadros.at(-1)?.lugar;
  expect(final?.y).toBeGreaterThan(2);
  for (const { postura } of cuadros) {
    for (const pie of postura.pies) {
      const [x, y, z] = suela(pie, 0);
      expect(y).toBeGreaterThan(escalon({ ...{ x }, z }) - 0.17);
    }
  }
});

test('si aparece lejos no llega caminando', () => {
  const pasos = crearPasos(cuerpo, () => 0, { x: 0, z: 0, rumbo: 0, arriba: false });
  const en = { x: 40, z: 9 };
  const marcha = { ...en, arriba: false, rapidez: 0, rumbo: 1, mira: 1, adelante: () => en };
  expect(pasos.avanzar(marcha, CUADRO)).toBe(false);
  expect(pasos.lugar).toMatchObject({ ...en, rumbo: 1 });
});
