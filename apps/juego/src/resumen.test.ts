import { describe, expect, test } from 'vitest';
import { explicar, type Medicion, medirRitmo, percentil, redactar } from './resumen.ts';

const repetir = (ms: number, veces: number) => Array.from({ length: veces }, () => ms);

const contadores = {
  llamadas: 2,
  triangulos: 74_000,
  geometrias: 2,
  texturas: 0,
  programas: 24,
  peso: 41.96,
  carga: {
    generar: 180,
    pasos: { relieve: 120, suelo: 60 },
    pausas: 20,
    programas: 300,
    alEntrar: 17,
    adelantados: 16,
    subir: 200,
    completar: 90,
    pintar: 10,
  },
  ancho: 750,
  alto: 1624,
  densidad: 2,
};

const crearMedicion = (intervalos: number[], despues = intervalos): Medicion => ({
  vistas: [{ nombre: 'El parque', intervalos, trabajo: [0.2, 0.4], contadores }],
  calor: { antes: intervalos, despues },
  primerDibujo: 1234,
  llegada: { pagina: 50, bajado: 250, evaluado: 400, kilobytes: 398.6 },
  navegador: 'prueba',
});

describe('medirRitmo', () => {
  test('saca mediana, p95 y saltos de una lista conocida', () => {
    const intervalos = [...repetir(16, 90), ...repetir(40, 7), ...repetir(60, 3)];
    expect(medirRitmo(intervalos)).toEqual({
      porSegundo: 100_000 / 1900,
      mediana: 16,
      p95: 40,
      mayor: 60,
      saltos: 3,
    });
  });

  test('un cuadro de 50 ms justos no cuenta como salto', () => {
    expect(medirRitmo([50, 51]).saltos).toBe(1);
  });

  test('sin cuadros da cero', () => {
    expect(medirRitmo([])).toEqual({ porSegundo: 0, mediana: 0, p95: 0, mayor: 0, saltos: 0 });
  });
});

test('percentil no depende del orden ni cambia la lista', () => {
  const valores = [30, 10, 20];
  expect(percentil(valores, 0.5)).toBe(20);
  expect(valores).toEqual([30, 10, 20]);
});

describe('explicar', () => {
  test.each([
    [16.7, 'Se mueve fluido.'],
    [33.4, 'Se mueve bien, sin sobrar.'],
    [34.2, 'Se mueve bien, sin sobrar.'],
    [50, 'Se traba en algunos momentos.'],
  ])('con cuadros de %d ms dice «%s»', (ms, frase) => {
    expect(explicar(crearMedicion(repetir(ms, 100)))[0]).toBe(frase);
  });

  test('manda la peor vista', () => {
    const buena = crearMedicion(repetir(16, 100));
    const mala = crearMedicion(repetir(60, 100));
    const juntas = { ...buena, vistas: [...buena.vistas, ...mala.vistas] };
    expect(explicar(juntas)[0]).toBe('Se traba en algunos momentos.');
  });

  test('avisa del calor cuando el final va más de 20 % más lento', () => {
    const avisa = (final: number) =>
      explicar(crearMedicion(repetir(20, 100), repetir(final, 100))).some((frase) =>
        frase.includes('se calentó'),
      );
    expect(avisa(24)).toBe(false);
    expect(avisa(30)).toBe(true);
  });
});

test('reparte el primer dibujo en partes que suman el total', () => {
  const texto = redactar(crearMedicion([16]));
  expect(texto).toContain('bajar el código (399 KB por la red): 200 ms');
  expect(texto).toContain('leer y correr el código: 150 ms');
  expect(texto).toContain('esperar los programas de la tarjeta: 300 ms');
  expect(texto).toContain(
    'Programas de la tarjeta: 17 para el primer cuadro, 16 pedidos mientras bajaba la ciudad, 24 en total',
  );
  expect(texto).toContain('sin explicar: 134 ms');
  expect(texto).toContain('al generar: relieve 120, suelo 60');
});

test('el texto dice qué datos no entrega el navegador', () => {
  const texto = redactar(crearMedicion(repetir(16, 100)));
  expect(texto).toContain('Bloqueo más largo: el navegador no lo dice');
  expect(texto).toContain('Peso de las mallas: 42 MB');
  expect(texto).toContain('62,5 cuadros por segundo');
  expect(redactar({ ...crearMedicion([16]), bloqueo: 120 })).toContain('Bloqueo más largo: 120 ms');
});
