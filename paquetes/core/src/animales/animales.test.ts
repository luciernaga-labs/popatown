import { describe, expect, test } from 'vitest';
import type { Ciudad } from '../ciudad/contrato.ts';
import type { Punto } from '../mapa/proyeccion.ts';
import { en, proyeccion } from '../pruebas/ciudad.ts';
import { type Andanza, andar } from './andanza.ts';
import {
  type EstadoAnimal,
  entreAnimales,
  estorbosDeAnimales,
  moverAnimales,
  reunirAnimales,
} from './manada.ts';
import { ARRIBA, posarPaloma } from './paloma.ts';
import { bultosDe, cuantoEchado, posarPerro } from './perro.ts';

const PASO = 1 / 60;
const ciudad = {
  animales: [
    {
      especie: 'palomas',
      id: 'palomas',
      cantidad: 16,
      enCelular: 5,
      colores: [1, 2],
      sitio: { en: en(0, 0), radio: 1.7 },
      cornisa: { desde: en(-47, 33), hasta: en(-44, 34), altura: 9.5, giro: 19 },
    },
    { especie: 'perro', id: 'perro', pelaje: 3, en: en(30, 0), radio: 1.6 },
  ],
} as const satisfies Partial<Ciudad>;
const reunir = (tactil = false) =>
  reunirAnimales(ciudad as unknown as Ciudad, [], proyeccion, tactil);
const animales = reunir();
const [bandada] = animales.bandadas;
const [perro] = animales.perros;
if (!bandada || !perro) throw new Error('Faltan animales');
const LEJOS: Punto = { x: 0, z: -40 };

/** Da un paso y devuelve el estado nuevo. */
const pasar = (
  estados: typeof animales.inicio,
  ahora: Punto,
  quietos = false,
): typeof animales.inicio =>
  moverAnimales(animales, estados, { ahora, radio: 0.35, segundos: PASO, quietos, hora: 12 });
const palomasDe = (estados: typeof animales.inicio): EstadoAnimal => {
  const estado = estados[bandada.id];
  if (!estado) throw new Error('Faltan las palomas');
  return estado;
};
const posar = (estados: typeof animales.inicio) =>
  bandada.palomas.map((paloma) => posarPaloma(paloma, palomasDe(estados)));

test('dar vueltas: no se sale del círculo, no salta y a ratos se queda', () => {
  const andanza: Andanza = {
    id: 'alguien',
    centro: { x: 5, z: 5 },
    radio: 2,
    velocidad: 0.8,
    turno: 9,
    ciclo: [6, 3],
  };
  let antes = andar(andanza, 0);
  let andado = 0;
  for (let segundos = PASO; segundos < 200; segundos += PASO) {
    const ahora = andar(andanza, segundos);
    const metros = Math.hypot(ahora.x - antes.x, ahora.z - antes.z);
    expect(Math.hypot(ahora.x - 5, ahora.z - 5)).toBeLessThanOrEqual(2.001);
    expect(metros / PASO).toBeLessThan(0.81);
    const giro = ahora.rumbo - antes.rumbo;
    expect(Math.abs(Math.atan2(Math.sin(giro), Math.cos(giro)))).toBeLessThan(0.15);
    if (ahora.turno % 6 >= 3) expect(metros).toBe(0);
    andado += metros;
    antes = ahora;
  }
  expect(andado).toBeGreaterThan(5);
});

describe('palomas', () => {
  /** El vuelo más alto en esos segundos, con quien juega y su perro quietos ahí. */
  const volar = (
    ahora: Punto,
    como: { readonly rapidez?: number; readonly companero?: Punto },
    segundos = 3,
    desde = animales.inicio,
  ) => {
    let estados = desde;
    let alto = 0;
    for (let i = 0; i < segundos / PASO; i++) {
      const visita = { ahora, radio: 0.35, segundos: PASO, quietos: false, hora: 12, ...como };
      estados = moverAnimales(animales, estados, visita);
      alto = Math.max(alto, palomasDe(estados).vuelo);
    }
    return { estados, alto };
  };
  const a = (metros: number): Punto => ({ x: metros + 1.7, z: 0 });

  test('se van desde más lejos si alguien llega rápido, con un tope', () => {
    expect(volar(a(2.9), {}).alto).toBeGreaterThan(0);
    for (const rapidez of [0, 1.7]) expect(volar(a(3.1), { rapidez }).alto).toBe(0);
    expect(volar(a(5), { rapidez: 5.25 }).alto).toBeGreaterThan(0);
    expect(volar(a(6.5), { rapidez: 5.25 }).alto).toBe(0);
    expect(volar(a(6.5), { rapidez: 9 }).alto).toBeGreaterThan(0);
    expect(volar(a(7.1), { rapidez: 30 }).alto).toBe(0);
  });

  test('también se van del perro, y vuelven cuando se aleja', () => {
    const conPerro = volar(LEJOS, { companero: a(2) }, 30);
    expect(palomasDe(conPerro.estados).vuelo).toBe(ARRIBA);
    expect(palomasDe(conPerro.estados).desde).toEqual(a(2));
    expect(volar(LEJOS, { companero: a(4) }).alto).toBe(0);
    const vuelven = volar(LEJOS, { companero: LEJOS }, 45, conPerro.estados);
    expect(palomasDe(vuelven.estados).vuelo).toBe(0);
    // Sin perro, como si lo hubieran mandado a casa.
    expect(palomasDe(volar(LEJOS, {}, 45, conPerro.estados).estados).vuelo).toBe(0);
  });

  test('frenar en seco durante el despegue no las devuelve', () => {
    let { estados } = volar(a(5), { rapidez: 9 }, PASO);
    for (let i = 0; i < 20 / PASO; i++) {
      const antes = palomasDe(estados).vuelo;
      estados = volar(a(5), { rapidez: 0 }, PASO, estados).estados;
      expect(palomasDe(estados).vuelo).toBeGreaterThanOrEqual(antes);
    }
  });

  test('con menos movimiento la prisa no cuenta: no parpadean', () => {
    const visita = { radio: 0.35, segundos: PASO, quietos: true, hora: 12, rapidez: 9 };
    const estados = moverAnimales(animales, animales.inicio, { ...visita, ahora: a(3.1) });
    expect(palomasDe(estados).vuelo).toBe(0);
  });

  test('si quien corría frena cerca, no bajan y suben sin parar', () => {
    let { estados } = volar(a(5), { rapidez: 9 }, 1);
    let despegan = 0;
    for (let i = 0; i < 90 / PASO; i++) {
      const antes = palomasDe(estados).vuelo;
      estados = volar(a(5), { rapidez: 0 }, PASO, estados).estados;
      if (antes === 0 && palomasDe(estados).vuelo > 0) despegan++;
    }
    expect(despegan).toBe(0);
    expect(palomasDe(estados).vuelo).toBe(ARRIBA);
  });

  test('de noche suben a la cornisa y no bajan hasta que amanece', () => {
    const conHorario = {
      ...animales,
      bandadas: [{ ...bandada, horario: { desde: 6, hasta: 18 } }],
    };
    const esperar = (desde: typeof animales.inicio, hora: number, segundos: number) => {
      let estados = desde;
      for (let i = 0; i < segundos / PASO; i++) {
        estados = moverAnimales(conHorario, estados, {
          ahora: LEJOS,
          radio: 0.35,
          segundos: PASO,
          quietos: false,
          hora,
        });
      }
      return estados;
    };
    const deDia = esperar(animales.inicio, 12, 5);
    expect(palomasDe(deDia).vuelo).toBe(0);
    const deNoche = esperar(deDia, 19, 120);
    expect(palomasDe(deNoche).vuelo).toBe(ARRIBA);
    expect(palomasDe(esperar(deNoche, 7, 45)).vuelo).toBe(0);
  });

  test('en celular hay menos y son las mismas de siempre', () => {
    expect(bandada.palomas).toHaveLength(16);
    expect(reunir(true).bandadas[0]?.palomas).toHaveLength(5);
    expect(reunir()).toEqual(animales);
  });

  test('sin nadie cerca comen en su círculo', () => {
    let estados = animales.inicio;
    for (let i = 0; i < 3000; i++) estados = pasar(estados, LEJOS);
    for (const { x, y, z } of posar(estados)) {
      expect(y).toBe(0);
      expect(Math.hypot(x, z)).toBeLessThan(1.71);
    }
  });

  test('se espantan, esperan en la cornisa y vuelven, siempre sin saltos', () => {
    let estados = animales.inicio;
    let jugador: Punto = { x: 0, z: -12 };
    let postura = posar(estados);
    let veces = 0;
    let rapidez = 0;
    let bajo = 1;
    let giro = 0;
    let picotazo = 0;
    const vuelos: number[] = [];
    for (let i = 0; i < 60 * 75; i++) {
      // Corre hasta el centro y se va caminando.
      if (i < 135) jugador = { x: 0, z: jugador.z + 5.25 * PASO };
      else if (jugador.z < 40) jugador = { x: 0, z: jugador.z + 1.7 * PASO };
      const anterior = palomasDe(estados).vuelo;
      estados = pasar(estados, jugador);
      const { vuelo } = palomasDe(estados);
      if (vuelo === ARRIBA && anterior < ARRIBA) veces++;
      vuelos.push(vuelo);
      const nueva = posar(estados);
      for (const [k, una] of nueva.entries()) {
        const { x, y, z } = una;
        const de = postura[k] ?? una;
        const vuelta = una.rumbo - de.rumbo;
        giro = Math.max(giro, Math.abs(Math.atan2(Math.sin(vuelta), Math.cos(vuelta))) / PASO);
        picotazo = Math.max(picotazo, Math.abs(una.cabeceo - de.cabeceo) / PASO);
        rapidez = Math.max(rapidez, Math.hypot(x - de.x, y - de.y, z - de.z) / PASO);
        bajo = Math.min(bajo, y);
      }
      postura = nueva;
    }
    expect(rapidez).toBeLessThan(17);
    expect(bajo).toBe(0);
    // En radianes por segundo: dan la vuelta, pero ninguna aparece mirando a otro lado.
    expect(giro).toBeLessThan(35);
    expect(picotazo).toBeLessThan(12);
    expect(veces).toBe(1);
    // Arriba al menos 18 segundos, y al final otra vez en el piso.
    expect(vuelos.filter((vuelo) => vuelo === ARRIBA).length * PASO).toBeGreaterThan(18);
    expect(vuelos.at(-1)).toBe(0);
  });

  const caminos = Array.from({ length: 16 }, (_, i) => (i * Math.PI) / 8);
  /** Corre derecho por el centro del grupo y devuelve lo más cerca que le pasó una de los ojos. */
  const cruzar = (inicio: typeof animales.inicio, angulo: number, desde: number) => {
    let estados = inicio;
    let cerca = Number.POSITIVE_INFINITY;
    for (let lejos = desde; lejos > -8; lejos -= 5.25 * PASO) {
      const jugador = { x: Math.cos(angulo) * lejos, z: Math.sin(angulo) * lejos };
      estados = pasar(estados, jugador);
      for (const { x, y, z } of posar(estados)) {
        cerca = Math.min(cerca, Math.hypot(x - jugador.x, y - 1.65, z - jugador.z));
      }
    }
    return cerca;
  };

  test('corriendo hacia ellas desde cualquier lado, ninguna le pasa por la cara', () => {
    for (const angulo of caminos) {
      expect(cruzar(animales.inicio, angulo, 11)).toBeGreaterThan(1);
      // Quien estaba quieto en el borde del susto y arranca.
      expect(cruzar(animales.inicio, angulo, 4.75)).toBeGreaterThan(1);
    }
  });

  test.each(caminos)('tampoco si las encuentra bajando, viniendo por %f', (angulo) => {
    for (let parte = 0.05; parte < 1; parte += 0.1) {
      const otro = angulo + caminos.indexOf(angulo) * 2.4;
      const bajando: EstadoAnimal = {
        reloj: 40,
        vuelo: ARRIBA * parte,
        marcha: -0.8,
        espera: 0,
        desde: { x: Math.cos(otro) * 9, z: Math.sin(otro) * 9 },
      };
      const estados = { ...animales.inicio, [bandada.id]: bajando };
      expect(cruzar(estados, angulo, 8.8)).toBeGreaterThan(1);
    }
  });

  test('no bajan mientras haya alguien en su sitio', () => {
    let estados = animales.inicio;
    for (let i = 0; i < 60 * 90; i++) estados = pasar(estados, { x: 0.5, z: 0 });
    expect(palomasDe(estados).vuelo).toBe(ARRIBA);
  });

  test('con menos movimiento pasan a la cornisa sin volar', () => {
    const cerca = pasar(animales.inicio, { x: 0, z: 1 }, true);
    expect(posar(cerca).every(({ alas, y }) => alas === 0 && y === 9.5)).toBe(true);
    const lejos = pasar(cerca, LEJOS, true);
    expect(posar(lejos).every(({ alas, y }) => alas === 0 && y === 0)).toBe(true);
  });
});

describe('perro', () => {
  const { andanza } = perro;
  const reloj = (estados: typeof animales.inicio) => estados[perro.id]?.reloj ?? 0;

  test('camina un rato y después se echa a dormir', () => {
    const echado = Array.from({ length: 108 }, (_, segundos) => cuantoEchado(andanza, segundos));
    expect(echado.slice(0, 36).every((cuanto) => cuanto === 0)).toBe(true);
    expect(echado.filter((cuanto) => cuanto === 1).length).toBeGreaterThan(60);
    const dormido = posarPerro(andanza, 0, 50, 1, 50);
    expect(dormido.dormido).toBe(1);
    expect(dormido.tronco.origen[1]).toBeLessThan(0.2);
    // De rato en rato levanta la cabeza sin pararse.
    expect(posarPerro(andanza, 0, 70, 1, 70)).toMatchObject({ dormido: 0, echado: 1 });
  });

  test('las patas no se hunden ni las articulaciones saltan', () => {
    const puntos = (segundos: number) => {
      const { tronco, cabeza, muslos, patas } = posarPerro(andanza, 0, segundos, 1, segundos);
      const puntas = patas.map(({ origen, arriba }) =>
        origen.map((v, i) => v - (arriba[i] ?? 0) * 0.215),
      );
      return [...[tronco, cabeza, ...muslos, ...patas].map(({ origen }) => [...origen]), ...puntas];
    };
    let antes = puntos(0);
    let rapidez = 0;
    let bajo = 1;
    for (let segundos = PASO; segundos < 110; segundos += PASO) {
      const ahora = puntos(segundos);
      for (const [k, punto] of ahora.entries()) {
        const de = antes[k] ?? punto;
        bajo = Math.min(bajo, punto[1] ?? 0);
        rapidez = Math.max(rapidez, Math.hypot(...punto.map((v, i) => v - (de[i] ?? 0))) / PASO);
      }
      antes = ahora;
    }
    expect(bajo).toBeGreaterThan(-0.005);
    expect(rapidez).toBeLessThan(5);
  });

  test('si alguien le tapa el camino se detiene, y sigue cuando se va', () => {
    // Alguien parado donde el perro va a pasar.
    const destino = andar(andanza, 3);
    let estados = animales.inicio;
    for (let i = 0; i < 60 * 20; i++) {
      estados = pasar(estados, destino);
      for (const { centro, radio } of bultosDe(andanza, reloj(estados))) {
        const lejos = Math.hypot(centro.x - destino.x, centro.z - destino.z);
        expect(lejos).toBeGreaterThanOrEqual(radio + 0.35);
      }
    }
    const quieto = reloj(estados);
    expect(quieto).toBeLessThan(3);
    for (let i = 0; i < 60 * 5; i++) estados = pasar(estados, LEJOS);
    expect(reloj(estados)).toBeGreaterThan(quieto + 4);
  });
});

test('entre dos pasos se dibuja en el medio', () => {
  const a = animales.inicio;
  const b = pasar(a, LEJOS);
  expect(entreAnimales(a, b, 0.5).palomas?.reloj).toBeCloseTo(PASO / 2);
});

test('ante un carro que se le viene el perro se para y sale, aunque esté echado', () => {
  const { andanza } = perro;
  const dormido = 60;
  expect(cuantoEchado(andanza, dormido)).toBe(1);
  let estados = { ...animales.inicio, perro: { reloj: dormido, marcha: 1, vuelo: 0, espera: 0 } };
  const { x, z } = andar(andanza, dormido);
  const reloj = () => estados.perro.reloj;
  for (let i = 0; i < 60; i++) {
    const ahora = { x: x - 9 + i * PASO * 6, z };
    const vehiculo = {
      ...{ ...ahora, rumbo: Math.PI / 2, largo: 2, ancho: 0.8 },
      ...{ velocidad: 6, curva: 0, arriba: false },
    };
    const visita = { ahora, vehiculo, radio: 1, segundos: PASO, quietos: false, hora: 12 };
    estados = { ...estados, ...moverAnimales(animales, estados, visita) };
  }
  expect(cuantoEchado(andanza, reloj())).toBeLessThan(1);
  const sale = andar(andanza, reloj());
  expect(Math.hypot(sale.x - x, sale.z - z)).toBeLessThan(andanza.radio * 2);
});

test('un perro con horario entra de noche y sale de día, si nadie lo mira', () => {
  const [casero] = ciudad.animales.filter((grupo) => grupo.especie === 'perro');
  if (!casero) throw new Error('Falta el perro');
  const conHorario = reunirAnimales(
    { animales: [{ ...casero, horario: { desde: 8, hasta: 20 } }] } as unknown as Ciudad,
    [],
    proyeccion,
    false,
  );
  const mover = (estados: typeof animales.inicio, hora: number, seVe = false) =>
    moverAnimales(conHorario, estados, {
      ...{ ahora: LEJOS, radio: 0.35, segundos: PASO, quietos: false, hora },
      seVe: () => seVe,
    });
  const estorba = (estados: typeof animales.inicio) =>
    estorbosDeAnimales(conHorario, estados).length > 0;
  const deDia = mover(conHorario.inicio, 12);
  expect(estorba(deDia)).toBe(true);
  expect(estorba(mover(deDia, 22, true))).toBe(true);
  const deNoche = mover(deDia, 22);
  expect(estorba(deNoche)).toBe(false);
  expect(estorba(mover(deNoche, 9, true))).toBe(false);
  expect(estorba(mover(deNoche, 9))).toBe(true);
});
