import {
  ANCHO_DE_CARRITO,
  armar,
  crearProyeccion,
  dondeEsta,
  escogerNivel,
  GIRO_DE_CARRITO,
  poblar,
  ponerEn,
  repartirSuelo,
  solidosDe,
  trazarRutas,
  triangulosPorNivel,
} from '@popatown/core';
import { describe, expect, test } from 'vitest';
import { arboles } from './arboles/parque-caldas.ts';
import { objetosDeBailes } from './bailes.ts';
import { popayan } from './index.ts';
import { objetosDeJardin } from './jardines.ts';
import { arboleda } from './objetos/arboleda.ts';
import { objetosDeLaAvenida } from './objetos/avenida.ts';
import { modelosDeBailes } from './objetos/bailes.ts';
import { objetosDeLaCarrera11 } from './objetos/carrera-11.ts';
import { objetosDelNegret } from './objetos/edificio-negret.ts';
import { objetosDeLaErmita } from './objetos/ermita.ts';
import { objetosDeLaGlorieta } from './objetos/glorieta.ts';
import { objetosDelHotel } from './objetos/hotel-dann.ts';
import { objetosDelHumilladero } from './objetos/humilladero.ts';
import { objetosDeLaLadera } from './objetos/ladera-del-reloj.ts';
import { objetosDeLaLoteria } from './objetos/loteria.ts';
import { objetosDelPalacio } from './objetos/palacio-nacional.ts';
import { modelos, objetos } from './objetos/parque-caldas.ts';
import { objetosDelParqueadero } from './objetos/parqueadero-anarkos.ts';
import { objetosDeLaPlaza } from './objetos/plaza-de-la-biblioteca.ts';
import { modelosDePuestos } from './objetos/puestos.ts';
import { objetosDeSanFrancisco } from './objetos/san-francisco.ts';
import { objetosDeSantoDomingo } from './objetos/santo-domingo.ts';
import { objetosDeLaTerraza } from './objetos/terraza-del-colegio.ts';
import { ambulantes, objetosDePuestos } from './puestos.ts';
import { objetosDeSemaforo } from './semaforos.ts';
import { PISOS, trazado } from './suelo/parque-caldas.ts';

const proyeccion = crearProyeccion(popayan.origen);
const suelo = repartirSuelo(popayan, proyeccion);

type Metros = { readonly x: number; readonly z: number };
/** Los bordes y la caja de cada parte se calculan una vez: se consultan miles de puntos. */
const partes = suelo.map((parte) => {
  const bordes = parte.anillos.flatMap((anillo) =>
    anillo.map((b, i) => [anillo.at(i - 1) ?? b, b] as const),
  );
  const [xs, zs] = [bordes.map(([, { x }]) => x), bordes.map(([, { z }]) => z)];
  const caja = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)] as const;
  return { parte, bordes, caja };
});
/** Cuenta los bordes que cruza una línea hacia el oriente: si son impares, está adentro. */
const pisoEn = ({ x, z }: Metros) =>
  partes.find(({ bordes, caja: [oeste, este, norte, sur] }) => {
    if (x < oeste || x > este || z < norte || z > sur) return false;
    const cruces = bordes.filter(
      ([a, b]) => a.z > z !== b.z > z && x < ((b.x - a.x) * (z - a.z)) / (b.z - a.z) + a.x,
    );
    return cruces.length % 2 === 1;
  })?.parte;

/** Largo y fondo de lo que toca el piso o sobresale, en metros. */
const HUELLAS: Readonly<Record<string, readonly [largo: number, fondo: number]>> = {
  'banca-plaza': [5.6, 1.2],
  'banca-hierro': [1.6, 0.65],
  'farol-bellota': [0.48, 0.48],
  'farol-esfera': [0.48, 0.48],
  'farola-calle': [0.26, 0.26],
  caneca: [0.43, 0.32],
  bicicletero: [3.1, 0.8],
};
const muebles = objetos
  // Las luces de piso van a ras: se camina por encima.
  .filter(({ modelo }) => modelo !== 'monumento' && modelo !== 'luces-de-piso')
  .map(({ id, modelo, en, giro = 0 }) => {
    const pie = proyeccion.aMetros(en);
    const [largo, fondo] = HUELLAS[modelo] ?? [0, 0];
    const angulo = (giro * Math.PI) / 180;
    const frente = { x: Math.sin(angulo), z: -Math.cos(angulo) };
    const huella = Array.from({ length: 21 }, (_, i) => (i / 20 - 0.5) * largo).flatMap((a) =>
      [-0.5, 0, 0.5].map((b) => ({
        x: pie.x + frente.z * a + frente.x * b * fondo,
        z: pie.z - frente.x * a + frente.z * b * fondo,
      })),
    );
    return { id, modelo, huella, pie, frente };
  });

test('están el monumento, 42 bancas, 24 faroles, 16 farolas y lo demás', () => {
  const cuantos = (nombre: string) => objetos.filter(({ modelo }) => modelo === nombre).length;
  expect(cuantos('monumento')).toBe(1);
  expect(cuantos('banca-plaza')).toBe(14);
  expect(cuantos('banca-hierro')).toBe(28);
  expect(cuantos('farol-bellota') + cuantos('farol-esfera')).toBe(24);
  expect(cuantos('farola-calle')).toBe(16);
  expect(cuantos('luces-de-piso')).toBe(72);
  expect(cuantos('caneca')).toBe(2);
  expect(cuantos('bicicletero')).toBe(1);
  expect(objetos).toHaveLength(158);
});

test('el monumento va en el centro de la isla y mira al oriente', () => {
  const monumento = objetos.find(({ modelo }) => modelo === 'monumento');
  const isla = trazado.find(
    ({ nivel, color }) => nivel === PISOS.isla.nivel && color === PISOS.isla.color,
  );
  if (!monumento || !isla) throw new Error('falta el monumento o la isla');
  const puntos = isla.contorno.map(proyeccion.aMetros);
  const pie = proyeccion.aMetros(monumento.en);
  const lejania = puntos.map(({ x, z }) => Math.hypot(x - pie.x, z - pie.z));
  expect(Math.max(...lejania) - Math.min(...lejania)).toBeLessThan(0.05);
  // Nodo 4362120602 de OpenStreetMap.
  const nodo = proyeccion.aMetros([-76.6063075, 2.4419102]);
  expect(Math.hypot(nodo.x - pie.x, nodo.z - pie.z)).toBeLessThan(0.5);
  expect(monumento.giro).toBeCloseTo(109);
});

test('los faroles van en la jardinera y lo demás en el andén', () => {
  for (const { id, modelo, huella } of muebles) {
    for (const punto of huella) {
      const piso = pisoEn(punto);
      if (!modelo.startsWith('farol-')) {
        expect(piso?.nivel, id).toBe(0);
        expect(['calzada', 'bordillo'], id).not.toContain(piso?.superficie);
      } else {
        expect(['tierra', 'pasto'], id).toContain(piso?.superficie);
      }
    }
  }
});

test('cada banca de hierro mira a un camino', () => {
  for (const { id, modelo, pie, frente } of muebles) {
    if (modelo !== 'banca-hierro') continue;
    // Al frente queda por donde pasar, y a la espalda está la jardinera.
    const a = (metros: number) =>
      pisoEn({ x: pie.x + frente.x * metros, z: pie.z + frente.z * metros });
    expect(a(2)?.nivel, id).toBe(0);
    expect(a(-0.7)?.nivel, id).toBeGreaterThan(0);
  }
});

test('las luces de piso van a los dos lados del bordillo, y ninguna bajo una farola', () => {
  const farolas = muebles.filter(({ modelo }) => modelo === 'farola-calle');
  for (const { id, en, giro } of objetos.filter(({ modelo }) => modelo === 'luces-de-piso')) {
    const enCalzada = id.includes('calzada');
    const pie = proyeccion.aMetros(en);
    for (const pieza of modelos['luces-de-piso']?.piezas ?? []) {
      if (pieza.forma !== 'torno') throw new Error('Una luz de piso es un torno.');
      const [x, , z] = pieza.pie;
      const luz = ponerEn(pie, giro, [x, z]);
      const piso = pisoEn(luz);
      expect(piso?.nivel, id).toBe(enCalzada ? -0.15 : 0);
      expect(piso?.superficie, id).toBe('piedra');
      // El bordillo está a menos de medio metro.
      const cruzando = pisoEn(ponerEn(pie, giro, [x, z + (enCalzada ? -0.5 : 0.5)]));
      expect(cruzando?.nivel, id).toBe(enCalzada ? 0 : -0.15);
      for (const farola of farolas) {
        const aire = Math.hypot(farola.pie.x - luz.x, farola.pie.z - luz.z);
        expect(aire, `${id} y ${farola.id}`).toBeGreaterThan(0.2);
      }
    }
  }
});

test('nada queda en un tronco ni encima de otra cosa', () => {
  const troncos = arboles.map(({ en, radioTronco }) => ({
    ...proyeccion.aMetros(en),
    radio: radioTronco * 1.45,
  }));
  for (const [i, { id, huella }] of muebles.entries()) {
    // Una comprobación por mueble: hacer una por cada par de puntos tarda segundos.
    const enTronco = huella.filter(({ x, z }) =>
      troncos.some((tronco) => !(Math.hypot(tronco.x - x, tronco.z - z) > tronco.radio)),
    );
    expect(enTronco, id).toEqual([]);
    for (const otro of muebles.slice(i + 1)) {
      const cerca = huella.some((a) =>
        otro.huella.some((b) => Math.hypot(a.x - b.x, a.z - b.z) < 0.3),
      );
      expect(cerca, `${id} y ${otro.id}`).toBe(false);
    }
  }
});

test('los puestos van a ras del piso', () => {
  const troncos = arboles.map(({ en, radioTronco }) => ({
    ...proyeccion.aMetros(en),
    radio: radioTronco * 1.45,
  }));
  for (const { id, modelo, en, giro } of objetosDePuestos) {
    const { posiciones } = armar(modelosDePuestos[modelo as keyof typeof modelosDePuestos].piezas);
    const pie = proyeccion.aMetros(en);
    // Los triángulos comparten esquinas: cada una se revisa una sola vez.
    const plantas = new Map<string, readonly [x: number, z: number]>();
    for (let i = 0; i < posiciones.length; i += 3) {
      const [x = 0, y = 0, z = 0] = posiciones.slice(i, i + 3);
      // La sombrilla queda por encima de todos.
      // Dos puntos a menos de un centímetro cuentan como uno.
      if (y <= 1.8) plantas.set(`${x.toFixed(2)},${z.toFixed(2)}`, [x, z]);
    }
    expect(plantas.size, id).toBeGreaterThan(0);
    const puntos = [...plantas.values()].map((planta) => ponerEn(pie, giro, planta));
    const pisos = puntos.map(pisoEn);
    expect(new Set(pisos.map((piso) => piso?.nivel)), id).toEqual(new Set([0]));
    const superficies = pisos.map((piso) => piso?.superficie);
    expect(superficies.includes('calzada') || superficies.includes('bordillo'), id).toBe(false);
    const lejosDe = (a: Metros) => Math.min(...puntos.map((b) => Math.hypot(a.x - b.x, a.z - b.z)));
    for (const tronco of troncos) expect(lejosDe(tronco), id).toBeGreaterThan(tronco.radio);
    for (const { id: mueble, huella } of muebles) {
      expect(Math.min(...huella.map(lejosDe)), `${id} y ${mueble}`).toBeGreaterThan(0.3);
    }
  }
});

test('cada carrito que se empuja tiene por dónde ir, cabe en su giro y tiene la manija donde van las manos', () => {
  expect(ambulantes.length).toBeGreaterThan(0);
  for (const { modelo, desde, hasta } of ambulantes) {
    const [a, b] = [proyeccion.aMetros(desde), proyeccion.aMetros(hasta)];
    expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(5);
    const { posiciones } = armar(modelosDePuestos[modelo as keyof typeof modelosDePuestos].piezas);
    const puntos = Array.from({ length: posiciones.length / 3 }, (_, i) => {
      const [x = 0, y = 0, z = 0] = posiciones.slice(i * 3, i * 3 + 3);
      return { x, y, z };
    });
    expect(Math.max(...puntos.map(({ x, z }) => Math.hypot(x, z)))).toBeLessThan(GIRO_DE_CARRITO);
    expect(Math.max(...puntos.map(({ x }) => Math.abs(x))) * 2).toBeLessThan(ANCHO_DE_CARRITO);
    // Nada queda más cerca del cuerpo que la manija.
    expect(Math.min(...puntos.map(({ z }) => z))).toBeCloseTo(0.42, 1);
    for (const lado of [-0.2, 0.2]) {
      const cerca = puntos.map(({ x, y, z }) => Math.hypot(x - lado, y - 1, z - 0.42));
      expect(Math.min(...cerca)).toBeLessThan(0.06);
    }
  }
});

test('nadie atraviesa el monumento, el mobiliario ni los puestos', () => {
  const solidos = solidosDe(popayan, proyeccion);
  const conCuerpo = [
    ...objetos,
    // De las matas, la única que estorba.
    ...objetosDeJardin.filter(({ modelo }) => modelo === 'palma-joven'),
    ...objetosDePuestos,
    ...objetosDeBailes,
    ...objetosDelPalacio,
    ...objetosDeSanFrancisco,
    ...objetosDelHotel,
    ...objetosDelNegret,
    ...objetosDelParqueadero,
    ...objetosDeSemaforo,
    ...objetosDeLaLadera,
    ...objetosDeLaErmita,
    ...objetosDelHumilladero,
    ...objetosDeLaTerraza,
    ...arboleda,
    ...objetosDeSantoDomingo,
    ...objetosDeLaPlaza,
    ...objetosDeLaAvenida(popayan.vias),
    ...objetosDeLaLoteria,
    ...objetosDeLaGlorieta(popayan.vias),
    ...objetosDeLaCarrera11(popayan.vias),
  ].filter(
    // La brasa va dentro del asador, los bombillos en su farol y la luz del Negret detrás de sus vidrios, que ya ocupan su sitio; los pilares son del suelo y
    // los otros faroles van sobre un muro. En el claustro chocan los pilares; las puertas van contra el muro. La enredadera cuelga y las piedras del río nadie las pisa. A las lomas no se llega.
    ({ modelo }) =>
      ![
        'luces-de-piso',
        'brasa-chuzos',
        'bombillos-san-francisco',
        'luz-de-piso-san-francisco',
        'vidrio-del-hotel',
        'luz-del-negret',
        'esquina-del-claustro',
        'puertas-del-claustro',
        'pilar-del-palacio',
        'reja-del-palacio',
        'mata',
        'farol-de-poste',
        'farol-del-humilladero',
        'vidrio-del-humilladero',
        'globo-de-la-loteria',
        'lampara-de-la-loteria',
        'bordillo-de-la-loteria',
        'bordillo-de-la-glorieta',
        'cinta',
        'enredadera',
        'loma-pelada',
        'loma-con-arboles',
        'piedra-de-rio',
        'libros',
        'artesanias',
      ].includes(modelo),
  );
  expect(new Set(solidos.map(({ de }) => de)).size).toBe(conCuerpo.length);
  const rutas = trazarRutas(popayan, suelo, proyeccion);
  const personas = poblar(popayan, rutas, popayan.gente?.semilla ?? 0);
  for (const persona of personas) {
    for (let t = 0; t < 600; t += 0.5) {
      const { x, z } = dondeEsta(persona, t);
      for (const { de, centro, radio } of solidos) {
        const [dx, dz, limite] = [centro.x - x, centro.z - z, radio + 0.3];
        if (dx * dx + dz * dz < limite * limite) throw new Error(`${persona.id} atraviesa ${de}`);
      }
    }
  }
});

describe('triángulos', () => {
  const porModelo = new Map(
    Object.entries({ ...modelos, ...modelosDePuestos, ...modelosDeBailes }).map(
      ([clave, modelo]) => [clave, triangulosPorNivel(modelo)],
    ),
  );

  test('el monumento cumple los topes de su ficha', () => {
    const [cerca = 0, medio = 0, lejos = 0] = porModelo.get('monumento') ?? [];
    expect(cerca).toBeLessThanOrEqual(7000);
    expect(medio).toBeLessThanOrEqual(1500);
    expect(lejos).toBeLessThanOrEqual(350);
  });

  test.each([
    ['computador', false, 25_000],
    ['celular', true, 13_000],
  ])(
    'el mobiliario y los puestos caben en %s desde cualquier punto del parque',
    (_, tactil, tope) => {
      const todos = [
        ...muebles,
        ...objetosDePuestos.map(({ modelo, en }) => ({ modelo, pie: proyeccion.aMetros(en) })),
      ];
      let peor = 0;
      for (let x = -60; x <= 60; x += 3) {
        for (let z = -60; z <= 60; z += 3) {
          const suma = todos.reduce((total, { modelo: clave, pie }) => {
            const modelo = popayan.modelos?.[clave];
            if (!modelo) return total;
            const nivel = escogerNivel(modelo, Math.hypot(pie.x - x, pie.z - z), tactil);
            return total + (porModelo.get(clave)?.[nivel] ?? 0);
          }, 0);
          peor = Math.max(peor, suma);
        }
      }
      expect(peor).toBeLessThanOrEqual(tope);
    },
  );
});

test('de noche los puestos de la plaza de la biblioteca quedan sin mercancía', () => {
  const sonDeVenta = (modelo: string) => ['libros', 'artesanias', 'puesto-rojo'].includes(modelo);
  const deVenta = objetosDeLaPlaza.filter(({ modelo }) => sonDeVenta(modelo));
  expect(deVenta).toHaveLength(12);
  for (const { id, negocio = '' } of deVenta) {
    const { abre, cierra } = popayan.negocios?.[negocio] ?? { abre: 0, cierra: 24 };
    expect(
      [10, 22].map((hora) => hora >= abre && hora < cierra),
      id,
    ).toEqual([true, false]);
  }
});
