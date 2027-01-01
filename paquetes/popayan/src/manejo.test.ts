import {
  alAlcance,
  avanzar,
  bajarse,
  circulosDe,
  crearArriba,
  crearAzar,
  crearCalles,
  crearChoques,
  crearChoquesDeCalzada,
  crearFirme,
  crearMundo,
  crearProyeccion,
  crearRelieve,
  dondeVa,
  enElCarril,
  type Mundo,
  type Parqueado,
  type Pose,
  parquear,
  ponerALaMano,
  RADIO_JUGADOR,
  reunirEstorbos,
  subirse,
} from '@popatown/core';
import { describe, expect, test } from 'vitest';
import { popayan } from './index.ts';

const proyeccion = crearProyeccion(popayan.origen);
const relieve = crearRelieve(popayan, proyeccion);
const choques = crearChoques(reunirEstorbos(popayan, relieve, proyeccion));
const deCarro = crearChoquesDeCalzada(relieve, choques);
const calles = crearCalles(popayan, proyeccion);
const firme = crearFirme(relieve);
const { trafico } = popayan;
if (!calles || !trafico) throw new Error('Popayán se quedó sin carros');
const { red, vehiculos } = calles;
const parqueados = parquear(calles, trafico, deCarro);
const manejo = { firme, inicio: parqueados };
const arriba = crearArriba(relieve);
if (!arriba) throw new Error('Popayán se quedó sin puentes');
const solo = { choques, arriba, manejo, calles };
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
/** Que ninguna parte esté metida en un muro, un árbol, una banca o una baranda. */
const cabeEntero = ({ jugador }: Mundo) => {
  const { largo, ancho } = medidasDe(jugador.carro?.vehiculo ?? '');
  return circulosDe(jugador, largo, ancho).every((en) =>
    (arriba.quedaArriba(en, jugador.arriba === true) ? arriba.choques : choques).cabe(
      en,
      ancho / 2 - 0.01,
    ),
  );
};
/** Maneja derecho hacia un punto hasta quedar a esos metros, y dice por dónde pasó. */
const irA = (mundo: Mundo, { x, z }: { x: number; z: number }, cerca: number, segundos: number) => {
  const pasos = [mundo];
  for (let paso = 0; paso < 60 * segundos; paso++) {
    const { jugador } = mundo;
    if (Math.hypot(jugador.x - x, jugador.z - z) < cerca) break;
    const falta = Math.sin(Math.atan2(x - jugador.x, jugador.z - z) - jugador.rumbo);
    mundo = avanzar(mundo, pedir(0.5, falta * 3), solo);
    pasos.push(mundo);
  }
  const { jugador } = mundo;
  return { mundo, pasos, falta: Math.hypot(jugador.x - x, jugador.z - z) };
};
/** Si maniobrando un rato anda un buen pedazo, como quien saca el carro de un sitio apretado. */
const puedeSalir = (mundo: Mundo) => {
  const azar = crearAzar(1, 'paseo', 'salir');
  const maniobras = [
    ...[1, -1].flatMap((adelante) => [0, 1, -1].map((lado) => () => pedir(adelante, lado))),
    () => pedir(azar() < 0.5 ? 1 : -1, azar() * 2 - 1),
  ];
  return maniobras.some((maniobra) => {
    let luego = mundo;
    let orden = maniobra();
    for (let i = 1; i < 60 * 40; i++) {
      if (i % 40 === 0) orden = maniobra();
      luego = avanzar(luego, orden, solo);
      const { x, z } = luego.jugador;
      if (Math.hypot(x - mundo.jugador.x, z - mundo.jugador.z) > 3) return true;
    }
    return false;
  });
};
const esMoto = ({ vehiculo }: Parqueado) => vehiculos[vehiculo]?.clase === 'moto';
const alParque = parqueados.toSorted((a, b) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z));
const cercaDelParque = alParque.find((uno) => !esMoto(uno));
const moto = alParque.find(esMoto);
if (!cercaDelParque || !moto) throw new Error('No hay carros o motos parqueados');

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
  test.each([
    ['en carro', cercaDelParque],
    ['en moto', moto],
  ])(
    'diez minutos sin rumbo %s: anda por donde sea, no se mete en nada ni queda atrapado',
    (_, suyo) => {
      const azar = crearAzar(2, 'paseo', 'en carro');
      let mundo = enCarro(vacia, suyo);
      let [adelante, lado] = [1, 0];
      let desde: Pose = mundo.jugador;
      const visitados = new Set<string>();
      let fuera = 0;
      for (let i = 1; i <= 36_000; i++) {
        if (i % 45 === 0) [adelante, lado] = [azar() < 0.8 ? 1 : -1, azar() * 2 - 1];
        mundo = avanzar(mundo, pedir(adelante, lado, azar() < 0.5), solo);
        if (i % 20 === 0) {
          const { x, z } = mundo.jugador;
          expect(cabeEntero(mundo), `${x}, ${z}`).toBe(true);
          if (!estaEnLaCalzada(mundo)) fuera++;
        }
        const { x, z } = mundo.jugador;
        visitados.add(`${Math.round(x / 10)},${Math.round(z / 10)}`);
        if (i % 1200 !== 0) continue;
        if (Math.hypot(x - desde.x, z - desde.z) < 2)
          expect(puedeSalir(mundo), JSON.stringify(mundo.jugador)).toBe(true);
        desde = mundo.jugador;
      }
      expect(visitados.size).toBeGreaterThan(20);
      expect(fuera).toBeGreaterThan(100);
    },
    60_000,
  );

  test.each([
    ['la moto', moto],
    ['el carro', cercaDelParque],
  ])(
    '%s entra al anillo por la esquina de la Torre del Reloj y cruza el parque de lado a lado',
    (_, suyo) => {
      const esquina = { x: -69, z: 36 };
      const camino = (
        [
          [-60, 35.5],
          [-54, 29.5],
          [-45, 20.5],
          [-36, 11.5],
          [-30, 5.5],
          [-26, 0],
          [-22, -0.3],
          [-17, -0.3],
          [-10, 0.5],
          [4, 3],
          [10, -0.5],
          [16, -6.5],
          [25, -12.5],
          [34, -15.5],
          [43, -15.5],
          [52, -20],
        ] as const
      ).map(([x, z]) => ({ x, z }));
      let mundo = enCarro(vacia, { ...suyo, ...esquina, rumbo: Math.PI / 2 });
      expect(relieve.alturaEn(mundo.jugador) - relieve.terrenoEn(mundo.jugador)).toBeCloseTo(-0.15);
      for (const meta of camino) {
        const { mundo: llega, pasos, falta } = irA(mundo, meta, 2.5, 12);
        expect(falta, `${meta.x}, ${meta.z}`).toBeLessThan(2.5);
        expect(pasos.every(cabeEntero)).toBe(true);
        mundo = llega;
      }
    },
  );

  test('la moto sube por la calle de la Ermita, que es peatonal', () => {
    const inicio = enCarro(vacia, { ...moto, x: 318, z: 150, rumbo: Math.PI / 2 });
    const { mundo: abajo } = irA(inicio, { x: 332, z: 154 }, 2, 12);
    const { mundo, falta } = irA(abajo, { x: 372, z: 166 }, 2, 20);
    expect(falta).toBeLessThan(2);
    expect(mundo.jugador.arriba).toBeUndefined();
  });

  test('sube al andén y vuelve a bajar sin quedarse pegado, entre de frente o ladeado', () => {
    const arribaDe = (en: { x: number; z: number }) =>
      relieve.alturaEn(en) - relieve.terrenoEn(en) > -0.05;
    const despejada = { ...vacia, parqueados: [] };
    let probados = 0;
    for (const { x, z, tramo } of red.sitios.filter((_, i) => i % 9 === 0)) {
      const rumbo = Math.atan2(red.tramos[tramo]?.rumbo.x ?? 0, -(red.tramos[tramo]?.rumbo.z ?? 0));
      for (const giro of [0.35, 1.5, -0.35, -1.5]) {
        const hacia = rumbo + giro;
        const lejos = Math.abs(giro) < 1 ? 11 : 5;
        const meta = { x: x + Math.sin(hacia) * lejos, z: z - Math.cos(hacia) * lejos };
        const antes = {
          x: x + Math.sin(hacia) * (lejos - 2),
          z: z - Math.cos(hacia) * (lejos - 2),
        };
        if (!deCarro.cabe({ x, z }, 1.6) || !arribaDe(antes) || !choques.cabe(meta, 1)) continue;
        if (choques.alcance({ x, z }, meta, 0.8) < lejos) continue;
        const quieta = { ...moto, x, z, rumbo: hacia };
        const sube = irA(enCarro(despejada, quieta), meta, 1.5, 8);
        const sitio = `${x.toFixed(0)}, ${z.toFixed(0)} a ${giro}`;
        expect(sube.falta, sitio).toBeLessThan(1.5);
        expect(
          sube.pasos.some(({ jugador }) => arribaDe(jugador)),
          sitio,
        ).toBe(true);
        const baja = irA(
          enCarro(despejada, { ...quieta, ...meta, rumbo: hacia + Math.PI }),
          { x, z },
          1.5,
          8,
        );
        expect(baja.falta, sitio).toBeLessThan(1.5);
        expect(
          baja.pasos.every(({ jugador }) => arribaDe(jugador)),
          sitio,
        ).toBe(false);
        probados++;
      }
    }
    expect(probados).toBeGreaterThan(40);
  }, 60_000);

  test.each((popayan.puentes ?? []).map(({ id, eje }) => [id, eje] as const))(
    'la moto cruza %s por encima, en las dos direcciones',
    (_, eje) => {
      const puntos = eje.map(({ en }) => proyeccion.aMetros(en));
      for (const ida of [puntos, puntos.toReversed()]) {
        const [a, b] = ida;
        if (!a || !b) throw new Error('El puente no tiene eje');
        const rumbo = Math.atan2(b.x - a.x, a.z - b.z);
        // Desde antes de la entrada, a la altura del suelo.
        const desde = { x: a.x - Math.sin(rumbo) * 4, z: a.z + Math.cos(rumbo) * 4, rumbo };
        let mundo = enCarro(vacia, { ...moto, ...desde });
        let porEncima = 0;
        for (const meta of ida) {
          const { mundo: llega, pasos, falta } = irA(mundo, meta, 1.2, 30);
          expect(falta, `${meta.x}, ${meta.z}`).toBeLessThan(1.2);
          const alturas = pasos.map(({ jugador }) => relieve.alturaEn(jugador, jugador.arriba));
          const saltos = alturas.slice(1).map((alto, i) => Math.abs(alto - (alturas[i] ?? alto)));
          expect(Math.max(0, ...saltos)).toBeLessThan(0.45);
          porEncima += pasos.filter(({ jugador }) => jugador.arriba).length;
          mundo = llega;
        }
        expect(porEncima).toBeGreaterThan(60);
      }
    },
  );

  test('en el pasto va más despacio que en la calle', () => {
    const conFirme = (ritmo: number) => {
      const parejo = { alturaEn: () => 0, ritmoEn: () => ritmo };
      const entorno = {
        ...solo,
        arriba: undefined,
        choques: crearChoques({ muros: [], postes: [] }),
        manejo: { ...manejo, firme: parejo },
      };
      let mundo = enCarro(vacia, { ...moto, x: 0, z: 0, rumbo: 0 });
      for (let i = 0; i < 60 * 6; i++) mundo = avanzar(mundo, pedir(1, 0), entorno);
      return mundo.jugador.carro?.velocidad ?? 0;
    };
    expect(conFirme(0.65)).toBeCloseTo(conFirme(1) * 0.65, 1);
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
  });
});

test('la moto dobla más cerrado que el carro y arranca antes', () => {
  const tramo = red.tramos.findIndex(({ nombre, largo }) => nombre === 'Carrera 6' && largo > 90);
  const metros = [cercaDelParque, moto].map((suyo) => {
    let mundo = enCarro(vacia, { ...suyo, ...dondeVa(red, [tramo], 15) });
    const { x, z } = mundo.jugador;
    for (let i = 0; i < 60 * 2; i++) mundo = avanzar(mundo, pedir(1, 0, true), solo);
    return Math.hypot(mundo.jugador.x - x, mundo.jugador.z - z);
  });
  expect(metros[1]).toBeGreaterThan((metros[0] ?? 0) + 2);
});

describe('los monopatines', () => {
  const quietos = ponerALaMano(trafico, proyeccion, parqueados.length).filter(
    ({ vehiculo }) => vehiculos[vehiculo]?.clase === 'monopatin',
  );
  const conellos = { ...solo, manejo: { firme, inicio: [...parqueados, ...quietos] } };
  const inicio = (() => {
    const { circulacion: _, ...mundo } = crearMundo(popayan, conellos);
    return mundo;
  })();
  const alLado = (uno: Parqueado) =>
    [0, 1, 2, 3, 4, 5, 6, 7]
      .map((k) => (k * Math.PI) / 4)
      .map((giro) => ({ x: uno.x + Math.cos(giro) * 1.2, z: uno.z + Math.sin(giro) * 1.2 }))
      .find((en) => choques.cabe(en, RADIO_JUGADOR));
  const montar = (mundo: Mundo, id: number, mira = 0) =>
    subirse(
      mundo,
      conellos,
      alAlcance(mundo, conellos).find((uno) => uno.id === id),
      mira,
    );

  test('hay uno cerca de donde se entra, y todos están en un sitio plano y libre', () => {
    expect(quietos.length).toBeGreaterThan(3);
    const { x, z } = inicio.jugador;
    expect(Math.min(...quietos.map((uno) => Math.hypot(uno.x - x, uno.z - z)))).toBeLessThan(8);
    for (const uno of quietos) {
      const sitio = `${uno.x.toFixed(0)}, ${uno.z.toFixed(0)}`;
      expect(choques.cabe(uno, 0.5), sitio).toBe(true);
      const alturas = [-0.5, 0.5].flatMap((d) => [
        relieve.alturaEn({ x: uno.x + d, z: uno.z }),
        relieve.alturaEn({ x: uno.x, z: uno.z + d }),
      ]);
      expect(Math.max(...alturas) - Math.min(...alturas), sitio).toBeLessThan(0.12);
      const parado = alLado(uno);
      expect(parado, sitio).toBeDefined();
      const encima = montar({ ...inicio, jugador: { ...uno, ...parado, rumbo: 0 } }, uno.id);
      expect(encima.jugador.monopatin?.id, sitio).toBe(uno.id);
    }
  });

  test('queda donde uno lo deja, y de ahí se vuelve a tomar', () => {
    const [uno] = quietos;
    const parado = uno && alLado(uno);
    if (!parado) throw new Error('Falta el de la entrada');
    const azar = crearAzar(5, 'paseo', 'bajarse del monopatín');
    let mundo = montar({ ...inicio, jugador: { ...parado, rumbo: 0 } }, uno.id);
    let rumbo = 0;
    for (let i = 1; i <= 60 * 60 * 5; i++) {
      if (i % 80 === 0) rumbo = azar() * Math.PI * 2;
      mundo = avanzar(mundo, { ...pedir(1, 0, true), rumbo }, conellos);
      if (i % 300 !== 0) continue;
      const { x, z } = mundo.jugador;
      const abajo = bajarse(mundo, conellos);
      expect(abajo.jugador.monopatin).toBeUndefined();
      expect(choques.cabe(abajo.jugador, RADIO_JUGADOR - 0.01)).toBe(true);
      expect(abajo.parqueados.at(-1)).toMatchObject({ x, z, id: uno.id, movido: true });
      expect(abajo.parqueados).toHaveLength(inicio.parqueados.length);
      const sale = [0, 1, 2, 3, 4, 5, 6, 7].some((k) => {
        let luego = abajo;
        const orden = { ...pedir(1, 0), rumbo: (k * Math.PI) / 4 };
        for (let paso = 0; paso < 60; paso++) luego = avanzar(luego, orden, conellos);
        return Math.hypot(luego.jugador.x - x, luego.jugador.z - z) > 1;
      });
      expect(sale).toBe(true);
      mundo = montar(abajo, uno.id, rumbo);
      expect(mundo.jugador.monopatin?.id).toBe(uno.id);
    }
  });

  test('de lejos no se alcanza, y yendo en uno no se toma otro', () => {
    const [uno, otro] = quietos;
    if (!uno || !otro) throw new Error('Faltan monopatines');
    expect(
      alAlcance({ ...inicio, jugador: { x: uno.x + 4, z: uno.z, rumbo: 0 } }, conellos),
    ).toEqual([]);
    const parado = { ...alLado(otro), rumbo: 0 };
    const encima = { ...inicio.jugador, ...parado, monopatin: { ...uno, velocidad: 0 } };
    expect(alAlcance({ ...inicio, jugador: encima }, conellos)).toEqual([]);
  });
});

test.each([
  ['el carro', cercaDelParque],
  ['la moto', moto],
])(
  'se baja en un sitio libre, %s queda ahí y se puede volver a subir',
  (_, suyo) => {
    const azar = crearAzar(7, 'paseo', 'bajarse');
    let mundo = enCarro(vacia, suyo);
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
      const otraVez = alAlcance(abajo, solo).find(({ id }) => id === suyo.id);
      mundo = subirse(abajo, solo, otraVez, 0);
      expect(mundo.jugador.carro).toBeDefined();
      expect(mundo.parqueados).toHaveLength(parqueados.length - 1);
    }
    expect(bajadas).toBe(60);
  },
  60_000,
);

describe('en la glorieta y la avenida', () => {
  const anillo = red.tramos.flatMap(({ prioridad }, i) => (prioridad ? [i] : []));
  const vuelta = [anillo[0] ?? -1];
  for (;;) {
    const sigue = red.tramos[vuelta.at(-1) ?? -1]?.siguientes.find((i) => anillo.includes(i));
    if (sigue === undefined || sigue === vuelta[0]) break;
    vuelta.push(sigue);
  }
  const largo = vuelta.reduce((suma, i) => suma + (red.tramos[i]?.largo ?? 0), 0);
  const centro = (() => {
    const nodos = vuelta.flatMap((i) => red.nodos[red.tramos[i]?.desde ?? -1] ?? []);
    const suma = (cual: 'x' | 'z') => nodos.reduce((van, nodo) => van + nodo[cual], 0);
    return { x: suma('x') / nodos.length, z: suma('z') / nodos.length };
  })();
  /** Sigue el carril como quien maneja: apunta unos metros más adelante. */
  const darVueltas = (inicio: Mundo, segundos: number, mirar: (mundo: Mundo) => void) => {
    const puntos = Array.from({ length: Math.ceil(largo) }, (_, i) => dondeVa(red, vuelta, i));
    let mundo = enCarro(inicio, { ...cercaDelParque, ...dondeVa(red, vuelta, 10) });
    let [va, metros] = [10, 0];
    for (let paso = 0; paso < 60 * segundos; paso++) {
      const { x, z, rumbo } = mundo.jugador;
      while (true) {
        const sigue = puntos[(va + 1) % puntos.length];
        const aqui = puntos[va % puntos.length];
        if (!sigue || !aqui) break;
        if (Math.hypot(sigue.x - x, sigue.z - z) > Math.hypot(aqui.x - x, aqui.z - z)) break;
        va++;
        metros++;
      }
      const meta = puntos[(va + 5) % puntos.length] ?? centro;
      const falta = Math.sin(Math.atan2(meta.x - x, z - meta.z) - rumbo);
      mundo = avanzar(mundo, pedir(0.7, falta * 3), solo);
      mirar(mundo);
    }
    return metros / puntos.length;
  };

  test('no hay parqueados en la glorieta ni pegados a una cebra', () => {
    expect(anillo.length).toBeGreaterThan(8);
    const cebras = calles.cebras ?? [];
    expect(cebras.length).toBeGreaterThan(5);
    const mal = parqueados.filter((uno) => {
      const { largo, ancho } = medidasDe(uno.vehiculo);
      if (Math.hypot(uno.x - centro.x, uno.z - centro.z) < 24) return true;
      return circulosDe(uno, largo, ancho).some(({ x, z }) =>
        cebras.some(({ a, b, ancho: franja }) => {
          const mide = Math.hypot(b.x - a.x, b.z - a.z);
          const [ux, uz] = [(b.x - a.x) / mide, (b.z - a.z) / mide];
          const t = Math.min(Math.max((x - a.x) * ux + (z - a.z) * uz, 0), mide);
          return Math.hypot(x - a.x - ux * t, z - a.z - uz * t) < franja / 2 + ancho / 2 + 3;
        }),
      );
    });
    expect(mal.map(({ id }) => id)).toEqual([]);
  });

  test('en cada calle de dos filas caben las dos en la calzada', () => {
    const dobles = red.tramos.flatMap(({ dosFilas, largo }, i) => (dosFilas ? [{ i, largo }] : []));
    expect(dobles.length).toBeGreaterThan(8);
    const afuera = dobles.flatMap(({ i, largo }) =>
      Array.from({ length: Math.floor(largo) - 8 }, (_, metros) => metros + 4).flatMap((avance) =>
        [true, false].flatMap((izquierda) => {
          const { x, z, rumbo } = enElCarril(red, i, avance, izquierda);
          const cabe = [-1, 1].every((lado) => {
            const en = { x: x + Math.cos(rumbo) * lado, z: z + Math.sin(rumbo) * lado };
            return relieve.alturaEn(en) - relieve.terrenoEn(en) < -0.1;
          });
          return cabe ? [] : [`${red.tramos[i]?.nombre} en ${x.toFixed(0)}, ${z.toFixed(0)}`];
        }),
      ),
    );
    expect(afuera).toEqual([]);
  });

  test('se le puede dar la vuelta sin tocar el bordillo', () => {
    const vueltas = darVueltas(vacia, 90, (mundo) => expect(estaEnLaCalzada(mundo)).toBe(true));
    expect(vueltas).toBeGreaterThan(3);
  });

  test('con tráfico también, y nadie lo toca', () => {
    let peor = 1;
    const inicio = crearMundo(popayan, solo);
    const alli = avanzar({ ...inicio, jugador: { ...centro, rumbo: 0 } }, pedir(0, 0), solo);
    const vueltas = darVueltas(alli, 180, ({ jugador, circulacion, paso }) => {
      if (paso % 6 !== 0) return;
      for (const { vehiculo, ruta, avance, espera } of circulacion?.carros ?? []) {
        if (espera > 0) continue;
        const pose = dondeVa(red, ruta, avance, vehiculos[vehiculo]?.adelanta);
        const hay = separacion(pose, vehiculo, jugador, jugador.carro?.vehiculo ?? '');
        peor = Math.min(peor, hay);
      }
    });
    expect(peor).toBeGreaterThan(0);
    expect(vueltas).toBeGreaterThan(2);
  });

  test('si se sube a la isla o al separador, puede volver a salir', () => {
    const { x, z } = centro;
    const separador = { x: -40, z: -458.5 };
    const intentos = [
      ...[0, 4, 8, 12].map((i) => ({
        ...dondeVa(red, vuelta, (i / 16) * largo),
        meta: { x, z },
      })),
      ...red.sitios
        .filter((sitio) => Math.hypot(sitio.x - separador.x, sitio.z - separador.z) < 25)
        .map((sitio) => ({ ...dondeVa(red, [sitio.tramo], sitio.avance), meta: separador })),
    ];
    expect(intentos.length).toBeGreaterThan(6);
    for (const { meta, ...pose } of intentos) {
      let mundo = enCarro(vacia, { ...cercaDelParque, ...pose });
      for (let paso = 0; paso < 60 * 6; paso++) {
        const { jugador } = mundo;
        const quiere = Math.atan2(meta.x - jugador.x, jugador.z - meta.z);
        mundo = avanzar(mundo, pedir(1, Math.sin(quiere - jugador.rumbo) * 3, true), solo);
      }
      expect(cabeEntero(mundo)).toBe(true);
      expect(puedeSalir(mundo)).toBe(true);
    }
  });

  test('ante cada cebra para mientras pasa gente, y después sigue', () => {
    const vistas = new Set<string>();
    const { circulacion: conCarros } = crearMundo(popayan, solo);
    if (!conCarros) throw new Error('Sin tráfico');
    for (const [i, { largo: mide, cebras = [], rumbo, desde }] of red.tramos.entries()) {
      const nodo = red.nodos[desde] ?? { x: 0, z: 0 };
      const avanceDe = ({ jugador: { x, z } }: Mundo) =>
        (x - nodo.x) * rumbo.x + (z - nodo.z) * rumbo.z;
      for (const { cual, empieza } of cebras) {
        const cebra = calles.cebras?.[cual];
        if (!cebra || empieza < 10 || empieza > mide) continue;
        // Por cuatro pasa el borde de hasta donde se puede andar.
        if (![0, 2, 4].every((m) => deCarro.cabe(dondeVa(red, [i], empieza + m), 0.9))) continue;
        const { ciclo, desde: sale } = cebra.turno;
        const pose = dondeVa(red, [i], Math.max(2, empieza - 18));
        // Según el lado del que salgan, a veces alcanza a pasar antes que ellos.
        const esperas = [0, 5, 10].map((tarde) => {
          let [quieto, k] = [0, 0];
          let mundo = enCarro(vacia, { ...cercaDelParque, ...pose });
          for (; k < 60 * 40 && avanceDe(mundo) < empieza + 5; k++) {
            // Sin nadie más: solo el reloj con el que cruza la gente.
            const reloj = sale + ciclo + tarde + k / 60;
            const circulacion = { ...conCarros, carros: [], reloj };
            const { x, z, rumbo: mira } = mundo.jugador;
            const meta = dondeVa(red, [i], avanceDe(mundo) + 6);
            const falta = Math.sin(Math.atan2(meta.x - x, z - meta.z) - mira);
            mundo = avanzar({ ...mundo, circulacion }, pedir(1, falta * 3), solo);
            if (k > 60 && (mundo.jugador.carro?.velocidad ?? 0) < 0.3) quieto++;
          }
          expect(avanceDe(mundo), cebra.id).toBeGreaterThan(empieza);
          return quieto;
        });
        expect(Math.max(...esperas), cebra.id).toBeGreaterThan(30);
        vistas.add(cebra.id);
      }
    }
    expect(vistas.size).toBeGreaterThan(3);
  });
});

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
