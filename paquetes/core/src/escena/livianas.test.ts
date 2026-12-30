import { PerspectiveCamera } from 'three';
import { expect, test } from 'vitest';
import { crearChoques } from '../choques/choques.ts';
import type { Ciudad } from '../ciudad/contrato.ts';
import { crearProyeccion } from '../mapa/proyeccion.ts';
import { crearLivianas } from './livianas.ts';
import { crearBrisa } from './viento.ts';

const piso = { choques: crearChoques({ muros: [], postes: [] }), alturaEn: () => 0 };
const ciudad = {
  viento: { hacia: 90, fuerzas: [{ hora: 0, fuerza: 1 }] },
  livianas: {
    cosas: [
      {
        id: 'hoja',
        radio: 0.05,
        vuela: 1,
        colores: [0xffffff],
        piezas: [{ forma: 'caja', centro: [0, 0, 0], medidas: [0.1, 0.01, 0.1], color: 0xffffff }],
      },
    ],
    regueros: [{ id: 'esquina', en: [0, 0], radio: 3, cuantas: { hoja: 8 } }],
  },
} as const satisfies Pick<Ciudad, 'viento' | 'livianas'>;

test('solo se dibujan de cerca y a la vista, y se mueven si hay viento', () => {
  const brisa = crearBrisa(ciudad.viento);
  const livianas = crearLivianas(ciudad, crearProyeccion([0, 0]), piso, brisa);
  if (!livianas) throw new Error('Faltan las cosas livianas');
  const { malla, mover } = livianas;
  const visibles = () => Array.from({ length: 8 }, (_, i) => malla.getVisibleAt(i)).filter(Boolean);

  const camara = new PerspectiveCamera(60, 1, 0.1, 500);
  const mirar = (x: number, hacia: number) => {
    camara.position.set(x, 1.65, 0);
    camara.lookAt(hacia, 0, 0);
  };

  mirar(-200, 0);
  mover(camara, 0.1);
  expect(visibles()).toHaveLength(0);
  // De espaldas tampoco.
  mirar(-9, -50);
  mover(camara, 0.1);
  expect(visibles()).toHaveLength(0);
  mirar(-9, 0);
  expect(mover(camara, 0)).toBe(false);
  expect(visibles()).toHaveLength(8);

  brisa.soplar(0.1, 0, false);
  let movidas = 0;
  for (let i = 0; i < 100; i++) if (mover(camara, 0.1)) movidas++;
  expect(movidas).toBeGreaterThan(20);
});

test('una ciudad sin ellas no dibuja nada', () => {
  expect(crearLivianas({}, crearProyeccion([0, 0]), piso, crearBrisa(undefined))).toBeUndefined();
});
