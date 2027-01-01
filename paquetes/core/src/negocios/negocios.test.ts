import { describe, expect, test } from 'vitest';
import { aFecha } from '../calendario/fecha.ts';
import { crearChoques } from '../choques/choques.ts';
import { reunirEstorbos } from '../choques/reunir.ts';
import type { Dia, Modelo, Negocio } from '../ciudad/contrato.ts';
import { revisarCiudad } from '../ciudad/revisar.ts';
import { avanzar, crearMundo, type Mundo, ponerHora, RADIO_JUGADOR } from '../mundo/mundo.ts';
import { CON_CENA, proyeccion } from '../pruebas/ciudad.ts';
import { crearRelieve } from '../suelo/relieve.ts';
import { abrirNegocios, enHorario } from './negocios.ts';

const relieve = crearRelieve(CON_CENA, proyeccion);
const estorbos = reunirEstorbos(CON_CENA, relieve, proyeccion);
const { negocios } = estorbos;
const entorno = { choques: crearChoques(estorbos), negocios };
const alNorte = { adelante: 1, lado: 0, rumbo: 0, correr: false };
const andar = (mundo: Mundo, pasos: number, orden = alNorte) => {
  let ultimo = mundo;
  for (let i = 0; i < pasos; i++) {
    ultimo = avanzar(ultimo, orden, entorno);
  }
  return ultimo;
};
const inicio = crearMundo(CON_CENA, entorno);
const con = (x: number, z: number): Mundo => ({ ...inicio, jugador: { x, z, rumbo: 0 } });

describe('horario', () => {
  test('abre en punto y cierra en punto', () => {
    const cena = { abre: 17, cierra: 21 };
    expect([0, 16.99, 17, 20.99, 21, 23].map((hora) => enHorario(cena, { hora }))).toEqual([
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
    expect([0, 1.99, 2, 12, 19.99, 20, 23.9].map((hora) => enHorario(trasnocha, { hora }))).toEqual(
      [true, true, false, false, false, true, true],
    );
  });
});

describe('domingos y festivos', () => {
  const en = (negocio: Negocio, hora: number, hoy: Dia, ayer: Dia) =>
    enHorario(negocio, { hora, hoy, ayer });

  test('puede tener otras horas o no abrir', () => {
    const corto = { abre: 8, cierra: 18, domingos: { abre: 10, cierra: 14 } };
    expect([9, 12, 15].map((hora) => en(corto, hora, 'domingo', 'sabado'))).toEqual([
      false,
      true,
      false,
    ]);
    expect(en(corto, 15, 'lunes', 'domingo')).toBe(true);
    expect(en({ ...corto, domingos: false }, 12, 'domingo', 'sabado')).toBe(false);
    expect(en({ abre: 8, cierra: 18 }, 12, 'domingo', 'sabado')).toBe(true);
  });

  test('la madrugada es de la noche anterior', () => {
    const noche = { abre: 20, cierra: 2, domingos: false } as const;
    expect(en(noche, 1, 'domingo', 'sabado')).toBe(true);
    expect(en(noche, 21, 'domingo', 'sabado')).toBe(false);
    expect(en(noche, 1, 'lunes', 'domingo')).toBe(false);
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
      mundo = avanzar(mundo, { ...alNorte, adelante: 0 }, entorno, { ritmo });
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
    expect(abrirNegocios(dos, [], { hora: 18 }, jugador)).toEqual(['cena']);
  });
});

test('revisa las horas, las claves y que nada alumbre cerrado', () => {
  expect(revisarCiudad(CON_CENA)).toEqual([]);
  const [carro] = CON_CENA.objetos ?? [];
  const lampara: Modelo = {
    piezas: [{ forma: 'caja', centro: [0, 0.4, 0], medidas: [1, 0.8, 1], color: 0 }],
    focos: [{ grupo: 'calle', radio: 3, fuerza: 1 }],
  };
  if (!carro) throw new Error('Falta el carro');
  const problemas = revisarCiudad({
    ...CON_CENA,
    modelos: { ...CON_CENA.modelos, lampara },
    negocios: {
      cena: { abre: 17, cierra: 24 },
      siesta: { abre: 14, cierra: 14 },
      misa: { abre: 7, cierra: 8, domingos: { abre: 7, cierra: 25 } },
    },
    festivos: [{ mes: 13, dia: 1 }, { mes: 2, dia: 30 }, { mes: 2, dia: 29 }, { trasPascua: 1.5 }],
    objetos: [
      { ...carro, negocio: 'almuerzo' },
      { ...carro, id: 'luz', modelo: 'lampara' },
    ],
  });
  expect(problemas).toEqual(
    expect.arrayContaining([
      'cena: abre y cierra deben ser dos horas distintas, entre 0 y 24.',
      'siesta: abre y cierra deben ser dos horas distintas, entre 0 y 24.',
      'misa: abre y cierra deben ser dos horas distintas, entre 0 y 24.',
      'festivos: el 1 no existe.',
      'festivos: el 2 no existe.',
      'festivos: el 4 no existe.',
      'carro: el negocio almuerzo no existe.',
      'luz: lo que abre y cierra no puede llevar foco: alumbraría cerrado.',
    ]),
  );
});

describe('a la vista de quien juega', () => {
  const ve = () => true;
  test('no abre ni cierra mientras lo miran', () => {
    expect(ponerHora(inicio, 18, negocios, ve).abiertos).toEqual([]);
    const abierto = ponerHora(inicio, 18, negocios);
    expect(ponerHora(abierto, 22, negocios, ve).abiertos).toEqual(['cena']);
    expect(ponerHora(abierto, 22, negocios).abiertos).toEqual([]);
  });
});

describe('con más o menos gente', () => {
  const llena = [{ desde: 0, gente: 1, andenes: 1, vehiculos: 1, parqueados: 1 }] as const;
  const afluencia = {
    cambio: 1,
    dias: {
      ...{ lunes: llena, martes: llena, miercoles: llena, jueves: llena, viernes: llena },
      ...{ sabado: llena, domingo: llena },
    },
  } as const;
  /** Se entra un domingo. */
  const deHoras = { ...CON_CENA, afluencia, fecha: aFecha(2027, 1, 3) };
  const suyos = reunirEstorbos(deHoras, relieve, proyeccion);
  const con = { choques: crearChoques(suyos), negocios: suyos.negocios, personas: suyos.personas };
  const alOriente = { ...alNorte, rumbo: Math.PI / 2 };
  /** `espera` está de pie en (20, 3). */
  const llegaA = (quietos: readonly string[]) => {
    let mundo: Mundo = { ...crearMundo(deHoras, con), jugador: { x: 15, z: 3, rumbo: 0 } };
    const presentes = { quietos: new Set(quietos), cebras: new Set<string>() };
    for (let i = 0; i < 300; i++) mundo = avanzar(mundo, alOriente, con, { presentes });
    return mundo.jugador;
  };

  test('por donde no hay nadie se pasa, y a quien está hay que rodearlo', () => {
    expect(suyos.personas.map(({ id }) => id)).toContain('espera');
    expect(llegaA([]).z).toBeCloseTo(3);
    expect(llegaA([]).x).toBeGreaterThan(21);
    const { x, z } = llegaA(['espera']);
    expect(x < 20 || Math.abs(z - 3) > 0.3).toBe(true);
  });

  test('a medianoche sigue el otro día', () => {
    const ritmo = [{ desde: 0, segundosPorHora: 1 }];
    let mundo: Mundo = { ...crearMundo(deHoras, con), hora: 23.9 };
    expect(mundo.fecha).toBe(aFecha(2027, 1, 3));
    for (let i = 0; i < 30; i++) mundo = avanzar(mundo, alNorte, con, { ritmo });
    expect(mundo.hora).toBeLessThan(1);
    expect(mundo.fecha).toBe(aFecha(2027, 1, 4));
    expect(ponerHora(mundo, 0.1, []).fecha).toBe(mundo.fecha);
  });
});

test('lo que está al descubierto no abre con lluvia fuerte, y cierra si nadie lo mira', () => {
  const ensayo = {
    clave: 'ensayo',
    abre: 17,
    cierra: 21,
    alDescubierto: true,
    postes: [],
  } as const;
  const tienda = { clave: 'tienda', abre: 17, cierra: 21, postes: [] };
  const jugador = { x: 0, z: 0, radio: 0.3 };
  const abiertos = (lluvia: number) =>
    abrirNegocios([ensayo, tienda], ['ensayo', 'tienda'], { hora: 18 }, jugador, undefined, lluvia);
  expect(abiertos(0.3)).toEqual(['ensayo', 'tienda']);
  expect(abiertos(1)).toEqual(['tienda']);
});
