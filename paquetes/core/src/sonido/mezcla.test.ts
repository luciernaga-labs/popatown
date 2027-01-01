import { describe, expect, test } from 'vitest';
import { crearCiudad } from '../pruebas/ciudad.ts';
import { crearMezclador, type Mezcla } from './mezcla.ts';
import type { Oido } from './oido.ts';
import { crearRecetas } from './recetas.ts';

const ciudad = crearCiudad({
  gente: {
    ...{ personajes: {}, densidad: 0, alcance: 0, semilla: 1 },
    bailes: [
      ...[{ id: 'baile', en: [0, 0] as const, giro: 0, pulso: 120, figuras: [], bailarines: [] }],
    ].map((baile) => ({ ...baile, negocio: 'ensayo' })),
  },
  sonidos: {
    fondos: [
      {
        ...{ id: 'plaza', suena: 'murmullo', segun: 'gente' },
        ...{ trazado: [[0, 0]], cerca: 10, alcance: 50 },
      },
    ],
    grillos: [
      { hora: 6, fuerza: 0 },
      { hora: 18, fuerza: 0 },
      { hora: 20, fuerza: 1 },
    ],
    campanas: [
      {
        ...{ id: 'torre', en: [0, 0], tono: 500, alcance: 300 },
        toques: [{ horas: [12], golpes: 3, cada: 2 }],
      },
    ],
    motores: { moto: 'moto', scooter: 'automatica', carro: 'carro', buseta: 'diesel' },
    ritmos: {
      baile: { bombo: ['x...............'], palmas: [], semillas: [], bajo: [], marimba: [] },
    },
  },
});
const quieto: Oido = {
  ...{ en: { x: 0, z: 0 }, mira: 0, hora: 10, piso: 'piedra', va: 'pie', rapidez: 0 },
  partes: { gente: 1, quietos: 1, andenes: 1, vehiculos: 1, parqueados: 1 },
  ...{ abiertos: [], carros: [], aves: [], palomas: [], bailando: 0 },
};
const LATIDO = 0.1;
const nada = () => false;

/** Lo que se oye en cada pregunta, durante esos segundos. */
function oir(cambia: (segundos: number) => Partial<Oido>, dura: number, motores = 4): Mezcla[] {
  const mezclador = crearMezclador(ciudad, motores);
  return Array.from({ length: Math.round(dura / LATIDO) }, (_, i) =>
    mezclador.mezclar({ ...quieto, ...cambia(i * LATIDO) }, nada, LATIDO),
  );
}
const golpesDe = (mezclas: readonly Mezcla[], onda: string) =>
  mezclas.flatMap(({ golpes }, i) =>
    golpes.filter((golpe) => golpe.onda.startsWith(onda)).map(({ en }) => i * LATIDO + en),
  );
const clavesDe = ({ voces }: Mezcla) => voces.map(({ clave }) => clave);

describe('Los pasos', () => {
  const caminar = (metros: number) =>
    golpesDe(
      oir((t) => ({ en: { x: t * metros, z: 0 } }), 10),
      'paso',
    );

  test('Caen parejos aunque se pregunte de vez en cuando, y más seguidos al correr', () => {
    const pasos = caminar(1.4);
    expect(pasos.length).toBeGreaterThan(15);
    const pausas = pasos.slice(2).map((en, i) => en - (pasos[i + 1] ?? 0));
    expect(Math.max(...pausas) - Math.min(...pausas)).toBeLessThan(0.02);
    expect(caminar(4.5).length).toBeGreaterThan(pasos.length);
  });

  test('Quieto no suenan, ni al saltar de un sitio a otro', () => {
    expect(
      golpesDe(
        oir(() => ({}), 5),
        'paso',
      ),
    ).toEqual([]);
    const salta = oir((t) => ({ en: { x: t > 1 ? 40 : 0, z: 0 } }), 3);
    expect(golpesDe(salta, 'paso')).toEqual([]);
  });

  test('En carro no suenan, y cada piso tiene los suyos', () => {
    const va = (piso: Oido['piso'], como: Oido['va']) =>
      oir((t) => ({ en: { x: t * 1.4, z: 0 }, piso, va: como }), 4);
    expect(golpesDe(va('pasto', 'pie'), 'paso-pasto').length).toBeGreaterThan(3);
    expect(golpesDe(va('pasto', 'pie'), 'paso-duro')).toEqual([]);
    expect(golpesDe(va('calzada', 'carro'), 'paso')).toEqual([]);
  });
});

test('La lluvia suena según cuánta caiga, calla a los grillos y en seco no se oye', () => {
  const con = (lluvia: number) => {
    const tiempo = { nublado: 1, lluvia, viento: 0 };
    const [mezcla] = oir(() => ({ hora: 21, tiempo }), LATIDO);
    const fuerza = (onda: string) =>
      (mezcla?.voces ?? []).filter((voz) => voz.onda === onda).reduce((s, v) => s + v.fuerza, 0);
    return { lluvia: fuerza('lluvia'), grillos: fuerza('grillos') };
  };
  expect(con(0).lluvia).toBe(0);
  expect(con(0.3).lluvia).toBeGreaterThan(0);
  expect(con(1).lluvia).toBeGreaterThan(con(0.3).lluvia);
  expect(con(1).grillos).toBeLessThan(con(0).grillos * 0.3);
});

describe('Las campanas', () => {
  const horaDesde = (hora: number) => (t: number) => ({ hora: hora + (t * 24) / 1080 });

  test('Suenan cuando el reloj pasa por su hora, con su pausa', () => {
    const toques = golpesDe(oir(horaDesde(11.95), 15), 'campana');
    expect(toques).toHaveLength(3);
    expect((toques[1] ?? 0) - (toques[0] ?? 0)).toBeCloseTo(2, 1);
  });

  test('Al entrar, al mover el reloj y a otra hora se quedan calladas', () => {
    expect(golpesDe(oir(horaDesde(12), 15), 'campana')).toEqual([]);
    expect(
      golpesDe(
        oir((t) => ({ hora: t < 1 ? 9 : 12.1 }), 5),
        'campana',
      ),
    ).toEqual([]);
    expect(golpesDe(oir(horaDesde(12.95), 15), 'campana')).toEqual([]);
  });
});

describe('Los carros', () => {
  const carro = (i: number, metros: number, vehiculo = 'moto') => ({
    ...{ clave: `c${i}`, vehiculo, rapidez: 7, x: metros, z: 0 },
  });

  test('Solo suenan los que caben, y los más cercanos', () => {
    const carros = Array.from({ length: 12 }, (_, i) => carro(i, 40 - i * 3));
    const [mezcla] = oir(() => ({ carros }), LATIDO, 3);
    const suenan = new Set(
      clavesDe(mezcla ?? { voces: [], golpes: [] }).flatMap((clave) => clave.match(/^c\d+/) ?? []),
    );
    expect([...suenan].sort()).toEqual(['c10', 'c11', 'c9']);
  });

  test('El volumen no salta mientras una moto pasa', () => {
    const pasa = oir((t) => ({ carros: [carro(1, -80 + t * 8)] }), 20);
    const fuerza = ({ voces }: Mezcla) =>
      voces.find(({ clave }) => clave === 'c1-gas')?.fuerza ?? 0;
    const saltos = pasa.slice(1).map((mezcla, i) => fuerza(mezcla) - fuerza(pasa[i] ?? mezcla));
    const pico = Math.max(...pasa.map(fuerza));
    expect(pico).toBeGreaterThan(0.2);
    expect(Math.max(...saltos.map(Math.abs))).toBeLessThan(pico * 0.23);
  });

  test('Se acerca más agudo de lo que se aleja', () => {
    const pasa = oir((t) => ({ carros: [carro(1, -40 + t * 10)] }), 8);
    const tono = (i: number) => pasa[i]?.voces.find(({ clave }) => clave === 'c1-gas')?.tono ?? 0;
    expect(tono(20)).toBeGreaterThan(tono(60));
  });

  test('El propio sube de vueltas con la velocidad', () => {
    const maneja = (rapidez: number) =>
      oir(() => ({ va: 'carro', vehiculo: 'buseta', rapidez }), LATIDO)[0]?.voces ?? [];
    expect(maneja(0).map(({ clave }) => clave)).toContain('propio-ralenti');
    expect(maneja(8).map(({ clave }) => clave)).toEqual(
      expect.arrayContaining(['propio-marcha', 'rodadura']),
    );
  });

  test.each(['moto', 'scooter'])(
    'Manejar una %s no suena más duro que manejar un carro',
    (cual) => {
      // Quieto, acelerando, parejo y frenando.
      const rapidez = (t: number) =>
        Math.min(Math.max(t - 1, 0) * 2.2, 11, Math.max(0, 14 - t) * 4);
      const potencias = (vehiculo: string) =>
        oir((t) => ({ va: 'carro', vehiculo, rapidez: rapidez(t) }), 15).map(({ voces }) =>
          Math.hypot(
            ...voces.filter(({ clave }) => clave.startsWith('propio')).map(({ fuerza }) => fuerza),
          ),
        );
      const [suya, delCarro] = [potencias(cual), potencias('carro')];
      expect(Math.max(...suya)).toBeLessThanOrEqual(Math.max(...delCarro));
      expect(suya[0]).toBeLessThanOrEqual((delCarro[0] ?? 0) + 1e-9);
      const suma = (lista: readonly number[]) => lista.reduce((total, una) => total + una, 0);
      expect(suma(suya)).toBeLessThan(suma(delCarro));
    },
  );
});

describe('Lo demás', () => {
  test('De noche hay grillos y de día no', () => {
    const [dia, noche] = [12, 21].map((hora) => oir(() => ({ hora }), LATIDO)[0]);
    expect(dia && clavesDe(dia)).not.toContain('grillos-a');
    expect(noche && clavesDe(noche)).toContain('grillos-a');
  });

  test('La música suena mientras ensayan, sin volver a empezar, y se acomoda a ellos si se detuvieron', () => {
    const ritmos = (mezclas: readonly Mezcla[]) =>
      new Set(mezclas.flatMap(clavesDe).filter((clave) => clave.startsWith('ritmo')));
    expect(ritmos(oir((t) => ({ bailando: t }), 5)).size).toBe(0);
    const abiertos = ['ensayo'];
    expect(ritmos(oir((t) => ({ bailando: t, abiertos }), 30)).size).toBe(1);
    const tiempo = { nublado: 1, lluvia: 1, viento: 0 };
    expect(ritmos(oir((t) => ({ bailando: t, abiertos, tiempo }), 5)).size).toBe(0);
    // De los 3 a los 4,3 segundos nadie los ve, y se quedan quietos.
    const seDetienen = (t: number) => (t < 3 ? t : Math.max(3, t - 1.3));
    expect(ritmos(oir((t) => ({ bailando: seDetienen(t), abiertos }), 10)).size).toBe(2);
  });

  test('Una paloma suena una sola vez al volar', () => {
    const paloma = { id: 'p', x: 2, z: 0 };
    const vuela = oir((t) => ({ palomas: [{ ...paloma, vuelan: t > 1 }] }), 4);
    expect(golpesDe(vuela, 'aleteo')).toHaveLength(1);
  });

  test('El perro saluda al bajarse del carro', () => {
    const baja = oir((t) => ({ companero: { x: 1, z: 0, rapidez: 0, subido: t < 1 } }), 4);
    expect(golpesDe(baja, 'ladrido')).toHaveLength(1);
  });

  test('Todo lo que se pide se sabe fabricar', () => {
    const recetas = crearRecetas(ciudad);
    const todo = oir(
      (t) => ({
        ...{ en: { x: t, z: 0 }, hora: 11.9 + t / 45, abiertos: ['ensayo'], bailando: t },
        carros: [carroEn(t, 'moto'), carroEn(-t, 'buseta')],
        companero: { x: t, z: 1, rapidez: t % 5, subido: t < 1 },
        palomas: [{ id: 'p', x: 9, z: 0, vuelan: t % 10 > 8 }],
      }),
      40,
    );
    for (const { onda, fuerza, lado } of todo.flatMap(({ voces, golpes }) => [
      ...voces,
      ...golpes,
    ])) {
      expect(recetas.has(onda), onda).toBe(true);
      expect(fuerza).toBeLessThanOrEqual(1);
      expect(Math.abs(lado)).toBeLessThanOrEqual(1);
    }
  });
  const carroEn = (x: number, vehiculo: string) => ({
    ...{ clave: vehiculo, vehiculo, x, z: 3, rapidez: 5 },
  });
});

test('El murmullo baja con la gente, y con muy poca se calla', () => {
  const murmullo = (gente: number) =>
    oir(() => ({ partes: { ...quieto.partes, gente } }), 0.1)[0]?.voces.find(
      ({ onda }) => onda === 'murmullo',
    )?.fuerza ?? 0;
  expect(murmullo(1)).toBeGreaterThan(murmullo(0.5));
  expect(murmullo(0.5)).toBeGreaterThan(0);
  expect(murmullo(0.05)).toBe(0);
});

test('Quien se asusta grita una vez, y si son varios a la vez solo se oye a uno', () => {
  const susto = (numero: number) => ({ susto: { x: 2, z: 0, numero } });
  const gritos = golpesDe(
    oir((t) => (t < 1 ? {} : t < 1.5 ? susto(1) : t < 5 ? susto(4) : susto(5)), 10),
    'uy',
  );
  expect(gritos.length).toBe(2);
  expect(gritos[1]).toBeGreaterThan(4.9);
});
