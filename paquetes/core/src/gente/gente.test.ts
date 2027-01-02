import { describe, expect, test } from 'vitest';
import type { Ciudad, Coordenada, Gente, Personaje } from '../ciudad/contrato.ts';
import { revisarCiudad } from '../ciudad/revisar.ts';
import { crearCiudad, cuadrado, en, proyeccion } from '../pruebas/ciudad.ts';
import { repartirSuelo } from '../suelo/repartir.ts';
import { GIRO_DE_CARRITO, sacarAmbulantes } from './ambulantes.ts';
import { crearAndenes } from './andenes.ts';
import { dondeEsta } from './caminata.ts';
import { crearCercanos } from './cercanos.ts';
import { rutaDe, terminar } from './linea.ts';
import { type Caminante, poblar, poblarAndenes } from './persona.ts';
import { buscarOrillas, lejosDe, type Ruta, trazarRutas } from './rutas.ts';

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
const ciudad = crearCiudad({
  edificios: [{ id: 'casa', contorno: cuadrado(-10, 60, 10, 80) }],
  vias: [{ id: 'sendero', trazado: [en(-40, 0), en(40, 0)], ancho: 3, superficie: 'piedra' }],
  gente,
});
const trazar = (cambios: Partial<Ciudad> = {}) => {
  const otra = { ...ciudad, ...cambios };
  return trazarRutas(otra, repartirSuelo(otra, proyeccion), proyeccion);
};
const puntosDe = ({ linea }: Ruta) => linea?.puntos ?? [];
/** Si alguna ruta pasa por ese x. */
const tapa = (rutas: readonly Ruta[], x: number) =>
  rutas.some((ruta) => puntosDe(ruta).some((punto) => Math.abs(punto.x - x) < 0.3));
const trazarOrillas = (otra: Ciudad) =>
  terminar(buscarOrillas(otra, repartirSuelo(otra, proyeccion), proyeccion)).flatMap((orilla) =>
    terminar(orilla.trazar()),
  );

describe('rutas', () => {
  test('por un sendero se da la vuelta, sin salirse', () => {
    const rutas = trazar();
    expect(rutas).toHaveLength(1);
    for (const ruta of rutas) {
      expect(ruta.linea?.cerrada).toBe(true);
      expect(ruta.nivel).toBe(0);
      expect(ruta.largo).toBeGreaterThan(140);
      for (const { z } of puntosDe(ruta)) expect(Math.abs(z)).toBeLessThan(1.5 - 0.2);
    }
  });

  test('rodean lo que estorba y siguen', () => {
    const poste = { piezas: [], solidos: [{ en: [0, 0] as const, radio: 0.3 }] };
    const rutas = trazar({
      modelos: { poste },
      objetos: [{ id: 'poste', modelo: 'poste', en: en(-20, 1) }],
    });
    expect(tapa(rutas, -20)).toBe(true);
    for (const ruta of rutas) expect(lejosDe(ruta, { x: -20, z: 1 })).toBeGreaterThan(0.6);
  });

  test('se cortan antes de un muro', () => {
    const casa = { id: 'casa', contorno: cuadrado(0, -5, 10, 5) };
    const rutas = trazar({ edificios: [casa] });
    expect(rutas.length).toBeGreaterThan(0);
    for (const x of [0.2, 5, 9.8]) expect(tapa(rutas, x)).toBe(false);
  });

  test('no pisan la calzada ni el paso de los carros', () => {
    const calle = { id: 'calle', trazado: [en(5, -40), en(5, 40)], ancho: 6 };
    const rutas = trazar({ vias: [...ciudad.vias, calle] });
    expect(rutas.length).toBeGreaterThan(0);
    for (const x of [2.3, 5, 7.7]) expect(tapa(rutas, x)).toBe(false);
    // Aunque una plaza tape la calzada, por ahí siguen pasando carros.
    const plaza = {
      id: 'plaza',
      superficie: 'piedra',
      contorno: cuadrado(-60, -60, 60, 50),
    } as const;
    const enPlaza = trazar({ vias: [...ciudad.vias, calle], suelos: [plaza] });
    expect(enPlaza.length).toBeGreaterThan(0);
    for (const x of [3.6, 5, 6.4]) expect(tapa(enPlaza, x)).toBe(false);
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
    for (const ruta of rutas) {
      for (const { x } of puntosDe(ruta)) expect(x > 0).toBe(ruta.nivel === 0.3);
    }
  });

  test('no pasan del alcance, y sin gente no hay', () => {
    const rutas = trazar({ gente: { ...gente, alcance: 20 } });
    expect(rutas.length).toBeGreaterThan(0);
    for (const ruta of rutas) {
      for (const { x, z } of puntosDe(ruta))
        expect(Math.hypot(x, z)).toBeLessThanOrEqual(20 * Math.SQRT2);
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
    expect(contar(1) / (largo / 100)).toBeLessThan(2.4);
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
    // En un sendero angosto las puntas son tan cerradas que cada quien va solo.
    const anchas = trazar({ vias: ciudad.vias.map((via) => ({ ...via, ancho: 8 })) });
    const grupos = Array.from({ length: 20 }, (_, i) => poblar(ciudad, anchas, i)).flatMap(
      (todas) => todas.filter(({ id, grupo }) => grupo === id).map((una) => ({ una, todas })),
    );
    expect(grupos.length).toBeGreaterThan(5);
    for (const { una, todas } of grupos) {
      const otras = todas.filter(({ id, grupo }) => grupo === una.id && id !== una.id);
      expect(otras.length).toBeGreaterThan(0);
      for (const otra of otras) {
        const lejos = Array.from({ length: 60 }, (_, t) => {
          const [a, b] = [dondeEsta(una, t), dondeEsta(otra, t)];
          return Math.hypot(a.x - b.x, a.z - b.z);
        });
        expect(Math.max(...lejos)).toBeLessThan(4);
        expect(Math.min(...lejos)).toBeGreaterThan(0.7);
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
    return trazarOrillas(otra);
  };

  test('van por los dos lados, entre el bordillo y el muro', () => {
    const rutas = trazarCalle();
    const lados = new Set<number>();
    for (const ruta of rutas) {
      for (const [i, { x, z }] of puntosDe(ruta).entries()) {
        // En las puntas de la calle no hay bordillo.
        if (x < 2 || x > 398) continue;
        lados.add(Math.sign(z));
        const lado = Math.abs(z);
        // Al esquivar tampoco pisa la calzada ni se mete al muro.
        const { izquierda = 9, derecha = 9 } = ruta.linea?.margenes[i] ?? {};
        expect(lado - Math.max(izquierda, derecha)).toBeGreaterThan(3.5 - 0.6);
        expect(lado).toBeGreaterThan(3.5 + 0.2);
        expect(lado).toBeLessThan(5 - 0.2);
      }
    }
    expect(lados).toEqual(new Set([-1, 1]));
  });

  test.each([
    [0.05, true],
    [0.5, false],
  ])('junto a un farol de %d m de radio, pasan: %s', (radio, pasan) => {
    const rutas = trazarCalle({
      modelos: { farol: { piezas: [], solidos: [{ en: [0, 0], radio }] } },
      objetos: [{ id: 'farol', modelo: 'farol', en: en(20, 3.8) }],
    });
    const junto = rutas.flatMap(puntosDe).filter(({ x, z }) => z > 0 && Math.abs(x - 20) < 0.3);
    expect(junto.length > 0).toBe(pasan);
  });

  test('en una calle peatonal nadie mezcla la piedra con el andén', () => {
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
    expect(rutas.length).toBeGreaterThan(0);
    for (const ruta of rutas) {
      for (const { x, z } of puntosDe(ruta)) {
        const enPiedra = x > 0 && x < 400 && Math.abs(z) < 3.5;
        expect(enPiedra).toBe(ruta.nivel === -0.15);
      }
    }
  });

  test('con menos densidad se va gente, y quienes quedan son los mismos', () => {
    const rutas = trazarCalle();
    const con = (densidad: number) => {
      const { gente: suya } = conCalle;
      if (!suya?.andenes) throw new Error('Faltan los andenes');
      const andenes = { ...suya.andenes, densidad };
      return poblarAndenes({ ...conCalle, gente: { ...suya, andenes } }, rutas, 3);
    };
    const [pocos, muchos] = [con(1), con(4)];
    expect(pocos.length).toBeGreaterThan(0);
    expect(pocos.length).toBeLessThan(muchos.length);
    const quienes = muchos.map(({ id, personaje }) => `${id} ${personaje}`);
    for (const { id, personaje } of pocos) expect(quienes).toContain(`${id} ${personaje}`);
  });

  test('van solos o en pareja, y cada vez son menos', () => {
    const cuadra = (x: number): Ruta => {
      const puntos = Array.from({ length: 121 }, (_, i) => ({ x: x + i / 2, z: 4.2 }));
      const margenes = puntos.map(() => ({ izquierda: 0.4, derecha: 0.4 }));
      return rutaDe({ cerrada: false, puntos, margenes }, 0);
    };
    const rutas = [cuadra(0), cuadra(300)];
    const todas = Array.from({ length: 60 }, (_, i) => poblarAndenes(conCalle, rutas, i));
    const [cerca, lejos] = [0, 300].map((x) =>
      todas.flat().filter(({ recorrido: { desde } }) => desde.x >= x && desde.x < x + 100),
    );
    expect(lejos?.length).toBeGreaterThan(0);
    expect(cerca?.length).toBeGreaterThan((lejos?.length ?? 0) * 1.5);
    for (const personas of todas) {
      for (const { id } of personas) {
        const juntos = personas.filter(({ grupo }) => grupo === id);
        expect(juntos.length).toBeLessThanOrEqual(2);
      }
    }
    expect(poblarAndenes(ciudad, rutas, 1)).toEqual([]);
  });

  test('de los cercanos salen los más próximos, sin pasar del cupo', () => {
    const personas = poblarAndenes(conCalle, trazarCalle(), 3);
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
    test('se cruza por encima, lejos de las barandas y de las puntas', () => {
      const porEncima = trazarOrillas(conPuente).filter(({ enPuente }) => enPuente);
      expect(porEncima.length).toBeGreaterThan(0);
      for (const ruta of porEncima) {
        // Si se cortara en el quiebre de altura, nadie pasaría de una mitad a la otra.
        expect(ruta.largo).toBeGreaterThan(35);
        expect(ruta.nivel).toBe(0);
        for (const { x, z } of puntosDe(ruta)) {
          expect(Math.abs(x - 30)).toBeLessThanOrEqual(1.6 + 1e-6);
          expect(Math.abs(z)).toBeLessThan(40);
        }
      }
    });

    test('no le quita gente a la calle que pasa por debajo', () => {
      const lleno = (otra: Ciudad) => {
        const suya = otra.gente;
        if (!suya?.andenes) throw new Error('Faltan los andenes');
        const andenes = { ...suya.andenes, densidad: 9 };
        return poblarAndenes({ ...otra, gente: { ...suya, andenes } }, trazarOrillas(otra), 3);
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
    const rutas = trazarOrillas(otra).filter(({ desde }) => desde.z > 30);
    expect(rutas.length).toBeGreaterThan(0);
    for (const { z } of rutas.flatMap(puntosDe)) expect(Math.abs(z - 40)).toBeLessThan(1.3);
  });

  test('los andenes se llenan antes de llegar, y nadie cambia después', () => {
    const suelo = repartirSuelo(conCalle, proyeccion);
    const crear = () =>
      crearAndenes(conCalle, suelo, proyeccion, 3, { lista: 100, alistar: 180 }, []);
    const caminando = crear();
    const llegaron = new Map<Caminante, number>();
    const aqui = { x: 0, z: 0 };
    // Como al entrar: primero lo más cercano y después lo demás.
    for (const loPrimero of [true, false]) {
      for (const llegan of caminando.completar(aqui, loPrimero))
        for (const quien of llegan ?? []) llegaron.set(quien, 0);
    }
    expect(llegaron.size).toBeGreaterThan(0);
    for (let x = 0.1; x <= 400; x += 0.1) {
      for (const quien of caminando.llenar({ x, z: 0 })) {
        expect(llegaron.has(quien)).toBe(false);
        // A quien camina, la gente nueva siempre le queda más allá de lo que alcanza a ver.
        const { desde, hasta } = quien.recorrido;
        expect(Math.min(desde.x, hasta.x) - x).toBeGreaterThan(100);
        llegaron.set(quien, x);
      }
    }
    // Quien llega por otro lado encuentra a la misma gente, aunque nadie la haya completado antes.
    const porOtroLado = { lista: 900, alistar: 900 };
    const deUna = crearAndenes(conCalle, suelo, proyeccion, 3, porOtroLado, []).llenar({
      x: 300,
      z: 0,
    });
    const ordenar = (unos: Iterable<Caminante>) =>
      [...unos].sort((a, b) => a.id.localeCompare(b.id));
    expect(ordenar(llegaron.keys())).toEqual(ordenar(deUna));
    expect(caminando.llenar({ x: 200, z: 0 })).toEqual([]);
  });

  test('por un andén van varios grupos en fila, y ninguno alcanza a otro ni al devolverse', () => {
    const { gente: suya } = conCalle;
    if (!suya?.andenes) throw new Error('Faltan los andenes');
    const llena = { ...conCalle, gente: { ...suya, andenes: { ...suya.andenes, densidad: 12 } } };
    const rutas = trazarCalle();
    for (const semilla of [1, 2, 3]) {
      const personas = poblarAndenes(llena, rutas, semilla);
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
      expect(cerca).toBeGreaterThan(0.8 - 1e-6);
      // Cada quien camina un buen rato antes de devolverse.
      for (const { recorrido } of personas) expect(recorrido.largo).toBeGreaterThanOrEqual(40);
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
  const PASO = 1 / 60;
  const recta = rutaDe(
    {
      cerrada: false,
      puntos: Array.from({ length: 41 }, (_, i) => ({ x: i / 2, z: 0 })),
      margenes: Array.from({ length: 41 }, () => ({ izquierda: 0.6, derecha: 0.6 })),
    },
    -0.15,
  );
  /** Una manzana redonda de 20 m de radio. */
  const vuelta = rutaDe(
    {
      cerrada: true,
      puntos: Array.from({ length: 251 }, (_, i) => {
        const angulo = (i / 251) * Math.PI * 2;
        return { x: Math.sin(angulo) * 20, z: -Math.cos(angulo) * 20 };
      }),
      margenes: Array.from({ length: 251 }, () => ({ izquierda: 0.6, derecha: 0.6 })),
    },
    0,
  );
  const por = (recorrido: Ruta): Caminante => ({
    id: 'ana',
    personaje: 'ana',
    recorrido,
    velocidad: 1.2,
    fase: 0,
  });
  /** El giro más brusco y lo más rápido que va, en cuatro minutos. */
  const seguir = (persona: Caminante) => {
    const lugares = Array.from({ length: 240 / PASO }, (_, i) => dondeEsta(persona, i * PASO));
    const cambios = lugares.slice(1).map((ahora, i) => {
      const antes = lugares[i] ?? ahora;
      const giro = ahora.rumbo - antes.rumbo;
      return {
        rapidez: Math.hypot(ahora.x - antes.x, ahora.z - antes.z) / PASO,
        giro: Math.abs(Math.atan2(Math.sin(giro), Math.cos(giro))) / PASO,
      };
    });
    return { lugares, cambios };
  };

  test('no depende de lo que se preguntó antes', () => {
    const directo = dondeEsta(por(recta), 500);
    for (let t = 0; t < 500; t++) dondeEsta(por(recta), t);
    expect(dondeEsta(por(recta), 500)).toEqual(directo);
  });

  test('quien le da la vuelta a una manzana nunca se devuelve ni para', () => {
    const { lugares, cambios } = seguir(por(vuelta));
    for (const { x, z, rumbo } of lugares) {
      // De frente al camino: hacia donde crece el ángulo.
      expect(Math.sin(rumbo) * -z + -Math.cos(rumbo) * x).toBeGreaterThan(19);
    }
    for (const { rapidez, giro } of cambios) {
      expect(rapidez).toBeGreaterThan(0.9);
      expect(rapidez).toBeLessThan(1.5);
      expect(giro).toBeLessThan(0.2);
    }
  });

  test('donde no hay por dónde seguir para, espera y se da la vuelta caminando, sin saltos', () => {
    const { lugares, cambios } = seguir(por(recta));
    expect(lugares.filter(({ ritmo }) => ritmo === 0).length * PASO).toBeGreaterThan(3);
    expect(Math.max(...lugares.map(({ x }) => x))).toBeGreaterThan(19.5);
    expect(Math.min(...lugares.map(({ x }) => x))).toBeLessThan(0.5);
    for (const { rapidez, giro } of cambios) {
      expect(rapidez).toBeLessThan(1.6);
      expect(giro).toBeLessThan(4.5);
      // Girar sobre los talones es lo que se veía raro.
      if (giro > 1) expect(rapidez).toBeGreaterThan(0.02);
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
      for (const { x, z } of puntosDe(ruta)) {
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
