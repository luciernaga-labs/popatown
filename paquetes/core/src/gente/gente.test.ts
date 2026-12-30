import { describe, expect, test } from 'vitest';
import type { Ciudad, Coordenada, Gente, Personaje } from '../ciudad/contrato.ts';
import { revisarCiudad } from '../ciudad/revisar.ts';
import { crearProyeccion } from '../mapa/proyeccion.ts';
import { repartirSuelo } from '../suelo/repartir.ts';
import { GIRO_DE_CARRITO, sacarAmbulantes } from './ambulantes.ts';
import { crearAndenes } from './andenes.ts';
import { crearCercanos } from './cercanos.ts';
import { type Caminante, dondeEsta, poblar, poblarAndenes } from './persona.ts';
import { partirAndenes, type Ruta, trazarRutas } from './rutas.ts';

const proyeccion = crearProyeccion([0, 0]);
const en = (x: number, z: number): Coordenada => proyeccion.aCoordenada({ x, z });
const cuadrado = (x0: number, z0: number, x1: number, z1: number) => [
  en(x0, z0),
  en(x1, z0),
  en(x1, z1),
  en(x0, z1),
];
const personaje: Personaje = {
  altura: 1.7,
  colores: { piel: [1], pelo: [2], arriba: [3], abajo: [4] },
  peso: 1,
};
const gente: Gente = {
  personajes: { ana: personaje, luis: personaje },
  densidad: 5,
  alcance: 200,
  semilla: 3,
};
/** Un sendero de 80 m, de occidente a oriente, sin nada que estorbe. */
const ciudad: Ciudad = {
  id: 'prueba',
  nombre: 'Prueba',
  origen: [0, 0],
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
  edificios: [{ id: 'casa', contorno: cuadrado(-10, 60, 10, 80) }],
  vias: [{ id: 'sendero', trazado: [en(-40, 0), en(40, 0)], ancho: 3, superficie: 'piedra' }],
  gente,
  creditos: [{ texto: 'Prueba', enlace: 'https://example.com' }],
};
const trazar = (cambios: Partial<Ciudad> = {}) => {
  const otra = { ...ciudad, ...cambios };
  return trazarRutas(otra, repartirSuelo(otra, proyeccion), proyeccion);
};
/** Los pedazos de x que tapa alguna ruta. */
const tapa = (rutas: readonly Ruta[], x: number) =>
  rutas.some(
    ({ desde, hasta }) => Math.min(desde.x, hasta.x) <= x && Math.max(desde.x, hasta.x) >= x,
  );

describe('rutas', () => {
  test('rodean lo que estorba y siguen por el otro lado', () => {
    const poste = { piezas: [], solidos: [{ en: [0, 0] as const, radio: 0.3 }] };
    const rutas = trazar({
      modelos: { poste },
      objetos: [{ id: 'poste', modelo: 'poste', en: en(-20, 1) }],
    });
    const cerca = rutas.filter(
      ({ desde, hasta }) => Math.min(desde.x, hasta.x) < -20 && Math.max(desde.x, hasta.x) > -20,
    );
    expect(tapa(trazar(), -20)).toBe(true);
    expect(cerca.length).toBeGreaterThan(0);
    for (const { desde } of cerca) expect(desde.z).toBeLessThanOrEqual(0.01);
  });

  test('van en carriles por todo el sendero, sin salirse ni juntarse en las puntas', () => {
    const rutas = trazar();
    expect(rutas).toHaveLength(9);
    for (const { desde, hasta, largo, nivel } of rutas) {
      expect(Math.abs(desde.z)).toBeLessThanOrEqual(1.1 + 1e-6);
      expect(desde.z).toBeCloseTo(hasta.z);
      expect(largo).toBeCloseTo(80 / 3 - 1.64 * 2, 1);
      expect(nivel).toBe(0);
    }
    expect(new Set(rutas.map(({ desde }) => Math.round(desde.z)))).toEqual(new Set([-1, 0, 1]));
  });

  test('se cortan antes de un muro', () => {
    const casa = { id: 'casa', contorno: cuadrado(0, -5, 10, 5) };
    const rutas = trazar({ edificios: [casa] });
    expect(rutas.length).toBeGreaterThan(0);
    for (const x of [-0.3, 0, 5, 10, 10.3]) expect(tapa(rutas, x)).toBe(false);
  });

  test('si algo tapa un borde, quedan los demás carriles', () => {
    const muro = { id: 'casa', contorno: cuadrado(-40, 1, 40, 5) };
    expect(trazar({ edificios: [muro] })).toHaveLength(6);
  });

  test('no pisan la calzada ni el paso de los carros', () => {
    const calle = { id: 'calle', trazado: [en(5, -40), en(5, 40)], ancho: 6 };
    const rutas = trazar({ vias: [...ciudad.vias, calle] });
    expect(rutas.length).toBeGreaterThan(0);
    for (const x of [1.7, 5, 8.3]) expect(tapa(rutas, x)).toBe(false);
    // Aunque una plaza tape la calzada, por ahí siguen pasando carros.
    const plaza = {
      id: 'plaza',
      superficie: 'piedra',
      contorno: cuadrado(-60, -60, 60, 50),
    } as const;
    const enPlaza = trazar({ vias: [...ciudad.vias, calle], suelos: [plaza] });
    expect(enPlaza.length).toBeGreaterThan(0);
    for (const x of [3.5, 5, 6.5]) expect(tapa(enPlaza, x)).toBe(false);
  });

  test('se cortan donde el piso cambia de nivel, y cada una sabe el suyo', () => {
    const grada = {
      id: 'grada',
      superficie: 'piedra',
      nivel: 0.3,
      contorno: cuadrado(0, -5, 60, 5),
    } as const;
    const rutas = trazar({ suelos: [grada] });
    expect(new Set(rutas.map(({ nivel }) => nivel))).toEqual(new Set([0, 0.3]));
    expect(tapa(rutas, 0)).toBe(false);
    for (const { desde, hasta, nivel } of rutas) {
      expect(Math.min(desde.x, hasta.x) > 0).toBe(nivel === 0.3);
    }
  });

  test('no pasan del alcance, y sin gente no hay', () => {
    const rutas = trazar({ gente: { ...gente, alcance: 20 } });
    expect(rutas.length).toBeGreaterThan(0);
    for (const { desde, hasta } of rutas) {
      for (const { x, z } of [desde, hasta]) expect(Math.hypot(x, z)).toBeLessThanOrEqual(20);
    }
    const { gente: _, ...vacia } = ciudad;
    const suelo = repartirSuelo(vacia, proyeccion);
    expect(trazarRutas(vacia, suelo, proyeccion)).toEqual([]);
    expect(poblar(vacia, trazar(), 1)).toEqual([]);
    expect(revisarCiudad(vacia)).toEqual([]);
  });
});

describe('poblar', () => {
  const rutas = trazar();
  const personas = poblar(ciudad, rutas, 3);

  test('la misma semilla da la misma gente y otra semilla da otra', () => {
    expect(personas.length).toBeGreaterThan(3);
    expect(poblar(ciudad, rutas, 3)).toEqual(personas);
    expect(poblar(ciudad, rutas, 4)).not.toEqual(personas);
    expect(new Set(personas.map(({ id }) => id)).size).toBe(personas.length);
  });

  test('hay más gente con más densidad, hasta que se llenan las rutas', () => {
    const largo = rutas.reduce((suma, ruta) => suma + ruta.largo, 0);
    const contar = (densidad: number) => {
      const otra = { ...ciudad, gente: { ...gente, densidad } };
      const semillas = Array.from({ length: 300 }, (_, i) => poblar(otra, rutas, i).length);
      return semillas.reduce((a, b) => a + b, 0) / semillas.length;
    };
    // Quienes salen acompañados suman; quienes no caben restan.
    expect(contar(1) / (largo / 100)).toBeGreaterThan(0.9);
    expect(contar(1) / (largo / 100)).toBeLessThan(2.2);
    expect(contar(2)).toBeGreaterThan(contar(1));
    expect(contar(100)).toBe(contar(50));
  });

  test('nadie atraviesa a nadie, aunque los senderos se crucen', () => {
    const cruce = {
      id: 'cruce',
      trazado: [en(3, -40), en(-6, 40)],
      ancho: 4,
      superficie: 'piedra',
    };
    const vias = [...ciudad.vias, cruce as (typeof ciudad.vias)[number]];
    const llena = { ...ciudad, vias, gente: { ...gente, densidad: 100 } };
    const todas = poblar(llena, trazar({ vias }), 3);
    expect(todas.length).toBeGreaterThan(10);
    for (let t = 0; t < 600; t += 0.25) {
      const lugares = todas.map((persona) => dondeEsta(persona, t));
      for (const [i, a] of lugares.entries()) {
        for (const b of lugares.slice(i + 1)) {
          if (Math.hypot(a.x - b.x, a.z - b.z) < 0.8 - 1e-6) throw new Error(`Se tocan en ${t}`);
        }
      }
    }
  });

  test('quienes van juntos no se separan, tampoco al devolverse', () => {
    const grupos = Array.from({ length: 20 }, (_, i) => poblar(ciudad, rutas, i)).flatMap((todas) =>
      todas.filter(({ id, grupo }) => grupo === id).map((una) => ({ una, todas })),
    );
    expect(grupos.length).toBeGreaterThan(5);
    for (const { una, todas } of grupos) {
      const otras = todas.filter(({ id, grupo }) => grupo === una.id && id !== una.id);
      expect(otras.length).toBeGreaterThan(0);
      for (const otra of otras) {
        const lejos = Array.from({ length: 60 }, (_, t) => {
          const [a, b] = [dondeEsta(una, t), dondeEsta(otra, t)];
          expect(a.rumbo).toBeCloseTo(b.rumbo);
          return Math.hypot(a.x - b.x, a.z - b.z);
        });
        expect(Math.max(...lejos)).toBeLessThan(3);
        expect(Math.max(...lejos) - Math.min(...lejos)).toBeLessThan(1e-6);
      }
    }
  });

  test('agregar un personaje no mueve a nadie, y solo cambia a quienes les toca', () => {
    const conEva = {
      ...ciudad,
      gente: { ...gente, personajes: { eva: personaje, ...gente.personajes } },
    };
    const despues = poblar(conEva, rutas, 3);
    expect(despues.map(({ personaje: _, ...resto }) => resto)).toEqual(
      personas.map(({ personaje: _, ...resto }) => resto),
    );
    for (const [i, { personaje: quien }] of despues.entries()) {
      if (quien !== 'eva') expect(quien).toBe(personas[i]?.personaje);
    }
  });

  test('una ruta nueva no cambia a la gente que está lejos', () => {
    const nueva: Ruta = {
      tipo: 'ruta',
      desde: { x: 0, z: 50 },
      hasta: { x: 20, z: 50 },
      largo: 20,
      nivel: 0,
    };
    const despues = poblar(ciudad, [nueva, ...rutas], 3);
    expect(despues.filter(({ recorrido }) => recorrido.desde.z < 40)).toEqual(personas);
  });

  test('el peso decide qué tan seguido sale cada personaje', () => {
    const pesos = { ana: { ...personaje, peso: 3 }, luis: personaje };
    const otra = { ...ciudad, gente: { ...gente, personajes: pesos } };
    const todas = Array.from({ length: 400 }, (_, i) => poblar(otra, rutas, i)).flat();
    const anas = todas.filter(({ personaje: quien }) => quien === 'ana').length;
    expect(anas / todas.length).toBeCloseTo(0.75, 1);
  });
});

describe('andenes', () => {
  const calle = { id: 'calle', trazado: [en(0, 0), en(400, 0)], ancho: 7 };
  const muros = [
    { id: 'norte', contorno: cuadrado(-20, -20, 420, -5) },
    { id: 'sur', contorno: cuadrado(-20, 5, 420, 20) },
  ];
  const conCalle: Ciudad = {
    ...ciudad,
    vias: [calle],
    edificios: muros,
    gente: { ...gente, alcance: 10, andenes: { vias: ['calle'], densidad: 4, alcance: 400 } },
  };
  const trazarCalle = (cambios: Partial<Ciudad> = {}) => {
    const otra = { ...conCalle, ...cambios };
    return partirAndenes(otra, repartirSuelo(otra, proyeccion), proyeccion).flatMap((tramo) =>
      tramo.trazar(),
    );
  };

  test('van por los dos lados, entre el bordillo y el muro', () => {
    const rutas = trazarCalle();
    expect(rutas.filter(({ desde }) => desde.z > 0)).toHaveLength(8);
    expect(rutas.filter(({ desde }) => desde.z < 0)).toHaveLength(8);
    for (const { desde, hasta, margen } of rutas) {
      expect(desde.z).toBeCloseTo(hasta.z);
      const lado = Math.abs(desde.z);
      expect(lado).toBeGreaterThan(3.5 + 0.39);
      expect(lado).toBeLessThan(5 - 0.39);
      // Al esquivar tampoco pisa la calzada ni se mete al muro.
      const { izquierda = 9, derecha = 9 } = margen ?? {};
      const [aLaCalzada, alMuro] = desde.z > 0 ? [izquierda, derecha] : [derecha, izquierda];
      expect(lado - aLaCalzada).toBeGreaterThan(3.5 + 0.2);
      expect(lado + alMuro).toBeLessThan(5 - 0.2);
    }
  });

  test('se corren para pasar un farol, y si no cabe se cortan', () => {
    const farol = (radio: number) => ({
      modelos: { farol: { piezas: [], solidos: [{ en: [0, 0] as const, radio }] } },
      objetos: [{ id: 'farol', modelo: 'farol', en: en(20, 3.8) }],
    });
    const pasa = (rutas: readonly Ruta[]) =>
      tapa(
        rutas.filter(({ desde }) => desde.z > 0),
        20,
      );
    expect(pasa(trazarCalle())).toBe(true);
    expect(pasa(trazarCalle(farol(0.05)))).toBe(true);
    expect(pasa(trazarCalle(farol(0.5)))).toBe(false);
  });

  test('en una calle peatonal van por todo el ancho, sin mezclar la piedra con el andén', () => {
    const piedra = {
      id: 'piedra',
      superficie: 'piedra',
      nivel: -0.15,
      contorno: cuadrado(0, -3.5, 400, 3.5),
    } as const;
    const rutas = trazarCalle({
      vias: [{ ...calle, superficie: 'piedra' }],
      suelos: [piedra],
    });
    const enPiedra = rutas.filter(({ nivel }) => nivel === -0.15);
    const enAnden = rutas.filter(({ nivel }) => nivel === 0);
    expect(new Set(enAnden.map(({ desde }) => Math.sign(desde.z)))).toEqual(new Set([-1, 1]));
    expect(enPiedra.length).toBeGreaterThan(enAnden.length);
    for (const { desde, margen } of enPiedra) {
      expect(Math.abs(desde.z) + 0.2).toBeLessThan(3.5);
      // Al esquivar tampoco se sube al andén.
      expect(desde.z + (margen?.derecha ?? 9)).toBeLessThan(3.5);
      expect(desde.z - (margen?.izquierda ?? 9)).toBeGreaterThan(-3.5);
    }
  });

  test('con menos densidad se va gente, y quienes quedan son los mismos', () => {
    const rutas = trazarCalle();
    const con = (densidad: number) => {
      const { gente: suya } = conCalle;
      if (!suya?.andenes) throw new Error('Faltan los andenes');
      const andenes = { ...suya.andenes, densidad };
      return poblarAndenes({ ...conCalle, gente: { ...suya, andenes } }, rutas, 3, []);
    };
    const [pocos, muchos] = [con(1), con(4)];
    expect(pocos.length).toBeGreaterThan(0);
    expect(pocos.length).toBeLessThan(muchos.length);
    const quienes = muchos.map(({ id, personaje }) => `${id} ${personaje}`);
    for (const { id, personaje } of pocos) expect(quienes).toContain(`${id} ${personaje}`);
  });

  test('van solos o en pareja, y cada vez son menos', () => {
    const rutas = trazarCalle();
    const todas = Array.from({ length: 60 }, (_, i) => poblarAndenes(conCalle, rutas, i, []));
    const entre = (a: number, b: number) =>
      todas.flat().filter(({ recorrido: { desde } }) => desde.x >= a && desde.x < b).length;
    expect(entre(0, 130)).toBeGreaterThan(entre(130, 260));
    expect(entre(130, 260)).toBeGreaterThan(entre(260, 400) * 1.5);
    for (const personas of todas) {
      for (const { id } of personas) {
        const juntos = personas.filter(({ grupo }) => grupo === id);
        expect(juntos.length).toBeLessThanOrEqual(2);
      }
    }
    expect(poblarAndenes(ciudad, rutas, 1, [])).toEqual([]);
  });

  test('de los cercanos salen los más próximos, sin pasar del cupo', () => {
    const personas = poblarAndenes(conCalle, trazarCalle(), 3, []);
    const crear = (radio: number, cupo: number) => {
      const cercanos = crearCercanos(radio, cupo);
      cercanos.agregar(personas);
      return cercanos;
    };
    const cercanos = crear(60, 6);
    const elegidos = cercanos.buscar({ x: 60, z: 0 });
    expect(elegidos.length).toBeGreaterThan(0);
    expect(elegidos.length).toBeLessThanOrEqual(6);
    for (const { recorrido } of elegidos) {
      expect(Math.min(recorrido.desde.x, recorrido.hasta.x)).toBeLessThan(130);
    }
    // Con cualquier cupo, una pareja sale completa o no sale.
    expect(personas.some(({ grupo }) => grupo)).toBe(true);
    for (let cupo = 1; cupo <= personas.length; cupo++) {
      const salen = crear(900, cupo).buscar({ x: 60, z: 0 });
      expect(salen.length).toBeLessThanOrEqual(cupo);
      for (const { grupo } of salen.filter(({ grupo }) => grupo)) {
        const contar = (unos: readonly Caminante[]) => unos.filter((u) => u.grupo === grupo).length;
        expect(contar(salen)).toBe(contar(personas));
      }
    }
    // La misma lista mientras no se mueva mucho.
    expect(cercanos.buscar({ x: 64, z: 0 })).toBe(elegidos);
    expect(cercanos.buscar({ x: 900, z: 0 })).toEqual([]);
  });

  describe('un puente', () => {
    /** Pasa a 5 m por encima de la calle. Dobla de altura, pero no de rumbo. */
    const conPuente: Ciudad = {
      ...conCalle,
      puentes: [
        {
          id: 'puente',
          eje: [
            { en: en(30, -40), altura: 5 },
            { en: en(30, 0), altura: 5.5 },
            { en: en(30, 40), altura: 5 },
          ],
          ancho: 4,
          color: 1,
        },
      ],
    };
    const trazarTodo = (otra: Ciudad) =>
      partirAndenes(otra, repartirSuelo(otra, proyeccion), proyeccion).flatMap((tramo) =>
        tramo.trazar(),
      );

    test('se cruza por encima, lejos de las barandas y de las puntas', () => {
      const porEncima = trazarTodo(conPuente).filter(({ enPuente }) => enPuente);
      expect(porEncima.length).toBeGreaterThan(3);
      for (const { desde, hasta, largo, nivel, margen } of porEncima) {
        // Si se cortara en el quiebre de altura, nadie pasaría de una mitad a la otra.
        expect(largo).toBeGreaterThan(35);
        expect(nivel).toBe(0);
        for (const { x, z } of [desde, hasta]) {
          expect(Math.abs(x - 30)).toBeLessThanOrEqual(1.6 + 1e-6);
          expect(Math.abs(z)).toBeLessThan(39);
        }
        expect(margen?.derecha).toBeLessThan(4);
      }
    });

    test('no le quita gente a la calle que pasa por debajo', () => {
      const lleno = (otra: Ciudad) => {
        const suya = otra.gente;
        if (!suya?.andenes) throw new Error('Faltan los andenes');
        const andenes = { ...suya.andenes, densidad: 9 };
        return poblarAndenes({ ...otra, gente: { ...suya, andenes } }, trazarTodo(otra), 3, []);
      };
      const abajo = lleno(conPuente).filter(({ recorrido }) => !recorrido.enPuente);
      expect(abajo.map(({ id }) => id).sort()).toEqual(
        lleno(conCalle)
          .map(({ id }) => id)
          .sort(),
      );
      expect(lleno(conPuente).length).toBeGreaterThan(abajo.length);
    });
  });

  test('por un sendero se pasea aunque no sea una vía', () => {
    const suya = conCalle.gente;
    if (!suya?.andenes) throw new Error('Faltan los andenes');
    const senderos = [{ trazado: [en(60, 40), en(100, 40)], ancho: 3 }];
    const otra = { ...conCalle, gente: { ...suya, andenes: { ...suya.andenes, senderos } } };
    const rutas = partirAndenes(otra, repartirSuelo(otra, proyeccion), proyeccion)
      .flatMap((tramo) => tramo.trazar())
      .filter(({ desde }) => desde.z > 30);
    expect(rutas).toHaveLength(3);
    for (const { desde, hasta } of rutas) {
      for (const { z } of [desde, hasta]) expect(Math.abs(z - 40)).toBeLessThanOrEqual(1.1 + 1e-6);
    }
  });

  test('los andenes se llenan antes de llegar, y nadie cambia después', () => {
    const suelo = repartirSuelo(conCalle, proyeccion);
    const crear = () =>
      crearAndenes(conCalle, suelo, proyeccion, 3, { lista: 100, alistar: 180 }, []);
    const caminando = crear();
    const llegaron = new Map<Caminante, number>();
    for (const quien of caminando({ x: 0, z: 0 })) llegaron.set(quien, 0);
    expect(llegaron.size).toBeGreaterThan(0);
    for (let x = 0.1; x <= 400; x += 0.1) {
      for (const quien of caminando({ x, z: 0 })) {
        expect(llegaron.has(quien)).toBe(false);
        // A quien camina, la gente nueva siempre le queda más allá de lo que alcanza a ver.
        const { desde, hasta } = quien.recorrido;
        expect(Math.min(desde.x, hasta.x) - x).toBeGreaterThan(100);
        llegaron.set(quien, x);
      }
    }
    const deUna = crearAndenes(
      conCalle,
      suelo,
      proyeccion,
      3,
      { lista: 900, alistar: 900 },
      [],
    )({ x: 0, z: 0 });
    const ordenar = (unos: Iterable<Caminante>) =>
      [...unos].sort((a, b) => a.id.localeCompare(b.id));
    expect(ordenar(llegaron.keys())).toEqual(ordenar(deUna));
    expect(caminando({ x: 200, z: 0 })).toEqual([]);
  });

  test('por un andén van varios grupos en fila, y ninguno alcanza a otro ni al devolverse', () => {
    const { gente: suya } = conCalle;
    if (!suya?.andenes) throw new Error('Faltan los andenes');
    const llena = { ...conCalle, gente: { ...suya, andenes: { ...suya.andenes, densidad: 12 } } };
    const rutas = trazarCalle();
    for (const semilla of [1, 2, 3]) {
      const personas = poblarAndenes(llena, rutas, semilla, []);
      expect(personas.length).toBeGreaterThan(rutas.length * 1.5);
      let cerca = Number.POSITIVE_INFINITY;
      for (let t = 0; t < 300; t += 0.5) {
        const lugares = personas.map((quien) => dondeEsta(quien, t));
        for (const [i, a] of lugares.entries()) {
          for (const b of lugares.slice(i + 1)) {
            cerca = Math.min(cerca, Math.hypot(a.x - b.x, a.z - b.z));
          }
        }
      }
      expect(cerca).toBeGreaterThan(0.8);
      // Cada quien camina un buen rato antes de devolverse.
      for (const { recorrido } of personas) expect(recorrido.largo).toBeGreaterThan(20);
    }
  });

  test('la revisión avisa si una calle no existe o el alcance no sirve', () => {
    const { andenes } = conCalle.gente ?? {};
    if (!andenes) throw new Error('Faltan los andenes');
    const revisar = (cambios: Partial<typeof andenes>) =>
      revisarCiudad({ ...ciudad, gente: { ...gente, andenes: { ...andenes, ...cambios } } });
    expect(revisar({ alcance: 201, senderos: [{ trazado: [en(0, 0)], ancho: 0 }] })).toEqual([
      'gente: ancho de un sendero debe ser mayor que cero.',
      'gente: un sendero necesita al menos dos puntos.',
      'gente: la calle calle no existe.',
    ]);
    expect(revisar({ alcance: 100, densidad: 0, vias: ['otra', 'otra'] })).toEqual([
      'gente: densidad de los andenes debe ser mayor que cero.',
      'gente: los andenes deben llegar más lejos que el alcance.',
      'gente: hay calles repetidas en los andenes.',
      'gente: la calle otra no existe.',
    ]);
    expect(revisarCiudad(conCalle)).toEqual([]);
  });
});

describe('dondeEsta', () => {
  const persona: Caminante = {
    id: 'ana',
    personaje: 'ana',
    recorrido: {
      tipo: 'ruta',
      desde: { x: 0, z: 0 },
      hasta: { x: 12, z: 0 },
      largo: 12,
      nivel: -0.15,
    },
    velocidad: 1.2,
    fase: 0,
  };
  const PASO = 1 / 60;

  test('no depende de lo que se preguntó antes', () => {
    const directo = dondeEsta(persona, 500);
    for (let t = 0; t < 500; t++) dondeEsta(persona, t);
    expect(dondeEsta(persona, 500)).toEqual(directo);
  });

  test('sale mirando al oriente, frena en la punta y vuelve mirando al occidente', () => {
    const ida = dondeEsta(persona, 5);
    expect(ida).toMatchObject({ y: -0.15, ritmo: 1 });
    expect(ida.x).toBeCloseTo(6);
    expect(Math.sin(ida.rumbo)).toBeCloseTo(1);
    const punta = dondeEsta(persona, 10);
    expect(punta.ritmo).toBeCloseTo(0);
    expect(punta.x).toBeGreaterThan(11.4);
    const regreso = dondeEsta(persona, 15);
    expect(regreso.x).toBeCloseTo(6);
    expect(Math.sin(regreso.rumbo)).toBeCloseTo(-1);
  });

  test('durante dos vueltas no salta, no corre y el ritmo es su velocidad real', () => {
    let antes = dondeEsta(persona, 0);
    for (let i = 1; i < 40 / PASO; i++) {
      const ahora = dondeEsta(persona, i * PASO);
      const rapidez = Math.hypot(ahora.x - antes.x, ahora.z - antes.z) / PASO;
      expect(rapidez).toBeLessThan(1.6);
      expect(Math.abs(rapidez - ahora.ritmo * persona.velocidad)).toBeLessThan(0.06);
      const giro = ahora.rumbo - antes.rumbo;
      expect(Math.abs(Math.atan2(Math.sin(giro), Math.cos(giro)))).toBeLessThan(0.15);
      antes = ahora;
    }
  });
});

describe('quien empuja un carrito', () => {
  const quien = {
    id: 'tinto',
    personaje: 'ana',
    modelo: 'carrito',
    desde: en(-20, 0),
    hasta: en(20, 0),
  };
  const conCarrito: Ciudad = {
    ...ciudad,
    modelos: {
      carrito: { piezas: [{ forma: 'caja', centro: [0, 1, 1], medidas: [1, 1, 1], color: 1 }] },
    },
    gente: { ...gente, ambulantes: [quien] },
  };

  test('las rutas de los demás le dejan libre el camino y la vuelta', () => {
    const suelo = repartirSuelo(conCarrito, proyeccion);
    const [persona] = sacarAmbulantes(conCarrito, suelo, proyeccion);
    if (!persona) throw new Error('Falta quien empuja');
    expect(persona.empuja).toBe('carrito');
    const { desde, hasta, largo } = persona.recorrido;
    for (const ruta of trazarRutas(conCarrito, suelo, proyeccion)) {
      for (let t = 0; t <= 1; t += 0.01) {
        const x = ruta.desde.x + (ruta.hasta.x - ruta.desde.x) * t;
        const z = ruta.desde.z + (ruta.hasta.z - ruta.desde.z) * t;
        const alLado = x > desde.x && x < hasta.x ? Math.abs(z) : largo;
        expect(alLado).toBeGreaterThan(0.7);
        for (const punta of [desde, hasta]) {
          expect(Math.hypot(punta.x - x, punta.z - z)).toBeGreaterThan(GIRO_DE_CARRITO);
        }
      }
    }
  });

  test('la revisión avisa si falta su modelo o su personaje', () => {
    const { modelos: _, ...sinModelo } = conCarrito;
    const mala = { ...gente, ambulantes: [{ ...quien, personaje: 'nadie' }] };
    const problemas = revisarCiudad({ ...sinModelo, gente: mala });
    expect(problemas).toContain('tinto: el personaje nadie no existe.');
    expect(problemas).toContain('tinto: el modelo carrito no existe.');
  });

  test('la revisión avisa si no tiene por dónde andar', () => {
    const problemasHasta = (hasta: Coordenada) =>
      revisarCiudad({ ...conCarrito, gente: { ...gente, ambulantes: [{ ...quien, hasta }] } });
    const aviso = 'tinto: su recorrido debe medir al menos 2 metros.';
    expect(problemasHasta(quien.desde)).toContain(aviso);
    expect(problemasHasta(en(-18.5, 0))).toContain(aviso);
    expect(problemasHasta(en(-17, 0))).not.toContain(aviso);
  });
});

test('la revisión avisa si las prendas no cuadran', () => {
  const ana: Personaje = {
    ...personaje,
    falda: true,
    sombrero: 1,
    pantaloneta: 0.5,
    gorra: { parte: 0.2, colores: [] },
    morral: { parte: 2, colores: [1] },
  };
  expect(revisarCiudad({ ...ciudad, gente: { ...gente, personajes: { ana } } })).toEqual([
    'ana: no tiene colores de gorra.',
    'ana: la parte con morral debe estar entre 0 y 1.',
    'ana: lleva gorra o sombrero, no los dos.',
    'ana: lleva falda o pantaloneta, no las dos.',
  ]);
});

test('la revisión avisa si la gente trae datos malos', () => {
  const colores = { ...personaje.colores, piel: [] };
  const mala = {
    personajes: { ana: { altura: 0, peso: -1, colores } },
    densidad: 0,
    alcance: 75,
    semilla: 1,
  };
  expect(revisarCiudad({ ...ciudad, gente: mala })).toEqual([
    'gente: densidad debe ser mayor que cero.',
    'ana: altura debe ser mayor que cero.',
    'ana: el peso no puede ser negativo.',
    'ana: no tiene colores de piel.',
  ]);
  const baile = { id: 'baile', en: en(0, 0), giro: 0, pulso: 0, figuras: [], bailarines: [] };
  expect(revisarCiudad({ ...ciudad, gente: { ...gente, bailes: [baile] } })).toEqual([
    'baile: pulso debe ser mayor que cero.',
    'baile: el baile no tiene figuras.',
    'baile: no hay quien baile.',
  ]);
  const quien = { personaje: 'nadie', lugar: [0, 0] } as const;
  const otro = {
    ...baile,
    pulso: 90,
    figuras: ['ola'],
    bailarines: [quien],
    negocio: 'x',
  } as const;
  expect(revisarCiudad({ ...ciudad, gente: { ...gente, bailes: [otro] } })).toEqual([
    'baile: el personaje nadie no existe.',
    'baile: el negocio x no existe.',
  ]);
  expect(revisarCiudad({ ...ciudad, gente: { ...gente, personajes: {} } })).toEqual([
    'gente: no hay personajes.',
  ]);
});
