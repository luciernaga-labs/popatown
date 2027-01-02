import { BatchedMesh, Matrix4, PerspectiveCamera, Vector3, Vector4 } from 'three';
import { expect, test } from 'vitest';
import type { Ciudad, Pierna, Pieza, Vehiculo } from '../ciudad/contrato.ts';
import { crearProyeccion } from '../mapa/proyeccion.ts';
import { NIVEL_CALZADA } from '../suelo/repartir.ts';
import type { Circulacion } from '../transito/avanzar.ts';
import { crearRed } from '../transito/red.ts';
import { crearTransito } from './transito.ts';

const proyeccion = crearProyeccion([10, 45]);
const caja: Pieza = { forma: 'caja', centro: [0, 0.5, 0], medidas: [1, 1, 1], color: 0xffffff };
const version = { fijas: [caja], pintadas: [caja], luces: [caja] };
const ciudad = {
  vias: [
    {
      id: 'recta',
      ancho: 6,
      trazado: [proyeccion.aCoordenada({ x: 0, z: 0 }), proyeccion.aCoordenada({ x: 1000, z: 0 })],
      transito: { sentido: 'ida', velocidad: 8 },
    },
  ],
  vehiculos: {
    carro: {
      largo: 4,
      ancho: 1.7,
      velocidad: 8,
      aceleracion: 3,
      frenado: 7,
      peso: 1,
      modelo: { cerca: version, lejos: version, pinturas: [0xff0000] },
    },
  },
  origen: [10, 45],
} as unknown as Ciudad;
const calles = { red: crearRed(ciudad, proyeccion), vehiculos: ciudad.vehiculos ?? {} };
const circulacion: Circulacion = {
  semilla: 1,
  densidad: 0,
  foco: { x: 500, z: 0 },
  carros: [
    { id: 0, vehiculo: 'carro', viaje: 0, ruta: [0], avance: 500, marcha: 0, quieto: 0, espera: 0 },
  ],
  cruces: {},
  reloj: 0,
};
/** Sube un metro por cada diez hacia el oriente. */
const alturaEn = ({ x }: { x: number }) => x / 10;
const enLoma = { terrenoEn: alturaEn, alturaEn };

test('son tres llamadas, y el carro sube inclinado con la loma', () => {
  const transito = crearTransito(ciudad, calles, enLoma);
  expect(transito.grupo.children).toHaveLength(3);
  transito.mover(circulacion, circulacion, 1, { x: 500, z: 0 });
  const [malla] = transito.grupo.children;
  if (!(malla instanceof BatchedMesh)) throw new Error('Falta la malla');
  const matriz = malla.getMatrixAt(0, new Matrix4());
  const sitio = new Vector3().setFromMatrixPosition(matriz);
  expect(sitio.x).toBeCloseTo(500, 1);
  expect(sitio.y).toBeCloseTo(50 + NIVEL_CALZADA, 1);
  const [lado, arriba, frente] = [new Vector3(), new Vector3(), new Vector3()];
  matriz.extractBasis(lado, arriba, frente);
  expect(frente.y / frente.x).toBeCloseTo(0.1, 2);
  expect(arriba.y).toBeGreaterThan(0.99);
  // Con el frente en +z y arriba en +y, +x queda a la izquierda: al norte de quien va al oriente.
  expect(lado.z).toBeCloseTo(-1, 2);
  expect(matriz.determinant()).toBeCloseTo(1);
});

test('sabe si la cámara ve alguno, y no guarda carros que ya se fueron', () => {
  const transito = crearTransito(ciudad, calles, enLoma);
  const camara = new PerspectiveCamera(50, 1.5, 0.1, 4000);
  camara.position.set(480, 52, 0);
  camara.lookAt(new Vector3(500, 50, 0));
  expect(transito.seVe(camara)).toBe(false);
  transito.mover(circulacion, circulacion, 1, { x: 500, z: 0 });
  expect(transito.seVe(camara)).toBe(true);
  transito.mover(circulacion, circulacion, 1, { x: 0, z: 0 });
  expect(transito.seVe(camara)).toBe(false);
});

test('prende la luz del semáforo que toca, y el rojo con el ámbar si está por cambiar', () => {
  const en = proyeccion.aCoordenada({ x: 500, z: 5 });
  const luces = { rojo: [0, 3, 0.2], ambar: [0, 2.7, 0.2], verde: [0, 2.4, 0.2] } as const;
  const semaforo = {
    id: 's',
    en,
    ciclo: 20,
    verde: { desde: 0, dura: 10 },
    ambar: 3,
    rojoConAmbar: 2,
  };
  const conSemaforo = { ...ciudad, semaforos: [{ ...semaforo, poste: { en, giro: 270, luces } }] };
  const transito = crearTransito(conSemaforo, calles, enLoma);
  expect(transito.grupo.children).toHaveLength(3);
  const [malla] = transito.grupo.children;
  if (!(malla instanceof BatchedMesh)) throw new Error('Falta la malla');
  const copias = [3, 2, 1].map((desdeElFinal) => malla.instanceCount - desdeElFinal);
  /** La que brilla de noche lleva la transparencia en cero. */
  const prendidas = (reloj: number) => {
    const ahora = { ...circulacion, reloj };
    transito.mover(ahora, ahora, 1, { x: 500, z: 0 });
    return copias.map((copia) => malla.getColorAt(copia, new Vector4()).w === 0);
  };
  expect(prendidas(5)).toEqual([false, false, true]);
  expect(prendidas(11)).toEqual([false, true, false]);
  expect(prendidas(15)).toEqual([true, false, false]);
  expect(prendidas(19)).toEqual([true, true, false]);
  expect(prendidas(21)).toEqual([false, false, true]);
  const [rojo = 0] = copias;
  const sitio = new Vector3().setFromMatrixPosition(malla.getMatrixAt(rojo, new Matrix4()));
  // Mira al occidente: la luz sale del poste hacia allá.
  expect(sitio.x).toBeCloseTo(499.8, 1);
  expect(sitio.y).toBeCloseTo(53, 1);
});

test('la luz sobre el piso solo se dibuja con el alumbrado prendido', () => {
  const transito = crearTransito(ciudad, calles, enLoma);
  const [, , charcos] = transito.grupo.children;
  transito.alumbrar(0);
  expect(charcos?.visible).toBe(false);
  transito.alumbrar(0.4);
  expect(charcos?.visible).toBe(true);
});

test('los vidrios no suman copias, y sin ellos también se arma', () => {
  const copias = (vidrios?: readonly Pieza[]) => {
    const partes = { ...version, ...(vidrios ? { vidrios } : {}) };
    const { carro } = ciudad.vehiculos ?? {};
    if (!carro) throw new Error('Falta el carro');
    const modelo = { ...carro.modelo, cerca: partes, lejos: partes };
    const [malla] = crearTransito(
      { ...ciudad, vehiculos: { carro: { ...carro, modelo } } },
      calles,
      enLoma,
    ).grupo.children;
    if (!(malla instanceof BatchedMesh)) throw new Error('Falta la malla');
    const brillan = malla.geometry.getAttribute('brillo').array.filter((uno) => uno > 0);
    return { copias: malla.instanceCount, brillan: brillan.length };
  };
  const sin = copias();
  const con = copias([caja]);
  expect(con.copias).toBe(sin.copias);
  expect(con.brillan).toBeGreaterThan(sin.brillan);
});

test('quien juega se ve encima de su moto sin sumar llamadas, y desde los ojos no', () => {
  const { carro } = ciudad.vehiculos ?? {};
  if (!carro) throw new Error('Falta el carro');
  const piezas = [caja];
  const cadera = [0.1, 0.9, -0.2] as const;
  const andando: Pierna = { cadera, rodilla: [0.2, 0.8, 0.2], tobillo: [0.2, 0.4, 0] };
  const parado: Pierna = { cadera, rodilla: [0.25, 0.5, 0], tobillo: [0.3, 0.1, -0.1] };
  const va = ['cuerpo', 'quieta', 'muslo', 'canilla', 'pie'] as const;
  const partes = va.map((cual) => ({ va: cual, tinte: 'abajo' as const, piezas }));
  const rueda = { centro: [0, 0.3, 0.6], piezas } as const;
  const rodaje = { radio: 0.3, brazos: 5, ruedas: [rueda] };
  const moto: Vehiculo = {
    ...carro,
    clase: 'moto',
    modelo: {
      ...carro.modelo,
      cerca: { ...version, rodaje, pata: piezas },
      conductor: { partes, manos: 1, apoyo: { andando, parado } },
    },
  };
  const transito = crearTransito({ ...ciudad, vehiculos: { moto } }, calles, enLoma);
  expect(transito.grupo.children).toHaveLength(3);
  const [malla] = transito.grupo.children;
  if (!(malla instanceof BatchedMesh)) throw new Error('Falta la malla');
  const visibles = () =>
    Array.from({ length: malla.instanceCount }, (_, i) => i).filter((i) => malla.getVisibleAt(i));
  const apoyos = { delante: 0, detras: 0, izquierda: 0, derecha: 0 };
  const suya = { ...{ id: 1, vehiculo: 'moto', tono: 0, x: 500, z: 0, rumbo: 0 }, apoyos };
  const propio = { ...suya, velocidad: 0, timon: 0 };
  transito.parquear([], propio, { ...propio, soloLuz: true }, 1);
  expect(visibles()).toHaveLength(0);
  // Tres partes de la moto, su llanta y las cinco de quien la maneja. La pata va recogida.
  transito.parquear([], propio, propio, 1);
  expect(visibles()).toHaveLength(9);
  const pie = visibles()
    .map((i) => new Vector3().setFromMatrixPosition(malla.getMatrixAt(i, new Matrix4())).y)
    .toSorted((a, b) => a - b)[0];
  expect(pie).toBeLessThan(50 + NIVEL_CALZADA - 0.2);
  // Al bajarse queda sola, en su pata.
  transito.parquear([suya], propio, undefined, 1);
  const quedan = visibles().length;
  expect(quedan).toBeGreaterThanOrEqual(3);
  expect(quedan).toBeLessThanOrEqual(5);
});

test('en el tránsito cercano las llantas ruedan lo que anda el carro', () => {
  const { carro } = ciudad.vehiculos ?? {};
  if (!carro) throw new Error('Falta el carro');
  const rodaje = {
    radio: 2,
    brazos: 5,
    ruedas: [{ centro: [0.8, 2, 1], piezas: [caja] }],
  } as const;
  const modelo = { ...carro.modelo, cerca: { ...version, rodaje } };
  const vehiculos = { carro: { ...carro, modelo } };
  const transito = crearTransito({ ...ciudad, vehiculos }, { ...calles, vehiculos }, enLoma);
  const [malla] = transito.grupo.children;
  if (!(malla instanceof BatchedMesh)) throw new Error('Falta la malla');
  const visibles = () =>
    Array.from({ length: malla.instanceCount }, (_, i) => i).filter((i) => malla.getVisibleAt(i));
  const en = (avance: number, reloj: number) => {
    const carros = circulacion.carros.map((uno) => ({ ...uno, avance, marcha: 5 }));
    const ahora = { ...circulacion, carros, reloj };
    transito.mover(ahora, ahora, 1, { x: 500, z: 0 });
    return malla.getMatrixAt(visibles().at(-1) ?? 0, new Matrix4());
  };
  const arriba = (matriz: Matrix4) => new Vector3().setFromMatrixColumn(matriz, 1);
  const antes = arriba(en(500, 1));
  expect(visibles()).toHaveLength(4);
  expect(arriba(en(500.5, 1.1)).angleTo(antes)).toBeCloseTo(0.5 / rodaje.radio, 2);
});
