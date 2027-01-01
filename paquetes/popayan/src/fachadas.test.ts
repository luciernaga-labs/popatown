import {
  acomodar,
  crearProyeccion,
  type Detalle,
  type Edificio,
  elMasLargo,
  frentesDe,
  letrerosDe,
  MAYUSCULA,
  Malla,
  type Punto,
  partir,
  ponerEdificio,
  ponerTelas,
  RENGLON,
  tramoDe,
} from '@popatown/core';
import { expect, test } from 'vitest';
import { cuadras, TOPE, topes } from './fachadas/cuadras.ts';
import { popayan } from './index.ts';

const { estilo, edificios } = popayan;
const proyeccion = crearProyeccion(popayan.origen);

function buscar(id: string): Edificio {
  const edificio = edificios.find((uno) => uno.id === id);
  if (!edificio) throw new Error(`No está ${id}`);
  return edificio;
}

test('ningún edificio está metido en otro', () => {
  const PASO = 0.5;
  const plantas = edificios.map(({ id, contorno, patios = [] }) => {
    const [borde = [], ...huecos] = [contorno, ...patios].map((anillo) =>
      anillo.map(proyeccion.aMetros),
    );
    return { id, borde, huecos, caja: rodear(borde) };
  });
  const cruces = plantas.flatMap((una, i) =>
    plantas.slice(i + 1).flatMap((otra) => {
      const x0 = Math.max(una.caja.x0, otra.caja.x0);
      const x1 = Math.min(una.caja.x1, otra.caja.x1);
      const z0 = Math.max(una.caja.z0, otra.caja.z0);
      const z1 = Math.min(una.caja.z1, otra.caja.z1);
      let puntos = 0;
      for (let x = x0 + PASO / 2; x < x1; x += PASO) {
        for (let z = z0 + PASO / 2; z < z1; z += PASO) {
          if (ocupa(una, { x, z }) && ocupa(otra, { x, z })) puntos++;
        }
      }
      const area = puntos * PASO * PASO;
      return area > 5 ? [`${una.id} y ${otra.id}: ${area} m²`] : [];
    }),
  );
  expect(cruces).toEqual([]);
});

test('los frentes corregidos miden lo que dicen las fichas', () => {
  const largo = (id: string, mira: 'norte' | 'sur' | 'occidente') => {
    const [parte] = partir(buscar(id), estilo, proyeccion);
    return parte && elMasLargo(frentesDe(parte, mira))?.largo;
  };
  expect(largo('edificio-197016016', 'norte')).toBeCloseTo(8.3, 1);
  expect(largo('conjunto-9820285', 'norte')).toBeCloseTo(24.8, 1);
  expect(largo('edificio-197016003', 'norte')).toBeCloseTo(26.7, 1);
  expect(largo('conjunto-9900472', 'sur')).toBeCloseTo(45.1, 1);
});

test('las partes de un edificio suman su contorno', () => {
  for (const edificio of edificios.filter(({ fachada }) => fachada?.cuerpos)) {
    const [resto, ...cuerpos] = partir(edificio, estilo, proyeccion);
    const dePiso = cuerpos.filter(({ entero }) => entero);
    const suma = [resto, ...dePiso].reduce(
      (total, parte) => total + (parte?.anillos ?? []).reduce((s, a) => s + areaDe(a), 0),
      0,
    );
    const { contorno, patios = [] } = edificio;
    const [casa = 0, ...huecos] = [contorno, ...patios].map((anillo) =>
      Math.abs(areaDe(anillo.map(proyeccion.aMetros))),
    );
    const area = huecos.reduce((resto, hueco) => resto - hueco, casa);
    expect(Math.abs(suma - area)).toBeLessThan(0.5);
  }
});

test('ningún detalle se sale de su muro', () => {
  const salidos = edificios.flatMap((edificio) =>
    partir(edificio, estilo, proyeccion).flatMap((parte) =>
      (parte.acabado?.frentes ?? []).flatMap((frente) => {
        const { mira, detalles = [] } = frente;
        if (detalles.length === 0) return [];
        const mitad = (tramoDe(parte, frente)?.largo ?? 0) / 2;
        return detalles
          .filter((detalle) => alcance(detalle) > mitad + 0.01)
          .map(({ tipo, base }) => `${edificio.id}, ${mira}: ${tipo} a ${base} m`);
      }),
    ),
  );
  expect(salidos).toEqual([]);
});

test('ningún letrero tapa un vano ni una moldura', () => {
  const frentes = edificios.flatMap(({ id, fachada }) =>
    [fachada, ...(fachada?.cuerpos ?? [])].flatMap((acabado) =>
      (acabado?.frentes ?? []).map(({ detalles = [] }) => ({ id, detalles })),
    ),
  );
  const letreros = frentes.flatMap(({ id, detalles }) =>
    detalles.flatMap((detalle) => (detalle.tipo === 'letrero' ? [{ id, detalle, detalles }] : [])),
  );
  expect(letreros.map(({ detalle }) => detalle.texto).sort()).toEqual([
    'ACERTEMOS',
    'Agente de',
    'BANCO',
    'BANCO GNB',
    'Banco de Bogotá',
    'Bancolombia',
    'CAUCA',
    'CAUCA',
    'COLEGIO MAYOR',
    'Café',
    'Casa de la Moneda',
    'Centro de Convenciones',
    'Cosechas',
    'CÁMARA DE COMERCIO DEL',
    'CÁMARA DE COMERCIO DEL',
    'DEL CAUCA',
    'DEL CAUCA',
    'DHL',
    'Davivienda',
    'Dulce',
    'EDIFICIO',
    'FRAGANCIA',
    'Heladería',
    'Hotel Dann Monasterio',
    'INSTITUCIÓN',
    'Juan Valdez',
    'LOTERÍA',
    'La Cosecha',
    'Parrillada',
    'Popayán',
    'RESTAURANTE',
    'SUDAMERIS',
    'UNIVERSITARIA',
    'UNIÓN',
    'Union',
    'Western',
  ]);
  const tapados = letreros.flatMap(({ id, detalle, detalles }) =>
    detalles
      .filter((otro) => otro.tipo === 'vano' || otro.tipo === 'relieve')
      // La placa que lleva detrás no cuenta.
      .filter((otro) => otro.tipo === 'vano' || otro.vuelo > (detalle.separacion ?? 0))
      .filter(
        ({ base, alto, ancho = Number.POSITIVE_INFINITY, en = [0] }) =>
          base < detalle.base + detalle.alto &&
          base + alto > detalle.base &&
          en.some((uno) =>
            detalle.en.some((otro) => Math.abs(uno - otro) < (ancho + detalle.ancho) / 2),
          ),
      )
      .map(({ tipo, base }) => `${id}: ${detalle.texto} tapa ${tipo} a ${base} m`),
  );
  expect(tapados).toEqual([]);
});

test('los textos de los letreros caben en una imagen de 1.024 × 1.536 px', () => {
  const letreros = edificios.flatMap((edificio) => letrerosDe(edificio, estilo, proyeccion));
  const { largo, renglones } = acomodar(letreros);
  expect(largo * MAYUSCULA).toBeLessThanOrEqual(1024);
  expect(renglones * Math.ceil(RENGLON * MAYUSCULA)).toBeLessThanOrEqual(1536);
});

/** Metros del centro del frente a la orilla más lejana. Las siluetas sí pueden salirse, por las volutas. */
function alcance(detalle: Detalle): number {
  if (detalle.tipo === 'silueta' || detalle.tipo === 'torneado') return 0;
  if (detalle.tipo === 'adorno') return Math.max(...detalle.en.map(Math.abs));
  const mitad = detalle.tipo === 'reloj' ? detalle.radio : (detalle.ancho ?? 0) / 2;
  const marco = detalle.tipo === 'vano' ? (detalle.marco?.ancho ?? 0) : 0;
  return Math.max(0, ...(detalle.en ?? []).map((en) => Math.abs(en) + mitad + marco));
}

test('los balcones del costado occidental son 5, 2, 5 y 4, de sur a norte', () => {
  const casas = ['9900487', '9900488', '9900489', '9900490'].map((n) => buscar(`conjunto-${n}`));
  const balcones = casas.map(({ fachada }) =>
    (fachada?.frentes.find(({ mira }) => mira === 'oriente')?.detalles ?? [])
      .filter((detalle) => detalle.tipo === 'baranda' && detalle.vuelo > 0)
      .reduce((total, { en = [] }) => total + en.length, 0),
  );
  expect(balcones).toEqual([5, 2, 5, 4]);
});

test('cada tope es de un edificio con receta', () => {
  const conReceta = new Set(cuadras.flatMap((cuadra) => Object.keys(cuadra)));
  expect(Object.keys(topes).filter((id) => !conReceta.has(id))).toEqual([]);
});

test.each(
  cuadras.flatMap((cuadra) => Object.keys(cuadra)).map((id) => [id, topes[id] ?? TOPE] as const),
)('%s no pasa de %i triángulos', (id, tope) => {
  const malla = new Malla();
  ponerEdificio(malla, buscar(id), estilo, proyeccion);
  ponerTelas({ malla, suelto: [], afuera: [] }, buscar(id), estilo, proyeccion);
  expect(malla.posiciones.length / 9).toBeLessThanOrEqual(tope);
});

interface Planta {
  readonly borde: readonly Punto[];
  readonly huecos: readonly (readonly Punto[])[];
}

const ocupa = ({ borde, huecos }: Planta, punto: Punto) =>
  dentro(borde, punto) && !huecos.some((hueco) => dentro(hueco, punto));

function dentro(anillo: readonly Punto[], { x, z }: Punto): boolean {
  let adentro = false;
  let a = anillo.at(-1);
  for (const b of anillo) {
    if (a && a.z > z !== b.z > z && x < a.x + ((z - a.z) / (b.z - a.z)) * (b.x - a.x)) {
      adentro = !adentro;
    }
    a = b;
  }
  return adentro;
}

function rodear(anillo: readonly Punto[]) {
  const xs = anillo.map(({ x }) => x);
  const zs = anillo.map(({ z }) => z);
  return { x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs) };
}

const areaDe = (anillo: readonly Punto[]) =>
  anillo.reduce((suma, a, i) => {
    const b = anillo[(i + 1) % anillo.length] ?? a;
    return suma + (a.x * b.z - b.x * a.z) / 2;
  }, 0);
