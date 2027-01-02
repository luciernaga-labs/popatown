import {
  armar,
  avanzar,
  avanzarTrafico,
  crearAzar,
  crearCalles,
  crearChoques,
  crearCirculacion,
  crearMundo,
  crearProyeccion,
  crearRed,
  crearRelieve,
  type PiezasDeCerca,
  reunirEstorbos,
} from '@popatown/core';
import { expect, test } from 'vitest';
import { popayan } from './index.ts';

const { aMetros } = crearProyeccion(popayan.origen);
const red = crearRed(popayan, crearProyeccion(popayan.origen));

/** Dejan entrar carros, pero no llevan a ninguna parte o nadie puede llegar a ellas. */
const SIN_CARROS = {
  'via-713170435': 'Calle 2, desde la carrera 5: es ciega.',
  'via-51366232': 'Calle 4, junto a la Licorera: es ciega en este mapa.',
  'via-673991253': 'Calle 3, su última punta: sigue por vías sin sentido anotado.',
  'via-833933948': 'Calle 3, más al oriente: lo mismo.',
  'via-36979231': 'Carrera 2, detrás de la Ermita: pide devolverse en una horquilla.',
  'via-37054642':
    'Carrera 12, su última punta: llega a la calle 1 del barrio, sin sentido anotado.',
  'via-556761233': 'Carrera 11, al sur de la calle 7A: el mapa se acaba ahí y nadie entra ni sale.',
  'via-1598009215': 'Calle 6, de la carrera 2 a la 3: solo se llega por esa carrera.',
};

test('por las calles del centro pasan carros, y ninguna quedó suelta', () => {
  /** Si algún carro pasa por la mitad de cada pedazo de la calle. */
  const pasan = (trazado: (typeof popayan.vias)[number]['trazado']) =>
    trazado.slice(1).every((punto, i) => {
      const [a, b] = [aMetros(trazado[i] ?? punto), aMetros(punto)];
      const medio = { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 };
      return red.tramos.some(({ desde, rumbo, largo }) => {
        const { x = 0, z = 0 } = red.nodos[desde] ?? {};
        const [dx, dz] = [medio.x - x, medio.z - z];
        const avance = dx * rumbo.x + dz * rumbo.z;
        const lado = Math.abs(dx * rumbo.z - dz * rumbo.x);
        return avance > -4 && avance < largo + 4 && lado < 4;
      });
    });
  const sueltas = popayan.vias.filter(({ transito, trazado }) => transito && !pasan(trazado));
  expect(sueltas.map(({ id }) => id).sort()).toEqual(Object.keys(SIN_CARROS).sort());
});

test('los carros bajan por la carrera 7 hasta el parque y salen por la calle 4', () => {
  const esquina = aMetros([-76.6065815, 2.4424616]);
  const llegan = red.tramos.filter(({ nombre, hasta }) => {
    const { x, z } = red.nodos[hasta] ?? { x: 0, z: 0 };
    return nombre === 'Carrera 7' && Math.hypot(x - esquina.x, z - esquina.z) < 4;
  });
  expect(llegan).toHaveLength(1);
  expect(llegan[0]?.siguientes.map((i) => red.tramos[i]?.nombre)).toEqual(['Calle 4']);
});

test('la subida de la Ermita es solo para caminar: la calle 5 sale por la carrera 3', () => {
  const [esquina, codo] = popayan.vias.find(({ id }) => id === 'via-566815061')?.trazado ?? [];
  if (!esquina || !codo) throw new Error('Falta la subida de la Ermita');
  const [a, b] = [aMetros(esquina), aMetros(codo)];
  const cercaDe = (nodo: number, { x, z }: typeof a) => {
    const punto = red.nodos[nodo] ?? { x: 0, z: 0 };
    return Math.hypot(punto.x - x, punto.z - z) < 4;
  };
  const llegan = red.tramos.filter(({ hasta }) => cercaDe(hasta, a));
  expect(llegan.map(({ nombre }) => nombre).sort()).toEqual(['Calle 5', 'Carrera 3']);
  for (const { siguientes } of llegan) {
    expect(siguientes.map((i) => red.tramos[i]?.nombre)).toEqual(['Carrera 3']);
  }
  expect(red.tramos.filter(({ desde, hasta }) => cercaDe(desde, a) && cercaDe(hasta, b))).toEqual(
    [],
  );
});

test('de cualquier calle se puede salir del mapa', () => {
  for (const { siguientes, porSalir } of red.tramos) {
    expect(porSalir).toBeLessThan(3000);
    if (siguientes.length > 0) expect(porSalir).toBeGreaterThan(0);
  }
});

test('nadie entra ni sale del mapa cerca del parque', () => {
  const salidas = red.tramos.filter(({ siguientes }) => siguientes.length === 0);
  const puntas = [
    ...red.entradas.map((i) => red.nodos[red.tramos[i]?.desde ?? -1]),
    ...salidas.map(({ hasta }) => red.nodos[hasta]),
  ];
  expect(puntas.length).toBeGreaterThan(20);
  for (const { x = 0, z = 0 } of puntas.map((punta) => punta ?? { x: 0, z: 0 })) {
    expect(Math.hypot(x, z)).toBeGreaterThan(330);
  }
});

const { vehiculos = {} } = popayan;
const proyeccion = crearProyeccion(popayan.origen);
const relieve = crearRelieve(popayan, proyeccion);

test('todas las calles con carros van a ras de la calzada', () => {
  // El dibujo pone los carros en el terreno menos el escalón: mirar cada zona sería lento.
  const altos = red.tramos.flatMap(({ nombre, desde, rumbo, largo }) => {
    const { x = 0, z = 0 } = red.nodos[desde] ?? {};
    return Array.from({ length: Math.ceil(largo / 5) }, (_, i) => {
      const punto = { x: x + rumbo.x * i * 5, z: z + rumbo.z * i * 5 };
      return { nombre, alto: relieve.alturaEn(punto) - relieve.terrenoEn(punto) };
    }).filter(({ alto }) => Math.abs(alto + 0.15) > 0.01);
  });
  expect(altos).toEqual([]);
});

test('los modelos caben en el presupuesto y en sus medidas', () => {
  const entradas = Object.entries(vehiculos);
  const pesan = (cuales: typeof entradas) => cuales.reduce((suma, [, { peso }]) => suma + peso, 0);
  const motos = entradas.filter(([, { ancho }]) => ancho < 1);
  expect(pesan(motos) / pesan(entradas)).toBeCloseTo(0.7);
  expect(pesan(motos.filter(([, { adelanta }]) => adelanta)) / pesan(motos)).toBeGreaterThan(0.5);
  for (const [clave, { largo, ancho, modelo }] of entradas) {
    // De cerca van diez a la vez. De lejos, más de cien: ahí cada triángulo cuenta mucho más.
    const topes = ancho < 1 ? { cerca: 2500, lejos: 450 } : { cerca: 6000, lejos: 980 };
    for (const [version, tope] of [
      [modelo.cerca, topes.cerca],
      [modelo.lejos, topes.lejos],
    ] as const) {
      const { rodaje, manubrio, jinete, direccionales, ...quietas }: PiezasDeCerca = version;
      const cuerpo = armar([
        ...Object.values(quietas).flat(),
        ...[manubrio?.fijas, manubrio?.pintadas, manubrio?.luces, ...(direccionales ?? [])].flatMap(
          (piezas) => piezas ?? [],
        ),
        ...(jinete?.partes ?? []).flatMap(({ piezas }) => piezas),
      ]).posiciones;
      // Las llantas se arman en el origen: aquí van a su sitio, con las de un lado de espaldas.
      const llantas = (rodaje?.ruedas ?? []).flatMap(({ centro, piezas }) =>
        Array.from(armar(piezas).posiciones, (valor, i) => {
          const vuelta = centro[0] < 0 && i % 3 !== 1 ? -1 : 1;
          return valor * vuelta + (centro[i % 3] ?? 0);
        }),
      );
      const posiciones = [...cuerpo, ...llantas];
      expect(posiciones.length / 9, clave).toBeLessThanOrEqual(tope);
      const xs = posiciones.filter((_, i) => i % 3 === 0);
      const ys = posiciones.filter((_, i) => i % 3 === 1);
      const zs = posiciones.filter((_, i) => i % 3 === 2);
      expect(Math.min(...ys), clave).toBeGreaterThan(-0.02);
      expect(Math.min(...ys), clave).toBeLessThan(0.04);
      // Los espejos se salen un poco del ancho.
      expect(Math.max(...xs.map(Math.abs)) * 2, clave).toBeLessThan(ancho + 0.45);
      expect(Math.max(...zs.map(Math.abs)) * 2, clave).toBeLessThan(largo + 0.15);
    }
  }
});

test('en las motos para subirse se ve a quien maneja, y al parar le alcanza la pierna', () => {
  const solas = Object.entries(vehiculos).filter(([, { clase }]) => clase === 'moto');
  expect(solas.length).toBeGreaterThan(2);
  for (const [clave, { modelo }] of solas) {
    const { conductor, cerca } = modelo;
    if (!conductor) throw new Error(`${clave}: no se ve a nadie`);
    const { andando, parado } = conductor.apoyo;
    const { posiciones } = armar(conductor.partes.flatMap(({ piezas }) => piezas));
    expect(posiciones.length / 9, clave).toBeLessThan(900);
    expect(cerca.pata, clave).toBeDefined();
    const largo = ({ cadera, rodilla, tobillo }: typeof andando) => [
      Math.hypot(...cadera.map((uno, i) => uno - (rodilla[i] ?? 0))),
      Math.hypot(...rodilla.map((uno, i) => uno - (tobillo[i] ?? 0))),
    ];
    const [antes, despues] = [largo(andando), largo(parado)];
    for (const [i, uno] of antes.entries()) {
      expect(Math.abs(uno - (despues[i] ?? 0)), clave).toBeLessThan(0.06);
    }
    // La suela queda diez centímetros debajo del tobillo.
    expect(parado.tobillo[1], clave).toBeLessThan(0.15);
  }
});

test('en la avenida de la calle 1, con sus cruces pegados, nadie se queda trancado', () => {
  const calles = crearCalles(popayan, proyeccion);
  if (!calles || !popayan.trafico) throw new Error('Popayán se quedó sin carros');
  // La carrera 11, la carrera 9 y la glorieta, cada una con un arranque en que antes se trababan.
  for (const { x, z, semilla } of [
    { x: -303, z: -492, semilla: 4 },
    { x: -108, z: -463, semilla: 2 },
    { x: 50, z: -440, semilla: 1 },
  ]) {
    const foco = { x, z };
    let trafico = crearCirculacion(calles, { ...popayan.trafico, semilla }, foco);
    for (let i = 0; i < 180 * 30; i++) trafico = avanzarTrafico(trafico, calles, { foco }, 1 / 30);
    const quietos = trafico.carros.filter(({ espera, quieto }) => espera <= 0 && quieto > 60);
    expect(quietos.length, `cerca de ${x}, ${z}`).toBeLessThan(5);
  }
});

test('quien corre entre los carros nunca queda atrapado, y al irse la calle se despeja', () => {
  const entorno = {
    choques: crearChoques(reunirEstorbos(popayan, relieve, proyeccion)),
    calles: crearCalles(popayan, proyeccion),
  };
  const azar = crearAzar(3, 'paseo', 'entre carros');
  // En la carrera 5 con calle 4, una de las esquinas con más tránsito.
  let mundo = crearMundo(popayan, entorno);
  mundo = { ...mundo, jugador: { x: 164, z: -4, rumbo: 0 } };
  const andar = (de: typeof mundo, rumbo: number, adelante = 1) =>
    avanzar(de, { adelante, lado: 0, rumbo, correr: true }, entorno);
  let rumbo = 0;
  let pegado = 0;
  for (let paso = 0; paso < 60 * 60 * 5; paso++) {
    if (paso % 40 === 0) {
      // Vuelve siempre a la esquina para no salirse del tránsito.
      const { x, z } = mundo.jugador;
      const lejos = Math.hypot(164 - x, -4 - z) > 12;
      rumbo = lejos ? Math.atan2(164 - x, z + 4) : azar() * Math.PI * 2;
    }
    const antes = mundo.jugador;
    const quieto = paso % 200 > 120;
    mundo = andar(mundo, rumbo, quieto ? 0 : 1);
    const andado = Math.hypot(mundo.jugador.x - antes.x, mundo.jugador.z - antes.z);
    if (quieto) expect(andado).toBe(0);
    expect(andado).toBeLessThan(0.2);
    if (quieto || andado > 0.01) continue;
    pegado++;
    const sale = [0, 1, 2, 3, 4, 5, 6, 7].some((i) => {
      const { x, z } = andar(mundo, (i * Math.PI) / 4).jugador;
      return Math.hypot(x - mundo.jugador.x, z - mundo.jugador.z) > 0.03;
    });
    expect(sale).toBe(true);
  }
  expect(pegado).toBeGreaterThan(0);
  mundo = { ...mundo, jugador: { x: 0, z: 0, rumbo: 0 } };
  for (let paso = 0; paso < 60 * 90; paso++) mundo = andar(mundo, 0, 0);
  const quietos = mundo.circulacion?.carros.map(({ quieto }) => quieto) ?? [];
  expect(Math.max(...quietos)).toBeLessThan(30);
});
