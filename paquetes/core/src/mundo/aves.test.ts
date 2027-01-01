import { expect, test } from 'vitest';
import { type Acompanante, traerCompanero } from '../animales/companero.ts';
import { reunirAnimales } from '../animales/manada.ts';
import { CRIOLLO } from '../animales/pelaje.ts';
import { crearChoques } from '../choques/choques.ts';
import type { Ciudad, Coordenada } from '../ciudad/contrato.ts';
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
