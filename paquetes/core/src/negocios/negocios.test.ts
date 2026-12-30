import { describe, expect, test } from 'vitest';
import { crearChoques } from '../choques/choques.ts';
import { reunirEstorbos } from '../choques/reunir.ts';
import type { Ciudad, Coordenada, Modelo } from '../ciudad/contrato.ts';
import { revisarCiudad } from '../ciudad/revisar.ts';
import { crearProyeccion } from '../mapa/proyeccion.ts';
import { avanzar, crearMundo, type Mundo, ponerHora, RADIO_JUGADOR } from '../mundo/mundo.ts';
import { crearRelieve } from '../suelo/relieve.ts';
import { abrirNegocios, enHorario } from './negocios.ts';

const proyeccion = crearProyeccion([0, 0]);
const en = (x: number, z: number): Coordenada => proyeccion.aCoordenada({ x, z });
const colores = {
  cielo: 0,
  suelo: 0,
  via: 0,
  muro: 0,
  techo: 0,
  carpinteria: 0,
  hierro: 0,
  piedra: 0,
};
const caja = { forma: 'caja', centro: [0, 0.4, 0], medidas: [1, 0.8, 1], color: 0 } as const;
/** El jugador empieza en el origen. El puesto está a 6 m, al norte: un carro, una silla y quien vende. */
const ciudad: Ciudad = {
  id: 'prueba',
  nombre: 'Prueba',
  origen: [0, 0],
  estilo: { pisosPorDefecto: 2, alturaPiso: 3, colores },
  edificios: [{ id: 'casa', contorno: [en(50, 50), en(60, 50), en(60, 60)] }],
  vias: [],
  modelos: {
    carro: { piezas: [caja], solidos: [{ en: [0, 0], radio: 0.5 }] },
    silla: { piezas: [caja], solidos: [{ en: [0, 0], radio: 0.3 }], asientos: [[0, 0.45, 0]] },
  },
  negocios: { cena: { abre: 17, cierra: 21 } },
  objetos: [
    { id: 'carro', modelo: 'carro', en: en(0, -6), negocio: 'cena' },
    { id: 'silla', modelo: 'silla', en: en(2, -6), negocio: 'cena' },
    { id: 'fijo', modelo: 'carro', en: en(20, 0) },
  ],
  gente: {
    personajes: {
      ana: { altura: 1.6, colores: { piel: [1], pelo: [2], arriba: [3], abajo: [4] }, peso: 1 },
    },
    densidad: 1,
    ocupacion: 1,
    alcance: 100,
    semilla: 3,
    puestos: [
      { id: 'vende', en: en(-2, -6), giro: 180, personaje: 'ana', negocio: 'cena' },
      { id: 'espera', en: en(20, 3), giro: 180, personaje: 'ana' },
    ],
  },
  creditos: [{ texto: 'Prueba', enlace: 'https://example.com' }],
};
const relieve = crearRelieve(ciudad, proyeccion);
const estorbos = reunirEstorbos(ciudad, relieve, proyeccion);
const { negocios } = estorbos;
const choques = crearChoques(estorbos);
const alNorte = { adelante: 1, lado: 0, rumbo: 0, correr: false };
const andar = (mundo: Mundo, pasos: number, orden = alNorte) => {
  let ultimo = mundo;
  for (let i = 0; i < pasos; i++) {
    ultimo = avanzar(ultimo, orden, choques, undefined, undefined, negocios);
  }
  return ultimo;
};
const inicio = crearMundo(ciudad, undefined, negocios);
const con = (x: number, z: number): Mundo => ({ ...inicio, jugador: { x, z, rumbo: 0 } });

describe('horario', () => {
  test('abre en punto y cierra en punto', () => {
    const cena = { abre: 17, cierra: 21 };
    expect([0, 16.99, 17, 20.99, 21, 23].map((hora) => enHorario(cena, hora))).toEqual([
      false,
      false,
      true,
      true,
      false,
      false,
    ]);
  });

  test('la noche puede cruzar las 24', () => {
    const trasnocha = { abre: 20, cierra: 2 };
    expect([0, 1.99, 2, 12, 19.99, 20, 23.9].map((hora) => enHorario(trasnocha, hora))).toEqual([
      true,
      true,
      false,
      false,
      false,
      true,
      true,
    ]);
  });
});

describe('abrir y cerrar', () => {
  test('cerrado se pasa por su sitio y abierto no', () => {
    expect(inicio.abiertos).toEqual([]);
    expect(andar(inicio, 400).jugador.z).toBeLessThan(-10);
    const abierto = andar(ponerHora(inicio, 18, negocios), 400);
    expect(abierto.abiertos).toEqual(['cena']);
    expect(abierto.jugador.z).toBeGreaterThan(-6);
  });

  test.each([
    ['encima del carro', 0, -6],
    ['entre el carro y la silla', 1.1, -6],
    ['pegado a quien vende', -2.4, -6.3],
  ])('con el jugador %s, espera a que se quite', (_, x, z) => {
    const espera = ponerHora(con(x, z), 17, negocios);
    expect(espera.abiertos).toEqual([]);
    const lejos = andar(espera, 300);
    expect(lejos.jugador.z).toBeLessThan(-10);
    expect(lejos.abiertos).toEqual(['cena']);
    // De vuelta por el mismo camino, ya choca.
    const vuelve = andar(lejos, 300, { ...alNorte, rumbo: Math.PI });
    const libre = Math.min(
      ...negocios.flatMap(({ postes }) =>
        postes.map(
          ({ centro, radio }) =>
            Math.hypot(vuelve.jugador.x - centro.x, vuelve.jugador.z - centro.z) - radio,
        ),
      ),
    );
    expect(libre).toBeGreaterThan(RADIO_JUGADOR - 0.01);
    expect(vuelve.jugador.z).toBeLessThan(-6);
  });

  test('ya abierto, acercarse no lo cierra', () => {
    const cerca = { ...con(0, -5.1), hora: 18, abiertos: ['cena'] };
    expect(andar(cerca, 60).abiertos).toEqual(['cena']);
  });

  test('cierra aunque alguien esté al lado', () => {
    const cerca = { ...con(0, -5.1), hora: 18, abiertos: ['cena'] };
    expect(ponerHora(cerca, 21, negocios).abiertos).toEqual([]);
  });

  test('abre solo mientras pasa el día, y si nada cambia la lista es la misma', () => {
    const ritmo = [{ desde: 0, segundosPorHora: 1 }];
    let mundo = ponerHora(inicio, 16.5, negocios);
    const vistos = new Set([mundo.abiertos]);
    for (let i = 0; i < 360; i++) {
      mundo = avanzar(mundo, { ...alNorte, adelante: 0 }, choques, ritmo, undefined, negocios);
      vistos.add(mundo.abiertos);
    }
    expect([...vistos]).toEqual([[], ['cena'], []]);
  });

  test('un negocio no espera por quien está en el sitio de otro', () => {
    const [cena] = negocios;
    if (!cena) throw new Error('Falta el negocio');
    const poste = { centro: { x: 30, z: 0 }, radio: 0.5 };
    const jugador = { x: 30, z: 0, radio: RADIO_JUGADOR };
    const dos = [cena, { ...cena, clave: 'otra', postes: [poste] }];
    expect(abrirNegocios(dos, [], 18, jugador)).toEqual(['cena']);
  });
});

test('revisa las horas, las claves y que nada alumbre cerrado', () => {
  expect(revisarCiudad(ciudad)).toEqual([]);
  const [carro] = ciudad.objetos ?? [];
  const lampara: Modelo = {
    piezas: [caja],
    foco: { grupo: 'calle', radio: 3, fuerza: 1 },
  };
  if (!carro) throw new Error('Falta el carro');
  const problemas = revisarCiudad({
    ...ciudad,
    modelos: { ...ciudad.modelos, lampara },
    negocios: { cena: { abre: 17, cierra: 24 }, siesta: { abre: 14, cierra: 14 } },
    objetos: [
      { ...carro, negocio: 'almuerzo' },
      { ...carro, id: 'luz', modelo: 'lampara' },
    ],
  });
  expect(problemas).toEqual(
    expect.arrayContaining([
      'cena: abre y cierra deben ser dos horas distintas, entre 0 y 24.',
      'siesta: abre y cierra deben ser dos horas distintas, entre 0 y 24.',
      'carro: el negocio almuerzo no existe.',
      'luz: lo que abre y cierra no puede llevar foco: alumbraría cerrado.',
    ]),
  );
});
