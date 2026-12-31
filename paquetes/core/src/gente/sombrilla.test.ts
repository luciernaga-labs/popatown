import { expect, test } from 'vitest';
import { CUERPO, caminar } from './andar.ts';
import type { Caminante } from './persona.ts';
import { cuantoAbre, llevaSombrilla, sostener } from './sombrilla.ts';

const camina = (id: string, extra: Partial<Caminante> = {}): Caminante => ({
  id,
  personaje: 'ana',
  velocidad: 1.2,
  fase: 0,
  recorrido: {
    tipo: 'ruta',
    desde: { x: 0, z: 0 },
    hasta: { x: 0, z: -40 },
    largo: 40,
    nivel: 0,
  } as Caminante['recorrido'],
  ...extra,
});
const cuerpo = { altura: 1.7, ancho: 1, soltura: 1, braceo: 1 };

test('la lleva más o menos la mitad de quienes caminan, nunca quien empuja un carrito', () => {
  const muchos = Array.from({ length: 400 }, (_, i) => `p-${i}`);
  const llevan = muchos.filter((id) => llevaSombrilla(camina(id), 1));
  expect(llevan.length / muchos.length).toBeGreaterThan(0.5);
  expect(llevan.length / muchos.length).toBeLessThan(0.7);
  for (const id of muchos) {
    expect(llevaSombrilla(camina(id, { empuja: 'carrito' }), 1)).toBeUndefined();
  }
});

test('en seco nadie la abre y con un aguacero todas están abiertas', () => {
  for (let i = 0; i < 200; i++) {
    const suya = llevaSombrilla(camina(`p-${i}`), 1);
    if (!suya) continue;
    expect(cuantoAbre(suya, 0)).toBe(0);
    expect(cuantoAbre(suya, 1)).toBe(1);
  }
});

test('la mano queda delante del pecho y el brazo no se estira', () => {
  for (let segundos = 0; segundos < 4; segundos += 0.1) {
    const antes = caminar(camina('ana'), cuerpo, segundos);
    const { postura, mano } = sostener(antes, cuerpo.altura, 1);
    const [brazo, antebrazo] = [postura.brazos[1], postura.antebrazos[1]];
    const largo = (a: readonly number[], b: readonly number[]) =>
      Math.hypot(...a.map((valor, i) => valor - (b[i] ?? 0)));
    expect(largo(brazo.origen, antebrazo.origen)).toBeCloseTo(CUERPO.brazo * cuerpo.altura, 5);
    expect(largo(antebrazo.origen, mano.origen)).toBeCloseTo(CUERPO.antebrazo * cuerpo.altura, 5);
    const { origen, frente } = postura.tronco;
    const adelante = mano.origen.reduce(
      (suma, valor, i) => suma + (valor - (origen[i] ?? 0)) * (frente[i] ?? 0),
      0,
    );
    expect(adelante).toBeGreaterThan(0.1);
    expect(mano.origen[1]).toBeGreaterThan(1);
    expect(postura.brazos[0]).toBe(antes.brazos[0]);
  }
});
