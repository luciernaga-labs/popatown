import { describe, expect, test } from 'vitest';
import type { Ciudad, Coordenada, Estilo } from '../ciudad/contrato.ts';
import { Malla } from '../malla/malla.ts';
import {
  type Anillo,
  giro,
  orientar,
  restar,
  rodea,
  sinHilos,
  triangular,
  unir,
} from '../malla/poligonos.ts';
import { crearProyeccion } from '../mapa/proyeccion.ts';
import { NIVEL_CALZADA, type ParteDeSuelo, repartirSuelo } from './repartir.ts';
import { empezarSuelo, ponerSuelo } from './suelo.ts';
import { crearTerreno } from './terreno.ts';

const proyeccion = crearProyeccion([0, 0]);
const en = (x: number, z: number): Coordenada => proyeccion.aCoordenada({ x, z });
const cuadrado = (x0: number, z0: number, x1: number, z1: number) => [
  en(x0, z0),
  en(x1, z0),
  en(x1, z1),
  en(x0, z1),
];
const BORDILLO = 0x000009;
const estilo: Estilo = {
  pisosPorDefecto: 2,
  alturaPiso: 3,
  colores: {
    cielo: 0,
    suelo: 1,
    via: 2,
    muro: 0,
    techo: 0,
    carpinteria: 0,
    hierro: 0,
    piedra: 3,
    bordillo: BORDILLO,
    superficies: { pasto: 4 },
  },
};
/** Una calle que choca con un edificio y con un parque, y un sendero que cruza el parque. */
const ciudad: Ciudad = {
  id: 'prueba',
  nombre: 'Prueba',
  origen: [0, 0],
  estilo,
  edificios: [{ id: 'casa', contorno: cuadrado(-30, 2, -10, 20) }],
  vias: [
    { id: 'calle', trazado: [en(-60, 0), en(60, 0)], ancho: 7 },
    { id: 'sendero', trazado: [en(30, -40), en(30, -1)], ancho: 2, superficie: 'piedra' },
  ],
  suelos: [
    { id: 'parque', superficie: 'pasto', contorno: cuadrado(10, -50, 50, -2) },
    { id: 'plaza', superficie: 'piedra', nivel: -0.15, contorno: cuadrado(58, -10, 80, 10) },
    { id: 'grada', superficie: 'piedra', nivel: 0.3, contorno: cuadrado(90, 0, 95, 5) },
  ],
  creditos: [],
};
const partes = repartirSuelo(ciudad, proyeccion);
const area = (anillos: readonly Anillo[]) =>
  anillos.reduce((suma, anillo) => suma + giro(anillo) / 2, 0);
const zona = (cumple: (parte: ParteDeSuelo) => boolean) =>
  unir(partes.filter(cumple).flatMap(({ anillos }) => anillos));
const cruce = (a: readonly Anillo[], b: readonly Anillo[]) => area(a) - area(restar(a, b));

describe('reparto del suelo', () => {
  test('cubre todo el disco sin huecos y sin que dos partes se monten', () => {
    const disco = 24 * 1500 ** 2 * Math.sin(Math.PI / 24);
    const suma = partes.reduce((total, { anillos }) => total + area(anillos), 0);
    expect(Math.abs(suma / disco - 1)).toBeLessThan(0.001);
    for (const [i, a] of partes.entries()) {
      for (const b of partes.slice(i + 1)) {
        expect(Math.abs(cruce(a.anillos, b.anillos))).toBeLessThan(0.05);
      }
    }
  });

  test('una calle se abre paso por un andén, pero no por un piso de piedra', () => {
    const calzadaCon = (superficie: 'anden' | 'piedra') => {
      const cubierta = { id: 'franja', superficie, contorno: cuadrado(-60, -6, -40, 6) };
      const reparto = repartirSuelo({ ...ciudad, suelos: [cubierta] }, proyeccion);
      const calzada = reparto.filter((parte) => parte.superficie === 'calzada');
      const enLaFranja = orientar([cubierta.contorno.map(proyeccion.aMetros)]);
      return cruce(
        enLaFranja,
        calzada.flatMap(({ anillos }) => anillos),
      );
    };
    expect(calzadaCon('anden')).toBeCloseTo(20 * 7, 0);
    expect(calzadaCon('piedra')).toBeCloseTo(0, 1);
  });

  test('ninguna parte hundida queda debajo de un edificio, y la calzada tampoco de un parque', () => {
    const [casa = [], parque = []] = [ciudad.edificios[0], ciudad.suelos?.[0]].map((elemento) =>
      (elemento?.contorno ?? []).map(proyeccion.aMetros),
    );
    const hundido = zona(({ nivel }) => nivel < 0);
    expect(cruce(orientar([casa]), hundido)).toBeCloseTo(0);
    expect(
      cruce(
        orientar([parque]),
        zona(({ superficie }) => superficie === 'calzada'),
      ),
    ).toBeCloseTo(0);
  });

  test('un sendero de piedra queda a ras y sobre el pasto', () => {
    const sendero = partes.filter(
      ({ superficie, nivel }) => superficie === 'piedra' && nivel === 0,
    );
    expect(sendero).toHaveLength(1);
    expect(area(sendero[0]?.anillos ?? [])).toBeGreaterThan(70);
  });

  test('un sendero no se ve sobre un piso duro, pero sigue de largo sobre el pasto', () => {
    const loseta = 0x0000aa;
    const conPiso = repartirSuelo(
      {
        ...ciudad,
        suelos: [
          ...(ciudad.suelos ?? []),
          { id: 'piso', superficie: 'piedra', color: loseta, contorno: cuadrado(20, -30, 40, -20) },
        ],
      },
      proyeccion,
    );
    const pisos = conPiso.filter(({ color }) => color === loseta);
    expect(area(pisos.flatMap(({ anillos }) => anillos))).toBeCloseTo(200, 0);
    const areaDe = (lista: ParteDeSuelo[]) =>
      area(
        lista
          .filter((p) => p.superficie === 'piedra' && p.nivel === 0 && p.color === undefined)
          .flatMap(({ anillos }) => anillos),
      );
    expect(areaDe(partes) - areaDe(conPiso)).toBeCloseTo(20, 0);
  });

  test('un prado que tapa una plaza se ve, aunque la plaza sea de piso duro', () => {
    const conPrado = repartirSuelo(
      {
        ...ciudad,
        vias: ciudad.vias.slice(0, 1),
        suelos: [
          { id: 'plaza', superficie: 'piedra', contorno: cuadrado(0, -60, 40, -20) },
          { id: 'prado', superficie: 'pasto', contorno: cuadrado(10, -50, 30, -30) },
        ],
      },
      proyeccion,
    );
    const prado = conPrado.filter(({ superficie }) => superficie === 'pasto');
    expect(area(prado.flatMap(({ anillos }) => anillos))).toBeCloseTo(400, 0);
  });

  test('una rendija entre dos calles hundidas no deja un bordillo en medio', () => {
    const plaza = { superficie: 'piedra', nivel: NIVEL_CALZADA } as const;
    const conRendija = repartirSuelo(
      {
        ...ciudad,
        edificios: [{ id: 'casa', contorno: cuadrado(-30, -40, -10, -20) }],
        suelos: [{ ...plaza, id: 'vecina', contorno: cuadrado(-20, 3.9, 20, 12) }],
      },
      proyeccion,
    );
    const enMedio = orientar([cuadrado(-15, 3.4, 15, 4).map(proyeccion.aMetros)]);
    const bordillos = conRendija.filter(({ superficie }) => superficie === 'bordillo');
    expect(
      cruce(
        enMedio,
        bordillos.flatMap(({ anillos }) => anillos),
      ),
    ).toBeCloseTo(0);
  });

  test('dos calles que se cruzan doblan la esquina en curva, sin salirse al frente', () => {
    const cruce = repartirSuelo(
      {
        ...ciudad,
        edificios: [],
        suelos: [],
        vias: [
          { id: 'ancha', ancho: 8, trazado: [en(-50, 0), en(0, 0)] },
          { id: 'angosta', ancho: 4, trazado: [en(0, -50), en(0, 0), en(0, 50)] },
        ],
      },
      proyeccion,
    );
    const calzada = cruce.find(({ superficie }) => superficie === 'calzada')?.anillos ?? [];
    const pisa = (x: number, z: number) => calzada.some((anillo) => rodea(anillo, { x, z }));
    // El rincón entre las dos calles queda redondo.
    expect(pisa(-2.3, -4.3)).toBe(true);
    expect(pisa(-3.4, -5.4)).toBe(false);
    // Una punta redonda de 8 m llegaría hasta x = 4.
    expect(pisa(1.9, 0)).toBe(true);
    expect(pisa(2.2, 0)).toBe(false);
  });

  test('si la casa llega casi hasta la esquina, la curva es más cerrada y deja andén', () => {
    const pisaCon = (anden: number) => {
      const cruce = repartirSuelo(
        {
          ...ciudad,
          edificios: [{ id: 'casa', contorno: cuadrado(3 + anden, 3 + anden, 20, 20) }],
          suelos: [],
          vias: [
            { id: 'calle', ancho: 6, trazado: [en(-50, 0), en(0, 0), en(50, 0)] },
            { id: 'carrera', ancho: 6, trazado: [en(0, -50), en(0, 0), en(0, 50)] },
          ],
        },
        proyeccion,
      );
      const calzada = cruce.find(({ superficie }) => superficie === 'calzada')?.anillos ?? [];
      return (metros: number) =>
        calzada.some((anillo) => rodea(anillo, { x: 3 + metros, z: 3 + metros }));
    };
    // La punta de la esquina ya es calzada, y la casa conserva su andén.
    for (const anden of [2, 0.55, 0.42]) expect(pisaCon(anden)(0.05), `${anden} m`).toBe(true);
    expect(pisaCon(0.55)(0.25)).toBe(false);
    expect(pisaCon(0.42)(0.19)).toBe(false);
  });

  test('donde una calle se angosta, el bordillo se cierra poco a poco', () => {
    const calle = repartirSuelo(
      {
        ...ciudad,
        edificios: [],
        suelos: [],
        vias: [
          { id: 'ancha', ancho: 8, trazado: [en(-50, 0), en(0, 0)] },
          { id: 'angosta', ancho: 6, trazado: [en(0, 0), en(50, 0)] },
        ],
      },
      proyeccion,
    );
    const calzada = calle.find(({ superficie }) => superficie === 'calzada')?.anillos ?? [];
    const pisa = (x: number, z: number) => calzada.some((anillo) => rodea(anillo, { x, z }));
    // Pasa de 4 a 3 m de medio ancho en 28 m.
    for (const lado of [1, -1]) {
      expect(pisa(14, 3.4 * lado)).toBe(true);
      expect(pisa(14, 3.6 * lado)).toBe(false);
      expect(pisa(30, 3.1 * lado)).toBe(false);
    }
  });

  test('el andén llega hasta la casa si falta poco', () => {
    const calle = repartirSuelo(
      {
        ...ciudad,
        edificios: [{ id: 'casa', contorno: cuadrado(-20, 12, 20, 25) }],
        suelos: [],
        vias: [{ id: 'calle', ancho: 6, trazado: [en(-50, 0), en(50, 0)] }],
      },
      proyeccion,
    );
    const anden = calle.find(({ superficie }) => superficie === 'anden')?.anillos ?? [];
    expect(anden.some((anillo) => rodea(anillo, { x: 0, z: 11.9 }))).toBe(true);
    expect(anden.some((anillo) => rodea(anillo, { x: 0, z: -6.9 }))).toBe(false);
  });

  test('un lote grande se cubre y un patio no, y junto a la calle no queda nada pelado', () => {
    const manzana = repartirSuelo(
      {
        ...ciudad,
        // El patio, de 8 m, está encerrado entre las cuatro casas.
        edificios: [
          { id: 'frente', contorno: cuadrado(-20, 7, 20, 20) },
          { id: 'fondo', contorno: cuadrado(-20, 28, 20, 40) },
          { id: 'izquierda', contorno: cuadrado(-20, 20, -4, 28) },
          { id: 'derecha', contorno: cuadrado(4, 20, 20, 28) },
          { id: 'vecina', contorno: cuadrado(26, 7, 40, 40) },
        ],
        suelos: [],
        vias: [{ id: 'calle', ancho: 6, trazado: [en(-50, 0), en(50, 0)] }],
        baldios: { superficie: 'tierra', color: 7 },
      },
      proyeccion,
    );
    const enEl = (x: number, z: number) =>
      manzana.find(
        ({ anillos }) => anillos.filter((anillo) => rodea(anillo, { x, z })).length % 2 === 1,
      );
    expect(enEl(0, -30)).toMatchObject({ superficie: 'tierra', color: 7 });
    expect(enEl(0, -1400)?.superficie).toBe('tierra');
    expect(enEl(0, 24)?.superficie).toBe('base');
    expect(enEl(23, 10)?.superficie).toBe('anden');
  });

  test('una ciudad sin suelos funciona', () => {
    const { suelos: _, ...sinSuelos } = ciudad;
    const tipos = repartirSuelo(sinSuelos, proyeccion).map(({ superficie }) => superficie);
    expect(tipos).toEqual(['calzada', 'bordillo', 'piedra', 'anden', 'base']);
  });
});

describe('malla del suelo', () => {
  const malla = new Malla();
  ponerSuelo(malla, partes, estilo);
  const caras = Array.from({ length: malla.posiciones.length / 9 }, (_, i) => {
    const p = malla.posiciones.slice(i * 9, i * 9 + 9);
    const eje = (k: number) => [p[k] ?? 0, p[k + 3] ?? 0, p[k + 6] ?? 0];
    const [nx = 0, ny = 0, nz = 0] = malla.normales.slice(i * 9, i * 9 + 3);
    return { xs: eje(0), ys: eje(1), zs: eje(2), nx, ny, nz };
  });
  const medio = (valores: number[]) => (Math.min(...valores) + Math.max(...valores)) / 2;

  test('todo mira hacia arriba o es un borde vertical', () => {
    for (const { ny } of caras) expect(ny === 1 || Math.abs(ny) < 1e-9).toBe(true);
  });

  test('el bordillo mira hacia la parte hundida y la grada hacia afuera', () => {
    const hundido = zona(({ nivel }) => nivel < 0);
    const alto = zona(({ nivel }) => nivel > 0);
    const punto = (x: number, z: number): Anillo[] => [
      [
        { x: x - 0.02, z: z - 0.02 },
        { x: x + 0.02, z: z - 0.02 },
        { x: x + 0.02, z: z + 0.02 },
        { x: x - 0.02, z: z + 0.02 },
      ],
    ];
    const bordes = caras.filter(({ ny }) => Math.abs(ny) < 1e-9);
    expect(bordes.length).toBeGreaterThan(20);
    for (const { xs, ys, zs, nx, nz } of bordes) {
      const adelante = punto(medio(xs) + nx * 0.1, medio(zs) + nz * 0.1);
      if (Math.min(...ys) < 0) {
        expect(Math.min(...ys)).toBe(NIVEL_CALZADA);
        expect(cruce(adelante, hundido)).toBeGreaterThan(0);
      } else {
        expect(cruce(adelante, alto)).toBeCloseTo(0);
      }
    }
  });

  test('los costados de lo elevado son de su color, y sin color son del bordillo', () => {
    const ROJO = 0xff0000;
    const costados = (color?: number) => {
      const asiento = { id: 'asiento', superficie: 'piedra', nivel: 0.35 } as const;
      const contorno = cuadrado(100, 0, 105, 5);
      const suelos = [{ ...asiento, contorno, ...(color === undefined ? {} : { color }) }];
      const elevada = new Malla();
      ponerSuelo(elevada, repartirSuelo({ ...ciudad, suelos }, proyeccion), estilo);
      const colores = new Set<string>();
      for (let i = 0; i < elevada.posiciones.length; i += 9) {
        const alto = Math.max(...[1, 4, 7].map((k) => elevada.posiciones[i + k] ?? 0));
        if (alto === 0.35 && Math.abs(elevada.normales[i + 1] ?? 1) < 1e-9) {
          colores.add(elevada.colores.slice(i, i + 3).join());
        }
      }
      return [...colores];
    };
    expect(costados(ROJO)).toEqual(['1,0,0']);
    expect(costados()).toEqual([[0, 0, BORDILLO / 255].join()]);
  });

  test('entre la calle y una plaza al mismo nivel no hay bordillo', () => {
    const enLaUnion = caras.filter(
      ({ ny, xs, zs }) => ny === 0 && Math.abs(medio(xs) - 58) < 0.1 && Math.abs(medio(zs)) < 3,
    );
    expect(enLaUnion).toEqual([]);
  });
});

test('una isla dentro de un hueco conserva su propio hueco', () => {
  const anillo = (lado: number, desde: number): Anillo => [
    { x: desde, z: desde },
    { x: desde + lado, z: desde },
    { x: desde + lado, z: desde + lado },
    { x: desde, z: desde + lado },
  ];
  const zonas = [
    ...orientar([anillo(20, 0), anillo(16, 2)]),
    ...orientar([anillo(10, 5), anillo(4, 8)]),
  ];
  const total = triangular(zonas, []).reduce((suma, [a, b, c]) => {
    if (!a || !b || !c) throw new Error('triángulo incompleto');
    return suma + Math.abs(giro([a, b, c])) / 2;
  }, 0);
  expect(total).toBeCloseTo(400 - 256 + 100 - 16);
});

test('cada vértice sabe qué dibujo lleva: el piso encima y la moldura en el costado', () => {
  const dibujos = {
    ladrillo: { tipo: 'ladrillos', ancho: 0.1, largo: 0.2, junta: 0.01 },
    moldura: { tipo: 'moldura', alto: 0.3, tapa: 0.1, color: 0 },
  } as const;
  const conDibujos = {
    ...ciudad,
    suelos: [
      {
        id: 'plaza',
        superficie: 'piedra',
        color: 0x0000ff,
        dibujo: { cual: 'ladrillo' },
        contorno: cuadrado(100, 0, 110, 10),
      },
      { id: 'lisa', superficie: 'piedra', color: 0xff0000, contorno: cuadrado(120, 0, 130, 10) },
      {
        id: 'asiento',
        superficie: 'piedra',
        nivel: 0.3,
        color: 0x00ff00,
        dibujo: { cual: 'moldura' },
        contorno: cuadrado(140, 0, 150, 10),
      },
    ],
  } as const;
  const pintada = new Malla();
  const tendido = ponerSuelo(
    pintada,
    repartirSuelo(conDibujos, proyeccion),
    conDibujos.estilo,
    dibujos,
  );
  expect(tendido).toHaveLength(pintada.posiciones.length);
  const queLleva = (cumple: (color: string, arriba: boolean) => boolean) => {
    const vistos = new Set<number>();
    for (let i = 0; i < tendido.length; i += 3) {
      const color = pintada.colores.slice(i, i + 3).join();
      if (cumple(color, pintada.normales[i + 1] === 1)) vistos.add(tendido[i + 2] ?? 0);
    }
    return [...vistos];
  };
  const [LADRILLO, MOLDURA, LISO] = [0, 1, -1];
  expect(queLleva((color) => color === '0,0,1')).toEqual([LADRILLO]);
  expect(queLleva((color) => color === '1,0,0')).toEqual([LISO]);
  expect(queLleva((color, arriba) => arriba && color === '0,1,0')).toEqual([LISO]);
  expect(queLleva((color, arriba) => !arriba && color === '0,1,0')).toEqual([MOLDURA]);
});

test('las púas y los anillos sin cuerpo se quitan, y lo demás queda igual', () => {
  const cuadro = [
    { x: 0, z: 0 },
    { x: 4, z: 0 },
    { x: 4, z: 4 },
    { x: 0, z: 4 },
  ];
  const pua = [
    { x: 4, z: 2 },
    { x: 9, z: 2 },
    { x: 4, z: 2.001 },
  ];
  const conPua = [...cuadro.slice(0, 2), ...pua, ...cuadro.slice(2)];
  const hebra = [
    { x: 0, z: 0 },
    { x: 5, z: 0 },
    { x: 5, z: 0.002 },
  ];
  const [limpio = [], ...sobran] = sinHilos([conPua, hebra]);
  expect(sobran).toEqual([]);
  expect(Math.max(...limpio.map(({ x }) => x))).toBe(4);
  expect(sinHilos([cuadro])).toEqual([cuadro]);
});

test('un muro lleva su dibujo también por los costados, con las piezas paradas', () => {
  const dibujos = {
    ladrillo: { tipo: 'ladrillos', ancho: 0.1, largo: 0.2, junta: 0.01 },
  } as const;
  const conMuro = (costados: boolean) => {
    const malla = new Malla();
    const ciudadConMuro = {
      ...ciudad,
      suelos: [
        {
          id: 'muro',
          superficie: 'piedra',
          cota: 1,
          color: 0x00ff00,
          dibujo: { cual: 'ladrillo', costados },
          contorno: cuadrado(140, 0, 150, 10),
        },
      ],
    } as const;
    const tendido = ponerSuelo(
      malla,
      repartirSuelo(ciudadConMuro, proyeccion),
      ciudad.estilo,
      dibujos,
    );
    const costado = malla.posiciones.flatMap((alto, i) => {
      const delMuro = malla.colores.slice(i - 1, i + 2).join() === '0,1,0';
      return i % 3 === 1 && delMuro && malla.normales[i] === 0
        ? [{ alto, largo: tendido[i - 1], cual: tendido[i + 1] }]
        : [];
    });
    return { costado, vertices: malla.posiciones.length };
  };
  const [liso, pintado] = [conMuro(false), conMuro(true)];
  expect(pintado.costado.length).toBeGreaterThan(0);
  expect(liso.costado.every(({ cual }) => cual === -1)).toBe(true);
  expect(pintado.costado.every(({ alto, largo, cual }) => cual === 0 && largo === alto)).toBe(true);
  expect(pintado.vertices).toBe(liso.vertices);
});

test('puesto por partes es el mismo piso: ni falta, ni sobra, ni queda un borde en el corte', () => {
  const alturas = Array.from({ length: 13 }, (_, j) =>
    Array.from({ length: 13 }, (_, i) => ((i * j) % 5) / 10),
  );
  const terreno = crearTerreno({ esquina: en(-120, -120), paso: 20, alturas }, proyeccion);
  const partes = repartirSuelo(ciudad, proyeccion);
  const caras = ({ posiciones, colores, normales }: Malla) =>
    Array.from({ length: posiciones.length / 9 }, (_, i) =>
      [posiciones, colores, normales].map((datos) => datos.slice(i * 9, i * 9 + 9).join()).join(),
    ).sort();
  const entera = new Malla();
  ponerSuelo(entera, partes, estilo, {}, terreno);

  const poner = empezarSuelo(partes, estilo, {}, terreno);
  const [cerca, lejos] = [new Malla(), new Malla()];
  const [tendidoCerca, tendidoLejos]: [number[], number[]] = [[], []];
  poner(cerca, tendidoCerca, ({ x1, z1 }) => x1 > 25 && z1 > -30);
  poner(lejos, tendidoLejos, ({ x1 }) => x1 > -20);
  poner(lejos, tendidoLejos);
  expect(cerca.posiciones.length).toBeGreaterThan(0);
  expect(lejos.posiciones.length).toBeGreaterThan(0);
  expect(tendidoCerca).toHaveLength(cerca.posiciones.length);
  expect(tendidoLejos).toHaveLength(lejos.posiciones.length);
  expect([...caras(cerca), ...caras(lejos)].sort()).toEqual(caras(entera));

  const yaNoFalta = lejos.posiciones.length;
  poner(lejos, tendidoLejos);
  expect(lejos.posiciones).toHaveLength(yaNoFalta);
});
