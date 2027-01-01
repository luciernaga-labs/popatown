import {
  type Coordenada,
  crearProyeccion,
  type Edificio,
  type Punto,
  repartirSuelo,
  rodea,
  type Via,
} from '@popatown/core';
import { expect, test } from 'vitest';
import centro from '../../datos/centro.json' with { type: 'json' };
import oriente from '../../datos/oriente.json' with { type: 'json' };
import { aplicarRecetas } from '../aplicar-recetas.ts';
import { popayan } from '../index.ts';
import { occidente } from '../occidente.ts';
import { calles, cuadras, franjasDe, porCuadras } from './calles.ts';
import { alinearCasas, franjasRectas } from './calles-6-y-7.ts';

const { aMetros } = crearProyeccion(popayan.origen);
const delMapa = [
  ...centro.edificios,
  ...oriente.edificios,
  ...occidente.edificios,
] as unknown as readonly Edificio[];
/** Con el frente de las calles 6 y 7 ya en su línea: alinearlo no es quitarle nada a la casa. */
const originales = new Map(alinearCasas(delMapa).map((edificio) => [edificio.id, edificio]));
const enMetros = (puntos: readonly Coordenada[]) => puntos.map(aMetros);
const conEje = (vias: readonly Via[]) =>
  franjasDe(vias).map((franja) => ({ ...franja, eje: enMetros(franja.trazado) }));
/** Con las que se recortan las casas: van por el eje medido, antes de enderezar las calles. */
const franjas = conEje(
  aplicarRecetas(
    porCuadras([...centro.vias, ...oriente.vias, ...occidente.vias] as unknown as readonly Via[]),
    calles,
  ),
);
const rectas = franjasRectas.map(({ trazado, ancho }) => ({ eje: enMetros(trazado), ancho }));
const casas = popayan.edificios.map(({ id, contorno, patios = [], fachada }) => ({
  id,
  fachada,
  contorno: enMetros(contorno),
  patios: patios.map(enMetros),
}));
/** Las que dan a esas cuadras: revisar toda la ciudad en cada metro sería muy lento. */
const vecinas = casas.filter(({ contorno }) =>
  franjas.some(({ eje }) => contorno.some((punto) => lejania(eje, punto) < 25)),
);
const cambiadas = casas.filter(({ contorno, id, fachada }) => {
  if (fachada) return false;
  const original = originales.get(id);
  if (!original) return false;
  const antes = enMetros(original.contorno);
  return Math.abs(areaDe(antes) - areaDe(contorno)) > 0.01;
});

/** Metros de cada punta que ya son del cruce o de la esquina de la otra calle. */
const CRUCE = 9;
/** Lo mismo, con el tramo en el que una calle se cierra sobre otra más angosta. */
const CRUCE_CON_CIERRE = 30;
/** Metros de calzada de más que deja el bordillo al doblar redondo en una esquina. */
const ESQUINA_REDONDA = 1.8;

test('las cuadras del parque tienen el ancho anotado, menos frente a las casas con receta', () => {
  const angostas = franjas.flatMap(({ id, eje, ancho }) =>
    recorrer(eje).flatMap(({ punto, u }) => {
      const muros = [1, -1].map((lado) => masCercano(punto, { x: -u.z * lado, z: u.x * lado }));
      // Cada lado por aparte: una casa con receta no disculpa a la del frente.
      return muros.flatMap(({ metros, casa }) =>
        metros < ancho / 2 - 0.02 && !casa?.fachada
          ? [`${id}: ${casa?.id} a ${metros.toFixed(2)} m del eje`]
          : [],
      );
    }),
  );
  expect(angostas).toEqual([]);
});

test('la calzada dibujada mide lo que pide la cuadra donde ningún muro la estrecha', () => {
  const calzada = repartirSuelo(popayan, crearProyeccion(popayan.origen))
    .filter(({ superficie }) => superficie === 'calzada')
    .flatMap(({ anillos }) => anillos);
  const pisa = (punto: Punto) => calzada.filter((anillo) => rodea(anillo, punto)).length % 2 === 1;
  const otras = popayan.vias
    .filter(({ superficie = 'calzada' }) => superficie === 'calzada')
    .map(({ id, trazado, ancho }) => ({ id, eje: enMetros(trazado), ancho }));
  const deCuadra = new Set(conEje(popayan.vias).map(({ id }) => id));
  const cortas = otras.flatMap(({ id, eje, ancho }) => {
    if (!deCuadra.has(id)) return [];
    return recorrer(eje, CRUCE_CON_CIERRE).flatMap(({ punto, u }) =>
      [1, -1].flatMap((lado) => {
        const alLado = (metros: number) =>
          avanzar(punto, { x: -u.z * lado, z: u.x * lado }, metros);
        // La calzada se aleja 0,3 m de cualquier muro.
        const borde = alLado(ancho / 2);
        const estorba = vecinas.some(
          ({ contorno }) => rodea(contorno, borde) || lejania(cerrar(contorno), borde) < 0.4,
        );
        const afuera = alLado(ancho / 2 + 0.1);
        // Allí solo puede haber calzada de otra calle que llega.
        const llega = otras.some(
          (via) => via.id !== id && lejania(via.eje, afuera) < via.ancho / 2 + ESQUINA_REDONDA,
        );
        const sobra = pisa(afuera) && !llega;
        const falta = !pisa(alLado(ancho / 2 - 0.1)) && !estorba;
        return sobra || falta
          ? [
              `${id}: ${sobra ? 'sobra' : 'falta'} calzada en ${punto.x.toFixed(0)}, ${punto.z.toFixed(0)}`,
            ]
          : [];
      }),
    );
  });
  expect(cortas).toEqual([]);
});

test('ensanchar solo quita lo que estorba: ninguna casa se parte ni desaparece', () => {
  const PASO = 0.5;
  expect(casas.filter(({ id }) => originales.has(id))).toHaveLength(delMapa.length);
  // Solo cuida que haya qué revisar: baja cada vez que una de estas casas estrena receta.
  expect(cambiadas.length).toBeGreaterThan(5);
  const perdidos = cambiadas.map(({ id, contorno }) => {
    const antes = enMetros(originales.get(id)?.contorno ?? []);
    const [xs, zs] = [antes.map(({ x }) => x), antes.map(({ z }) => z)];
    let puntos = 0;
    for (let x = Math.min(...xs); x < Math.max(...xs); x += PASO) {
      for (let z = Math.min(...zs); z < Math.max(...zs); z += PASO) {
        const enCalle = [...franjas, ...rectas].some(
          ({ eje, ancho }) => lejania(eje, { x, z }) < ancho / 2 + 0.1 && !pasado(eje, { x, z }),
        );
        // Un punto justo sobre el muro puede caer a cualquier lado.
        const enElMuro = lejania(cerrar(antes), { x, z }) < 0.05;
        if (enCalle || enElMuro) continue;
        if (rodea(antes, { x, z }) && !rodea(contorno, { x, z })) puntos++;
      }
    }
    return { id, puntos };
  });
  expect(perdidos.filter(({ puntos }) => puntos > 0)).toEqual([]);
});

test('ningún patio queda abierto a la calle', () => {
  const abiertos = cambiadas.filter(({ contorno, patios }) =>
    patios.some((patio) =>
      patio.some((punto) => !rodea(contorno, punto) || lejania(cerrar(contorno), punto) < 0.3),
    ),
  );
  expect(abiertos.map(({ id }) => id)).toEqual([]);
});

test('cada cuadra ensanchada existe y deja sitio para los carros', () => {
  expect(franjas).toHaveLength(Object.keys(cuadras).length);
  for (const { entreMuros, anden } of Object.values(cuadras)) {
    expect(entreMuros - anden * 2).toBeGreaterThan(5.5);
  }
});

test('por la zona peatonal no pasan carros, y su piso va a ras', () => {
  const peatonales = popayan.vias.filter(({ superficie = 'calzada' }) => superficie !== 'calzada');
  expect(peatonales.map(({ id }) => id)).toContain('via-32405492-plazoleta');
  expect(peatonales.filter(({ transito }) => transito)).toEqual([]);

  const calzada = repartirSuelo(popayan, crearProyeccion(popayan.origen))
    .filter(({ superficie }) => superficie === 'calzada')
    .flatMap(({ anillos }) => anillos);
  const { eje = [] } = franjas.find(({ id }) => id === 'via-32405492-plazoleta') ?? {};
  const puntos = recorrer(eje);
  expect(puntos.length).toBeGreaterThan(30);
  const hundidos = puntos.filter(
    ({ punto }) => calzada.filter((anillo) => rodea(anillo, punto)).length % 2 === 1,
  );
  expect(hundidos).toEqual([]);
});

test.each([
  ['Calle 3', 'oriente'],
  ['Calle 4', 'occidente'],
  ['Calle 5', 'oriente'],
  ['Calle 6', 'occidente'],
  ['Calle 7', 'oriente'],
  ['Calle 8', 'occidente'],
  ['Carrera 3', 'norte'],
  ['Carrera 4', 'sur'],
  ['Carrera 5', 'norte'],
  ['Carrera 6', 'norte'],
  ['Carrera 7', 'sur'],
  ['Carrera 8', 'norte'],
  ['Carrera 9', 'sur'],
])('los carros van por la %s hacia el %s', (nombre, rumbo) => {
  // Las del centro: más al oriente las calles dan curvas y cambian de rumbo.
  const delCentro = new Set(centro.vias.map(({ id }) => id));
  const vias = popayan.vias.filter(
    ({ id, nombre: suyo, transito }) => suyo === nombre && transito && delCentro.has(id),
  );
  expect(vias.length).toBeGreaterThan(0);
  const alReves = vias.filter(({ trazado, transito }) => {
    const [a, b] = [trazado[0], trazado.at(-1)];
    if (!a || !b || transito?.sentido === 'ambos') return true;
    const [desde, hasta] = transito?.sentido === 'ida' ? [a, b] : [b, a];
    const oriente = hasta[0] - desde[0];
    const norte = hasta[1] - desde[1];
    const va =
      Math.abs(oriente) > Math.abs(norte)
        ? oriente > 0
          ? 'oriente'
          : 'occidente'
        : norte > 0
          ? 'norte'
          : 'sur';
    return va !== rumbo;
  });
  expect(alReves.map(({ id }) => id)).toEqual([]);
});

test('entre los carros y los muros cabe medio carro', () => {
  const muros = casas.map(({ id, contorno }) => {
    const [xs, zs] = [contorno.map(({ x }) => x), contorno.map(({ z }) => z)];
    const [x0, x1, z0, z1] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
    /** Descarta los muros lejanos: medirlos todos en cada metro es muy lento. */
    const cerca = ({ x, z }: Punto, metros: number) =>
      x > x0 - metros && x < x1 + metros && z > z0 - metros && z < z1 + metros;
    return { id, contorno, borde: cerrar(contorno), cerca };
  });
  const apretadas = popayan.vias
    .filter(({ transito }) => transito)
    .flatMap(({ id, trazado, ancho, transito }) => {
      const carril = transito?.sentido === 'ambos' ? ancho / 4 : 0;
      return recorrer(enMetros(trazado), 0).flatMap(({ punto }) => {
        const roza = muros.find(
          ({ contorno, borde, cerca }) =>
            cerca(punto, carril + 1) &&
            (lejania(borde, punto) < carril + 1 || rodea(contorno, punto)),
        );
        return roza ? [`${id}: ${roza.id} en ${punto.x.toFixed(0)}, ${punto.z.toFixed(0)}`] : [];
      });
    });
  expect(apretadas).toEqual([]);
});

/** Un punto cada metro, sin los cruces de las puntas. */
function recorrer(eje: readonly Punto[], cruce = CRUCE) {
  const tramos = eje.slice(1).map((b, i) => {
    const a = eje[i] ?? b;
    const largo = Math.hypot(b.x - a.x, b.z - a.z);
    return { a, largo, u: { x: (b.x - a.x) / largo, z: (b.z - a.z) / largo } };
  });
  const total = tramos.reduce((suma, { largo }) => suma + largo, 0);
  let antes = 0;
  return tramos.flatMap(({ a, largo, u }) => {
    const desde = antes;
    antes += largo;
    return Array.from({ length: Math.floor(largo) }, (_, i) => i)
      .filter((i) => desde + i > cruce && desde + i < total - cruce)
      .map((i) => ({ punto: avanzar(a, u, i), u }));
  });
}

const avanzar = ({ x, z }: Punto, u: Punto, metros: number): Punto => ({
  x: x + u.x * metros,
  z: z + u.z * metros,
});

/** El primer muro que toca una línea desde ese punto. */
function masCercano(desde: Punto, u: Punto) {
  let cerca: { metros: number; casa?: (typeof casas)[number] } = { metros: 30 };
  for (const casa of vecinas) {
    for (const [i, a] of casa.contorno.entries()) {
      const b = casa.contorno[(i + 1) % casa.contorno.length] ?? a;
      const [ex, ez] = [b.x - a.x, b.z - a.z];
      const cruz = u.x * ez - u.z * ex;
      if (cruz === 0) continue;
      const [dx, dz] = [a.x - desde.x, a.z - desde.z];
      const metros = (dx * ez - dz * ex) / cruz;
      const t = (dx * u.z - dz * u.x) / cruz;
      if (metros > 0 && metros < cerca.metros && t >= 0 && t <= 1) cerca = { metros, casa };
    }
  }
  return cerca;
}

const cerrar = (anillo: readonly Punto[]) => [...anillo, ...anillo.slice(0, 1)];

/** Si el punto queda más allá de alguna punta de la calle. */
function pasado(eje: readonly Punto[], { x, z }: Punto): boolean {
  return [eje, eje.toReversed()].some(([a, b]) => {
    if (!a || !b) return false;
    const [dx, dz] = [b.x - a.x, b.z - a.z];
    return ((x - a.x) * dx + (z - a.z) * dz) / Math.hypot(dx, dz) < -0.1;
  });
}

function lejania(linea: readonly Punto[], { x, z }: Punto): number {
  return Math.min(
    ...linea.slice(1).map((b, i) => {
      const a = linea[i] ?? b;
      const [dx, dz] = [b.x - a.x, b.z - a.z];
      const avance = ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz || 1);
      const t = Math.max(0, Math.min(1, avance));
      return Math.hypot(a.x + dx * t - x, a.z + dz * t - z);
    }),
  );
}

function areaDe(anillo: readonly Punto[]): number {
  return Math.abs(
    anillo.reduce((suma, a, i) => {
      const b = anillo[(i + 1) % anillo.length] ?? a;
      return suma + a.x * b.z - b.x * a.z;
    }, 0) / 2,
  );
}
