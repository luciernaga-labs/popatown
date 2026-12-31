import { expect, test } from 'vitest';
import type { Ciudad } from '../ciudad/contrato.ts';
import { SIN_DESNIVEL } from '../edificio/apoyo.ts';
import { crearProyeccion } from '../mapa/proyeccion.ts';
import { reunirFocos } from './focos.ts';

test('la lámpara de un brazo queda hacia donde mira el objeto', () => {
  const horario = { prende: 18, apaga: 6, demora: 0 };
  const farola = { modelo: 'farola', en: [0, 0] } as const;
  const ciudad: Ciudad = {
    id: 'prueba',
    nombre: 'Prueba',
    origen: [0, 0],
    estilo: {
      pisosPorDefecto: 1,
      alturaPiso: 3,
      colores: {
        cielo: 0,
        suelo: 0,
        via: 0,
        muro: 0,
        techo: 0,
        carpinteria: 0,
        hierro: 0,
        piedra: 0,
      },
    },
    luz: {
      utc: 0,
      diaDelAno: 1,
      entrada: 9,
      ritmo: [{ desde: 0, segundosPorHora: 60 }],
      nubes: { vueltas: [0, 0], inicio: [0, 0] },
      ambientes: [
        {
          hora: 0,
          sol: { color: 0, intensidad: 0 },
          relleno: { cielo: 0, piso: 0, intensidad: 0 },
          cielo: { alto: 0, medio: 0, horizonte: 0 },
          nubes: { borde: 0, centro: 0, cantidad: 0 },
          niebla: { color: 0, densidad: 0 },
          exposicion: 1,
        },
      ],
      alumbrado: {
        grupos: { calle: { color: 0xffffff, intensidad: 1, horario, alturas: [0, 0, 5, 9] } },
      },
    },
    edificios: [],
    vias: [],
    modelos: {
      farola: { piezas: [], focos: [{ grupo: 'calle', en: [0, 2], radio: 10 }] },
    },
    objetos: [
      { ...farola, id: 'al-norte' },
      { ...farola, id: 'al-oriente', giro: 90 },
    ],
    creditos: [],
  };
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
