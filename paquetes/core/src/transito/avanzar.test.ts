import { describe, expect, test } from 'vitest';
import type { Via } from '../ciudad/contrato.ts';
import { crearProyeccion, type Punto } from '../mapa/proyeccion.ts';
import { avanzarTrafico, type Circulacion, crearCirculacion } from './avanzar.ts';
import { type Carro, dondeVa, largoDe } from './carro.ts';
import { crearRed } from './red.ts';
import { CUPO } from './reparto.ts';

const proyeccion = crearProyeccion([10, 45]);
const calle = (nombre: string, puntos: readonly (readonly [x: number, z: number])[]): Via => ({
  id: nombre,
  nombre,
  ancho: 6,
  trazado: puntos.map(([x, z]) => proyeccion.aCoordenada({ x, z })),
  transito: { sentido: 'ida', velocidad: 8 },
});
const LEJOS = [-200, -100, 0, 100, 200];
/** Cuatro cuadras de 100 m. Se puede dar la vuelta a una manzana. */
const red = crearRed(
  {
    vias: [
      calle(
        'oriente-1',
        LEJOS.map((x) => [x, -100] as const),
      ),
      calle(
        'occidente',
        LEJOS.map((x) => [-x, 0] as const),
      ),
      calle(
        'oriente-2',
        LEJOS.map((x) => [x, 100] as const),
      ),
      calle(
        'norte-1',
        LEJOS.map((z) => [-100, -z] as const),
      ),
      calle(
        'sur',
        LEJOS.map((z) => [0, z] as const),
      ),
      calle(
        'norte-2',
        LEJOS.map((z) => [100, -z] as const),
      ),
    ],
  },
  proyeccion,
);
const vehiculos = {
  carro: { largo: 4, ancho: 1.7, velocidad: 9, aceleracion: 3.6, frenado: 7.8, peso: 1 },
};
const calles = { red, vehiculos };
const DT = 1 / 30;
/** Desde ahí todas las cuadras de estas pruebas quedan cerca: a los lejanos se les busca otro sitio. */
const foco = { x: -60, z: 0 };

/** El tramo que va de un punto a otro. */
const tramoDe = (de: readonly [number, number], a: readonly [number, number]) => {
  const esta = (nodo: number, [x, z]: readonly [number, number]) => {
    const punto = red.nodos[nodo];
    return punto !== undefined && Math.hypot(punto.x - x, punto.z - z) < 1;
  };
  const cual = red.tramos.findIndex(({ desde, hasta }) => esta(desde, de) && esta(hasta, a));
  if (cual === -1) throw new Error(`No hay tramo de ${de} a ${a}`);
  return cual;
};
const ruta = (...puntos: readonly (readonly [number, number])[]) =>
  puntos.slice(1).map((a, i) => tramoDe(puntos[i] ?? a, a));
const carro = (id: number, cambios: Partial<Carro>): Carro => ({
  id,
  vehiculo: 'carro',
  viaje: 0,
  ruta: [],
  avance: 0,
  marcha: 0,
  quieto: 0,
  espera: 0,
  ...cambios,
});
const con = (...carros: Carro[]): Circulacion => ({
  semilla: 1,
  densidad: 0,
  foco,
  carros,
  cruces: {},
  reloj: 0,
});
const seguir = (
  inicio: Circulacion,
  segundos: number,
  estorbos: readonly Punto[] = [],
  alPaso: (actual: Circulacion) => void = () => {},
) => {
  let actual = inicio;
  for (let i = 0; i < segundos / DT; i++) {
    actual = avanzarTrafico(actual, calles, { foco: inicio.foco, estorbos }, DT);
    alPaso(actual);
  }
  return actual;
};
const elPrimero = ({ carros: [primero] }: Circulacion) => {
  if (!primero) throw new Error('No hay carros');
  return primero;
};
const nodoEn = (x: number, z: number) =>
  red.nodos.findIndex((nodo) => Math.hypot(nodo.x - x, nodo.z - z) < 1);

const derecho = ruta([-200, -100], [-100, -100], [0, -100], [100, -100], [200, -100]);

test('un carro solo cruza el mapa y al salir le buscan otro sitio', () => {
  const alFinal = { x: 150, z: -100 };
  const inicio = { ...con(carro(0, { ruta: derecho, avance: 200 })), foco: alFinal };
  expect(elPrimero(seguir(inicio, 200 / 8 - 3)).avance).toBeGreaterThan(350);
  expect(elPrimero(seguir(inicio, 200 / 8 + 8)).espera).toBeGreaterThan(0);
  const { viaje, espera } = elPrimero(seguir({ ...inicio, densidad: 1 }, 200 / 8 + 8));
  expect(viaje).toBeGreaterThan(0);
  expect(espera).toBe(0);
});

test('dobla sin saltar: se mueve parejo y gira de a poco', () => {
  const vuelta = ruta([-200, -100], [-100, -100], [0, -100], [0, 0], [-100, 0]);
  let antes = dondeVa(red, vuelta, 0);
  for (let avance = 0.1; avance < largoDe(red, vuelta); avance += 0.1) {
    const ahora = dondeVa(red, vuelta, avance);
    expect(Math.hypot(ahora.x - antes.x, ahora.z - antes.z)).toBeLessThan(0.11);
    const giro = Math.atan2(
      Math.sin(ahora.rumbo - antes.rumbo),
      Math.cos(ahora.rumbo - antes.rumbo),
    );
    expect(Math.abs(giro)).toBeLessThan(0.05);
    antes = ahora;
  }
});

describe('ante quien va a pie', () => {
  const jugador = { x: -140, z: -100 };

  test('frena a más de un metro, espera y sigue cuando se quita', () => {
    const inicio = con(carro(0, { ruta: derecho, avance: 10, marcha: 8 }));
    const parado = elPrimero(seguir(inicio, 20, [jugador]));
    expect(parado.marcha).toBeCloseTo(0, 1);
    const trompa = dondeVa(red, derecho, parado.avance).x + 2;
    expect(jugador.x - trompa).toBeGreaterThan(1);
    expect(jugador.x - trompa).toBeLessThan(4);
    expect(elPrimero(seguir(con(parado), 5)).avance).toBeGreaterThan(parado.avance + 20);
  });

  test('si está en el andén, sigue de largo', () => {
    const inicio = con(carro(0, { ruta: derecho, avance: 10, marcha: 8 }));
    const final = elPrimero(seguir(inicio, 10, [{ x: -140, z: -96.5 }]));
    expect(final.avance).toBeGreaterThan(75);
  });

  test('los de atrás hacen fila sin tocarse', () => {
    const fila = con(
      ...[40, 26, 12].map((avance, id) => carro(id, { ruta: derecho, avance, marcha: 8 })),
    );
    const { carros } = seguir(fila, 20, [jugador]);
    const avances = carros.map(({ avance }) => avance);
    expect((avances[0] ?? 0) - (avances[1] ?? 0)).toBeGreaterThan(4 + 1);
    expect((avances[1] ?? 0) - (avances[2] ?? 0)).toBeGreaterThan(4 + 1);
  });
});

// Los dos errores que trancaban toda la ciudad en el prototipo.
describe('los turnos de un cruce', () => {
  test('quien va detrás no lo pide antes que el de adelante, aunque lleve más tiempo quieto', () => {
    const fila = con(
      carro(0, { ruta: derecho, avance: 91, quieto: 1 }),
      carro(1, { ruta: derecho, avance: 84, quieto: 60 }),
    );
    const turno = avanzarTrafico(fila, calles, { foco }, DT).cruces[nodoEn(-100, -100)];
    expect(turno?.map(({ carro }) => carro)).toEqual([0]);
    const { carros } = seguir(fila, 15);
    expect(carros.every(({ avance }) => avance > 110)).toBe(true);
  });

  test('una ruta que pasa dos veces por la misma esquina la suelta y la vuelve a pedir', () => {
    const manzana = ruta(
      [-200, -100],
      [-100, -100],
      [0, -100],
      [0, 0],
      [-100, 0],
      [-100, -100],
      [0, -100],
      [100, -100],
      [200, -100],
    );
    const esquina = nodoEn(-100, -100);
    const turnos = new Set<number>();
    const final = seguir(con(carro(0, { ruta: manzana })), 160, [], ({ carros, cruces }) => {
      const turno = cruces[esquina]?.[0];
      if (turno?.viaje !== 0) return;
      turnos.add(Math.round(turno.hasta));
      // No la deja apartada mientras le da la vuelta a la manzana.
      const falta = turno.hasta - (carros[0]?.avance ?? 0);
      expect(falta).toBeGreaterThan(0);
      expect(falta).toBeLessThan(30);
    });
    expect([...turnos]).toEqual([106, 506]);
    expect(elPrimero(final).espera).toBeGreaterThan(0);
  });

  test('nadie entra si no cabe al otro lado', () => {
    // Alguien está parado justo después del cruce, y detrás de él hay un carro.
    const estorbo = [{ x: -90, z: -100 }];
    const fila = con(
      carro(0, { ruta: derecho, avance: 104 }),
      carro(1, { ruta: derecho, avance: 70, marcha: 6 }),
    );
    const espera = seguir(fila, 10, estorbo);
    expect(espera.carros[1]?.avance).toBeLessThan(94);
    expect(espera.cruces[nodoEn(-100, -100)]?.some(({ carro }) => carro === 1) ?? false).toBe(
      false,
    );
    // Si no se desocupa, se cansa y coge por la otra calle.
    const { ruta: otra, avance = 0 } = seguir(espera, 10, estorbo).carros[1] ?? {};
    expect(avance).toBeGreaterThan(110);
    expect(otra?.[1]).toBe(tramoDe([-100, -100], [-100, -200]));
  });
});

test('guardar a mitad de camino y seguir da lo mismo', () => {
  const inicio = crearCirculacion(calles, { densidad: 25, semilla: 3 }, foco);
  const mitad = seguir(inicio, 40);
  const guardado: Circulacion = JSON.parse(JSON.stringify(mitad));
  expect(seguir(guardado, 40)).toEqual(seguir(mitad, 40));
});

test('la densidad dice cuántos carros hay, y sin calles no hay ninguno', () => {
  const contar = (en: typeof calles, densidad: number) =>
    crearCirculacion(en, { densidad, semilla: 1 }, foco).carros.filter(({ espera }) => espera <= 0)
      .length;
  // Caben casi todas las seis calles de 400 m: solo se salen las cuatro puntas.
  expect(contar(calles, 10)).toBeGreaterThan(20);
  expect(contar(calles, 10)).toBeLessThanOrEqual(24);
  expect(contar(calles, 500)).toBeLessThanOrEqual(CUPO);
  expect(contar({ red: crearRed({ vias: [] }, proyeccion), vehiculos }, 10)).toBe(0);
});

describe('quien adelanta', () => {
  const conMotos = {
    red,
    vehiculos: {
      ...vehiculos,
      moto: { ...vehiculos.carro, largo: 2, ancho: 0.8, velocidad: 13, adelanta: true },
    },
  };
  const correr = (inicio: Circulacion, segundos: number, estorbos: readonly Punto[] = []) => {
    let actual = inicio;
    for (let i = 0; i < segundos / DT; i++) {
      actual = avanzarTrafico(actual, conMotos, { foco, estorbos }, DT);
    }
    return actual.carros;
  };

  test('pasa por la izquierda a los carros en fila, sin tocarlos', () => {
    const [lento, moto] = correr(
      con(
        carro(0, { ruta: derecho, avance: 110, marcha: 8 }),
        carro(1, { ruta: derecho, avance: 90, marcha: 8, vehiculo: 'moto' }),
      ),
      9,
    );
    expect(moto?.avance).toBeGreaterThan((lento?.avance ?? 0) + 10);
    const [aqui, alLado] = [dondeVa(red, derecho, 150), dondeVa(red, derecho, 150, true)];
    // Van hacia el oriente: la izquierda es el norte.
    expect(aqui.z - alLado.z).toBeGreaterThan((1.7 + 0.8) / 2 + 0.3);
  });

  test('entra por su carril aunque otro espere hace rato a caber en la fila', () => {
    const desdeElSur = ruta([-100, 0], [-100, -100], [0, -100], [100, -100]);
    // El que está a pie solo le estorba a la fila de la derecha.
    const [, espera, moto] = correr(
      con(
        carro(0, { ruta: derecho, avance: 108 }),
        carro(1, { ruta: derecho, avance: 92, quieto: 5 }),
        carro(2, { ruta: desdeElSur, avance: 90, vehiculo: 'moto' }),
      ),
      2.5,
      [{ x: -88, z: -98.4 }],
    );
    expect(espera?.avance).toBeCloseTo(92, 1);
    expect(moto?.avance).toBeGreaterThan(94);
  });

  test('al lado de un carro que dobla no pasa: espera su turno', () => {
    const dobla = ruta([-200, -100], [-100, -100], [0, -100], [0, 0]);
    let actual = con(
      carro(0, { ruta: dobla, avance: 185, marcha: 3 }),
      carro(1, { ruta: derecho, avance: 185, marcha: 3, vehiculo: 'moto' }),
    );
    for (let i = 0; i < 12 / DT; i++) {
      actual = avanzarTrafico(actual, conMotos, { foco }, DT);
      expect(actual.cruces[nodoEn(0, -100)]?.length ?? 0).toBeLessThan(2);
    }
    expect(actual.carros.every(({ avance }) => avance > 210)).toBe(true);
  });
});

test('los de una misma fila comparten el turno, y quien espera hace rato la corta', () => {
  const arriba = ruta([-100, 200], [-100, 100], [-100, 0], [-100, -100], [-100, -200]);
  const cruzando = [92, 84, 76, 68, 60, 52, 44, 36, 28, 20, 12].map((avance, id) =>
    carro(id, { ruta: derecho, avance, marcha: 6 }),
  );
  const esquina = nodoEn(-100, -100);
  let juntos = 0;
  let pasaron = 0;
  let alcanza = 0;
  let actual = con(...cruzando, carro(20, { ruta: arriba, avance: 290 }));
  for (let i = 0; i < 40 / DT; i++) {
    actual = avanzarTrafico(actual, calles, { foco }, DT);
    juntos = Math.max(juntos, actual.cruces[esquina]?.length ?? 0);
    alcanza = Math.max(alcanza, actual.carros.at(-1)?.avance ?? 0);
    if (alcanza < 300) pasaron = actual.carros.filter(({ avance }) => avance > 110).length;
  }
  expect(juntos).toBeGreaterThan(1);
  expect(alcanza).toBeGreaterThan(300);
  expect(pasaron).toBeLessThan(cruzando.length - 1);
});

test('un empujón no borra lo que lleva esperando; arrancar sí', () => {
  const inicio = con(carro(0, { ruta: derecho, avance: 10, quieto: 5 }));
  const empujado = elPrimero(seguir(inicio, 0.1));
  expect(empujado.marcha).toBeGreaterThan(0.1);
  expect(empujado.quieto).toBe(5);
  expect(elPrimero(seguir(inicio, 1)).quieto).toBe(0);
});

test('una manzana llena no se cierra en círculo: quien no cabe coge por otra calle', () => {
  const vuelta: (readonly [number, number])[] = [
    [-100, -100],
    [0, -100],
    [0, 0],
    [-100, 0],
  ];
  const esquinas = (desde: number) =>
    Array.from(
      { length: 9 },
      (_, i): readonly [number, number] => vuelta[(desde + i) % 4] ?? [0, 0],
    );
  // Las cuatro cuadras llenas, y todos quieren seguir dando la vuelta.
  const llena = con(
    ...[0, 1, 2, 3].flatMap((lado) =>
      Array.from({ length: 14 }, (_, i) =>
        carro(lado * 14 + i, { ruta: ruta(...esquinas(lado)), avance: 92 - i * 6.6 }),
      ),
    ),
  );
  const quieto = new Map<number, number>();
  const { carros } = seguir(llena, 90, [], (actual) => {
    for (const { id, quieto: va } of actual.carros) {
      quieto.set(id, Math.max(quieto.get(id) ?? 0, va));
    }
  });
  expect(Math.max(...quieto.values())).toBeLessThan(30);
  // Con la ruta cambiada siguen siendo rutas de la red.
  for (const { ruta: camino } of carros) {
    for (const [i, tramo] of camino.slice(1).entries()) {
      expect(red.tramos[camino[i] ?? -1]?.siguientes).toContain(tramo);
    }
  }
});
