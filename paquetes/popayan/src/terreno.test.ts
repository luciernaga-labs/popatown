import {
  apoyarCasas,
  crearProyeccion,
  crearRelieve,
  type Punto,
  reunirEstorbos,
  rodea,
  SUBIDA_MAXIMA,
  vanosDe,
} from '@popatown/core';
import { describe, expect, test } from 'vitest';
import { PISO as PISO_DE_LA_HERRERIA } from './fachadas/herreria-planta.ts';
import { PISO_DE_LA_TERRAZA } from './fachadas/negret-planta.ts';
import { parqueCaldas } from './fachadas/parque-caldas.ts';
import { popayan } from './index.ts';
import { PISO_DE_LA_BIBLIOTECA } from './suelo/biblioteca.ts';
import { PISO_DE_LA_IGLESIA } from './suelo/ermita.ts';
import {
  ALTO_DE_LA_PLAZOLETA,
  ANDEN_DEL_PALACIO,
  enElPalacio,
  PUERTA,
  UMBRAL,
} from './suelo/palacio-nacional.ts';
import { calles, terreno } from './terreno.ts';

const proyeccion = crearProyeccion(popayan.origen);
const relieve = crearRelieve(popayan, proyeccion);
const apoyos = apoyarCasas(popayan, proyeccion, relieve.terrenoEn);

/** Un punto cada medio metro. */
function caminar(esquinas: readonly Punto[]): Punto[] {
  return esquinas.slice(1).flatMap((b, i) => {
    const a = esquinas[i] ?? b;
    const pasos = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) * 2);
    return Array.from({ length: pasos }, (_, k) => ({
      x: a.x + ((b.x - a.x) * k) / pasos,
      z: a.z + ((b.z - a.z) * k) / pasos,
    }));
  });
}
const esquinasDe = (calle: string) => (calles[calle] ?? []).map(({ en }) => proyeccion.aMetros(en));

describe('el terreno', () => {
  test('cada esquina queda cerca de su altura', () => {
    for (const { en, metros } of Object.values(calles).flat()) {
      expect(Math.abs(relieve.terrenoEn(proyeccion.aMetros(en)) - metros)).toBeLessThan(0.4);
    }
  });

  test('ninguna calle se pasa de inclinada', () => {
    for (const calle of Object.keys(calles)) {
      const puntos = caminar(esquinasDe(calle));
      for (const [i, punto] of puntos.entries()) {
        const mas = puntos[i + 10];
        if (!mas) break;
        const largo = Math.hypot(mas.x - punto.x, mas.z - punto.z);
        const sube = Math.abs(relieve.terrenoEn(mas) - relieve.terrenoEn(punto));
        expect(sube / largo).toBeLessThan(0.055);
      }
    }
  });

  test('el parque y las casas que lo rodean quedan planos', () => {
    for (const { id, contorno } of popayan.edificios) {
      if (!(id in parqueCaldas)) continue;
      expect(apoyos(id)).toEqual({ base: 0, pie: 0 });
      for (const punto of contorno) {
        expect(relieve.terrenoEn(proyeccion.aMetros(punto))).toBe(0);
      }
    }
  });

  test('la cuadrícula cubre todo lo que se dobla', () => {
    const borde = [terreno.alturas[0], terreno.alturas.at(-1)].flatMap((fila) => fila ?? []);
    expect(Math.max(...borde.map(Math.abs))).toBe(0);
  });
});

describe('las casas', () => {
  test('ninguna puerta queda enterrada ni ninguna casa en el aire', () => {
    for (const edificio of popayan.edificios) {
      const { base, pie } = apoyos(edificio.id);
      for (const { tramo, centro, base: desde } of vanosDe(edificio, popayan.estilo, proyeccion)) {
        const [x, z] = [
          tramo.origen.x + tramo.u.x * centro + tramo.n.x * 0.3,
          tramo.origen.z + tramo.u.z * centro + tramo.n.z * 0.3,
        ];
        // A 30 cm del muro, una calle que cae de lado ya sube un par de centímetros.
        expect(base + desde - relieve.terrenoEn({ x, z })).toBeGreaterThan(-0.035);
      }
      // Debajo de estas hay un suelo con su propia altura, y sus costados son los que bajan al terreno.
      if (
        [
          PISO_DE_LA_IGLESIA,
          PISO_DE_LA_BIBLIOTECA,
          PISO_DE_LA_TERRAZA,
          PISO_DE_LA_HERRERIA,
        ].includes(base)
      )
        continue;
      for (const punto of edificio.contorno) {
        expect(pie).toBeLessThan(relieve.terrenoEn(proyeccion.aMetros(punto)) + 0.001);
      }
    }
  });
});

describe('a pie', () => {
  const { muros } = reunirEstorbos(popayan, relieve, proyeccion);
  const cruza = (a: Punto, b: Punto) =>
    muros.some(([c, d]) => {
      const lado = (p: Punto, q: Punto, r: Punto) =>
        Math.sign((q.x - p.x) * (r.z - p.z) - (q.z - p.z) * (r.x - p.x));
      return lado(a, b, c) !== lado(a, b, d) && lado(c, d, a) !== lado(c, d, b);
    });
  const revisar = (camino: readonly Punto[]) => {
    for (const [i, punto] of camino.entries()) {
      const mas = camino[i + 1];
      if (!mas) break;
      const salto = Math.abs(relieve.alturaEn(mas) - relieve.alturaEn(punto));
      expect(salto).toBeLessThanOrEqual(SUBIDA_MAXIMA);
      expect(cruza(punto, mas)).toBe(false);
    }
  };

  test('se llega del parque a la carrera 1 Este por las dos calles sin un salto', () => {
    revisar(caminar(esquinasDe('calle5')));
    revisar(caminar(esquinasDe('calle4').slice(0, -1)));
  });

  test.each([
    ['la carrera 4, de la calle 4 a la 5', 'via-673991134'],
    ['la carrera 3, de la calle 5 a la 4', 'via-1598011866'],
    ['la carrera 6, de la calle 4 a la 3', 'via-172705877'],
    ['la calle 3, de la carrera 6 a la 5', 'via-36979218-mosquera'],
    ['la calle 3, de la carrera 5 a la 4', 'via-36979218-acueducto'],
    ['la plazoleta de la biblioteca', 'via-32405492-plazoleta'],
  ])('se camina %s, por la calzada y por los dos andenes', (_, id) => {
    const { trazado = [], ancho = 0 } = popayan.vias.find((via) => via.id === id) ?? {};
    const [a, b] = trazado.map(proyeccion.aMetros);
    if (!a || !b) throw new Error(`No está ${id}`);
    const largo = Math.hypot(b.x - a.x, b.z - a.z);
    const u = { x: (b.x - a.x) / largo, z: (b.z - a.z) / largo };
    // Junto al bordillo: en la esquina más apretada una casa deja medio metro.
    const anden = ancho / 2 + 0.3;
    for (const lado of [-anden, 0, anden]) {
      revisar(caminar([a, b].map(({ x, z }): Punto => ({ x: x + u.z * lado, z: z - u.x * lado }))));
    }
  });

  test('se sube de la calle a la puerta de la Ermita por las gradas y por el paso inclinado', () => {
    const puerta = { x: 389, z: 178.6 };
    const abajo = { x: 374.5, z: 171 };
    const porLasGradas = [abajo, { x: 374.9, z: 176.5 }, puerta];
    const porElPaso = [
      abajo,
      { x: 374, z: 181.5 },
      { x: 384.6, z: 184 },
      { x: 386.5, z: 181 },
      puerta,
    ];
    for (const camino of [porLasGradas, porElPaso]) {
      revisar(caminar(camino));
    }
    expect(relieve.alturaEn({ x: 389.3, z: 178.6 })).toBe(PISO_DE_LA_IGLESIA);
  });

  test('se sube a la biblioteca por la carrera 6 y por la calle 3, y se le da la vuelta a la galería', () => {
    const puerta = { x: 97.8, z: -154.3 };
    revisar(caminar([{ x: 106, z: -151.5 }, puerta]));
    revisar(
      caminar([
        { x: 80, z: -140.5 },
        { x: 79.2, z: -146.2 },
        { x: 92.8, z: -142 },
        puerta,
        { x: 109.1, z: -186.9 },
        { x: 78, z: -197.8 },
      ]),
    );
    expect(relieve.alturaEn(puerta)).toBe(PISO_DE_LA_BIBLIOTECA);
  });

  test('por la plaza se va de las gradas del norte a la biblioteca, al puente y a la plazoleta', () => {
    const cima = { x: 101, z: -204.5 };
    const puerta = { x: 92.6, z: -192.6 };
    revisar(caminar([cima, { x: 94, z: -196 }, puerta]));
    revisar(caminar([cima, { x: 116, z: -203 }, { x: 122, z: -199 }, { x: 125, z: -196 }]));
    revisar(
      caminar([
        { x: 118.5, z: -183 },
        { x: 121, z: -190 },
        { x: 131, z: -206 },
        { x: 136.5, z: -213 },
      ]),
    );
    revisar(caminar([{ x: 119, z: -183 }, { x: 121, z: -191 }, { x: 113, z: -196 }, cima]));
    expect(relieve.alturaEn(puerta)).toBe(PISO_DE_LA_BIBLIOTECA);
  });

  test('a la plaza se baja por gradas parejas, que mueren donde se juntan la losa y el empedrado', () => {
    /** Los escalones que se pisan entre dos puntos, de arriba abajo. */
    const escalones = (desde: Punto, hasta: Punto) => {
      const pasos = 2000;
      const alturas = Array.from({ length: pasos + 1 }, (_, i) =>
        relieve.alturaEn({
          x: desde.x + ((hasta.x - desde.x) * i) / pasos,
          z: desde.z + ((hasta.z - desde.z) * i) / pasos,
        }),
      );
      return alturas.slice(1).flatMap((altura, i) => {
        const baja = (alturas[i] ?? 0) - altura;
        return Math.abs(baja) > 0.01 ? [baja] : [];
      });
    };
    const atravesadas = escalones({ x: 119, z: -183 }, { x: 121, z: -190 });
    expect(atravesadas).toHaveLength(4);
    for (const baja of atravesadas) expect(baja).toBeCloseTo(0.13, 2);
    // Las largas, cada vez más al norte.
    const largas = [
      [116.5, -190.5],
      [120, -195.6],
      [124, -201.5],
      [127.1, -206.2],
    ].map(([x = 0, z = 0]) => escalones({ x, z }, { x: x - 3.6, z: z - 2.4 }));
    expect(largas.map(({ length }) => length)).toEqual([3, 2, 1, 1]);
    for (const baja of largas.flat()) {
      expect(baja).toBeGreaterThan(0);
      expect(baja).toBeLessThan(0.14);
    }
    expect(escalones({ x: 127.5, z: -209.6 }, { x: 125.5, z: -209.6 })).toEqual([]);
  });

  test('se sube al Palacio Nacional por la puerta y a su plazoleta por las dos escaleras', () => {
    const en = (alOriente: number, alSur: number) =>
      proyeccion.aMetros(enElPalacio(alOriente, alSur));
    const puerta = en(PUERTA, -0.2);
    const estatua = en(-24, 10.1);
    revisar(caminar([en(PUERTA, -3), puerta]));
    revisar(caminar([en(-34.5, 3.2), en(-28, 3.2), estatua]));
    revisar(caminar([en(-3.4, -1.2), en(-3.4, 5), estatua]));
    expect(relieve.alturaEn(puerta)).toBeCloseTo(ANDEN_DEL_PALACIO + UMBRAL);
    expect(relieve.alturaEn(estatua)).toBeCloseTo(ANDEN_DEL_PALACIO + ALTO_DE_LA_PLAZOLETA);
  });
});

test('la subida de la Ermita es solo para caminar, entre andenes más altos', () => {
  const via = popayan.vias.find(({ id }) => id === 'via-566815061');
  expect(via?.superficie).toBe('piedra');
  const [a = { x: 0, z: 0 }, b = a] = via?.trazado.map(proyeccion.aMetros) ?? [];
  const largo = Math.hypot(b.x - a.x, b.z - a.z);
  const [x, z] = [(b.x - a.x) / largo, (b.z - a.z) / largo];
  const pisoEn = (metros: number, alSur: number) => {
    const punto = { x: a.x + x * metros - z * alSur, z: a.z + z * metros + x * alSur };
    const parte = relieve.partes.find(
      ({ anillos }) => anillos.filter((anillo) => rodea(anillo, punto)).length % 2 === 1,
    );
    return parte && `${parte.superficie} ${parte.nivel}`;
  };
  // Sin las bocas, que son de las carreras. El andén del sur llega hasta las gradas.
  for (let metros = 5; metros < largo - 4; metros++) {
    expect(pisoEn(metros, 0)).toBe('piedra -0.15');
  }
  for (let metros = 6; metros < 38; metros++) {
    expect(pisoEn(metros, 4.6)).toBe('anden 0');
    expect(pisoEn(metros, -4.6)).toBe('anden 0');
  }
});
