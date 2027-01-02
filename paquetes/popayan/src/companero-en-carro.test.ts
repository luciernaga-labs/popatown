import { avanzar, bajarse, crearAzar, dondeVa, metrosEntre as lejos } from '@popatown/core';
import { expect, test } from 'vitest';
import { choques } from './pruebas/calle.ts';
import { atraviesa, lejosDeSirio, puntasDe, sirioDe } from './pruebas/sirio.ts';
import {
  alCarro,
  conCarros,
  esMoto,
  montar,
  parqueados,
  QUIETO,
  red,
  vehiculos,
} from './pruebas/sirio-con-carros.ts';

// Aparte de `companero.test.ts`: cada archivo corre en su propio hilo, y esta es de las más lentas.

test('se sube con el jugador y, al bajarse, aparece cerca, en sitio libre y fuera del paso', () => {
  const azar = crearAzar(3, 'paseo', 'Sirio en carro');
  let subidas = 0;
  let bajadas = 0;
  let tarde = 0;
  let lejano = 0;
  for (const carro of parqueados.filter((uno) => uno.id % 8 === 0 && !esMoto(uno))) {
    let mundo = montar(carro, 1.7);
    if (!mundo) continue;
    subidas++;
    const maneja = 60 * (2 + Math.floor(azar() * 10));
    for (let i = 0; i < maneja; i++) {
      const lado = i < 40 ? azar() - 0.5 : Math.sin(i / 70) * 0.4;
      mundo = avanzar(mundo, { ...QUIETO, adelante: i % 300 > 240 ? -1 : 1, lado }, conCarros);
      expect(sirioDe(mundo).subido).toBe(true);
    }
    mundo = bajarse(mundo, conCarros);
    if (mundo.jugador.carro) continue;
    bajadas++;
    const orden = { ...QUIETO, rumbo: mundo.jugador.rumbo };
    mundo = avanzar(mundo, orden, conCarros);
    const sirio = sirioDe(mundo);
    if (sirio.subido) {
      tarde++;
      continue;
    }
    expect(sirio.sentado).toBe(1);
    lejano = Math.max(lejano, lejosDeSirio(mundo));
    expect(lejosDeSirio(mundo)).toBeGreaterThan(0.85);
    expect(choques.cabe(sirio, 0.34)).toBe(true);
    expect(atraviesa(sirio)).toBe(false);
    for (const punta of puntasDe(sirio)) {
      for (const uno of mundo.parqueados) {
        if (lejos(uno, sirio) < 8) expect(alCarro(punta, uno)).toBeGreaterThan(0);
      }
    }
    // Veinte segundos quieto: ningún carro que pase lo toca.
    for (let i = 0; i < 60 * 20; i++) {
      mundo = avanzar(mundo, orden, conCarros);
      if (i % 6 !== 0) continue;
      for (const { vehiculo, ruta, avance, espera } of mundo.circulacion?.carros ?? []) {
        if (espera > 0) continue;
        const pose = dondeVa(red, ruta, avance, vehiculos[vehiculo]?.adelanta);
        if (lejos(pose, sirio) > 8) continue;
        expect(alCarro(sirioDe(mundo), { ...pose, vehiculo })).toBeGreaterThan(0.2);
      }
    }
  }
  expect(subidas).toBeGreaterThan(30);
  expect(bajadas).toBeGreaterThan(30);
  expect(tarde).toBeLessThan(bajadas * 0.1);
  expect(lejano).toBeLessThan(5);
});
