import { describe, expect, test } from 'vitest';
import {
  alturaDe,
  type Ciudad,
  crearProyeccion,
  type Fachada,
  type Luz,
  revisarCiudad,
  type Suelo,
} from './index.ts';

const ciudad: Ciudad = {
  id: 'prueba',
  nombre: 'Ciudad de prueba',
  origen: [10, 45],
  vista: { desde: [10, 45], altura: 20, encuadre: ['casa'] },
  estilo: {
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
  },
  edificios: [
    {
      id: 'casa',
      contorno: [
        [10, 45],
        [10.001, 45],
        [10.001, 45.001],
      ],
    },
  ],
  vias: [
    {
      id: 'calle',
      trazado: [
        [10, 45],
        [10.001, 45],
      ],
      ancho: 6,
    },
  ],
  creditos: [{ texto: 'Prueba', enlace: 'https://example.com' }],
};

describe('proyección', () => {
  const proyeccion = crearProyeccion(ciudad.origen);

  test('el este es x positiva y el norte es z negativa', () => {
    const { x, z } = proyeccion.aMetros([10.001, 45.001]);
    expect(x).toBeCloseTo(78.71, 1);
    expect(z).toBeCloseTo(-111.32, 1);
  });

  test('ida y vuelta llega al mismo punto', () => {
    const [longitud, latitud] = proyeccion.aCoordenada(proyeccion.aMetros([10.02, 44.99]));
    expect(longitud).toBeCloseTo(10.02, 9);
    expect(latitud).toBeCloseTo(44.99, 9);
  });
});

test('la altura usa el dato real antes que el estimado', () => {
  const base = { id: 'casa', contorno: [] };
  expect(alturaDe({ ...base, altura: 11, pisos: 5 }, ciudad.estilo)).toBe(11);
  expect(alturaDe({ ...base, pisos: 5 }, ciudad.estilo)).toBe(15);
  expect(alturaDe(base, ciudad.estilo)).toBe(6);
});

describe('revisión de la ciudad', () => {
  test('una ciudad correcta pasa', () => {
    expect(revisarCiudad(ciudad)).toEqual([]);
  });

  test('exige edificios y un estilo con medidas válidas', () => {
    const vista = { ...ciudad.vista, encuadre: [] };
    const vacia = { ...ciudad, vista, edificios: [], estilo: { ...ciudad.estilo, alturaPiso: 0 } };
    expect(revisarCiudad(vacia)).toEqual([
      'estilo: alturaPiso debe ser mayor que cero.',
      'La ciudad no tiene edificios.',
      'vista: no encuadra ningún edificio.',
    ]);
  });

  test('avisa si la vista encuadra un edificio que no existe', () => {
    const perdida = { ...ciudad, vista: { ...ciudad.vista, encuadre: ['casa', 'otra'] } };
    expect(revisarCiudad(perdida)).toEqual(['vista: encuadra otra, que no existe.']);
  });

  test('avisa si el reloj cae encima de un vano', () => {
    const fachada: Fachada = {
      techo: 'teja',
      frentes: [{ mira: 'norte', pisos: [{ vano: 'arco', cantidad: 3 }], reloj: true }],
    };
    const edificios = ciudad.edificios.map((edificio) => ({ ...edificio, fachada }));
    expect(revisarCiudad({ ...ciudad, edificios })).toEqual([
      'casa: el reloj queda encima del vano del centro.',
    ]);
  });

  test('revisa los suelos', () => {
    const suelos: Suelo[] = [
      { id: 'casa', superficie: 'pasto', contorno: [[10, 45]], nivel: Number.NaN, color: -1 },
    ];
    expect(revisarCiudad({ ...ciudad, suelos })).toEqual([
      'casa: el id está repetido.',
      'casa: necesita al menos 3 puntos.',
      'casa: el nivel debe ser un número.',
      'casa: el color debe estar entre 0 y 0xffffff.',
    ]);
  });

  test('revisa los árboles y sus especies', () => {
    const especies = {
      pino: { porte: 'columnar', colores: { tronco: 0, hojas: [0, 0x1000000] } },
    } as const;
    const pino = { especie: 'pino', altura: 20, radioCopa: 4, alturaLibre: 3, radioTronco: 0.3 };
    const problemas = revisarCiudad({
      ...ciudad,
      especies,
      arboles: [
        { ...pino, id: 'uno', en: [10, 45] },
        { ...pino, id: 'uno', en: [10, 95], especie: 'ceiba' },
        { ...pino, id: 'dos', en: [10, 45], alturaLibre: 20, radioTronco: 0 },
      ],
    });
    expect(problemas).toEqual([
      'pino: un color no está entre 0 y 0xffffff.',
      'uno: el id está repetido.',
      'uno: tiene coordenadas inválidas.',
      'uno: la especie ceiba no existe.',
      'dos: radio del tronco debe ser mayor que cero.',
      'dos: la copa empieza más arriba que la punta.',
    ]);
  });

  test('revisa la luz', () => {
    const luz: Luz = {
      utc: 30,
      diaDelAno: 0,
      ambientes: [
        {
          hora: 25,
          sol: { color: 0, intensidad: -1 },
          relleno: { cielo: 0, piso: 0, intensidad: 1 },
          rebote: { color: 0, intensidad: 1, desde: [0, 0, 0] },
          cielo: { alto: 0, medio: 0, horizonte: 0 },
          niebla: { color: 0, densidad: 0 },
          exposicion: 0,
        },
      ],
    };
    expect(revisarCiudad({ ...ciudad, luz })).toEqual([
      'luz: utc debe estar entre -12 y 14.',
      'luz: el día del año debe estar entre 1 y 366.',
      'luz de las 25: la hora debe estar entre 0 y 24.',
      'luz de las 25: una intensidad es negativa.',
      'luz de las 25: el rebote no tiene dirección.',
      'luz de las 25: la exposición debe ser mayor que cero.',
    ]);
  });

  test('encuentra los datos malos', () => {
    const mala: Ciudad = {
      ...ciudad,
      edificios: [
        {
          id: 'casa',
          contorno: [
            [10, 45],
            [200, 45],
          ],
          altura: 0,
        },
        ...ciudad.edificios,
      ],
      creditos: [],
    };
    expect(revisarCiudad(mala)).toEqual([
      'casa: necesita al menos 3 puntos.',
      'casa: tiene coordenadas inválidas.',
      'casa: altura debe ser mayor que cero.',
      'casa: el id está repetido.',
      'Faltan los créditos de los datos.',
    ]);
  });
});
