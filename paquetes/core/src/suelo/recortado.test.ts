import { expect, test } from 'vitest';
import type { Ciudad, Coordenada } from '../ciudad/contrato.ts';
import { crearProyeccion } from '../mapa/proyeccion.ts';
import { abrirPiso, recortarPiso } from './recortado.ts';
import { crearRelieve } from './relieve.ts';
import { type ParteDeSuelo, repartirSuelo } from './repartir.ts';

const proyeccion = crearProyeccion([0, 0]);
const en = (x: number, z: number): Coordenada => proyeccion.aCoordenada({ x, z });
const cuadrado = (x0: number, z0: number, x1: number, z1: number) => [
  en(x0, z0),
  en(x1, z0),
  en(x1, z1),
  en(x0, z1),
];
/** Una de cada cosa que puede traer una parte: altura, rampa, color, dibujo, calle y lote. */
const ciudad: Ciudad = {
  id: 'prueba',
  nombre: 'Prueba',
  origen: [0, 0],
  estilo: {
    pisosPorDefecto: 2,
    alturaPiso: 3,
    colores: {
      ...{ cielo: 0, suelo: 0, via: 0, muro: 0, techo: 0, carpinteria: 0, hierro: 0 },
      ...{ piedra: 0, bordillo: 0 },
    },
  },
  edificios: [{ id: 'casa', contorno: cuadrado(-30, 9, -10, 20) }],
  vias: [
    { id: 'calle', trazado: [en(-60, 0), en(60, 3)], ancho: 7 },
    { id: 'sendero', trazado: [en(30, -40), en(30, -1)], ancho: 2, superficie: 'piedra' },
  ],
  suelos: [
    { id: 'parque', superficie: 'pasto', color: 5, contorno: cuadrado(10, -50, 50, -6) },
    { id: 'plaza', superficie: 'piedra', nivel: -0.15, contorno: cuadrado(70, -10, 80, 10) },
    {
      id: 'rampa',
      superficie: 'piedra',
      cota: { desde: { en: en(90, 0), altura: 1 }, hasta: { en: en(99, 0), altura: 2 } },
      dibujo: { cual: 'losas', eje: [en(90, 0), en(99, 0)] },
      contorno: cuadrado(90, 0, 99, 5),
    },
  ],
  baldios: { superficie: 'pasto', color: 7, dibujo: { cual: 'matas' } },
  creditos: [],
};
const piso = recortarPiso(ciudad, proyeccion);
/** La altura es una función: se compara por lo que responde en cada punta. */
const describir = ({ cota, ...parte }: ParteDeSuelo) => ({
  ...parte,
  alturas: cota && parte.anillos.flat().map(cota),
});

test('abrir un piso recortado da lo mismo que repartirlo, también después de guardarlo', () => {
  const guardado = JSON.parse(JSON.stringify(piso));
  expect(abrirPiso(guardado, ciudad, proyeccion).map(describir)).toEqual(
    repartirSuelo(ciudad, proyeccion).map(describir),
  );
});

test('un anillo puede empezar en la misma punta donde acabó el anterior', () => {
  const vecinas: Ciudad = {
    ...ciudad,
    edificios: [],
    vias: [],
    suelos: [
      { id: 'sur', superficie: 'piedra', contorno: cuadrado(0, 0, 5, 5) },
      { id: 'norte', superficie: 'pasto', contorno: cuadrado(0, -5, 5, 0) },
    ],
  };
  const partes = repartirSuelo(vecinas, proyeccion);
  const anillos = partes.flatMap((parte) => parte.anillos);
  const seguidos = anillos.filter((anillo, i) => {
    const ultima = anillos[i - 1]?.at(-1);
    return ultima && ultima.x === anillo[0]?.x && ultima.z === anillo[0]?.z;
  });
  expect(seguidos).not.toEqual([]);
  const abiertas = abrirPiso(recortarPiso(vecinas, proyeccion), vecinas, proyeccion);
  expect(abiertas.map(describir)).toEqual(partes.map(describir));
});

test('el relieve usa el piso recortado si la ciudad lo trae, y si no lo reparte', () => {
  const sinPiso = crearRelieve(ciudad, proyeccion);
  expect(sinPiso.partes.map(describir)).toEqual(
    crearRelieve({ ...ciudad, piso }, proyeccion).partes.map(describir),
  );
  const vacio = { partes: [], anillos: [], puntos: [] };
  expect(crearRelieve({ ...ciudad, piso: vacio }, proyeccion).partes).toEqual([]);
});

test('un piso de otra ciudad no se abre a medias', () => {
  expect(() => abrirPiso(piso, { ...ciudad, suelos: [] }, proyeccion)).toThrow('pide la zona');
});
