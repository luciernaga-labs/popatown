import { describe, expect, test } from 'vitest';
import type { Ave, Coordenada, CruzaElCielo } from '../ciudad/contrato.ts';
import { crearProyeccion, type Punto } from '../mapa/proyeccion.ts';
import { armar } from '../objetos/modelo.ts';
import { entreAves, moverAves, reunirAves } from './aves.ts';
import { duracionDelCruce, posarCruce } from './cruce.ts';
import { INVENTADA } from './inventada.ts';
import { articulaciones, emplumar } from './plumaje.ts';
import { duracionDelSalto, hayAlguien, posarAve } from './posarse.ts';

const PASO = 1 / 30;
const proyeccion = crearProyeccion([0, 0]);
const en = (x: number, z: number): Coordenada => proyeccion.aCoordenada({ x, z });
const enPlano = { alturaEn: () => 0 };
const cruza = (id: string, cambio: Partial<CruzaElCielo>, velocidad: number): Ave => ({
  ...INVENTADA,
  id,
  velocidad,
  rutina: {
    clase: 'cruza',
    cantidad: [3, 8],
    altura: [40, 50],
    cada: [20, 90],
    rumbo: 90,
    desvio: 10,
    sitios: [en(0, 0), en(500, 0)],
    llegada: 100,
    vueltas: [2, 4],
    radio: [12, 20],
    separacion: [20, 8, 5],
    quiebro: 0,
    ...cambio,
  },
});
const ciudad = {
  aves: [
    cruza('inquietas', { quiebro: 2.2, radio: [10, 15], llegada: 90 }, 9),
    cruza('derechas', { vueltas: [0, 0], llegada: 170 }, 11),
    INVENTADA,
  ],
};
const aves = reunirAves(ciudad, proyeccion, enPlano);
const LEJOS: Punto = { x: 0, z: 300 };
const visita = { ahora: LEJOS, hora: 12, segundos: PASO, quietos: false };
const estadoDe = (estados: typeof aves.inicio, id: string) => {
  const estado = estados[id];
  if (!estado) throw new Error(`Falta ${id}`);
  return estado;
};
const [posada] = aves.posadas;
if (!posada) throw new Error('Falta la que se posa');

/** Los momentos en que empieza cada pasada, y cuánto tiempo hay aves en el cielo. */
function mirar(id: string, segundos: number) {
  const empiezan: number[] = [];
  let conAves = 0;
  let estados = aves.inicio;
  for (let i = 0; i < segundos / PASO; i++) {
    const antes = estadoDe(estados, id).reloj;
    estados = moverAves(aves, estados, visita);
    const { reloj } = estadoDe(estados, id);
    if (antes < 0 && reloj >= 0) empiezan.push(i * PASO);
    if (reloj >= 0) conAves += PASO;
  }
  return { empiezan, conAves };
}

describe.each(aves.cielo)('$id', (cruzan) => {
  test('pasan de vez en cuando, sin un ritmo que se repita', () => {
    const { empiezan, conAves } = mirar(cruzan.id, 1800);
    const pausas = empiezan.slice(1).map((cuando, i) => cuando - (empiezan[i] ?? 0));
    expect(empiezan.length).toBeGreaterThan(8);
    expect(conAves).toBeLessThan(1800 * 0.65);
    expect(Math.max(...pausas) - Math.min(...pausas)).toBeGreaterThan(20);
    expect(mirar(cruzan.id, 1800).empiezan).toEqual(empiezan);
  });

  test('entran y salen lejos, sin saltos, y cada una mira hacia donde va', () => {
    for (let numero = 0; numero < 12; numero++) {
      const dura = duracionDelCruce(cruzan, numero);
      const en = (reloj: number) => posarCruce(cruzan, { numero, reloj, sitio: 0 });
      let antes = en(0);
      expect(antes.length).toBeGreaterThanOrEqual(3);
      expect(antes.length).toBeLessThanOrEqual(8);
      for (const { tamano, x, z } of [...antes, ...en(dura)]) {
        expect(tamano).toBeLessThan(0.05);
        expect(Math.hypot(x, z)).toBeGreaterThan(60);
      }
      for (let reloj = PASO; reloj < dura; reloj += PASO) {
        const ahora = en(reloj);
        for (const [i, { x, y, z, rumbo }] of ahora.entries()) {
          const previa = antes[i];
          if (!previa) throw new Error('Falta un ave');
          const [dx, dz] = [x - previa.x, z - previa.z];
          const rapidez = Math.hypot(dx, y - previa.y, dz) / PASO;
          expect(rapidez).toBeGreaterThan(2);
          expect(rapidez).toBeLessThan(22);
          expect(Math.sin(rumbo) * dx - Math.cos(rumbo) * dz).toBeGreaterThan(0);
        }
        antes = ahora;
      }
    }
  });
});

test('de noche no empieza ninguna pasada, y la que iba termina', () => {
  let estados = moverAves(
    aves,
    { ...aves.inicio, derechas: { numero: 4, reloj: 1, sitio: 0 } },
    { ...visita, hora: 21 },
  );
  for (let i = 0; i < 400 / PASO; i++) {
    estados = moverAves(aves, estados, { ...visita, hora: 21 });
  }
  for (const { id } of aves.cielo) expect(estadoDe(estados, id).reloj).toBeLessThan(0);
  expect(estadoDe(estados, 'derechas').numero).toBe(5);
  expect(estadoDe(estados, 'inquietas').numero).toBe(0);
});

test('pasan por el sitio más cercano a quien juega', () => {
  const casi = { ...aves.inicio, derechas: { numero: 0, reloj: -PASO / 2, sitio: 0 } };
  const ahora = { x: 450, z: 0 };
  expect(estadoDe(moverAves(aves, casi, { ...visita, ahora }), 'derechas').sitio).toBe(1);
});

describe('las que se posan', () => {
  test('ven venir desde más lejos a quien llega rápido, hasta dos metros más', () => {
    const percha = posada.rutina.paradas[0]?.puestos[0];
    if (!percha) throw new Error('Falta la percha');
    const sola = { ...posada, rutina: { ...posada.rutina, paradas: [{ puestos: [percha] }] } };
    const seVa = (deMas: number, rapidez?: number) =>
      hayAlguien(sola, 0, { x: percha.x + posada.rutina.susto + deMas, z: percha.z }, rapidez);
    expect(seVa(-0.1)).toBe(true);
    expect(seVa(0.1, 1.7)).toBe(false);
    expect(seVa(1.9, 6)).toBe(true);
    expect(seVa(2.1, 30)).toBe(false);
  });

  const { id } = INVENTADA;
  const enElPoste = { ...aves.inicio, [id]: { numero: 1, reloj: -15, sitio: 0 } };
  const seguir = (desde: typeof aves.inicio, segundos: number, cambio: Partial<typeof visita>) => {
    let estados = desde;
    for (let i = 0; i < segundos / PASO; i++) {
      estados = moverAves(aves, estados, { ...visita, ...cambio });
    }
    return estadoDe(estados, id);
  };

  test('pasan más tiempo escondidas que a la vista, y vuelven a salir', () => {
    let estados = aves.inicio;
    const vistos = new Set<number>();
    let aLaVista = 0;
    for (let i = 0; i < 1200 / PASO; i++) {
      estados = moverAves(aves, estados, visita);
      const estado = estadoDe(estados, id);
      vistos.add(estado.numero);
      if (posarAve(posada, estado, 0, 0).tamano > 0) aLaVista += PASO;
    }
    expect(vistos.size).toBeGreaterThan(12);
    expect(aLaVista).toBeGreaterThan(300);
    expect(aLaVista).toBeLessThan(720);
  });

  test('salen volando cuando alguien se acerca, y escondidas no se asustan', () => {
    const [, poste] = posada.rutina.paradas;
    const { x = 0, z = 0 } = poste?.puestos[0] ?? {};
    const conAlguienA = (metros: number) =>
      estadoDe(moverAves(aves, enElPoste, { ...visita, ahora: { x: x - metros, z } }), id).reloj;
    expect(conAlguienA(4)).toBe(0);
    expect(conAlguienA(8)).toBeLessThan(0);
    const escondida = { ...aves.inicio, [id]: { numero: 3, reloj: -50, sitio: 0 } };
    const debajo = moverAves(aves, escondida, { ...visita, ahora: { x: 0, z: 0 } });
    expect(estadoDe(debajo, id).reloj).toBeLessThan(0);
  });

  test('van de un puesto al otro sin saltos, y crecen al salir de entre las hojas', () => {
    for (let numero = 0; numero < 3; numero++) {
      const dura = duracionDelSalto(posada, numero);
      let antes = posarAve(posada, { numero, reloj: 0 }, 0, 0);
      expect(antes.tamano).toBe(numero === 0 ? 0 : INVENTADA.aumento);
      for (let reloj = PASO; reloj < dura + PASO; reloj += PASO) {
        const ahora = posarAve(posada, { numero, reloj }, 0, 0);
        const metros = Math.hypot(ahora.x - antes.x, ahora.y - antes.y, ahora.z - antes.z);
        expect(metros / PASO).toBeLessThan(15);
        expect(Math.abs(ahora.tamano - antes.tamano)).toBeLessThan(0.25);
        expect(Math.abs(ahora.cabeceo - antes.cabeceo)).toBeLessThan(0.4);
        const giro = ahora.rumbo - antes.rumbo;
        expect(Math.abs(Math.atan2(Math.sin(giro), Math.cos(giro)))).toBeLessThan(0.45);
        antes = ahora;
      }
      expect(antes).toEqual(posarAve(posada, { numero: numero + 1, reloj: -5 }, 0, 0));
    }
  });

  test('posadas mueven la cola de lado a lado y con pausas', () => {
    const lados = Array.from({ length: 600 }, (_, i) => {
      const { cola } = posarAve(posada, { numero: 1, reloj: -5 }, 0, i * PASO);
      expect(cola.arriba).toBe(0);
      return cola.lado;
    });
    expect(Math.max(...lados)).toBeGreaterThan(0.45);
    expect(Math.min(...lados)).toBeLessThan(-0.45);
    expect(lados.filter((lado) => Math.abs(lado) < 1e-6).length).toBeGreaterThan(120);
  });

  test('al anochecer vuelven a esconderse y no salen hasta el otro día', () => {
    const dormida = seguir(enElPoste, 60, { hora: 19 });
    expect(dormida.numero).toBe(3);
    expect(dormida.reloj).toBeLessThan(0);
    expect(seguir(enElPoste, 400, { hora: 19 })).toEqual(dormida);
    expect(seguir({ ...enElPoste, [id]: dormida }, 130, {}).numero).toBeGreaterThan(3);
  });

  test('con menos movimiento no se ven', () => {
    const quieta = seguir(enElPoste, 300, { quietos: true });
    expect(posarAve(posada, quieta, 0, 0).tamano).toBe(0);
    expect(quieta.numero).toBe(3);
  });
});

test('con menos movimiento el cielo queda vacío', () => {
  let estados: typeof aves.inicio = {
    ...aves.inicio,
    derechas: { numero: 0, reloj: 9, sitio: 0 },
  };
  for (let i = 0; i < 300 / PASO; i++) {
    estados = moverAves(aves, estados, { ...visita, quietos: true });
    for (const { id } of aves.cielo) expect(estadoDe(estados, id).reloj).toBeLessThan(0);
  }
});

describe('el cuerpo sale de las medidas', () => {
  const medir = (cuerpo: Ave['cuerpo']) => {
    const plumaje = emplumar(cuerpo, 0.8, 8);
    const { cuello, rabadilla, hombro } = articulaciones(cuerpo);
    const puntas = (piezas: typeof plumaje.cola) => partirEnPuntas(armar(piezas).posiciones);
    const zDe = (piezas: typeof plumaje.cola) => puntas(piezas).map(([, , z]) => z);
    return {
      largo:
        cuello[2] +
        Math.max(...zDe(plumaje.cabeza)) -
        rabadilla[2] -
        Math.min(...zDe(plumaje.cola)),
      alas: 2 * (hombro[0] + Math.max(...puntas(plumaje.alaIzquierda).map(([x]) => x))),
    };
  };

  test.each(['recta', 'horqueta', 'raquetas'] as const)('con la cola %s', (forma) => {
    const { cuerpo } = INVENTADA;
    const { largo, alas } = medir({ ...cuerpo, cola: { ...cuerpo.cola, forma } });
    expect(largo / cuerpo.largo).toBeCloseTo(1, 1);
    expect(alas).toBeCloseTo(cuerpo.envergadura, 2);
  });
});

const partirEnPuntas = (posiciones: readonly number[]) =>
  Array.from(
    { length: posiciones.length / 3 },
    (_, i) =>
      [posiciones[i * 3] ?? 0, posiciones[i * 3 + 1] ?? 0, posiciones[i * 3 + 2] ?? 0] as const,
  );

test('entre dos pasos se mezclan, menos cuando cambia la pasada', () => {
  const uno = (numero: number, reloj: number) => ({ a: { numero, reloj, sitio: 0 } });
  expect(entreAves(uno(1, 2), uno(1, 3), 0.5)).toEqual(uno(1, 2.5));
  expect(entreAves(uno(1, 9), uno(2, -30), 0.5)).toEqual(uno(2, -30));
  expect(entreAves(uno(1, -0.01), uno(1, 0), 0.5)).toEqual(uno(1, 0));
});
