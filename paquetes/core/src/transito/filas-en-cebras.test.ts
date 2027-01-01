import { expect, test } from 'vitest';
import type { Cebra, Via } from '../ciudad/contrato.ts';
import { crearProyeccion, type Punto } from '../mapa/proyeccion.ts';
import { avanzarTrafico, type Circulacion, crearCirculacion } from './avanzar.ts';
import { type Carro, dondeVa, largoDe, type Pose } from './carro.ts';
import { crearRed } from './red.ts';

const proyeccion = crearProyeccion([10, 45]);
const ANCHO = 3;
const sedan = { largo: 4.4, ancho: 1.8, velocidad: 9, aceleracion: 3.6, frenado: 7.8, peso: 1 };
const cebra = (id: string, desde: Punto, hasta: Punto): Cebra => ({
  id,
  desde: proyeccion.aCoordenada(desde),
  hasta: proyeccion.aCoordenada(hasta),
  ancho: ANCHO,
  turno: { ciclo: 80, desde: 0 },
  gente: 3,
});
const armar = (trazado: readonly Punto[], cebras: readonly Cebra[]) => {
  const via: Via = {
    id: 'calle',
    ancho: 6,
    trazado: trazado.map(proyeccion.aCoordenada),
    transito: { sentido: 'ida', velocidad: 8 },
  };
  return {
    red: crearRed({ vias: [via], cebras }, proyeccion),
    vehiculos: { sedan },
    cebras: cebras.map((una) => ({
      ...una,
      a: proyeccion.aMetros(una.desde),
      b: proyeccion.aMetros(una.hasta),
    })),
  };
};

/** Si un costado del carro, mirado cada metro largo, cae sobre la cebra. */
const laPisa = ({ x, z, rumbo }: Pose, { cebras }: ReturnType<typeof armar>) =>
  cebras.some(({ a, b }) => {
    const mide = Math.hypot(b.x - a.x, b.z - a.z);
    const [ux, uz] = [(b.x - a.x) / mide, (b.z - a.z) / mide];
    return [-1, -0.5, 0, 0.5, 1].some((punta) =>
      [-1, 1].some((costado) => {
        const [largo, ancho] = [(punta * sedan.largo) / 2, (costado * sedan.ancho) / 2];
        const dx = x + Math.sin(rumbo) * largo + Math.cos(rumbo) * ancho - a.x;
        const dz = z - Math.cos(rumbo) * largo + Math.sin(rumbo) * ancho - a.z;
        const alLargo = dx * ux + dz * uz;
        return Math.abs(dx * uz - dz * ux) < ANCHO / 2 && alLargo > 0 && alLargo < mide;
      }),
    );
  });

test('en una curva, la fila deja libre la cebra hasta la cola del último que pasó', () => {
  const curva = [
    { x: -120, z: 0 },
    { x: 0, z: 0 },
    { x: 8, z: 3 },
    { x: 14, z: 9 },
    { x: 17, z: 17 },
    { x: 17, z: 120 },
  ];
  // Sesgada, como las de una glorieta: por cada carril se sale a distinta altura.
  const calles = armar(curva, [cebra('curva', { x: -3.5, z: -8 }, { x: 0.5, z: 8 })]);
  const { red } = calles;
  const ruta = red.tramos.map((_, i) => i);
  expect(largoDe(red, ruta)).toBeGreaterThan(200);
  const foco = { x: 0, z: 0 };
  const vacia = crearCirculacion(calles, { densidad: 0, semilla: 1 }, foco);
  let pasaron = 0;
  // La fila se detiene cada vez un poco más allá: en alguna el segundo cabe justo.
  for (let donde = 126; donde < 146; donde += 0.5) {
    const carro = (id: number, avance: number): Carro => ({
      id,
      vehiculo: 'sedan',
      viaje: 0,
      ruta,
      avance,
      marcha: 4,
      quieto: 0,
      espera: 0,
    });
    let actual: Circulacion = {
      ...vacia,
      carros: [carro(0, 90), carro(1, 80), carro(2, 70), carro(3, 60)],
    };
    const estorbos = [dondeVa(red, ruta, donde)];
    for (let paso = 0; paso < 40 * 30; paso++) {
      actual = avanzarTrafico(actual, calles, { foco, estorbos, cruzan: new Set() }, 1 / 30);
    }
    // El primero para ante quien está en la calle; los demás hacen la fila.
    const poses = actual.carros.slice(1).map(({ avance }) => dondeVa(red, ruta, avance));
    expect(poses.filter((pose) => laPisa(pose, calles))).toEqual([]);
    pasaron += poses.filter(({ x }) => x > 0).length;
  }
  // Los que caben sí pasan.
  expect(pasaron).toBeGreaterThan(20);
});

test('nadie aparece encima de una cebra', () => {
  const calles = armar(
    [
      { x: -400, z: 0 },
      { x: 400, z: 0 },
    ],
    Array.from({ length: 50 }, (_, i) =>
      cebra(`${i}`, { x: i * 15 - 370, z: -6 }, { x: i * 15 - 370, z: 6 }),
    ),
  );
  let aparecen = 0;
  for (let semilla = 1; semilla <= 20; semilla++) {
    const { carros } = crearCirculacion(calles, { densidad: 40, semilla }, { x: 0, z: 0 });
    for (const { espera, ruta, avance } of carros) {
      if (espera > 0) continue;
      aparecen++;
      expect(laPisa(dondeVa(calles.red, ruta, avance), calles)).toBe(false);
    }
  }
  expect(aparecen).toBeGreaterThan(20);
});
