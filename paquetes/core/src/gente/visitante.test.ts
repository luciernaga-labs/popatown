import { describe, expect, test } from 'vitest';
import type { Vector } from '../malla/malla.ts';
import { CUERPO, type Cuerpo, type Hueso } from './andar.ts';
import { crearVisitante, type PasoDeVisitante } from './visitante.ts';

const CUADRO = 1 / 60;
const PISO = 2;
const cuerpo: Cuerpo = { altura: 1.7, ancho: 1, soltura: 1, braceo: 1, manera: 0.8 };
const plano = () => PISO;
const suela = ({ origen, arriba, frente }: Hueso, avance: number): Vector => {
  const poner = (i: 0 | 1 | 2) =>
    origen[i] + (frente[i] * avance - arriba[i] * CUERPO.tobillo) * cuerpo.altura;
  return [poner(0), poner(1), poner(2)];
};
const lejos = (a: Vector, b: Vector) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

/** Dónde va quien juega en cada segundo. Camina por tramos: metros por segundo, hacia dónde y cuánto dura. */
function recorrer(tramos: readonly (readonly [rapidez: number, rumbo: number, dura: number])[]) {
  return (segundos: number): PasoDeVisitante => {
    let [x, z, rumbo, falta] = [0, 0, 0, segundos];
    for (const [rapidez, hacia, dura] of tramos) {
      const pasa = Math.min(Math.max(falta, 0), dura);
      if (falta > 0) rumbo = hacia;
      x += Math.sin(hacia) * rapidez * pasa;
      z -= Math.cos(hacia) * rapidez * pasa;
      falta -= dura;
    }
    return { x, z, rumbo };
  };
}

/** Lo que ve otro: manda un paso cada medio segundo, solo si cambió, y cada uno tarda distinto en llegar. */
function ver(va: (segundos: number) => PasoDeVisitante, dura: number, demora = (_: number) => 0) {
  const visitante = crearVisitante(cuerpo, va(0), 0, plano);
  const enCamino: { readonly paso: PasoDeVisitante; readonly llega: number }[] = [];
  let [mandado, cuando] = [JSON.stringify(va(0)), 0];
  return Array.from({ length: Math.round(dura / CUADRO) }, (_, i) => {
    const t = i * CUADRO;
    const paso = va(t);
    if (t - cuando >= 0.5 && JSON.stringify(paso) !== mandado) {
      const antes = enCamino.at(-1)?.llega ?? 0;
      enCamino.push({ paso, llega: Math.max(antes, t + demora(enCamino.length)) });
      [mandado, cuando] = [JSON.stringify(paso), t];
    }
    while ((enCamino[0]?.llega ?? Number.POSITIVE_INFINITY) <= t) {
      const llegado = enCamino.shift();
      if (llegado) visitante.recibir(llegado.paso, t);
    }
    const mueve = visitante.avanzar(t);
    return { t, mueve, lugar: visitante.lugar, postura: visitante.posar() };
  });
}

const DOBLA = recorrer([
  [0, 0, 1],
  [1.7, 0, 5],
  [1.7, Math.PI / 2, 4],
  [0, Math.PI / 2, 3],
  [5.25, -Math.PI / 2, 4],
  [0, 0, 4],
  [1.7, 2.5, 3],
  [0, 2.5, 4],
]);

describe.each([
  ['todo llega a tiempo', () => 0],
  ['los recados tardan distinto', (n: number) => 0.05 + 0.15 * ((n * 7) % 5) * 0.25],
  ['varios llegan juntos', (n: number) => (n % 6 < 3 ? (3 - (n % 6)) * 0.5 : 0)],
])('camina, dobla, para, corre y se devuelve: %s', (_, demora) => {
  const cuadros = ver(DOBLA, 30, demora);

  test('no salta ni va más rápido de lo que se puede', () => {
    for (const [i, { lugar }] of cuadros.entries()) {
      const antes = cuadros[i - 1]?.lugar ?? lugar;
      expect(Math.hypot(lugar.x - antes.x, lugar.z - antes.z) / CUADRO).toBeLessThan(7);
    }
  });

  test('el pie que está en el piso no resbala, y ninguno se hunde', () => {
    let peor = 0;
    for (const [i, { postura }] of cuadros.entries()) {
      const antes = cuadros[i - 1]?.postura;
      for (const lado of [0, 1] as const) {
        for (const avance of [-CUERPO.talon, CUERPO.punta]) {
          const b = suela(postura.pies[lado], avance);
          expect(b[1]).toBeGreaterThan(PISO - 0.02);
          const a = antes ? suela(antes.pies[lado], avance) : b;
          if (Math.max(a[1], b[1]) > PISO + 0.0005) continue;
          peor = Math.max(peor, Math.hypot(a[0] - b[0], a[2] - b[2]) / CUADRO);
        }
      }
    }
    // En metros por segundo.
    expect(peor).toBeLessThan(0.25);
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
        expect(lejos(antes.pies[lado].origen, pies[lado].origen) / CUADRO).toBeLessThan(18);
        expect(lejos(antes.cabeza.origen, cabeza.origen) / CUADRO).toBeLessThan(8);
      }
    }
  });

  test('termina quieto donde está de verdad y mirando igual', () => {
    const ultimo = cuadros.at(-1);
    const verdad = DOBLA(30);
    expect(ultimo?.mueve).toBe(false);
    expect(ultimo?.lugar.x).toBeCloseTo(verdad.x, 1);
    expect(ultimo?.lugar.z).toBeCloseTo(verdad.z, 1);
    expect(ultimo?.lugar.rumbo).toBeCloseTo(verdad.rumbo, 0);
  });
});

test('va unos 0,7 segundos atrás y a la misma velocidad', () => {
  const cuadros = ver(recorrer([[1.7, 0, 20]]), 12);
  for (const { t, lugar } of cuadros.filter(({ t }) => t > 3)) {
    expect(-lugar.z / 1.7).toBeGreaterThan(t - 0.9);
    expect(-lugar.z / 1.7).toBeLessThan(t - 0.6);
  }
});

test('camina hacia donde va aunque mire a otro lado, y quieto mira hacia donde mira', () => {
  const deEspaldas = (t: number) => ({ x: 0, z: Math.min(t, 6) * 1.7, rumbo: 0.3 });
  const cuadros = ver(deEspaldas, 12);
  const a = (segundo: number) => cuadros[Math.round(segundo / CUADRO)]?.lugar.rumbo ?? 0;
  expect(Math.cos(a(4))).toBeCloseTo(-1, 2);
  expect(Math.sin(a(11.9))).toBeCloseTo(Math.sin(0.3), 1);
});

test('tras un rato quieto sale desde donde estaba', () => {
  const visitante = crearVisitante(cuerpo, { x: 0, z: 0, rumbo: 0 }, 0, plano);
  for (let t = 0; t < 10; t += CUADRO) visitante.avanzar(t);
  visitante.recibir({ x: 0, z: -3, rumbo: 0 }, 10);
  visitante.avanzar(10);
  expect(visitante.lugar.z).toBeCloseTo(0);
  visitante.avanzar(10.1);
  expect(visitante.lugar.z).toBeGreaterThan(-0.6);
});

test('un salto largo no se camina: aparece allá', () => {
  const visitante = crearVisitante(cuerpo, { x: 0, z: 0, rumbo: 0 }, 0, plano);
  visitante.avanzar(0);
  visitante.recibir({ x: 40, z: 0, rumbo: 1 }, 0.5);
  visitante.avanzar(0.52);
  expect(visitante.lugar).toMatchObject({ x: 40, z: 0, rumbo: 1 });
});

test('si solo mira un poco a otro lado, voltea la cabeza y no mueve los pies', () => {
  const visitante = crearVisitante(cuerpo, { x: 0, z: 0, rumbo: 0 }, 0, plano);
  visitante.avanzar(0);
  const antes = visitante.posar();
  visitante.recibir({ x: 0, z: 0, rumbo: 0.4 }, 0.5);
  for (let t = CUADRO; t < 4; t += CUADRO) visitante.avanzar(t);
  const { pies, cabeza } = visitante.posar();
  expect(pies).toEqual(antes.pies);
  expect(Math.atan2(cabeza.frente[0], -cabeza.frente[2])).toBeCloseTo(0.4, 1);
});

test('sigue la altura del piso', () => {
  const subida = ({ z }: { z: number }) => -z * 0.1;
  const visitante = crearVisitante(cuerpo, { x: 0, z: 0, rumbo: 0 }, 0, subida);
  for (let t = 0, n = 1; t < 8; t += CUADRO) {
    if (t >= n * 0.5) visitante.recibir({ x: 0, z: -0.85 * n++, rumbo: 0 }, t);
    visitante.avanzar(t);
    const { y, z } = visitante.lugar;
    expect(Math.abs(y - subida({ z }))).toBeLessThan(0.05);
  }
});

test('sin movimiento queda de pie en lo último que se supo', () => {
  const visitante = crearVisitante(cuerpo, { x: 0, z: 0, rumbo: 0 }, 0, plano);
  visitante.recibir({ x: 3, z: 0, rumbo: 1 }, 0.5);
  visitante.plantar(0.5);
  expect(visitante.lugar).toMatchObject({ x: 3, z: 0, rumbo: 1, ritmo: 0 });
});

test('saluda con la mano derecha en alto y la vuelve a bajar, quieto o caminando', () => {
  const visitante = crearVisitante(cuerpo, { x: 0, z: 0, rumbo: 0 }, 0, plano);
  const mano = () => {
    const { tronco, antebrazos } = visitante.posar();
    return (
      antebrazos[1].origen[1] - antebrazos[1].arriba[1] * 0.15 * cuerpo.altura - tronco.origen[1]
    );
  };
  visitante.avanzar(1);
  const abajo = mano();
  visitante.saludar(1);
  let mayor = abajo;
  let antes = abajo;
  for (let ahora = 1; ahora < 5; ahora += 1 / 60) {
    visitante.avanzar(ahora);
    mayor = Math.max(mayor, mano());
    expect(Math.abs(mano() - antes)).toBeLessThan(0.12);
    antes = mano();
  }
  expect(mayor - abajo).toBeGreaterThan(0.5);
  expect(mano()).toBeCloseTo(abajo, 2);
  expect(visitante.saludando).toBe(false);
});
