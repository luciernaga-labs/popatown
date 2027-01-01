import { describe, expect, test } from 'vitest';
import { INVENTADA } from './animales/inventada.ts';
import { CRIOLLO } from './animales/pelaje.ts';
import {
  type Ave,
  alturaDe,
  type Ciudad,
  crearProyeccion,
  type Detalle,
  type Fachada,
  type Hoja,
  type Luz,
  type Pieza,
  revisarCiudad,
  type Suelo,
} from './index.ts';

const ciudad: Ciudad = {
  id: 'prueba',
  nombre: 'Ciudad de prueba',
  origen: [10, 45],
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

  test('encuentra mezclas de gente en desorden, sin personaje o con pesos imposibles', () => {
    const lleno = { gente: 1, andenes: 1, vehiculos: 1, parqueados: 1 };
    const todos = <Valor>(valor: Valor) => ({
      lunes: valor,
      martes: valor,
      miercoles: valor,
      jueves: valor,
      viernes: valor,
      sabado: valor,
      domingo: valor,
    });
    const problemas = revisarCiudad({
      ...ciudad,
      afluencia: {
        cambio: 1,
        dias: todos([{ desde: 0, ...lleno }] as const),
        mezcla: todos([
          { desde: 0, pesos: { fantasma: -1 } },
          { desde: 0, pesos: {} },
        ] as const),
      },
    });
    expect(problemas).toContain('mezcla: lunes debe empezar a las 0 e ir en orden de hora.');
    expect(problemas).toContain('mezcla: el personaje fantasma no existe.');
    expect(problemas).toContain('mezcla: lunes a las 0, el peso de fantasma no es válido.');
  });

  test('exige edificios y un estilo con medidas válidas', () => {
    const vacia = { ...ciudad, edificios: [], estilo: { ...ciudad.estilo, alturaPiso: 0 } };
    expect(revisarCiudad(vacia)).toEqual([
      'estilo: alturaPiso debe ser mayor que cero.',
      'La ciudad no tiene edificios.',
    ]);
  });

  test('avisa si las aves están mal armadas', () => {
    const con = (cambio: object, rutina: object = {}) =>
      revisarCiudad({
        ...ciudad,
        aves: [{ ...INVENTADA, ...cambio, rutina: { ...INVENTADA.rutina, ...rutina } } as Ave],
      });
    expect(con({})).toEqual([]);
    expect(con({ aumento: 0 })).toHaveLength(1);
    expect(con({ horario: { desde: 6, hasta: 30 } })).toHaveLength(1);
    expect(con({ cuerpo: { ...INVENTADA.cuerpo, largo: 0.12 } })).toHaveLength(1);
    expect(con({}, { cada: [9, 5] })).toHaveLength(1);
    const [arbol, poste] = INVENTADA.rutina.paradas;
    expect(con({}, { paradas: [arbol] })).toHaveLength(1);
    expect(con({}, { paradas: [poste, arbol] })).toHaveLength(1);
    expect(con({}, { paradas: [arbol, { puestos: [] }] })).toHaveLength(1);
    const cruza = {
      clase: 'cruza',
      cantidad: [3, 6],
      altura: [40, 50],
      vueltas: [1, 2],
      radio: [9, 12],
      rumbo: 0,
      desvio: 10,
      sitios: [[0, 0]],
    };
    expect(con({}, cruza)).toEqual([]);
    expect(con({}, { ...cruza, cantidad: [6, 3] })).toHaveLength(1);
    expect(con({}, { ...cruza, sitios: [] })).toHaveLength(1);
  });

  test('avisa si un perro o el que acompaña están mal armados', () => {
    const con = (cambio: object) => {
      const pelaje = { ...CRIOLLO, ...cambio };
      const acompana = revisarCiudad({ ...ciudad, companero: { id: 'perro', pelaje } });
      const suelto = { especie: 'perro', id: 'perro', pelaje, en: [10, 45], radio: 1 } as const;
      expect(revisarCiudad({ ...ciudad, animales: [suelto] })).toEqual(acompana);
      return acompana;
    };
    expect(con({})).toEqual([]);
    expect(con({ talla: 0 })).toHaveLength(1);
    expect(con({ pelo: 2 })).toHaveLength(1);
    expect(con({ arnes: { color: -1, detalle: 0 } })).toHaveLength(1);
    expect(con({ colores: { ...CRIOLLO.colores, lomo: 0x1000000 } })).toHaveLength(1);
  });

  test('avisa si la ventana de un vehículo está mal', () => {
    const con = (alto: number) => {
      const partes = { fijas: [], pintadas: [], luces: [] };
      const medidas = { largo: 4, ancho: 2, velocidad: 9, aceleracion: 2, frenado: 3, peso: 1 };
      const ventana = { derecha: 0.7, alto, adelante: 0 };
      const modelo = { cerca: partes, lejos: partes, pinturas: [0] };
      return revisarCiudad({ ...ciudad, vehiculos: { carro: { ...medidas, ventana, modelo } } });
    };
    expect(con(Number.NaN)).toHaveLength(con(1).length + 1);
  });

  test('avisa si lo que arrastra el viento está mal armado', () => {
    const hoja = {
      id: 'hoja',
      radio: 0.05,
      vuela: 1,
      colores: [0],
      piezas: [{ forma: 'caja', centro: [0, 0, 0], medidas: [1, 1, 1], color: 0 }],
    } as const;
    const con = (cosa: object, reguero: object = {}) =>
      revisarCiudad({
        ...ciudad,
        livianas: {
          cosas: [{ ...hoja, ...cosa }],
          regueros: [{ id: 'esquina', en: [0, 0], radio: 5, cuantas: { hoja: 3 }, ...reguero }],
        },
      });
    expect(con({})).toEqual([]);
    expect(con({ vuela: 2 })).toHaveLength(1);
    expect(con({ radio: 0 })).toHaveLength(1);
    expect(con({ colores: [] })).toHaveLength(1);
    expect(con({}, { cuantas: { papel: 3 } })).toHaveLength(1);
    expect(con({}, { cuantas: { hoja: 1.5 } })).toHaveLength(1);
  });

  test('avisa si el terreno está mal armado', () => {
    const con = (alturas: readonly (readonly number[])[], paso = 20) =>
      revisarCiudad({ ...ciudad, terreno: { esquina: [0, 0], paso, alturas } });
    const plana = [0, 0, 0];
    expect(con([plana, [0, 3, 0], plana])).toEqual([]);
    expect(con([plana, plana], 0)).toEqual(['terreno: paso debe ser mayor que cero.']);
    expect(con([plana, [0, 0], plana])).toEqual(['terreno: las filas no tienen el mismo largo.']);
    expect(con([[0, 1, 0], plana])).toEqual([
      'terreno: el borde debe quedar en cero, o habría un salto con lo que sigue.',
    ]);
    expect(con([plana, [0, Number.NaN, 0], plana])).toEqual([
      'terreno: tiene alturas que no son números.',
    ]);
  });

  test('el desgaste de los muros trae color, alto y fuerza válidos', () => {
    const con = (desgaste: NonNullable<Ciudad['estilo']['desgaste']>) =>
      revisarCiudad({ ...ciudad, estilo: { ...ciudad.estilo, desgaste } });
    expect(con({ color: 0xe0d3bf, alto: 1, fuerza: 1 })).toEqual([]);
    expect(con({ color: -1, alto: 0, fuerza: 2 })).toHaveLength(3);
  });

  describe('hojas con dibujo', () => {
    const hoja: Hoja = {
      ancho: 1,
      alto: 2,
      otro: 0,
      piezas: [{ tipo: 'tablero', en: [0.1, 0.1, 0.8, 1.8] }],
    };
    const vano = { tipo: 'vano', en: [0], ancho: 1, base: 0, alto: 2, hoja: 'puerta' } as const;
    const con = (
      detalle: Detalle = vano,
      hojas: Ciudad['estilo']['hojas'] = { puerta: hoja },
      desgaste: Ciudad['estilo']['desgaste'] | null = { color: 0xe0d3bf, alto: 1, fuerza: 1 },
    ) => {
      const [primero, ...otros] = ciudad.edificios;
      if (!primero) throw new Error('La ciudad de prueba no tiene casas');
      const fachada: Fachada = {
        techo: 'teja',
        vidrios: [0x112233],
        frentes: [{ mira: 'norte', pisos: [], detalles: [detalle] }],
      };
      return revisarCiudad({
        ...ciudad,
        estilo: { ...ciudad.estilo, hojas, ...(desgaste && { desgaste }) },
        edificios: [{ ...primero, fachada }, ...otros],
      });
    };

    test('una bien puesta pasa', () => expect(con()).toEqual([]));

    test.each([
      ['no existe', con({ ...vano, hoja: 'otra' })],
      [
        'no existe, dentro de un portal',
        con({ ...vano, fondo: 1, dentro: [{ ...vano, hoja: 'otra' }] }),
      ],
      ['va en un vano abierto', con({ ...vano, abierto: true })],
      ['tiene el color de un vidrio', con({ ...vano, color: 0x112233 })],
      ['no hay desgaste', con(vano, { puerta: hoja }, null)],
      [
        'una pieza se sale',
        con(vano, { puerta: { ...hoja, piezas: [{ tipo: 'otro', en: [0.5, 0, 0.6, 1] }] } }),
      ],
      ['refleja de más', con(vano, { puerta: { ...hoja, refleja: 2 } })],
    ])('avisa si %s', (_, problemas) => expect(problemas).toHaveLength(1));
  });

  describe('fachadas por cuerpos', () => {
    const contorno = ciudad.edificios[0]?.contorno ?? [];
    const conDetalles = (...detalles: Detalle[]): Fachada => ({
      techo: 'teja',
      frentes: [{ mira: 'norte', pisos: [], detalles }],
    });
    const vano = { tipo: 'vano', en: [0], ancho: 1, base: 0, alto: 2 } as const;
    const relieve = { tipo: 'relieve', base: 0, alto: 1, vuelo: 0.1 } as const;
    const cuerpo = { contorno, altura: 9, techo: 'plano', frentes: [] } as const;
    const casos: [string, Fachada, string[]][] = [
      ['un frente vacío', conDetalles(), ['casa, frente norte: no tiene pisos ni detalles.']],
      [
        'una medida de cero',
        conDetalles({ ...vano, ancho: 0 }),
        ['casa, frente norte: ancho de vano debe ser mayor que cero.'],
      ],
      [
        'algo dentro de un vano sin fondo',
        conDetalles({ ...vano, dentro: [relieve] }),
        ['casa, frente norte: un vano con algo dentro necesita fondo.'],
      ],
      [
        'un vano abierto y con fondo',
        conDetalles({ ...vano, abierto: true, fondo: 1 }),
        ['casa, frente norte: un vano abierto no lleva fondo.'],
      ],
      [
        'un vano abierto bajo un antepecho',
        { ...conDetalles({ ...vano, abierto: true }), antepecho: 1 },
        ['casa, frente norte: un vano abierto no va en un muro con antepecho.'],
      ],
      [
        'dos vanos encimados',
        conDetalles({ ...vano, en: [0, 0.9, 2] }, { ...vano, base: 2 }),
        ['casa, frente norte: los vanos en 0 y 0.9 se enciman.'],
      ],
      [
        'un letrero sin texto y con un color imposible',
        conDetalles({
          tipo: 'letrero',
          en: [0],
          base: 3,
          alto: 0.3,
          ancho: 2,
          texto: ' ',
          color: 0x1ffffff,
          separacion: -1,
        }),
        [
          'casa, frente norte: el letrero no dice nada.',
          'casa, frente norte: la separación del letrero no puede ser negativa.',
          'casa, frente norte: el color del letrero no está entre 0 y 0xffffff.',
        ],
      ],
      [
        'un letrero dentro de un vano',
        conDetalles({
          ...vano,
          fondo: 1,
          dentro: [
            { tipo: 'letrero', en: [0], base: 1, alto: 0.3, ancho: 1, texto: 'Café', color: 0 },
          ],
        }),
        ['casa, frente norte: un letrero va en el muro de la calle, no dentro de un vano.'],
      ],
      [
        'un adorno sin piezas',
        conDetalles({ tipo: 'adorno', en: [0], base: 0, piezas: [] }),
        ['casa, frente norte: el adorno no tiene piezas.'],
      ],
      [
        'una baranda hacia adentro',
        conDetalles({
          ...relieve,
          tipo: 'baranda',
          en: [0],
          ancho: 1,
          material: 'hierro',
          vuelo: -1,
        }),
        ['casa, frente norte: el vuelo de la baranda es negativo.'],
      ],
      [
        'una baranda con más óvalos de los que caben',
        conDetalles({
          tipo: 'baranda',
          en: [0],
          ancho: 1,
          base: 4,
          alto: 1,
          material: 'ovalos',
          vuelo: 0.5,
          cantidad: 8,
        }),
        ['casa, frente norte: los óvalos de la baranda no caben.'],
      ],
      [
        'un relieve con puestos y sin ancho',
        conDetalles({ ...relieve, en: [0] }),
        ['casa, frente norte: un relieve lleva puestos y ancho, o ninguno de los dos.'],
      ],
      [
        'un cuerpo que empieza donde termina',
        { ...conDetalles(vano), cuerpos: [{ ...cuerpo, desde: 9 }] },
        ['casa, cuerpo 1: empieza más arriba de donde termina.'],
      ],
      [
        'una cúpula al revés',
        {
          ...conDetalles(vano),
          cupula: {
            centro: [10, 45],
            radio: 3,
            arranque: 8,
            tambor: { radio: 4, desde: 9, ventanas: 8 },
          },
        },
        ['casa: las alturas de la cúpula no van de abajo hacia arriba.'],
      ],
      ['una fachada correcta', { ...conDetalles(vano, relieve), cuerpos: [cuerpo] }, []],
    ];
    test.each(casos)('%s', (_, fachada, problemas) => {
      const edificios = ciudad.edificios.map((edificio) => ({ ...edificio, fachada }));
      expect(revisarCiudad({ ...ciudad, edificios })).toEqual(problemas);
    });
  });

  test('los carros solo pasan por una calzada y a una velocidad válida', () => {
    const via = {
      id: 'calle',
      trazado: [
        [10, 45],
        [10.001, 45],
      ],
      ancho: 6,
    } as const;
    const con = (velocidad: number, superficie: 'calzada' | 'piedra') =>
      revisarCiudad({
        ...ciudad,
        vias: [{ ...via, superficie, transito: { sentido: 'ida', velocidad } }],
      });
    expect(con(7, 'calzada')).toEqual([]);
    expect(con(0, 'piedra')).toEqual([
      'calle: velocidad debe ser mayor que cero.',
      'calle: solo pasan carros por una calzada.',
    ]);
  });

  const llanta: Pieza = { forma: 'caja', centro: [0, 0, 0], medidas: [1, 1, 1], color: 0 };
  test('revisa los vehículos y que el tráfico tenga alguno', () => {
    const version = { fijas: [llanta], pintadas: [llanta], luces: [llanta] };
    const modelo = { cerca: version, lejos: version, pinturas: [0xffffff] };
    const medidas = { largo: 2, ancho: 0.8, velocidad: 9, aceleracion: 3, frenado: 7, peso: 1 };
    const moto = { ...medidas, modelo };
    const trafico = { densidad: 6, semilla: 1 };
    expect(revisarCiudad({ ...ciudad, vehiculos: { moto }, trafico })).toEqual([]);
    expect(revisarCiudad({ ...ciudad, trafico: { ...trafico, densidad: 0 } })).toEqual([
      'trafico: densidad debe ser mayor que cero.',
      'trafico: no hay vehículos.',
    ]);
    const sinFreno = { ...moto, frenado: 0 };
    expect(revisarCiudad({ ...ciudad, vehiculos: { sinFreno } })).toEqual([
      'sinFreno: frenado debe ser mayor que cero.',
    ]);
    const torcida: Pieza = {
      forma: 'casco',
      cortes: [[[0, 0, 0]], [[0, 0, 1]]],
      color: 0,
    };
    const malHecha = {
      ...medidas,
      modelo: {
        cerca: { ...version, luces: [torcida] },
        lejos: { ...version, fijas: [] },
        pinturas: [],
      },
    };
    expect(revisarCiudad({ ...ciudad, vehiculos: { malHecha } })).toEqual([
      'malHecha: necesita al menos una pintura.',
      'malHecha, luces de cerca, casco 1: tiene una medida inválida o le faltan puntos.',
      'malHecha, fijas de lejos: no tiene piezas.',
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

  test('revisa lo que cubre los lotes', () => {
    const baldios = { superficie: 'agua', color: -1, dibujo: { cual: 'losa' } } as const;
    expect(revisarCiudad({ ...ciudad, baldios })).toEqual([
      'baldios: un lote no puede ser de agua.',
      'baldios: el color debe estar entre 0 y 0xffffff.',
      'baldios: el dibujo losa no existe.',
    ]);
  });

  test('revisa los dibujos del piso y quién los usa', () => {
    const cruzada = { cada: 0.1, ancho: 0.2 };
    const dibujos = {
      senda: {
        tipo: 'losetas',
        motivo: 'abanico',
        lado: 0.5,
        franjas: [0.2, 1],
        cruzada,
        cinta: -1,
      },
      prado: { tipo: 'cesped', tierra: 0, calvas: 2 },
      ladrillo: { tipo: 'ladrillos', ancho: 0.1, largo: 0.2, junta: 0.1 },
      borde: { tipo: 'moldura', alto: 0.3, tapa: 0.3, color: 0 },
    } as const;
    const contorno = [
      [10, 45],
      [10.1, 45],
      [10, 45.1],
    ] as const;
    const suelos: Suelo[] = [
      { id: 'patio', superficie: 'piedra', contorno, dibujo: { cual: 'losa', eje: [[10, 45]] } },
    ];
    expect(revisarCiudad({ ...ciudad, dibujos, suelos })).toEqual([
      'senda: las franjas deben empezar y terminar en cinta.',
      'senda: entre dos cintas cruzadas no caben losetas.',
      'senda: el color debe estar entre 0 y 0xffffff.',
      'prado: las calvas van de 0 a 1.',
      'ladrillo: la junta no cabe en la pieza.',
      'borde: la tapa debe caber en el alto.',
      'patio: el dibujo losa no existe.',
      'patio: necesita al menos 2 puntos.',
      'patio: el eje no va a ninguna parte.',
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
      entrada: 24,
      ritmo: [
        { desde: 9, segundosPorHora: 0 },
        { desde: 5, segundosPorHora: 60 },
      ],
      nubes: { vueltas: [1.5, 0], inicio: [0, 0] },
      ambientes: [
        {
          hora: 25,
          sol: { color: 0, intensidad: -1 },
          relleno: { cielo: 0, piso: 0, intensidad: 1 },
          rebote: { color: 0, intensidad: 1, desde: [0, 0, 0] },
          cielo: { alto: 0, medio: 0, horizonte: 0 },
          nubes: { borde: 0, centro: 0, cantidad: 2 },
          niebla: { color: 0, densidad: 0 },
          exposicion: 0,
        },
      ],
    };
    expect(revisarCiudad({ ...ciudad, luz })).toEqual([
      'luz: utc debe estar entre -12 y 14.',
      'luz: el día del año debe estar entre 1 y 366.',
      'luz: la hora de entrada debe estar entre 0 y 24.',
      'luz: el ritmo debe ir en orden, con horas entre 0 y 24.',
      'luz: una hora debe durar más de cero segundos.',
      'luz: las nubes deben dar vueltas enteras.',
      'luz de las 25: la hora debe estar entre 0 y 24.',
      'luz de las 25: una intensidad es negativa.',
      'luz de las 25: el rebote no tiene dirección.',
      'luz de las 25: la cantidad de nubes debe estar entre 0 y 1.',
      'luz de las 25: la exposición debe ser mayor que cero.',
    ]);
  });

  test('revisa el alumbrado', () => {
    const horario = { prende: 18, apaga: 6, demora: 0.5 };
    const luz: Luz = {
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
        grupos: {
          calle: { color: 0xffffff, intensidad: 1, horario, alturas: [-1, 0, 4, 8] },
          torre: {
            color: -1,
            intensidad: 0,
            horario: { prende: 18, apaga: 18, demora: -1 },
            alturas: [4, 4, 5, 8],
          },
        },
        focos: [
          { id: 'bien', en: [0, 0], grupo: 'calle', radio: 5, fuerza: 0 },
          { id: 'mal', en: [0, 100], grupo: 'plaza', radio: 0, fuerza: -1 },
        ],
        ventanas: { color: 0, parte: 2, horario, edificios: ['nadie'] },
      },
    };
    expect(revisarCiudad({ ...ciudad, luz })).toEqual([
      'mal: tiene coordenadas inválidas.',
      'mal: radio del foco debe ser mayor que cero.',
      'mal: la fuerza del foco es negativa.',
      'mal: el grupo de focos plaza no existe.',
      'torre: el color debe estar entre 0 y 0xffffff.',
      'torre: intensidad debe ser mayor que cero.',
      'torre: prende y apaga deben ser dos horas distintas, entre 0 y 24.',
      'torre: la demora debe ser menor que lo que dura encendido.',
      'torre: las alturas de la luz no van de abajo hacia arriba.',
      'ventanas: la parte debe estar entre 0 y 1.',
      'ventanas: el edificio nadie no existe.',
    ]);
  });

  test('revisa el brillo de un modelo', () => {
    const pieza = { forma: 'caja', centro: [0, 0, 0], medidas: [1, 1, 1], color: 0 } as const;
    const con = (brillo: number) =>
      revisarCiudad({ ...ciudad, modelos: { luz: { piezas: [pieza], brillo } } });
    expect(con(0.5)).toEqual([]);
    expect(con(1.5)).toEqual(['luz: el brillo va de 0 a 1.']);
  });

  test('revisa el viento', () => {
    const tela = {
      forma: 'lamina',
      filas: [
        [
          [0, 1, 0],
          [1, 1, 0],
        ],
        [
          [0, 0, 0],
          [1, 0, 0],
        ],
      ],
      alViento: true,
      color: 0,
    } as const;
    const problemas = revisarCiudad({
      ...ciudad,
      viento: {
        hacia: Number.NaN,
        fuerzas: [
          { hora: 9, fuerza: 2 },
          { hora: 5, fuerza: 0 },
        ],
      },
      modelos: { toldo: { piezas: [tela] } },
    });
    expect(problemas).toEqual([
      'toldo, lamina 1: al viento solo va en un adorno de fachada.',
      'viento: hacia debe ser un número.',
      'viento: las fuerzas deben ir en orden, con horas entre 0 y 24.',
      'viento: la fuerza debe estar entre 0 y 1.',
    ]);
  });

  test('revisa el humo', () => {
    const parrilla = { id: 'parrilla', en: ciudad.origen, altura: 0, radio: 0.3 };
    expect(revisarCiudad({ ...ciudad, humo: [parrilla] })).toEqual([]);
    const mala = {
      ...parrilla,
      altura: Number.NaN,
      radio: 0,
      negocio: 'nadie',
    };
    const problemas = revisarCiudad({ ...ciudad, humo: [parrilla, mala] });
    expect(problemas).toHaveLength(4);
    expect(problemas).toContain('parrilla: el negocio nadie no existe.');
    expect(problemas).toContain('parrilla: el humo no puede nacer bajo el piso.');
  });

  test('revisa la escala de los objetos', () => {
    const cerro = { id: 'cerro', modelo: 'cerro', en: ciudad.origen, escala: 3 };
    const modelos = { ...ciudad.modelos, cerro: { piezas: [] } };
    const problemasCon = (objeto: typeof cerro, mas = {}) =>
      revisarCiudad({
        ...ciudad,
        modelos: { ...modelos, cerro: { ...modelos.cerro, ...mas } },
        objetos: [...(ciudad.objetos ?? []), objeto],
      }).filter((uno) => uno.includes('escala'));
    expect(problemasCon(cerro)).toEqual([]);
    for (const escala of [0, -1, Number.NaN]) {
      expect(problemasCon({ ...cerro, escala })).toHaveLength(1);
    }
    expect(problemasCon(cerro, { solidos: [{ en: [0, 0], radio: 1 }] })).toHaveLength(1);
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
