import { describe, expect, test } from 'vitest';
import type { Vector } from '../malla/malla.ts';
import { CUERPO, type Cuerpo, caminar, type Hueso, medirZancada, pararse } from './andar.ts';
import type { Caminante } from './persona.ts';

const NIVEL = -0.15;
const PASO = 1 / 120;
const persona = (velocidad: number): Caminante => ({
  id: 'ana',
  personaje: 'ana',
  recorrido: {
    tipo: 'ruta',
    desde: { x: 0, z: 0 },
    hasta: { x: 9, z: 12 },
    largo: 15,
    nivel: NIVEL,
  },
  velocidad,
  fase: 0.3,
});
const cuerpo = (altura: number, encorvado = 0): Cuerpo => ({
  altura,
  ancho: 1,
  soltura: 1.05,
  braceo: 1,
  encorvado,
  manera: 0.9,
});
/** Un punto de la suela, a `avance` partes de la altura del tobillo. */
const suela = ({ origen, arriba, frente }: Hueso, avance: number, altura: number): Vector => {
  const poner = (i: 0 | 1 | 2) =>
    origen[i] + (frente[i] * avance - arriba[i] * CUERPO.tobillo) * altura;
  return [poner(0), poner(1), poner(2)];
};
const lejos = (a: Vector, b: Vector) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

describe.each([
  [1.03, 1.55, 0],
  [1.03, 1.55, 1],
  [1.25, 1.7, 0],
  [1.51, 1.78, 0],
])(
  'a %d m/s, con %d m de altura y encorvado %d, incluso al devolverse',
  (velocidad, altura, encorvado) => {
    const quien = persona(velocidad);
    const forma = cuerpo(altura, encorvado);
    const posturas = Array.from({ length: 40 / PASO }, (_, i) => caminar(quien, forma, i * PASO));

    test('siempre hay un pie en el piso y ninguno se hunde', () => {
      for (const { pies } of posturas) {
        const alturas = pies.map((pie) =>
          Math.min(...[-CUERPO.talon, CUERPO.punta].map((a) => suela(pie, a, altura)[1] - NIVEL)),
        );
        expect(Math.min(...alturas)).toBeGreaterThan(-0.003);
        expect(Math.min(...alturas)).toBeLessThan(0.003);
      }
    });

    test('el punto que toca el piso no resbala', () => {
      let peor = 0;
      for (const lado of [0, 1] as const) {
        for (const avance of [-CUERPO.talon, CUERPO.punta]) {
          for (const [i, postura] of posturas.entries()) {
            const antes = posturas[i - 1];
            if (!antes) continue;
            const [a, b] = [antes, postura].map(({ pies }) => suela(pies[lado], avance, altura));
            if (!a || !b || Math.max(a[1], b[1]) > NIVEL + 0.0005) continue;
            peor = Math.max(peor, Math.hypot(a[0] - b[0], a[2] - b[2]) / PASO);
          }
        }
      }
      // En metros por segundo. El cuerpo va a más de uno.
      expect(peor).toBeLessThan(0.05);
    });

    test('las partes siguen unidas y ninguna salta', () => {
      for (const [i, { muslos, piernas, pies, cabeza }] of posturas.entries()) {
        for (const lado of [0, 1] as const) {
          expect(lejos(muslos[lado].origen, piernas[lado].origen)).toBeCloseTo(
            CUERPO.muslo * altura,
          );
          expect(lejos(piernas[lado].origen, pies[lado].origen)).toBeCloseTo(
            CUERPO.pierna * altura,
          );
          const antes = posturas[i - 1];
          if (!antes) continue;
          expect(lejos(antes.pies[lado].origen, pies[lado].origen) / PASO).toBeLessThan(6);
          expect(lejos(antes.piernas[lado].origen, piernas[lado].origen) / PASO).toBeLessThan(6);
          expect(lejos(antes.cabeza.origen, cabeza.origen) / PASO).toBeLessThan(1.7);
        }
      }
    });
  },
);

test('la zancada crece con la pierna y con la velocidad', () => {
  const normal = medirZancada({ altura: 1.71, ancho: 1, soltura: 1, braceo: 1 }, 1.25);
  expect(normal).toBeCloseTo(1.39, 1);
  expect(medirZancada({ altura: 1.5, ancho: 1, soltura: 1, braceo: 1 }, 1.25)).toBeLessThan(normal);
  expect(medirZancada({ altura: 1.71, ancho: 1, soltura: 1, braceo: 1 }, 1.5)).toBeGreaterThan(
    normal,
  );
});

test('cada brazo va al contrario de la pierna de su lado', () => {
  let suma = 0;
  for (let t = 2; t < 8; t += 0.05) {
    const { pies, antebrazos } = caminar(persona(1.25), cuerpo(1.7), t);
    const adelante = ([a, b]: readonly [Hueso, Hueso]) =>
      (a.origen[0] - b.origen[0]) * 0.6 + (a.origen[2] - b.origen[2]) * 0.8;
    suma += adelante(pies) * adelante(antebrazos);
  }
  expect(suma).toBeLessThan(0);
});

test('quien se queda quieto tiene los dos pies apoyados', () => {
  const { pies } = pararse(persona(1.2), cuerpo(1.7), 3);
  for (const pie of pies) {
    for (const avance of [-CUERPO.talon, CUERPO.punta]) {
      expect(suela(pie, avance, 1.7)[1]).toBeCloseTo(NIVEL);
    }
  }
});
