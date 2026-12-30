import { describe, expect, test } from 'vitest';
import type { Figura } from '../ciudad/contrato.ts';
import { CUERPO, type Hueso, type Postura } from './andar.ts';
import { bailar } from './bailar.ts';
import { AL_BAILAR } from './formacion.ts';

const sitio = { tipo: 'sitio', x: 3, z: -2, nivel: 0.2, rumbo: 0.7 } as const;
const cuerpo = { altura: 1.7, ancho: 1.1, soltura: 1, braceo: 1 };
const figuras: readonly Figura[] = [
  'lados',
  'brazos',
  'ola',
  'adelante',
  'vuelta',
  'salto',
  'descanso',
];
const baile = { pulso: 120, figuras };
/** Segundos que dura cada figura con ese pulso. */
const DURA = 4;
const total = figuras.length * DURA;
const instantes = Array.from({ length: total * 60 }, (_, i) => i / 60);
const en = (segundos: number, donde: typeof sitio | { readonly x: number } = sitio) =>
  bailar({ ...sitio, ...donde }, baile, cuerpo, segundos);

const huesos = (postura: Postura): readonly Hueso[] => [
  postura.tronco,
  postura.cabeza,
  ...postura.muslos,
  ...postura.piernas,
  ...postura.pies,
  ...postura.brazos,
  ...postura.antebrazos,
];
const lejos = (a: readonly number[], b: readonly number[]) =>
  Math.hypot(...a.map((valor, i) => valor - (b[i] ?? 0)));

describe('una coreografía', () => {
  test('todos dan los mismos pasos: solo cambia el lugar', () => {
    for (const segundos of instantes.filter((_, i) => i % 7 === 0)) {
      const [uno, otro] = [huesos(en(segundos)), huesos(en(segundos, { x: 5 }))];
      for (const [i, { origen, arriba }] of uno.entries()) {
        const suyo = otro[i];
        if (!suyo) throw new Error('Falta un hueso');
        expect(lejos([origen[0] + 2, origen[1], origen[2]], suyo.origen)).toBeLessThan(1e-9);
        expect(lejos(arriba, suyo.arriba)).toBeLessThan(1e-9);
      }
    }
  });

  test('nada salta de un cuadro a otro, tampoco entre figuras ni al volver a empezar', () => {
    // Muchos por cuadro: un brazo rápido avanza poco en cada uno, y un salto se nota igual.
    const seguidos = Array.from({ length: total * 480 }, (_, i) => (i + 1) / 480);
    let antes = huesos(en(0));
    for (const segundos of seguidos) {
      const ahora = huesos(en(segundos));
      for (const [i, { origen, frente }] of ahora.entries()) {
        const previo = antes[i];
        if (!previo) throw new Error('Falta un hueso');
        expect(lejos(origen, previo.origen), `${segundos} s, hueso ${i}`).toBeLessThan(0.025);
        if (i < 2) expect(lejos(frente, previo.frente)).toBeLessThan(0.05);
      }
      antes = ahora;
    }
  });

  test('los pies no se hunden ni se sueltan de la pierna, y nadie se va de su lugar', () => {
    for (const segundos of instantes) {
      const postura = en(segundos);
      for (const pie of postura.pies) {
        expect(pie.origen[1]).toBeGreaterThan(sitio.nivel + CUERPO.tobillo * cuerpo.altura - 0.005);
      }
      const [x, , z] = postura.tronco.origen;
      expect(Math.hypot(x - sitio.x, z - sitio.z)).toBeLessThan(AL_BAILAR + 0.02);
    }
  });

  test('solo en un salto quedan los dos pies en el aire', () => {
    const alto = sitio.nivel + CUERPO.tobillo * cuerpo.altura + 0.03;
    const enElAire = new Set(
      instantes
        .filter((segundos) => en(segundos).pies.every(({ origen }) => origen[1] > alto))
        .map((segundos) => figuras[Math.floor(segundos / DURA)]),
    );
    expect(enElAire).toEqual(new Set(['salto']));
  });

  test('sirve para segundos negativos y vuelve a empezar igual', () => {
    expect(lejos(en(-1).cabeza.origen, en(total - 1).cabeza.origen)).toBeLessThan(1e-9);
  });
});
