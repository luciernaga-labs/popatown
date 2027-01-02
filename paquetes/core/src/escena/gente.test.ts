import { InstancedMesh, Matrix4, PerspectiveCamera, Vector3 } from 'three';
import { expect, test } from 'vitest';
import type { Ciudad, Vestuario } from '../ciudad/contrato.ts';
import { crearPasos } from '../gente/pasos.ts';
import { leerEleccion, vestirPropio } from '../gente/propio.ts';
import { lejosDelBulto } from '../mapa/bulto.ts';
import { crearCiudad, en, proyeccion } from '../pruebas/ciudad.ts';
import { crearRelieve } from '../suelo/relieve.ts';
import { crearGente } from './gente.ts';
import { crearVista } from './vista.ts';

const ciudad = crearCiudad({
  vias: [{ id: 'sendero', trazado: [en(-40, 0), en(40, 0)], ancho: 3, superficie: 'piedra' }],
  gente: {
    personajes: {
      ana: { altura: 1.6, colores: { piel: [1], pelo: [2], arriba: [3], abajo: [4] }, peso: 1 },
    },
    densidad: 5,
    alcance: 100,
    semilla: 3,
  },
});
const crear = (otra: Ciudad, tactil = false) =>
  crearGente(otra, crearRelieve(otra, proyeccion), proyeccion, tactil);
const mirar = (desde: Vector3, hacia: Vector3) => {
  const camara = new PerspectiveCamera(50, 1.5, 1, 4000);
  camara.position.copy(desde);
  camara.lookAt(hacia);
  return camara;
};

test('sabe si la cámara ve a alguien: mirando a otro lado o desde muy lejos, no', () => {
  const gente = crear(ciudad);
  gente.mover(0, false);
  const centro = new Vector3(0, 1, 0);
  expect(gente.seVe(mirar(new Vector3(0, 20, 60), centro))).toBe(true);
  expect(gente.seVe(mirar(new Vector3(0, 20, 60), new Vector3(0, 20, 200)))).toBe(false);
  expect(gente.seVe(mirar(new Vector3(0, 200, 600), centro))).toBe(false);
});

test('gasta como mucho 12 llamadas y no da sombra al sol', () => {
  const { grupo } = crear(ciudad);
  expect(grupo.children.length).toBeGreaterThan(5);
  expect(grupo.children.length).toBeLessThanOrEqual(12);
  expect(grupo.children.some(({ castShadow }) => castShadow)).toBe(false);
});

test('en celular salen menos caminantes, pero todos los de los puestos', () => {
  if (!ciudad.gente) throw new Error('Falta la gente');
  const puestos = [-3, -1, 1].map((x, i) => ({
    id: `puesto-${i}`,
    en: en(x, 12),
    giro: 0,
    personaje: 'ana',
    ...(i === 0 ? {} : { asiento: 0.45 }),
  }));
  const vias = ciudad.vias.flatMap((via) =>
    Array.from({ length: 14 }, (_, i) => ({
      ...via,
      id: `${via.id}-${i}`,
      trazado: [en(-60, i * 8 - 60), en(60, i * 8 - 60)],
    })),
  );
  const llena = { ...ciudad, vias, gente: { ...ciudad.gente, densidad: 60, puestos } };
  const TOPE = 140;
  const cuantas = (tactil: boolean) => {
    const [tronco, ...resto] = crear(llena, tactil).grupo.children;
    expect(resto.length).toBeLessThan(12);
    if (!(tronco instanceof InstancedMesh)) throw new Error('Falta la malla del tronco');
    return tronco.count;
  };
  expect(cuantas(true)).toBe(TOPE + puestos.length);
  expect(cuantas(false)).toBeGreaterThan(TOPE + 20);
});

test('quietos quedan de pie y al seguir caminan', () => {
  const gente = crear(ciudad);
  const [tronco] = gente.grupo.children;
  if (!(tronco instanceof InstancedMesh)) throw new Error('Falta la malla del tronco');
  const leer = () => {
    const matriz = new Matrix4();
    tronco.getMatrixAt(0, matriz);
    return matriz.toArray();
  };
  gente.mover(4, true);
  const antes = leer();
  gente.mover(4, true);
  expect(leer()).toEqual(antes);
  gente.mover(5, false);
  expect(leer()).not.toEqual(antes);
});

test('solo se dibuja a quien se ve, y al volver a mirar queda donde va', () => {
  const [gente, completa] = [crear(ciudad), crear(ciudad)];
  const [tronco] = gente.grupo.children;
  const [entero] = completa.grupo.children;
  if (!(tronco instanceof InstancedMesh && entero instanceof InstancedMesh)) throw new Error();
  const centro = new Vector3(0, 1, 0);
  gente.mover(1, false, { camara: mirar(new Vector3(0, 5, 20), centro) });
  completa.mover(1, false);
  expect(tronco.count).toBeGreaterThan(0);
  gente.mover(2, false, { camara: mirar(new Vector3(0, 5, 20), new Vector3(0, 5, 200)) });
  expect(tronco.count).toBe(0);
  gente.mover(30, false, { camara: mirar(new Vector3(0, 5, 60), centro) });
  completa.mover(30, false);
  expect(tronco.count).toBe(entero.count);
  const leer = (malla: InstancedMesh) =>
    Array.from({ length: malla.count }, (_, i) => {
      const matriz = new Matrix4();
      malla.getMatrixAt(i, matriz);
      return matriz.toArray();
    });
  expect(leer(tronco)).toEqual(leer(entero));
});

test('con menos movimiento salen todos: al girar la cámara nadie los vuelve a calcular', () => {
  const [gente, completa] = [crear(ciudad), crear(ciudad)];
  const [tronco] = gente.grupo.children;
  const [entero] = completa.grupo.children;
  if (!(tronco instanceof InstancedMesh && entero instanceof InstancedMesh)) throw new Error();
  gente.mover(2, true, { camara: mirar(new Vector3(0, 5, 20), new Vector3(0, 5, 200)) });
  completa.mover(2, true);
  expect(tronco.count).toBe(entero.count);
});

test('solo los más cercanos van con detalle, sin pasar del cupo ni salir dos veces', () => {
  if (!ciudad.gente) throw new Error('Falta la gente');
  const puestos = Array.from({ length: 40 }, (_, i) => ({
    id: `puesto-${i}`,
    en: en((i % 8) - 4, 12 + Math.floor(i / 8)),
    giro: 0,
    personaje: 'ana',
  }));
  const llena = { ...ciudad, gente: { ...ciudad.gente, densidad: 0, puestos } };
  const TOPE = { computador: 20, tactil: 12 };
  for (const [aparato, tope] of Object.entries(TOPE)) {
    const gente = crear(llena, aparato === 'tactil');
    const mallas = gente.grupo.children.filter((malla) => malla instanceof InstancedMesh);
    const contar = (metros: number) => {
      const camara = mirar(new Vector3(0, 1.6, 12 - metros), new Vector3(0, 1.6, 40));
      camara.near = 0.1;
      camara.updateProjectionMatrix();
      gente.mover(1, false, { camara });
      // La primera malla de cada nivel es la del tronco.
      const triangulos = mallas.map(({ geometry }) => geometry.index?.count ?? 0);
      const deCerca = triangulos.indexOf(Math.max(...triangulos));
      const [lejos, cerca] = [mallas[0]?.count ?? 0, mallas[deCerca]?.count ?? 0];
      return { lejos, cerca };
    };
    expect(contar(30)).toEqual({ lejos: 40, cerca: 0 });
    expect(contar(6)).toEqual({ lejos: 40 - tope, cerca: tope });
    expect(contar(30)).toEqual({ lejos: 40, cerca: 0 });
  }
});

test('con todos quietos, acercarse a alguien pide volver a dibujar', () => {
  const gente = crear(ciudad);
  const camara = mirar(new Vector3(0, 2, 30), new Vector3(0, 1, 0));
  gente.acercar(camara);
  gente.mover(1, true, { camara });
  expect(gente.acercar(camara)).toBe(false);
  camara.position.z = 5;
  expect(gente.acercar(camara)).toBe(true);
});

test('una ciudad sin gente no dibuja nada', () => {
  const { gente: _, ...vacia } = ciudad;
  const gente = crear(vacia);
  gente.mover(1, false);
  expect(gente.grupo.children).toEqual([]);
  expect(gente.seVe(mirar(new Vector3(0, 20, 60), new Vector3()))).toBe(false);
});

test('un carrito que alguien empuja cuesta una sola llamada más, aunque haya varios', () => {
  const modelos: Ciudad['modelos'] = {
    carrito: { piezas: [{ forma: 'caja', centro: [0, 1, 1], medidas: [1, 1, 1], color: 1 }] },
  };
  const ambulantes = [-30, 10].map((x) => ({
    id: `empuja${x}`,
    personaje: 'ana',
    modelo: 'carrito',
    desde: en(x, 0),
    hasta: en(x + 15, 0),
  }));
  const llamadas = (otra: Ciudad) => crear(otra).grupo.children.length;
  const { gente } = ciudad;
  if (!gente) throw new Error('Falta la gente');
  expect(llamadas({ ...ciudad, modelos, gente: { ...gente, ambulantes } })).toBe(
    llamadas(ciudad) + 1,
  );
});

test('en una calle larga solo se tiene en cuenta a quienes están cerca, y las mallas no crecen', () => {
  const { gente } = ciudad;
  if (!gente) throw new Error('Falta la gente');
  const conCalle = (metros: number): Ciudad => ({
    ...ciudad,
    vias: [...ciudad.vias, { id: 'calle', trazado: [en(150, 0), en(150 + metros, 0)], ancho: 7 }],
    gente: { ...gente, andenes: { vias: ['calle'], densidad: 50, alcance: 90000 } },
  });
  const crearCon = (metros: number) => {
    const suya = crear(conCalle(metros));
    const [tronco] = suya.grupo.children;
    if (!(tronco instanceof InstancedMesh)) throw new Error('Falta la malla del tronco');
    return { suya, tronco };
  };
  const { suya, tronco } = crearCon(3000);
  expect(tronco.instanceMatrix.count).toBe(crearCon(1500).tronco.instanceMatrix.count);

  const lejos = mirar(new Vector3(1600, 2, 0), new Vector3(1700, 1, 0));
  expect(suya.seVe(lejos)).toBe(false);
  expect(suya.acercar(lejos)).toBe(true);
  expect(suya.acercar(lejos)).toBe(false);
  suya.mover(1, false, { camara: lejos });
  expect(tronco.count).toBeGreaterThan(0);
  expect(suya.seVe(lejos)).toBe(true);
});

test('caminando por una calle larga siempre hay gente cerca, y nadie aparece ni se va a la vista', () => {
  if (!ciudad.gente) throw new Error('Falta la gente');
  const larga: Ciudad = {
    ...ciudad,
    vias: [{ id: 'calle', trazado: [en(-300, 0), en(900, 0)], ancho: 7 }],
    gente: {
      ...ciudad.gente,
      alcance: 10,
      andenes: { vias: ['calle'], densidad: 8, alcance: 5000 },
    },
  };
  const gente = crear(larga);
  const [tronco] = gente.grupo.children;
  if (!(tronco instanceof InstancedMesh)) throw new Error('Falta la malla del tronco');
  const matriz = new Matrix4();
  /** Dónde va cada quien que se ve, y de qué tamaño. */
  const leer = () =>
    Array.from({ length: tronco.count }, (_, i) => {
      tronco.getMatrixAt(i, matriz);
      const { x, z } = new Vector3().setFromMatrixPosition(matriz);
      return { x, z, tamano: new Vector3().setFromMatrixColumn(matriz, 1).length() };
    });
  const CUADRO = 1 / 30;
  const VELOCIDAD = 5;
  let antes: ReturnType<typeof leer> | undefined;
  for (let x = 0; x < 300; x += VELOCIDAD * CUADRO) {
    const camara = mirar(new Vector3(x, 1.65, 0), new Vector3(x + 50, 1.65, 0));
    gente.acercar(camara);
    gente.mover(x / VELOCIDAD, false, { camara });
    const ahora = leer();
    expect(ahora.filter((quien) => quien.x - x < 100).length, `a los ${x} m`).toBeGreaterThan(0);
    const sinPareja = (unos: typeof ahora, otros: typeof ahora) =>
      unos.filter(({ x: a, z: b }) => !otros.some((o) => Math.hypot(o.x - a, o.z - b) < 0.6));
    if (antes) {
      // De cerca se entra y se sale por los lados de la pantalla: aquí importa lo que está al frente.
      const cambios = [...sinPareja(ahora, antes), ...sinPareja(antes, ahora)];
      const alFrente = cambios.filter((quien) => quien.x - x > 30);
      for (const { tamano } of alFrente) expect(tamano).toBeLessThan(0.15);
    }
    antes = ahora;
  }
});

test('quien cruza un puente va por su piso, y no por el terreno de abajo', () => {
  if (!ciudad.gente) throw new Error('Falta la gente');
  const gente = crear({
    ...ciudad,
    vias: [],
    gente: { ...ciudad.gente, alcance: 10, andenes: { vias: [], densidad: 9, alcance: 5000 } },
    puentes: [
      {
        id: 'puente',
        eje: [
          { en: en(20, 0), altura: 4 },
          { en: en(70, 0), altura: 9 },
        ],
        ancho: 4,
        color: 1,
      },
    ],
  });
  gente.acercar(mirar(new Vector3(0, 6, 0), new Vector3(70, 6, 0)));
  gente.mover(7, false);
  const [tronco] = gente.grupo.children;
  if (!(tronco instanceof InstancedMesh)) throw new Error('Falta la malla del tronco');
  expect(tronco.count).toBeGreaterThan(0);
  const matriz = new Matrix4();
  for (let i = 0; i < tronco.count; i++) {
    tronco.getMatrixAt(i, matriz);
    const { x, y } = new Vector3().setFromMatrixPosition(matriz);
    const cadera = y - (4 + (x - 20) / 10);
    expect(cadera).toBeGreaterThan(0.6);
    expect(cadera).toBeLessThan(1.2);
  }
});

test('con otra mezcla llega otra gente a los mismos lugares, pero nadie cambia mientras lo miran', () => {
  const colores = { piel: [1], pelo: [2], arriba: [3], abajo: [4] };
  const llena: Ciudad = {
    ...ciudad,
    vias: ciudad.vias.map((via) => ({ ...via, ancho: 40 })),
    gente: {
      densidad: 5,
      alcance: 100,
      semilla: 3,
      personajes: {
        bajo: { altura: 1.5, colores, peso: 1 },
        // Lo que nadie llevaba al comienzo también tiene que caber.
        alto: { altura: 1.9, colores, peso: 0, gorra: { parte: 1, colores: [5] } },
      },
    },
  };
  const solo = (bajo: number, alto: number, horas: number) => ({
    mezcla: { desde: 0, pesos: { bajo, alto } },
    horas,
  });
  const gente = crearGente(
    llena,
    crearRelieve(llena, proyeccion),
    proyeccion,
    false,
    undefined,
    false,
    solo(1, 0, 0),
  );
  const camara = mirar(new Vector3(0, 20, 60), new Vector3(0, 1, 0));
  const vista = crearVista(camara, () => 0);
  vista.enfocar();
  const [tronco] = gente.grupo.children;
  if (!(tronco instanceof InstancedMesh)) throw new Error('Falta la malla del tronco');
  const medir = () => {
    gente.mover(5, false);
    const matriz = new Matrix4();
    return Array.from({ length: tronco.count }, (_, i) => {
      tronco.getMatrixAt(i, matriz);
      return { alto: new Vector3().setFromMatrixPosition(matriz).y, x: matriz.elements[12] ?? 0 };
    });
  };
  const todos = { gente: 1, quietos: 1, andenes: 1 };
  const antes = medir();
  expect(gente.ajustar(todos, 5, 0, vista.ve, solo(0, 1, 3))).toBe(false);
  expect(medir()).toEqual(antes);
  camara.lookAt(0, 20, 200);
  vista.enfocar();
  expect(gente.ajustar(todos, 5, 0, vista.ve, solo(0, 1, 6))).toBe(true);
  const despues = medir();
  expect(despues).toHaveLength(antes.length);
  for (const [i, { alto, x }] of despues.entries()) {
    expect(alto).toBeGreaterThan(antes[i]?.alto ?? Number.NaN);
    expect(Math.abs(x - (antes[i]?.x ?? Number.NaN))).toBeLessThan(0.5);
  }
});

test('de noche queda menos gente y cuesta menos, pero nadie se va mientras lo miran', () => {
  const llena = { ...ciudad, vias: ciudad.vias.map((via) => ({ ...via, ancho: 40 })) };
  const gente = crear(llena);
  const camara = mirar(new Vector3(0, 20, 60), new Vector3(0, 1, 0));
  const vista = crearVista(camara, () => 0);
  vista.enfocar();
  const [tronco] = gente.grupo.children;
  if (!(tronco instanceof InstancedMesh)) throw new Error('Falta la malla del tronco');
  const cuantos = () => {
    gente.mover(5, false);
    return tronco.count;
  };
  const todos = cuantos();
  expect(todos).toBeGreaterThan(10);
  const noche = { gente: 0.1, quietos: 0.1, andenes: 0.1 };
  gente.ajustar(noche, 5, 0, vista.ve);
  // La cámara ve el sendero completo.
  expect(cuantos()).toBe(todos);
  camara.lookAt(0, 20, 200);
  vista.enfocar();
  expect(gente.ajustar(noche, 5, 0, vista.ve)).toBe(true);
  const pocos = cuantos();
  expect(pocos).toBeLessThan(todos * 0.4);
  camara.lookAt(0, 1, 0);
  vista.enfocar();
  expect(gente.ajustar({ gente: 1, quietos: 1, andenes: 1 }, 5, 0, vista.ve)).toBe(false);
  expect(cuantos()).toBe(pocos);
});

test('de un carro que se mete por donde caminan se quitan todos: nadie queda atravesado ni desaparece', () => {
  if (!ciudad.gente) throw new Error('Falta la gente');
  const llena = { ...ciudad, gente: { ...ciudad.gente, densidad: 14 } };
  const gente = crear(llena);
  const camara = mirar(new Vector3(0, 30, 50), new Vector3(0, 0, 0));
  const [tronco] = gente.grupo.children;
  if (!(tronco instanceof InstancedMesh)) throw new Error('Falta la malla del tronco');
  const PASO = 1 / 60;
  const matriz = new Matrix4();
  const puestos = () =>
    Array.from({ length: tronco.count }, (_, i) => {
      tronco.getMatrixAt(i, matriz);
      const { x, z } = new Vector3().setFromMatrixPosition(matriz);
      return { x, z };
    });
  const jugador = { x: 500, z: 500 };
  gente.mover(100, false, { camara, jugador });
  const eran = tronco.count;
  expect(eran).toBeGreaterThan(8);
  let cerca = Number.POSITIVE_INFINITY;
  for (let i = 1; i < 60 * 8; i++) {
    const vehiculo = {
      ...{ x: -38 + i * PASO * 9, z: 0, rumbo: Math.PI / 2, largo: 4, ancho: 1.7 },
      ...{ velocidad: 9, curva: 0, arriba: false },
    };
    gente.mover(100 + i * PASO, false, { camara, jugador: vehiculo, vehiculo, cabe: () => true });
    expect(tronco.count).toBe(eran);
    for (const en of puestos()) cerca = Math.min(cerca, lejosDelBulto(en, vehiculo));
  }
  expect(cerca).toBeGreaterThan(0);
  expect(gente.susto?.numero).toBeGreaterThan(2);
  expect(gente.losQueAndan({ x: 0, z: 0 }, 100, true)).toEqual([]);
});

const color = { clave: 'uno', nombre: 'Uno', valor: 1 };
const vestuario: Vestuario = {
  cuerpo: { altura: 1.68, curvas: 0.3, zapatos: 1, medias: 1 },
  ...{ piel: [color], pelo: [color], arriba: [color], abajo: [color], casco: [color] },
  peinado: [{ ...color, valor: 'corto' }],
  prenda: [{ ...color, valor: { ropa: 'camiseta', mangaLarga: false } }],
  piernas: [{ ...color, valor: 'pantalon' }],
};

test('quien juega sale con la gente de cerca, sin una malla más, y se va al mirar desde sus ojos', () => {
  const gente = crear(ciudad);
  const cuantos = () =>
    gente.grupo.children.reduce(
      (suma, malla) => suma + (malla instanceof InstancedMesh ? malla.count : 0),
      0,
    );
  const mallas = gente.grupo.children.length;
  const camara = mirar(new Vector3(0, 1.6, 203), new Vector3(0, 1.6, 300));
  gente.mover(1, false, { camara });
  expect(cuantos()).toBe(0);
  const { aspecto } = vestirPropio(vestuario, leerEleccion(vestuario, undefined));
  const pasos = crearPasos(aspecto, () => 0, { x: 0, z: 206, rumbo: 0, arriba: false });
  const propio = { postura: pasos.posar(), lugar: pasos.lugar, aspecto };
  gente.mover(1, false, { camara, propio });
  expect(cuantos()).toBeGreaterThan(0);
  expect(gente.grupo.children.length).toBe(mallas);
  gente.mover(1, false, { camara });
  expect(cuantos()).toBe(0);
});
