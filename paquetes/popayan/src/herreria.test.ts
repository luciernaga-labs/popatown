import {
  apoyarCasas,
  avanzar,
  crearArriba,
  crearCalles,
  crearChoques,
  crearChoquesDeCalzada,
  crearFirme,
  crearMundo,
  crearProyeccion,
  crearRelieve,
  type Mundo,
  type Punto,
  reunirEstorbos,
} from '@popatown/core';
import { describe, expect, test } from 'vitest';
import { POR_LA_CARRERA } from './fachadas/casa-mosquera.ts';
import { enLaPlanta, type Metros, PISO } from './fachadas/herreria-planta.ts';
import { popayan } from './index.ts';
import { HASTA_EL_PISO, objetosDeLaCasaMosquera } from './objetos/casa-mosquera.ts';
import { hondonada } from './terreno.ts';

const proyeccion = crearProyeccion(popayan.origen);
const relieve = crearRelieve(popayan, proyeccion);
const choques = crearChoques(reunirEstorbos(popayan, relieve, proyeccion));
const arriba = crearArriba(relieve);
const trazadoDe = (id: string) =>
  (popayan.vias.find((via) => via.id === id)?.trazado ?? []).map(proyeccion.aMetros);

const SUBIDA = trazadoDe('via-65583233/4');
const AL_PUENTE = trazadoDe('via-713170435');
const HACIA_LA_CALLE_1 = trazadoDe('via-713170436');
const [ALTO, CRUCE] = [SUBIDA[0], SUBIDA.at(-1)];
if (!ALTO || !CRUCE) throw new Error('Falta la subida de la carrera 5.');

const MONOPATIN = { id: -1, vehiculo: 'monopatin', tono: 0, velocidad: 0 };

/** Lleva a alguien por esos puntos y devuelve por dónde pasó. */
function llevar(
  puntos: readonly Punto[],
  {
    correr,
    monopatin,
  }: { readonly correr: boolean; readonly monopatin?: Mundo['jugador']['monopatin'] },
): Punto[] {
  const [salida, ...paradas] = puntos;
  if (!salida) throw new Error('Falta la salida.');
  let mundo: Mundo = {
    ...crearMundo(popayan),
    jugador: { ...salida, rumbo: 0, ...(monopatin && { monopatin }) },
  };
  const huella: Punto[] = [];
  for (const [i, parada] of paradas.entries()) {
    const falta = () => Math.hypot(parada.x - mundo.jugador.x, parada.z - mundo.jugador.z);
    for (let paso = 0; paso < 6000 && falta() > 0.6; paso++) {
      const { x, z } = mundo.jugador;
      const rumbo = Math.atan2(parada.x - x, z - parada.z);
      mundo = avanzar(mundo, { adelante: 1, lado: 0, rumbo, correr }, { choques, arriba });
      huella.push({ x: mundo.jugador.x, z: mundo.jugador.z });
    }
    expect(falta(), `parada ${i + 1}`).toBeLessThanOrEqual(0.6);
  }
  return huella;
}

/** Corre una línea hacia un lado, para ir por el andén. */
const alLado = (linea: readonly Punto[], metros: number): Punto[] =>
  linea.map((p, i) => {
    const [a, b] = [linea[i - 1] ?? p, linea[i + 1] ?? p];
    const largo = Math.hypot(b.x - a.x, b.z - a.z) || 1;
    return { x: p.x - ((b.z - a.z) / largo) * metros, z: p.z + ((b.x - a.x) / largo) * metros };
  });

describe('la subida de la carrera 5', () => {
  test('baja 6 m de la calle 3 a la calle 2, sin pasar del 10 %', () => {
    const largo = Math.hypot(CRUCE.x - ALTO.x, CRUCE.z - ALTO.z);
    const alturas = Array.from({ length: Math.floor(largo) }, (_, i) =>
      relieve.terrenoEn({
        x: ALTO.x + ((CRUCE.x - ALTO.x) * i) / largo,
        z: ALTO.z + ((CRUCE.z - ALTO.z) * i) / largo,
      }),
    );
    expect((alturas[0] ?? 0) - (alturas.at(-1) ?? 0)).toBeGreaterThan(5.7);
    const cada10 = alturas.slice(10).map((alto, i) => ((alturas[i] ?? alto) - alto) / 10);
    expect(Math.max(...cada10)).toBeGreaterThan(0.08);
    expect(Math.max(...cada10)).toBeLessThan(0.1);
    // Nunca vuelve a subir: es una sola bajada.
    expect(Math.min(...cada10)).toBeGreaterThan(-0.01);
  });

  test('la calle 2 llega plana al puente', () => {
    const alturas = AL_PUENTE.map((punto) => relieve.terrenoEn(punto));
    expect(Math.max(...alturas) - Math.min(...alturas)).toBeLessThan(0.15);
  });

  test('las calles de la hondonada quedan a su altura', () => {
    for (const [x, z, metros] of Object.values(hondonada).flat()) {
      if (metros > -2) continue;
      expect(Math.abs(relieve.terrenoEn({ x, z }) - metros), `${x}, ${z}`).toBeLessThan(0.6);
    }
  });

  test.each([
    ['a pie', { correr: false }],
    ['corriendo', { correr: true }],
    ['en monopatín', { correr: true, monopatin: MONOPATIN }],
  ] as const)('se recorre %s de la calle 1 a la calle 3 y al puente, sin saltos', (_, mando) => {
    const subida = [...HACIA_LA_CALLE_1.slice(0, 2).toReversed(), ...SUBIDA.toReversed()];
    for (const camino of [subida, subida.toReversed(), [...AL_PUENTE].toReversed()]) {
      const alturas = llevar(camino, mando).map((punto) => relieve.alturaEn(punto));
      const saltos = alturas.slice(1).map((alto, i) => Math.abs(alto - (alturas[i] ?? alto)));
      expect(Math.max(...saltos)).toBeLessThan(0.25);
    }
  });

  test('se camina por los dos andenes, junto al hotel y a la Casa Mosquera', () => {
    // Sin las puntas, que quedan en la mitad de los cruces.
    const cuadra = [0.09, 0.5, 0.9].map((parte) => ({
      x: ALTO.x + (CRUCE.x - ALTO.x) * parte,
      z: ALTO.z + (CRUCE.z - ALTO.z) * parte,
    }));
    for (const lado of [-3.15, 3.15]) llevar(alLado(cuadra, lado), { correr: false });
  });
});

describe('en carro', () => {
  const deCarro = crearChoquesDeCalzada(relieve, choques);
  const firme = crearFirme(relieve);

  test.each([
    ['sube', [CRUCE, ALTO]],
    ['baja', [ALTO, CRUCE]],
  ])('se maneja y %s la cuadra entera sin quedarse', (_, [desde, hasta]) => {
    const calles = crearCalles(popayan, proyeccion);
    if (!calles || !desde || !hasta) throw new Error('Faltan las calles o la subida.');
    const manejo = { firme, inicio: [] };
    const solo = { choques, manejo, calles };
    const { circulacion: _nadie, ...vacia } = crearMundo(popayan, solo);
    const rumboHacia = (a: Punto) => Math.atan2(hasta.x - a.x, a.z - hasta.z);
    let mundo: Mundo = {
      ...vacia,
      jugador: {
        ...desde,
        rumbo: rumboHacia(desde),
        carro: { id: 0, vehiculo: 'sedan', tono: 0, velocidad: 0, timon: 0 },
      },
    };
    const falta = () => Math.hypot(hasta.x - mundo.jugador.x, hasta.z - mundo.jugador.z);
    const alturas = [relieve.alturaEn(desde)];
    for (let paso = 0; paso < 3600 && falta() > 4; paso++) {
      const vuelta = rumboHacia(mundo.jugador) - mundo.jugador.rumbo;
      const lado = Math.max(-1, Math.min(1, Math.atan2(Math.sin(vuelta), Math.cos(vuelta)) * 4));
      mundo = avanzar(mundo, { adelante: 1, lado, correr: false, rumbo: 0 }, solo);
      alturas.push(relieve.alturaEn(mundo.jugador));
    }
    expect(falta()).toBeLessThanOrEqual(4);
    expect(Math.abs((alturas.at(-1) ?? 0) - (alturas[0] ?? 0))).toBeGreaterThan(5.5);
    const saltos = alturas.slice(1).map((alto, i) => Math.abs(alto - (alturas[i] ?? alto)));
    expect(Math.max(...saltos)).toBeLessThan(0.1);
  });

  test('la subida, el cruce y la calle 2 dejan pasar un carro', () => {
    const calles = crearCalles(popayan, proyeccion);
    const { ancho = 1.7 } = calles?.vehiculos['sedan'] ?? {};
    for (const linea of [SUBIDA, AL_PUENTE, HACIA_LA_CALLE_1]) {
      for (const [i, b] of linea.slice(1).entries()) {
        const a = linea[i] ?? b;
        const largo = Math.hypot(b.x - a.x, b.z - a.z);
        // Los últimos metros de la calle 2 ya son la plaza del puente, que es para caminar.
        const hasta = b === AL_PUENTE.at(-1) ? largo - 4 : largo;
        for (let avance = 0; avance < hasta; avance += 0.5) {
          const t = avance / largo;
          const en = { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t };
          expect(deCarro.cabe(en, ancho / 2), `${en.x.toFixed(1)}, ${en.z.toFixed(1)}`).toBe(true);
        }
      }
    }
  });
});

describe('el Hotel La Herrería', () => {
  const enMetros = ([x, z]: Metros): Punto => ({ x, z });

  test('se para en su basamento, por encima de la calle 2', () => {
    const { base } = apoyarCasas(popayan, proyeccion, relieve.terrenoEn)('edificio-712154870');
    expect(base).toBe(PISO);
  });

  test('se entra del andén al pórtico por la puerta del muro y las gradas', () => {
    const camino = (
      [
        [-6, 1.5],
        [-4, 1.5],
        [-0.5, 1.5],
        [0.6, 1.5],
        [-6, 1.5],
      ] as const
    ).map(([u, v]) => enMetros(enLaPlanta(u, v)));
    llevar(camino, { correr: false });
  });

  test('el muro no deja pasar por la esquina', () => {
    const afuera = enMetros(enLaPlanta(-5.2, -1.6));
    const adentro = enMetros(enLaPlanta(-1.5, 0.2));
    const llega = choques.mover(afuera, adentro, 0.3);
    expect(Math.hypot(llega.x - adentro.x, llega.z - adentro.z)).toBeGreaterThan(1.5);
  });
});

test('la moldura del sótano queda a la altura del piso de la Casa Mosquera', () => {
  const { base } = apoyarCasas(popayan, proyeccion, relieve.terrenoEn)('conjunto-9900462');
  const [sotano] = objetosDeLaCasaMosquera;
  if (!sotano) throw new Error('Falta el sótano.');
  const pie = relieve.alturaEn(proyeccion.aMetros(sotano.en));
  expect(Math.abs(pie + HASTA_EL_PISO - base)).toBeLessThan(0.05);
  expect(POR_LA_CARRERA).toBeGreaterThan(50);
});
