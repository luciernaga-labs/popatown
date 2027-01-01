import { Matrix4, Vector3 } from 'three';
import { expect, test } from 'vitest';
import type { Ciudad, Rumbo } from '../ciudad/contrato.ts';
import { reunirManecillas } from '../edificio/manecillas.ts';
import { crearProyeccion } from '../mapa/proyeccion.ts';
import { crearRelieve } from '../suelo/relieve.ts';
import { crearObjetos } from './objetos.ts';

const colores = {
  ...{ cielo: 0, suelo: 0, via: 0, muro: 0, techo: 0, carpinteria: 0, hierro: 0, piedra: 0 },
};
const proyeccion = crearProyeccion([0, 0]);
const en = (x: number, z: number) => proyeccion.aCoordenada({ x, z });
const PISO = 2;

/** Una casa de 10 m con un reloj de un metro de radio. */
const ciudadCon = (mira: Rumbo, agujas?: 1 | 2): Ciudad => ({
  id: 'prueba',
  nombre: 'Prueba',
  origen: [0, 0],
  estilo: { pisosPorDefecto: 2, alturaPiso: 4, colores },
  edificios: [
    {
      id: 'torre',
      contorno: [en(-5, -5), en(5, -5), en(5, 5), en(-5, 5)],
      fachada: {
        techo: 'plano',
        frentes: [
          {
            mira,
            pisos: [],
            detalles: [{ tipo: 'reloj', en: [0], base: 5, radio: 1, ...(agujas && { agujas }) }],
          },
        ],
      },
    },
  ],
  vias: [],
  creditos: [],
});

/** Hacia dónde apunta cada aguja a esa hora, desde su centro, y cuál es ese centro. */
function apuntar(ciudad: Ciudad, ...horas: readonly number[]) {
  const apoyo = { base: PISO, pie: PISO };
  const manecillas = reunirManecillas(ciudad, proyeccion, () => apoyo);
  const objetos = crearObjetos(
    ciudad,
    crearRelieve(ciudad, proyeccion),
    proyeccion,
    false,
    manecillas,
  );
  if (!objetos) throw new Error('Faltan las agujas');
  for (const hora of horas) objetos.ponerHora(hora);
  return manecillas.map((_, i) => {
    const matriz = new Matrix4();
    objetos.malla.getMatrixAt(i, matriz);
    const centro = new Vector3().setFromMatrixPosition(matriz);
    const punta = new Vector3(0, 1, 0).applyMatrix4(matriz).sub(centro);
    return { centro: centro.toArray(), punta: punta.toArray() };
  });
}
const cerca = (valores: readonly number[]) => valores.map((valor) => expect.closeTo(valor, 2));

test('a las 3 la aguja apunta a la derecha de quien mira, en cada rumbo', () => {
  const punta = (mira: Rumbo) => apuntar(ciudadCon(mira, 1), 15)[0]?.punta;
  // Quien mira el lado norte tiene el occidente a la derecha.
  expect(punta('norte')).toEqual(cerca([-1, 0, 0]));
  expect(punta('sur')).toEqual(cerca([1, 0, 0]));
  expect(punta('oriente')).toEqual(cerca([0, 0, -1]));
  expect(punta('occidente')).toEqual(cerca([0, 0, 1]));
});

test('con una sola, a las 4 y media queda entre el 4 y el 5', () => {
  const [aguja, ...otras] = apuntar(ciudadCon('sur', 1), 16.5);
  expect(otras).toEqual([]);
  const angulo = (4.5 / 12) * Math.PI * 2;
  expect(aguja?.punta).toEqual(cerca([Math.sin(angulo), Math.cos(angulo), 0]));
  // Sube con el piso de la casa y va por delante de la esfera.
  expect(aguja?.centro).toEqual(cerca([0, 5 + PISO, 5.18]));
});

test('con dos, la larga da la vuelta cada hora', () => {
  const [minutos, hora] = apuntar(ciudadCon('sur'), 9.25);
  expect(minutos?.punta).toEqual(cerca([1, 0, 0]));
  const angulo = (9.25 / 12) * Math.PI * 2;
  expect(hora?.punta).toEqual(cerca([Math.sin(angulo), Math.cos(angulo), 0]));
});

test('se mueven cuando pasa la hora, también a medianoche', () => {
  const [aguja] = apuntar(ciudadCon('sur', 1), 23.98, 0);
  expect(aguja?.punta).toEqual(cerca([0, 1, 0]));
});
