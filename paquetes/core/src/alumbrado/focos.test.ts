import { expect, test } from 'vitest';
import { SIN_DESNIVEL } from '../edificio/apoyo.ts';
import { crearProyeccion } from '../mapa/proyeccion.ts';
import { crearCiudad, SIN_LUZ } from '../pruebas/ciudad.ts';
import { reunirFocos } from './focos.ts';

test('la lámpara de un brazo queda hacia donde mira el objeto', () => {
  const horario = { prende: 18, apaga: 6, demora: 0 };
  const farola = { modelo: 'farola', en: [0, 0] } as const;
  const ciudad = crearCiudad({
    luz: {
      ...SIN_LUZ,
      alumbrado: {
        grupos: { calle: { color: 0xffffff, intensidad: 1, horario, alturas: [0, 0, 5, 9] } },
      },
    },
    modelos: {
      farola: { piezas: [], focos: [{ grupo: 'calle', en: [0, 2], radio: 10 }] },
    },
    objetos: [
      { ...farola, id: 'al-norte' },
      { ...farola, id: 'al-oriente', giro: 90 },
    ],
  });
  const [norte, oriente] = reunirFocos(
    ciudad,
    { alturaEn: () => 0, terrenoEn: () => 0 },
    crearProyeccion(ciudad.origen),
    SIN_DESNIVEL,
  );
  expect(norte?.en.x).toBeCloseTo(0);
  expect(norte?.en.z).toBeCloseTo(-2);
  expect(oriente?.en.x).toBeCloseTo(2);
  expect(oriente?.en.z).toBeCloseTo(0);
});
