import {
  armar,
  articulaciones,
  crearProyeccion,
  crearRelieve,
  cuantas,
  duracionDelCruce,
  duracionDelSalto,
  Malla,
  ponerEdificio,
  ponerEn,
  posarAve,
  posarCruce,
  reunirAves,
} from '@popatown/core';
import { describe, expect, test } from 'vitest';
import { popayan } from './index.ts';

const proyeccion = crearProyeccion(popayan.origen);
const relieve = crearRelieve(popayan, proyeccion);
const { terrenoEn, alturaEn } = relieve;
const aves = reunirAves(popayan, proyeccion, relieve);

/** Lado de cada celda, en metros. */
const CELDA = 1;
const celda = (x: number, z: number) => `${Math.floor(x / CELDA)},${Math.floor(z / CELDA)}`;

/** La altura mayor de lo construido y lo sembrado en cada celda, sobre el andén del centro. */
const topes = new Map<string, number>();
const anotar = (x: number, y: number, z: number) => {
  const cual = celda(x, z);
  topes.set(cual, Math.max(topes.get(cual) ?? 0, y));
};
for (const edificio of popayan.edificios) {
  const malla = new Malla();
  ponerEdificio(malla, edificio, popayan.estilo, proyeccion);
  const { posiciones } = malla;
  for (let i = 0; i < posiciones.length; i += 9) {
    const [ax = 0, ay = 0, az = 0, bx = 0, by = 0, bz = 0, cx = 0, cy = 0, cz = 0] =
      posiciones.slice(i, i + 9);
    const y = Math.max(ay, by, cy) + terrenoEn({ x: ax, z: az });
    const largo = Math.max(
      Math.hypot(ax - bx, az - bz),
      Math.hypot(bx - cx, bz - cz),
      Math.hypot(cx - ax, cz - az),
    );
    const trozos = Math.max(1, Math.ceil(largo / CELDA));
    for (let j = 0; j <= trozos; j++) {
      for (let k = 0; k <= trozos - j; k++) {
        const [a, b] = [j / trozos, k / trozos];
        const c = 1 - a - b;
        anotar(ax * a + bx * b + cx * c, y, az * a + bz * b + cz * c);
      }
    }
  }
}
for (const { en, altura, radioCopa } of popayan.arboles ?? []) {
  const pie = proyeccion.aMetros(en);
  for (let x = -radioCopa; x <= radioCopa; x += CELDA) {
    for (let z = -radioCopa; z <= radioCopa; z += CELDA) {
      if (Math.hypot(x, z) <= radioCopa) {
        anotar(pie.x + x, altura + terrenoEn(pie), pie.z + z);
      }
    }
  }
}
/** Lo más alto a menos de un metro. */
const topeEn = (x: number, z: number) =>
  Math.max(
    ...[-1, 0, 1].flatMap((dx) =>
      [-1, 0, 1].map((dz) => topes.get(celda(x + dx * CELDA, z + dz * CELDA)) ?? 0),
    ),
  );

describe('las que cruzan el cielo', () => {
  test.each(aves.cielo)('$id pasan por encima de todo', (cruzan) => {
    let holgura = Number.POSITIVE_INFINITY;
    for (const sitio of cruzan.rutina.sitios.keys()) {
      for (let numero = 0; numero < 30; numero++) {
        const dura = duracionDelCruce(cruzan, numero);
        for (let reloj = 0; reloj < dura; reloj += 0.2) {
          for (const { x, y, z, tamano } of posarCruce(cruzan, { numero, reloj, sitio })) {
            if (tamano > 0) holgura = Math.min(holgura, y - topeEn(x, z));
          }
        }
      }
    }
    expect(holgura).toBeGreaterThan(2);
  });
});

describe.each(aves.posadas)('$id', (posadas) => {
  const { paradas } = posadas.rutina;
  const cerca = objetosCerca(paradas.flatMap(({ puestos }) => puestos));
  const saltos = [...paradas.keys()].flatMap((numero) =>
    Array.from({ length: cuantas(posadas) }, (_, i) => ({ numero, i })),
  );

  test('se para sobre algo, o entre las hojas de un árbol', () => {
    for (const { puestos, escondida } of paradas) {
      for (const { x, y, z } of puestos) {
        if (escondida) expect(arbolEn({ x, y, z }, 0)).toBeDefined();
        else expect(separado(cerca, x, z, y)).toBeLessThan(0.06);
      }
    }
  });

  test('posada, la cola le cuelga libre', () => {
    const { cola } = posadas.cuerpo;
    const [, alto, atras] = articulaciones(posadas.cuerpo).rabadilla;
    for (const { numero, i } of saltos) {
      if (paradas[numero]?.escondida) continue;
      const { x, y, z, rumbo, cabeceo, tamano } = posarAve(posadas, { numero, reloj: -9 }, i, 0);
      const enLaCola = (metros: number) => {
        const largo = (atras - metros) * tamano;
        const adelante = largo * Math.cos(cabeceo) + alto * tamano * Math.sin(cabeceo);
        return {
          x: x + Math.sin(rumbo) * adelante,
          y: y + alto * tamano * Math.cos(cabeceo) - largo * Math.sin(cabeceo),
          z: z - Math.cos(rumbo) * adelante,
        };
      };
      const [nace, acaba] = [enLaCola(0), enLaCola(cola.largo)];
      expect(cerca.some((triangulo) => cruza(triangulo, nace, acaba))).toBe(false);
    }
  });

  test('vuela sin atravesar nada, y por encima de la gente', () => {
    for (const { numero, i } of saltos) {
      const suyos = [numero, numero + 1].flatMap((cual) => {
        const parada = paradas[cual % paradas.length];
        const puesto = parada?.puestos[i];
        return parada?.escondida && puesto ? [arbolEn(puesto, 0)?.id] : [];
      });
      const dura = duracionDelSalto(posadas, numero);
      let antes: Lugar | undefined;
      for (let reloj = 0; reloj <= dura; reloj += 0.05) {
        const ahora = posarAve(posadas, { numero, reloj }, i, 0);
        if (ahora.alas < 1) continue;
        const donde = `salto ${numero}, ave ${i}: ${ahora.x}, ${ahora.y}, ${ahora.z}`;
        const [de, a] = [antes ?? ahora, ahora];
        antes = ahora;
        expect(
          cerca.some((triangulo) => cruza(triangulo, de, a)),
          donde,
        ).toBe(false);
        const arbol = arbolEn(ahora, 0.2)?.id;
        expect(arbol === undefined || suyos.includes(arbol), donde).toBe(true);
        // Los ojos de quien camina van a 1,65 m.
        expect(ahora.y - alturaEn(ahora, true), donde).toBeGreaterThan(2);
      }
    }
  });
});

/** El árbol en cuya copa cae ese punto. */
function arbolEn({ x, y, z }: Lugar, holgura: number) {
  return (popayan.arboles ?? []).find(({ en, altura, alturaLibre, radioCopa }) => {
    const pie = proyeccion.aMetros(en);
    const sube = y - terrenoEn(pie);
    return (
      Math.hypot(pie.x - x, pie.z - z) < radioCopa + holgura &&
      sube > alturaLibre - holgura &&
      sube < altura
    );
  });
}

type Triangulos = readonly (readonly number[])[];

/** Los triángulos de los objetos y edificios que quedan en el recuadro de esos puntos, con 5 metros de más. */
function objetosCerca(puntos: readonly Lugar[]): Triangulos {
  const borde = (eje: 'x' | 'z') => {
    const suyos = puntos.map((punto) => punto[eje]);
    return [Math.min(...suyos) - 5, Math.max(...suyos) + 5] as const;
  };
  const [[x0, x1], [z0, z1]] = [borde('x'), borde('z')];
  const adentro = (triangulo: readonly number[]) => {
    const [ax = 0, , az = 0, bx = 0, , bz = 0, cx = 0, , cz = 0] = triangulo;
    return (
      Math.max(ax, bx, cx) > x0 &&
      Math.min(ax, bx, cx) < x1 &&
      Math.max(az, bz, cz) > z0 &&
      Math.min(az, bz, cz) < z1
    );
  };
  const deObjetos = (popayan.objetos ?? []).flatMap(({ modelo, en, giro = 0, enPuente }) => {
    const pie = proyeccion.aMetros(en);
    const base = alturaEn(pie, enPuente);
    const piezas = popayan.modelos?.[modelo]?.piezas ?? [];
    return partir(armar(piezas).posiciones).map((puntas) =>
      [0, 3, 6].flatMap((i) => {
        const [x = 0, y = 0, z = 0] = puntas.slice(i, i + 3);
        const lugar = ponerEn(pie, giro, [x, z]);
        return [lugar.x, y + base, lugar.z];
      }),
    );
  });
  const deEdificios = popayan.edificios.flatMap((edificio) => {
    const malla = new Malla();
    ponerEdificio(malla, edificio, popayan.estilo, proyeccion);
    return partir(malla.posiciones);
  });
  return [...deObjetos, ...deEdificios].filter(adentro);
}

const partir = (posiciones: readonly number[]): Triangulos =>
  Array.from({ length: posiciones.length / 9 }, (_, i) => posiciones.slice(i * 9, i * 9 + 9));

/** A qué alturas hay una superficie en ese punto. */
function alturasEn(triangulos: Triangulos, x: number, z: number): number[] {
  const alturas: number[] = [];
  for (const [
    ax = 0,
    ay = 0,
    az = 0,
    bx = 0,
    by = 0,
    bz = 0,
    cx = 0,
    cy = 0,
    cz = 0,
  ] of triangulos) {
    const area = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz);
    if (Math.abs(area) < 1e-9) continue;
    const a = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / area;
    const b = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / area;
    // Un poco de juego: la punta de un farol es un solo punto.
    if (a >= -0.05 && b >= -0.05 && a + b <= 1.05) alturas.push(a * ay + b * by + (1 - a - b) * cy);
  }
  return alturas;
}

interface Lugar {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

/** Si el tramo de un punto a otro atraviesa el triángulo. */
function cruza(triangulo: readonly number[], de: Lugar, a: Lugar): boolean {
  const [ax = 0, ay = 0, az = 0, bx = 0, by = 0, bz = 0, cx = 0, cy = 0, cz = 0] = triangulo;
  const volumen = (p: Lugar, q: Lugar, r: Lugar, s: Lugar) =>
    (q.x - p.x) * ((r.y - p.y) * (s.z - p.z) - (r.z - p.z) * (s.y - p.y)) -
    (q.y - p.y) * ((r.x - p.x) * (s.z - p.z) - (r.z - p.z) * (s.x - p.x)) +
    (q.z - p.z) * ((r.x - p.x) * (s.y - p.y) - (r.y - p.y) * (s.x - p.x));
  const [A, B, C] = [
    { x: ax, y: ay, z: az },
    { x: bx, y: by, z: bz },
    { x: cx, y: cy, z: cz },
  ];
  if (volumen(de, A, B, C) * volumen(a, A, B, C) >= 0) return false;
  const lados = [volumen(de, a, A, B), volumen(de, a, B, C), volumen(de, a, C, A)];
  return lados.every((lado) => lado > 0) || lados.every((lado) => lado < 0);
}

/** Cuánto le falta a un punto para tocar la superficie de arriba o de abajo que le queda más cerca. */
const separado = (triangulos: Triangulos, x: number, z: number, y: number) =>
  Math.min(...alturasEn(triangulos, x, z).map((alto) => Math.abs(alto - y)));
