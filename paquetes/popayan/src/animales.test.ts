import {
  avanzar,
  bultosDe,
  crearChoques,
  crearMundo,
  crearProyeccion,
  crearRelieve,
  dondeEsta,
  Malla,
  nivelEn,
  type Punto,
  partirAndenes,
  poblar,
  poblarAndenes,
  ponerEdificio,
  reunirAnimales,
  reunirEstorbos,
  trazarRutas,
  ubicarCampanas,
} from '@popatown/core';
import { describe, expect, test } from 'vitest';
import { popayan } from './index.ts';

const proyeccion = crearProyeccion(popayan.origen);
const relieve = crearRelieve(popayan, proyeccion);
const { partes: suelo } = relieve;
const { muros, postes, personas, negocios } = reunirEstorbos(popayan, relieve, proyeccion);
/** Con todos los negocios abiertos y toda la gente. */
const estorbos = {
  muros,
  postes: [...postes, ...personas, ...negocios.flatMap((negocio) => negocio.postes)],
};
const animales = reunirAnimales(popayan, suelo, proyeccion, false);
const lejos = (a: Punto, b: Punto) => Math.hypot(a.x - b.x, a.z - b.z);

const alBorde = (en: Punto) =>
  Math.min(
    ...estorbos.postes.map(({ centro, radio }) => lejos(en, centro) - radio),
    ...estorbos.muros.map(([a, b]) => {
      const [dx, dz] = [b.x - a.x, b.z - a.z];
      const parte = ((en.x - a.x) * dx + (en.z - a.z) * dz) / (dx * dx + dz * dz || 1);
      const t = Math.min(Math.max(parte, 0), 1);
      return lejos(en, { x: a.x + dx * t, z: a.z + dz * t });
    }),
  );

describe('sitios', () => {
  const sitios = [
    // Lo que ocupa cada cuerpo desde su centro: media paloma y un perro a lo largo.
    ...animales.bandadas.flatMap(({ id, sitio }) =>
      sitio ? [{ id, ...sitio, cuerpo: 0.15 }] : [],
    ),
    ...animales.perros.map(({ andanza }) => ({ ...andanza, cuerpo: 0.6 })),
  ];

  test.each(sitios)('$id anda por piso libre y parejo', ({ centro, radio, cuerpo }) => {
    expect(alBorde(centro)).toBeGreaterThan(radio + cuerpo);
    const nivel = nivelEn(suelo, centro);
    for (let i = 0; i < 24; i++) {
      const angulo = (i * Math.PI) / 12;
      const [x, z] = [Math.cos(angulo) * radio, Math.sin(angulo) * radio];
      expect(nivelEn(suelo, { x: centro.x + x, z: centro.z + z })).toBe(nivel);
    }
  });

  test('nadie de los que caminan pasa por encima en diez minutos', () => {
    const gente = poblar(popayan, trazarRutas(popayan, suelo, proyeccion), 0);
    let cerca = Number.POSITIVE_INFINITY;
    for (let segundos = 0; segundos < 600; segundos += 0.5) {
      const perros = animales.perros.flatMap(({ andanza }) => bultosDe(andanza, segundos));
      for (const persona of gente) {
        const en = dondeEsta(persona, segundos);
        for (const { centro, radio } of perros) cerca = Math.min(cerca, lejos(en, centro) - radio);
        for (const { sitio } of animales.bandadas) {
          if (sitio) cerca = Math.min(cerca, lejos(en, sitio.centro) - sitio.radio);
        }
      }
    }
    expect(cerca).toBeGreaterThan(0.25);
  });
});

test('la gente del andén no pasa por encima de Francia', () => {
  const francia = animales.perros.find(({ id }) => id === 'francia');
  if (!francia) throw new Error('Falta Francia');
  const { centro, radio } = francia.andanza;
  const vecinos = partirAndenes(popayan, suelo, proyeccion)
    .filter(({ desde, hasta }) => Math.min(lejos(desde, centro), lejos(hasta, centro)) < 100)
    .flatMap((tramo) => poblarAndenes(popayan, tramo.trazar(), 0, []));
  expect(vecinos.length).toBeGreaterThan(5);
  let cerca = Number.POSITIVE_INFINITY;
  for (let segundos = 0; segundos < 600; segundos += 0.5) {
    for (const uno of vecinos) cerca = Math.min(cerca, lejos(dondeEsta(uno, segundos), centro));
  }
  expect(cerca).toBeGreaterThan(radio + 0.6);
});

test('Francia empieza echada mirando a la calle', () => {
  const francia = animales.perros.find(({ id }) => id === 'francia');
  if (!francia) throw new Error('Falta Francia');
  const [cadera, , cabeza] = bultosDe(francia.andanza, animales.inicio['francia']?.reloj ?? 0);
  if (!cadera || !cabeza) throw new Error('Falta su cuerpo');
  const rumbo = Math.atan2(cabeza.centro.x - cadera.centro.x, cadera.centro.z - cabeza.centro.z);
  expect((rumbo * 180) / Math.PI).toBeCloseTo(69);
});

test('cada paloma de la cornisa tiene la cornisa justo debajo', () => {
  const edificio = popayan.edificios.find(({ id }) => id === 'conjunto-9820285');
  if (!edificio) throw new Error('Falta el Palacio Arzobispal');
  const malla = new Malla();
  ponerEdificio(malla, edificio, popayan.estilo, proyeccion);
  const perchas = animales.bandadas.flatMap(({ palomas }) =>
    palomas.flatMap(({ percha }) => (percha ? [percha] : [])),
  );
  expect(perchas).toHaveLength(24);
  for (const percha of perchas) {
    const alturas = alturasEn(malla.posiciones, percha);
    expect(Math.min(...alturas.map((y) => Math.abs(y - percha.y)))).toBeLessThan(0.02);
    // Ni por dentro del muro ni bajo un techo.
    expect(alturas.filter((y) => y > percha.y + 0.05)).toEqual([]);
  }
});

/** A qué alturas hay una superficie en ese punto. */
function alturasEn(posiciones: readonly number[], { x, z }: Punto): number[] {
  const alturas: number[] = [];
  for (let i = 0; i < posiciones.length; i += 9) {
    const [ax = 0, ay = 0, az = 0, bx = 0, by = 0, bz = 0, cx = 0, cy = 0, cz = 0] =
      posiciones.slice(i, i + 9);
    const area = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz);
    if (Math.abs(area) < 1e-9) continue;
    const a = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / area;
    const b = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / area;
    if (a >= 0 && b >= 0 && a + b <= 1) alturas.push(a * ay + b * by + (1 - a - b) * cy);
  }
  return alturas;
}

test('corriendo diez minutos alrededor del perro, ni se tocan ni se atraviesan', () => {
  const entorno = { choques: crearChoques(estorbos), animales };
  const [perro] = animales.perros;
  if (!perro) throw new Error('Falta el perro');
  let mundo = crearMundo(popayan, entorno);
  const { centro } = perro.andanza;
  mundo = { ...mundo, jugador: { x: centro.x - 3, z: centro.z + 0.5, rumbo: 0 } };
  let cerca = Number.POSITIVE_INFINITY;
  let anduvo = 0;
  let antes = mundo.animales[perro.id]?.reloj ?? 0;
  for (let i = 0; i < 36_000; i++) {
    const { x, z } = mundo.jugador;
    // Va siempre hacia el perro, con un desvío que cambia: lo rodea, se le para delante y a ratos se va.
    const hacia = Math.atan2(centro.x - x, z - centro.z) + Math.sin(i * 0.013) * 1.4;
    const seVa = i % 1800 > 900;
    const rumbo = hacia + (seVa && lejos(centro, mundo.jugador) < 6 ? Math.PI : 0);
    const orden = { adelante: i % 700 < 500 ? 1 : 0, lado: 0, rumbo, correr: i % 1400 < 700 };
    mundo = avanzar(mundo, orden, entorno);
    const reloj = mundo.animales[perro.id]?.reloj ?? 0;
    if (reloj > antes) anduvo++;
    antes = reloj;
    for (const bulto of bultosDe(perro.andanza, reloj)) {
      cerca = Math.min(cerca, lejos(bulto.centro, mundo.jugador) - bulto.radio - 0.35);
    }
  }
  expect(cerca).toBeGreaterThan(-0.01);
  // Y no se queda pasmado para siempre.
  expect(anduvo).toBeGreaterThan(3_000);
});

test.each([
  [6, 4.5],
  [12, 11.98],
  [18, 17.98],
])('a las %i la campana de la Catedral hace volar a las palomas del maíz', (toque, desde) => {
  const entorno = {
    choques: crearChoques({ muros: [], postes: [] }),
    animales,
    campanas: ubicarCampanas(popayan.sonidos, proyeccion),
  };
  // Lejos del parque, para que nadie más las espante.
  const paseo = { desde: proyeccion.aCoordenada({ x: 300, z: 0 }), giro: 0 };
  const quieto = { adelante: 0, lado: 0, rumbo: 0, correr: false };
  let mundo = crearMundo({ origen: popayan.origen, paseo }, entorno);
  mundo = { ...mundo, hora: desde };
  const vuelo = () => mundo.animales['palomas-del-maiz']?.vuelo ?? 0;
  const ritmo = popayan.luz?.ritmo;
  let antes = Number.NaN;
  while (mundo.hora < toque) {
    antes = vuelo();
    mundo = avanzar(mundo, quieto, entorno, { ritmo });
  }
  expect(antes).toBe(0);
  expect(vuelo()).toBeGreaterThan(0);
});
