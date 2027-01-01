import { expect, test } from 'vitest';
import { type Dato, escribirMapa, leerMapa } from './liviano.ts';

const mapa: Dato = {
  edificios: [
    {
      id: 'casa',
      nombre: 'Casa «Ñ»',
      contorno: [
        [-76.6057728, 2.4417],
        [-76.6058, 2.44171234],
      ],
      patios: [[[-76.6056079, 2]], []],
      pisos: 2,
    },
    { id: 'kiosco', en: [-76.606185, 2.441], giro: -90, abierto: true, dueno: null },
  ],
  vias: [],
};

test('lo que se escribe se lee igual, hasta el último decimal y en el mismo orden', () => {
  expect(JSON.stringify(leerMapa(escribirMapa(mapa)))).toBe(JSON.stringify(mapa));
});

test('en el esqueleto no quedan coordenadas', () => {
  const { esqueleto, escala } = escribirMapa(mapa);
  expect(JSON.stringify(esqueleto)).not.toContain('76.');
  expect(escala).toBe(10 ** 8);
});

test('avisa en vez de dañar un mapa', () => {
  expect(() => escribirMapa({ niveles: [-3] })).toThrow('se confundiría');
  expect(() => escribirMapa([[1 / 3, 0]])).toThrow('decimales');
});
