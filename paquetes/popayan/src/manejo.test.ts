import {
  avanzar,
  bajarse,
  carroAlAlcance,
  circulosDe,
  crearAzar,
  crearCalles,
  crearChoques,
  crearChoquesDeCarro,
  crearMundo,
  crearProyeccion,
  crearRelieve,
  dondeVa,
  type Mundo,
  type Parqueado,
  type Pose,
  parquear,
  RADIO_JUGADOR,
  reunirEstorbos,
  subirse,
} from '@popatown/core';
import { describe, expect, test } from 'vitest';
import { popayan } from './index.ts';

const proyeccion = crearProyeccion(popayan.origen);
const relieve = crearRelieve(popayan, proyeccion);
const choques = crearChoques(reunirEstorbos(popayan, relieve, proyeccion));
const deCarro = crearChoquesDeCarro(relieve, choques);
const calles = crearCalles(popayan, proyeccion);
const { trafico } = popayan;
if (!calles || !trafico) throw new Error('Popayán se quedó sin carros');
const { red, vehiculos } = calles;
const parqueados = parquear(calles, trafico, deCarro);
const manejo = { choques: deCarro, inicio: parqueados };
const solo = { choques, manejo, calles };
/** Sin nadie más en la calle. */
const vacia = (() => {
  const { circulacion: _, ...mundo } = crearMundo(popayan, solo);
  return mundo;
})();

const medidasDe = (vehiculo: string) => {
  const { largo = 0, ancho = 0 } = vehiculos[vehiculo] ?? {};
  return { largo, ancho };
};
/** Metros entre los bordes de dos carros. Negativo si se montan. */
const separacion = (a: Pose, deA: string, b: Pose, deB: string) => {
  const [una, otra] = [medidasDe(deA), medidasDe(deB)];
  if (Math.hypot(a.x - b.x, a.z - b.z) > (una.largo + otra.largo) / 2 + 1) return 1;
  const suyos = circulosDe(b, otra.largo, otra.ancho);
  const lejos = circulosDe(a, una.largo, una.ancho).flatMap((p) =>
    suyos.map((q) => Math.hypot(p.x - q.x, p.z - q.z)),
  );
  return Math.min(...lejos) - (una.ancho + otra.ancho) / 2;
};
const enCarro = (mundo: Mundo, { id, vehiculo, tono, x, z, rumbo }: Parqueado): Mundo => ({
  ...mundo,
  jugador: { x, z, rumbo, carro: { id, vehiculo, tono, velocidad: 0, timon: 0 } },
  parqueados: mundo.parqueados.filter((otro) => otro.id !== id),
});
const pedir = (adelante: number, lado: number, correr = false) => ({
  adelante,
  lado,
  correr,
  rumbo: 0,
});
const estaEnLaCalzada = ({ jugador }: Mundo) => {
  const { largo, ancho } = medidasDe(jugador.carro?.vehiculo ?? '');
  return circulosDe(jugador, largo, ancho).every((en) => deCarro.cabe(en, ancho / 2 - 0.01));
};
/** Si con algún pedal y algún giro anda un buen pedazo en dos segundos. */
const puedeSalir = (mundo: Mundo) =>
  [1, -1].some((adelante) =>
    [0, 1, -1].some((lado) => {
      let luego = mundo;
      for (let i = 0; i < 120; i++) luego = avanzar(luego, pedir(adelante, lado), solo);
      const { x, z } = luego.jugador;
      return Math.hypot(x - mundo.jugador.x, z - mundo.jugador.z) > 2;
    }),
  );
const cercaDelParque = parqueados.toSorted(
  (a, b) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z),
)[0];
if (!cercaDelParque) throw new Error('No hay carros parqueados');

describe('los carros parqueados', () => {
  test('hay bastantes, ninguno se toca con otro y todos van sobre la calzada', () => {
    expect(parqueados.length).toBeGreaterThan(150);
    expect(Math.hypot(cercaDelParque.x, cercaDelParque.z)).toBeLessThan(150);
    for (const [i, uno] of parqueados.entries()) {
      expect(relieve.alturaEn(uno) - relieve.terrenoEn(uno)).toBeCloseTo(-0.15);
      for (const otro of parqueados.slice(i + 1)) {
        expect(separacion(uno, uno.vehiculo, otro, otro.vehiculo)).toBeGreaterThan(0.5);
      }
    }
  });

  test('ningún carro ni moto que pase por su calle los toca', () => {
    for (const [i, { desde, hasta, largo }] of red.tramos.entries()) {
      const [a, b] = [red.nodos[desde], red.nodos[hasta]];
      if (!a || !b) continue;
      const cerca = parqueados.filter(
        ({ x, z }) => Math.hypot(x - a.x, z - a.z) + Math.hypot(x - b.x, z - b.z) < largo + 12,
      );
      if (cerca.length === 0) continue;
      for (let avance = 0; avance < largo; avance += 0.5) {
        for (const vehiculo of ['buseta', 'motoDeAfan']) {
          const pasa = dondeVa(red, [i], avance, vehiculos[vehiculo]?.adelanta);
          for (const uno of cerca) {
            expect(separacion(pasa, vehiculo, uno, uno.vehiculo)).toBeGreaterThan(0.08);
          }
        }
      }
    }
  });

  test('de cualquiera se puede salir manejando', () => {
    const encerrados = parqueados.filter((uno) => {
      // Uno por uno tardaría mucho y las cuadras se repiten.
      if (uno.id % 5 !== 0) return false;
      return ![1, -1].some((lado) => {
        let mundo = enCarro(vacia, uno);
        let lejos = 0;
        for (let paso = 0; paso < 60 * 20; paso++) {
          // Como cualquiera: tuerce hacia la calle, se endereza en el carril y, si se arrima, retrocede.
          const { x, z, rumbo } = mundo.jugador;
          const [dx, dz] = [x - uno.x, z - uno.z];
          const corrido = (dx * Math.cos(uno.rumbo) + dz * Math.sin(uno.rumbo)) * lado;
          const busca = corrido < 2 ? 0.7 * lado : 0;
          const falta = Math.sin(uno.rumbo + busca - rumbo) * 4;
          const atras = paso % 240 > 190;
          mundo = avanzar(mundo, pedir(atras ? -1 : 0.3, atras ? -falta : falta), solo);
          lejos = Math.max(lejos, Math.hypot(dx, dz));
        }
        return lejos > 6;
      });
    });
    expect(encerrados.map(({ id }) => id)).toEqual([]);
  });
});

describe('al manejar', () => {
  test('diez minutos sin rumbo: no se sale de la calzada, no se mete en nada ni queda atrapado', () => {
    const azar = crearAzar(2, 'paseo', 'en carro');
    let mundo = enCarro(vacia, cercaDelParque);
    let [adelante, lado] = [1, 0];
    let desde: Pose = mundo.jugador;
    const visitados = new Set<string>();
    for (let i = 1; i <= 36_000; i++) {
      if (i % 45 === 0) [adelante, lado] = [azar() < 0.8 ? 1 : -1, azar() * 2 - 1];
      mundo = avanzar(mundo, pedir(adelante, lado, azar() < 0.5), solo);
      if (i % 20 === 0) expect(estaEnLaCalzada(mundo)).toBe(true);
      const { x, z } = mundo.jugador;
      visitados.add(`${Math.round(x / 10)},${Math.round(z / 10)}`);
      if (i % 1200 !== 0) continue;
      if (Math.hypot(x - desde.x, z - desde.z) < 2) expect(puedeSalir(mundo)).toBe(true);
      desde = mundo.jugador;
    }
    expect(visitados.size).toBeGreaterThan(20);
  }, 60_000);

  test.each([
    ['el anillo del parque', { x: 79.3, z: -56 }, { x: 0, z: 0 }],
    ['la subida de la Ermita', { x: 318, z: 150 }, { x: 375, z: 167 }],
  ])('no entra a %s', (_, sale, hacia) => {
    const cerca = red.sitios.toSorted(
      (a, b) => Math.hypot(a.x - sale.x, a.z - sale.z) - Math.hypot(b.x - sale.x, b.z - sale.z),
    );
    let probados = 0;
    for (const { x, z } of cerca.slice(0, 12)) {
      const rumbo = Math.atan2(hacia.x - x, z - hacia.z);
      let mundo = enCarro(vacia, { ...cercaDelParque, x, z, rumbo });
      if (!estaEnLaCalzada(mundo)) continue;
      probados++;
      for (let paso = 0; paso < 60 * 8; paso++) {
        const { jugador } = mundo;
        const quiere = Math.atan2(hacia.x - jugador.x, jugador.z - hacia.z);
        const falta = Math.sin(quiere - jugador.rumbo);
        mundo = avanzar(mundo, pedir(1, falta * 3, true), solo);
      }
      expect(estaEnLaCalzada(mundo)).toBe(true);
      expect(Math.hypot(mundo.jugador.x - hacia.x, mundo.jugador.z - hacia.z)).toBeGreaterThan(25);
    }
    expect(probados).toBeGreaterThan(0);
  });

  test('frena antes de quien cruza, aunque vaya con toda, y sigue cuando se quita', () => {
    // Una recta larga: alguien se para a 30 m.
    const tramo = red.tramos.findIndex(({ nombre, largo }) => nombre === 'Carrera 6' && largo > 90);
    const pose = dondeVa(red, [tramo], 15);
    const alguien = dondeVa(red, [tramo], 45);
    let mundo = enCarro(vacia, { ...cercaDelParque, ...pose });
    const pasos = (cuantos: number, gente: Pose[]) => {
      for (let i = 0; i < cuantos; i++) {
        const lado = Math.sin(pose.rumbo - mundo.jugador.rumbo) * 3;
        mundo = avanzar(mundo, pedir(1, lado, true), solo, { gente });
      }
    };
    const { largo } = medidasDe('compacto');
    const falta = () => Math.hypot(alguien.x - mundo.jugador.x, alguien.z - mundo.jugador.z);
    pasos(60 * 8, [alguien]);
    expect(falta() - largo / 2).toBeGreaterThan(0.5);
    expect(falta() - largo / 2).toBeLessThan(2);
    expect(mundo.jugador.carro?.velocidad).toBeLessThan(0.3);
    pasos(60 * 3, []);
    expect(mundo.jugador.carro?.velocidad).toBeGreaterThan(5);
  });

  test('entre el tráfico nadie se toca, ni con el carro andando ni donde quede', () => {
    const azar = crearAzar(4, 'paseo', 'en carro con tráfico');
    let mundo = enCarro(crearMundo(popayan, solo), cercaDelParque);
    let [adelante, lado] = [1, 0];
    let peor = 1;
    let pegado = 0;
    const mirar = () => {
      const { jugador, circulacion, parqueados: quietos } = mundo;
      const { carro } = jugador;
      const propios = [
        ...(carro ? [{ ...jugador, vehiculo: carro.vehiculo }] : []),
        ...quietos.filter(({ movido }) => movido),
      ];
      for (const { vehiculo, ruta, avance, espera } of circulacion?.carros ?? []) {
        if (espera > 0) continue;
        const pose = dondeVa(red, ruta, avance, vehiculos[vehiculo]?.adelanta);
        for (const uno of propios) {
          const hay = separacion(pose, vehiculo, uno, uno.vehiculo);
          peor = Math.min(peor, hay);
          if (hay < 1) pegado++;
        }
      }
    };
    for (let i = 1; i <= 60 * 60 * 4; i++) {
      if (i % 60 === 0) [adelante, lado] = [azar() < 0.75 ? 1 : -1, (azar() * 2 - 1) ** 3];
      mundo = avanzar(mundo, pedir(adelante, lado), solo);
      if (i % 6 === 0) mirar();
    }
    const abajo = bajarse(mundo, solo);
    expect(abajo.jugador.carro).toBeUndefined();
    mundo = abajo;
    for (let i = 1; i <= 60 * 60; i++) {
      mundo = avanzar(mundo, pedir(0, 0), solo);
      if (i % 6 === 0) mirar();
    }
    expect(pegado).toBeGreaterThan(0);
    expect(peor).toBeGreaterThan(0);
  }, 90_000);
});

test('se baja en un sitio libre, el carro queda ahí y se puede volver a subir', () => {
  const azar = crearAzar(7, 'paseo', 'bajarse');
  let mundo = enCarro(vacia, cercaDelParque);
  let bajadas = 0;
  for (let i = 1; i <= 60 * 60 * 5; i++) {
    const lado = Math.sin(i / 90) * azar();
    mundo = avanzar(mundo, pedir(i % 400 > 300 ? -1 : 1, lado), solo);
    if (i % 300 !== 0) continue;
    const antes = mundo.jugador;
    const abajo = bajarse(mundo, solo);
    expect(abajo.jugador.carro).toBeUndefined();
    bajadas++;
    expect(choques.cabe(abajo.jugador, RADIO_JUGADOR)).toBe(true);
    const dejado = abajo.parqueados.at(-1);
    expect(dejado).toMatchObject({ x: antes.x, z: antes.z, rumbo: antes.rumbo, movido: true });
    // Puede caminar: no quedó encerrado entre el carro y un muro.
    const sale = [0, 1, 2, 3, 4, 5, 6, 7].some((k) => {
      const orden = { adelante: 1, lado: 0, correr: false, rumbo: (k * Math.PI) / 4 };
      const { x, z } = avanzar(abajo, orden, solo).jugador;
      return Math.hypot(x - abajo.jugador.x, z - abajo.jugador.z) > 0.02;
    });
    expect(sale).toBe(true);
    expect(carroAlAlcance(abajo, solo)).toBeDefined();
    mundo = subirse(abajo, solo);
    expect(mundo.jugador.carro).toBeDefined();
    expect(mundo.parqueados).toHaveLength(parqueados.length - 1);
  }
  expect(bajadas).toBe(60);
}, 60_000);

describe('un carro del tráfico', () => {
  /** Alguien que pasa andando cerca del jugador, y dónde va. */
  const [mundo, pasa] = (() => {
    let mundo = crearMundo(popayan, solo);
    mundo = { ...mundo, jugador: { x: 85, z: -75, rumbo: 0 } };
    for (let i = 0; i < 12_000; i++) {
      mundo = avanzar(mundo, pedir(0, 0), solo);
      for (const { id, vehiculo, ruta, avance, espera, marcha } of mundo.circulacion?.carros ??
        []) {
        if (espera > 0 || marcha < 5 || medidasDe(vehiculo).ancho < 1.5) continue;
        const pose = dondeVa(red, ruta, avance);
        if (Math.hypot(pose.x - 85, pose.z + 75) < 20) return [mundo, { ...pose, id, vehiculo }];
      }
    }
    throw new Error('No pasó ningún carro');
  })();
  /** Lo que hace tras un par de segundos con un carro mío puesto ahí, visto desde él. */
  const conUnoEn = (adelante: number, derecha: number, giro: number) => {
    const { x, z, rumbo, id, vehiculo } = pasa;
    const [sen, cos] = [Math.sin(rumbo), Math.cos(rumbo)];
    const mio = {
      x: x + sen * adelante + cos * derecha,
      z: z - cos * adelante + sen * derecha,
      rumbo: rumbo + giro,
    };
    let luego = enCarro(mundo, { ...cercaDelParque, ...mio });
    for (let i = 0; i < 120; i++) luego = avanzar(luego, pedir(0, 0), solo);
    const suyo = luego.circulacion?.carros.find((otro) => otro.id === id);
    if (!suyo) throw new Error('Se fue');
    const hay = separacion(dondeVa(red, suyo.ruta, suyo.avance), vehiculo, mio, 'compacto');
    return { marcha: suyo.marcha, hay };
  };

  test.each([
    ['de frente', 5.5, 0, 0],
    ['a medio meter y ladeado', 5, 1.4, 0],
    ['atravesado', 5, 1.5, -0.8],
  ])('se detiene ante el mío %s', (_, adelante, derecha, giro) => {
    const { marcha, hay } = conUnoEn(adelante, derecha, giro);
    expect(marcha).toBeLessThan(0.3);
    expect(hay).toBeGreaterThan(0);
  });

  test.each([
    ['en la cola', -4.8, 0, 0],
    ['al costado', 0, 2.1, 0],
  ])('sigue si lo tiene %s', (_, adelante, derecha, giro) => {
    expect(conUnoEn(adelante, derecha, giro).marcha).toBeGreaterThan(1);
  });
});
