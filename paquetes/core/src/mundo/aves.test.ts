import { describe, expect, test } from 'vitest';
import { type Acompanante, traerCompanero } from '../animales/companero.ts';
import { reunirAnimales } from '../animales/manada.ts';
import { ARRIBA } from '../animales/paloma.ts';
import { CRIOLLO } from '../animales/pelaje.ts';
import { crearChoques } from '../choques/choques.ts';
import type { Ciudad, Coordenada } from '../ciudad/contrato.ts';
import { ubicarCampanas } from '../mapa/campanas.ts';
import { crearProyeccion } from '../mapa/proyeccion.ts';
import { avanzar, crearMundo, type Entorno, type Mundo } from './mundo.ts';

const origen: Coordenada = [0, 0];
const proyeccion = crearProyeccion(origen);
const en = (x: number, z: number) => proyeccion.aCoordenada({ x, z });
const RADIO = 1.7;
const ciudad = {
  origen,
  animales: [
    {
      especie: 'palomas',
      id: 'palomas',
      cantidad: 6,
      enCelular: 6,
      colores: [1],
      sitio: { en: en(0, 0), radio: RADIO },
      cornisa: { desde: en(-47, 33), hasta: en(-44, 34), altura: 9.5, giro: 19 },
    },
  ],
} as const satisfies Partial<Ciudad>;
const choques = crearChoques({ muros: [], postes: [] });
const companero: Acompanante = {
  id: 'perro',
  pelaje: CRIOLLO,
  terreno: {
    choquesDe: () => choques,
    quedaArriba: () => false,
    alturaEn: () => 0,
    nivelEn: () => 0,
  },
};
const entorno: Entorno = {
  choques,
  companero,
  animales: reunirAnimales(ciudad as unknown as Ciudad, [], proyeccion, false),
};
const mundoDesde = (x: number, z: number): Mundo => ({
  ...crearMundo({ origen, paseo: { desde: en(x, z), giro: 0 } }, entorno),
});
const vuelan = ({ animales }: Mundo) => (animales['palomas']?.vuelo ?? 0) > 0;
const QUIETO = { adelante: 0, lado: 0, rumbo: 0, correr: false };

test('quien pasa corriendo espanta a las palomas desde más lejos que quien camina', () => {
  // Pasa de largo, a cuatro metros y medio del borde del grupo.
  const pasar = (correr: boolean) => {
    const { companero: _, ...solo } = mundoDesde(RADIO + 4.5, 12);
    let mundo: Mundo = solo;
    while (mundo.jugador.z > -12) {
      mundo = avanzar(mundo, { ...QUIETO, adelante: 1, correr }, entorno);
      if (vuelan(mundo)) return true;
    }
    return false;
  };
  expect(pasar(true)).toBe(true);
  expect(pasar(false)).toBe(false);
});

test('el perro las espanta aunque su dueño esté lejos, y sin él no pasa nada', () => {
  const lejos = mundoDesde(RADIO + 5, 0);
  const cerca = { x: RADIO + 2, z: 0, rumbo: 0 };
  const conPerro = { ...lejos, companero: { ...traerCompanero(cerca, companero), ...cerca } };
  const { companero: _, ...solo } = lejos;
  expect(vuelan(avanzar(conPerro, QUIETO, entorno))).toBe(true);
  expect(vuelan(avanzar(solo, QUIETO, entorno))).toBe(false);
});

describe('la campana', () => {
  const tocar = (
    { espanta = 90, quietos = false, desde = 11.999, segundos = 60 } = {},
    alPasar: (mundo: Mundo) => void = () => {},
  ) => {
    const toques = [{ horas: [12], golpes: 3, cada: 2 }];
    const campana = { id: 'iglesia', en: en(0, 80), tono: 400, alcance: 300, espanta, toques };
    const conCampana = {
      ...entorno,
      campanas: ubicarCampanas({ campanas: [campana] }, proyeccion),
    };
    const { companero: _, ...solo } = mundoDesde(40, 0);
    let mundo: Mundo = { ...solo, hora: desde };
    const ritmo = [{ desde: 0, segundosPorHora: 60 }];
    for (let i = 0; i < segundos * 60; i++) {
      mundo = avanzar(mundo, QUIETO, conCampana, { ritmo, quietos });
      alPasar(mundo);
    }
    return mundo;
  };

  test('hace volar a las palomas cercanas, y después vuelven al piso', () => {
    let salieron: number | undefined;
    let alto = 0;
    const final = tocar({}, (mundo) => {
      const { vuelo = 0, desde } = mundo.animales['palomas'] ?? {};
      if (vuelo > 0 && salieron === undefined) {
        salieron = mundo.hora;
        // Se apartan de la campana, no de quien juega.
        expect(desde).toEqual({ x: expect.closeTo(0), z: expect.closeTo(80) });
      }
      alto = Math.max(alto, vuelo);
    });
    expect(salieron).toBeCloseTo(12, 2);
    expect(alto).toBe(ARRIBA);
    expect(vuelan(final)).toBe(false);
  });

  test('no las mueve si queda lejos, a otra hora ni con menos movimiento', () => {
    const volaron = (como: Parameters<typeof tocar>[0]) => {
      let alguna = false;
      tocar({ segundos: 5, ...como }, (mundo) => {
        alguna ||= vuelan(mundo);
      });
      return alguna;
    };
    expect(volaron({})).toBe(true);
    expect(volaron({ espanta: 70 })).toBe(false);
    expect(volaron({ desde: 12 })).toBe(false);
    expect(volaron({ desde: 12.999 })).toBe(false);
    expect(volaron({ quietos: true })).toBe(false);
  });
});
