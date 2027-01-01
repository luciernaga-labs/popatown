import { restar } from '@popatown/core';
import { expect, test } from 'vitest';
import { popayan } from '../index.ts';
import { andenEscolar, senalesEscolares } from './calle-4-escolar.ts';
import { aMetros, area, parteEn } from './en-que-queda.ts';
import { calleDe } from './pintura.ts';

const anden = andenEscolar(popayan.vias);
const senales = senalesEscolares(popayan.vias);
const casas = popayan.edificios.map(({ contorno }) => contorno.map(aMetros));
const contornosDe = (zonas: typeof anden, id: string) =>
  zonas.filter((zona) => zona.id.startsWith(id)).map(({ contorno }) => contorno.map(aMetros));

test('la guía para ciegos cabe entre el bordillo y las casas, también donde rodea la rampa', () => {
  for (const id of ['guia-escolar', 'guia-atravesada', 'guia-al-muro']) {
    const [guia = []] = contornosDe(anden, `anden-calle-4-${id}`);
    expect(guia.length, id).toBeGreaterThan(3);
    expect(parteEn(guia, 'calzada', 'bordillo'), id).toBeLessThan(0.05);
    // La atravesada va de lado a lado, y su última baldosa queda en parte bajo el muro.
    expect(area(restar([guia], casas)) / area([guia]), id).toBeGreaterThan(0.9);
  }
});

test('ninguna señal de esa cuadra se sale de la calzada', () => {
  for (const { id, contorno } of senales) {
    expect(parteEn(contorno.map(aMetros), 'calzada'), id).toBeGreaterThan(0.97);
  }
});

test('quien maneja lee primero ZONA y luego ESCOLAR, y primero SOLO y luego BUS', () => {
  const calle = calleDe(popayan.vias, 'via-172705870');
  const [a, b] = [calle.en([0, 0]), calle.en([1, 0])];
  const avanceDe = (id: string) => {
    const puntas = contornosDe(senales, id).flat();
    const avances = puntas.map((p) => (p.x - a.x) * (b.x - a.x) + (p.z - a.z) * (b.z - a.z));
    return { desde: Math.min(...avances), hasta: Math.max(...avances) };
  };
  expect(calle.largo).toBeGreaterThan(90);
  expect(avanceDe('letras-zona').hasta).toBeLessThan(avanceDe('letras-escolar').desde);
  expect(avanceDe('letras-solo').hasta).toBeLessThan(avanceDe('letras-bus').desde);
});
