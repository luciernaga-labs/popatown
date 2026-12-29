import { describe, expect, test } from 'vitest';
import type { Edificio, Estilo } from '../ciudad/contrato.ts';
import { estorbosDe } from '../edificio/estorbos.ts';
import { type Lado, ladosDe } from '../malla/planos.ts';
import { crearProyeccion, type Punto } from '../mapa/proyeccion.ts';
import { crearChoques } from './choques.ts';

const RADIO = 0.35;
const muro = (x0: number, z0: number, x1: number, z1: number): Lado => [
  { x: x0, z: z0 },
  { x: x1, z: z1 },
];

describe('choques', () => {
  test('sin estorbos llega a donde quería', () => {
    const choques = crearChoques({ muros: [], postes: [] });
    expect(choques.mover({ x: 0, z: 0 }, { x: 3, z: 4 }, RADIO).x).toBeCloseTo(3);
  });

  test('ni de un salto largo atraviesa un muro', () => {
    const { mover } = crearChoques({ muros: [muro(-50, 2, 50, 2)], postes: [] });
    expect(mover({ x: 0, z: 0 }, { x: 0, z: 40 }, RADIO).z).toBeCloseTo(2 - RADIO, 2);
    expect(mover({ x: 0, z: 4 }, { x: 0, z: -40 }, RADIO).z).toBeCloseTo(2 + RADIO, 2);
  });

  test('contra un muro girado 20 grados resbala y conserva el avance', () => {
    const angulo = (20 * Math.PI) / 180;
    const [cos, sen] = [Math.cos(angulo) * 50, Math.sin(angulo) * 50];
    const { mover } = crearChoques({ muros: [muro(-cos, 1 - sen, cos, 1 + sen)], postes: [] });
    const llega = mover({ x: 0, z: -2 }, { x: 0, z: -2 }, RADIO);
    const sigue = mover(llega, { x: 10, z: -2 }, RADIO);
    expect(sigue.x).toBeCloseTo(10, 1);
    const contra = mover({ x: 5, z: 0 }, { x: -5, z: 0 }, RADIO);
    // Pierde solo lo que el muro le tuerce el camino.
    expect(5 - contra.x).toBeGreaterThan(10 * Math.cos(angulo) ** 2 - 0.5);
  });

  test.each([30, 60, 90, 120])('en una esquina de %i grados no se escapa', (grados) => {
    const angulo = (grados * Math.PI) / 180;
    const punta = { x: 0, z: 0 };
    const muros: Lado[] = [
      [punta, { x: 0, z: 30 }],
      [punta, { x: Math.sin(angulo) * 30, z: Math.cos(angulo) * 30 }],
    ];
    const { mover } = crearChoques({ muros, postes: [] });
    const medio = angulo / 2;
    const adentro = { x: Math.sin(medio) * 8, z: Math.cos(medio) * 8 };
    for (let i = 0; i < 24; i++) {
      const hacia = { x: Math.sin(i) * 20 - 5, z: Math.cos(i) * 20 - 25 };
      let en: Punto = adentro;
      for (let paso = 0; paso < 40; paso++) {
        en = mover(en, { x: en.x + (hacia.x - en.x) / 20, z: en.z + (hacia.z - en.z) / 20 }, RADIO);
      }
      // Sigue del lado de adentro de los dos muros.
      expect(en.x).toBeGreaterThan(RADIO - 0.01);
      expect(en.z * Math.sin(angulo) - en.x * Math.cos(angulo)).toBeGreaterThan(RADIO - 0.01);
    }
  });

  test('rodea un poste sin quedarse pegado', () => {
    const { mover } = crearChoques({
      muros: [],
      postes: [{ centro: { x: 0.1, z: 3 }, radio: 0.4 }],
    });
    let en: Punto = { x: 0, z: 0 };
    for (let i = 0; i < 400; i++) {
      en = mover(en, { x: en.x, z: en.z + 0.03 }, RADIO);
      expect(Math.hypot(en.x - 0.1, en.z - 3)).toBeGreaterThan(0.75 - 0.01);
    }
    expect(en.z).toBeGreaterThan(5);
  });
});

describe('estorbos de un edificio', () => {
  const proyeccion = crearProyeccion([0, 0]);
  const en = (x: number, z: number) => proyeccion.aCoordenada({ x, z });
  const estilo: Estilo = {
    pisosPorDefecto: 2,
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
  };
  const casa: Edificio = {
    id: 'casa',
    contorno: [en(-10, -10), en(10, -10), en(10, 0), en(-10, 0)],
  };
  const conPortal: Edificio = {
    ...casa,
    fachada: {
      techo: 'plano',
      frentes: [
        {
          mira: 'sur',
          pisos: [],
          detalles: [
            { tipo: 'vano', en: [0], ancho: 12, base: 0, alto: 3, fondo: 3 },
            { tipo: 'vano', en: [8], ancho: 1, base: 0, alto: 2.2, fondo: 0.3 },
            {
              tipo: 'columna',
              forma: 'cuadrada',
              en: [0],
              ancho: 0.6,
              base: 0,
              alto: 3,
              separacion: -0.3,
            },
            { tipo: 'columna', en: [8], ancho: 0.6, base: 4, alto: 3, separacion: 1 },
            { tipo: 'relieve', en: [-8], ancho: 1, base: 0, alto: 1, vuelo: 0.8 },
            { tipo: 'relieve', base: 5, alto: 0.4, vuelo: 0.6 },
          ],
        },
      ],
    },
  };
  const llegar = (edificio: Edificio, x: number) =>
    crearChoques(estorbosDe(edificio, estilo, proyeccion)).mover({ x, z: 5 }, { x, z: -20 }, RADIO)
      .z;

  test('un muro liso detiene en la calle', () => {
    expect(llegar(casa, 3)).toBeCloseTo(RADIO, 2);
  });

  test('a un portal se entra, y su fondo sí detiene', () => {
    expect(llegar(conPortal, 3)).toBeCloseTo(-3 + RADIO, 2);
  });

  test('un pilar del portal y un mostrador detienen', () => {
    expect(llegar(conPortal, 0)).toBeGreaterThan(0.2);
    expect(llegar(conPortal, -8)).toBeCloseTo(0.8 + RADIO, 2);
  });

  test('una puerta cerrada no deja pasar, y lo que queda en lo alto no estorba', () => {
    expect(llegar(conPortal, 8)).toBeCloseTo(RADIO, 2);
  });

  test('un patio también tiene muros', () => {
    const patio = [en(-3, -7), en(3, -7), en(3, -3), en(-3, -3)];
    const { muros } = estorbosDe({ ...casa, patios: [patio] }, estilo, proyeccion);
    expect(muros).toHaveLength(8);
    expect(ladosDe([])).toEqual([]);
  });
});
