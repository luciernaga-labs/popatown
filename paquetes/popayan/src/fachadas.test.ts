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
} from '@popatown/core';
import { expect, test } from 'vitest';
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
      (parte.acabado?.frentes ?? []).flatMap(({ mira, detalles = [] }) => {
        if (detalles.length === 0) return [];
        const mitad = (elMasLargo(frentesDe(parte, mira))?.largo ?? 0) / 2;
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
    'Café',
    'Cosechas',
    'CÁMARA DE COMERCIO DEL',
    'CÁMARA DE COMERCIO DEL',
    'DHL',
    'Davivienda',
    'Dulce',
    'FRAGANCIA',
    'Juan Valdez',
    'La Cosecha',
    'Parrillada',
    'RESTAURANTE',
    'SUDAMERIS',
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

/** Los topes que puso Rendimiento para celular. */
test.each([
  ['edificio-197016003', 4500],
  // La Gobernación y la Secretaría subieron de 4500 y 1500 por el frente nuevo de la carrera 6.
  ['conjunto-9900472', 5200],
  ['edificio-197016016', 2000],
  ['conjunto-9820285', 3000],
  // La Alcaldía, con sus dos frentes, y la casa larga que la sigue.
  ['conjunto-7969079', 6700],
  ['conjunto-9820279', 1500],
  ['edificio-558076636', 1500],
  ['edificio-558076637', 1500],
  ['conjunto-9900487', 1500],
  ['conjunto-9900488', 1500],
  ['conjunto-9900489', 1500],
  ['conjunto-9900490', 2000],
  ['edificio-712155047', 1500],
  ['edificio-712154931', 2400],
  ['edificio-767338827', 1500],
  ['conjunto-9900473', 2200],
  ['edificio-558077068', 3000],
  ['edificio-558082364', 3000],
  ['conjunto-9820277', 1500],
  ['conjunto-9900464', 2000],
  ['conjunto-9900465', 1500],
  ['conjunto-9900466', 1500],
  ['conjunto-9900467', 1500],
  // Tres casas en un contorno.
  ['conjunto-10302745', 3000],
  ['conjunto-10302744', 1500],
  ['edificio-558019035', 3000],
  // Monasterio e iglesia: 92 m de frente.
  ['conjunto-10302741', 6000],
  ['conjunto-10303018', 4500],
  ['conjunto-10303017', 1500],
  // El Paraninfo y sus dos alas en la calle 5, 94 m, 61 m sobre la carrera 4 y la casa de la calle 4.
  // Falta acordarlo con Rendimiento.
  ['conjunto-7969080', 5700],
  ['edificio-746033693', 1500],
  ['conjunto-10303009', 1500],
  ['conjunto-10303008', 1500],
  ['edificio-746033719', 1500],
  ['conjunto-10303016', 1500],
  ['edificio-746033735', 1500],
  ['edificio-746033718', 1500],
  ['conjunto-10303013', 1500],
  ['conjunto-10303012', 1500],
  ['edificio-94796859', 3000],
  ['estimada-calle-5-norte-k3-1', 1500],
  ['estimada-calle-5-norte-k3-2', 1500],
  ['estimada-calle-5-norte-k3-3', 1500],
  ['estimada-calle-5-norte-k3-4', 1500],
  ['estimada-calle-5-norte-k3-5', 1500],
  ['estimada-calle-5-norte-k3-6', 1500],
  ['estimada-calle-5-norte-k3-7', 1500],
  ['estimada-calle-5-sur-k3-1', 1500],
  ['estimada-calle-5-sur-k3-2', 1500],
  ['estimada-calle-5-sur-k3-3', 1500],
  ['estimada-calle-5-sur-k3-4', 1500],
  // Dan a dos calles.
  ['edificio-94796882', 2000],
  ['edificio-746033736', 2600],
  ['conjunto-19746647', 1500],
  ['edificio-746033748', 1500],
  ['edificio-746033749', 1500],
  ['conjunto-10303014', 1500],
  ['edificio-746033738', 1500],
  ['edificio-746033739', 1500],
  ['estimada-carrera-3-oriente-1', 1500],
  ...edificios
    .filter(({ id }) => id.startsWith('estimada-calle-4-'))
    .map(({ id }): [string, number] => [id, 2000]),
  // Calle 5, de la carrera 8 a la 7. La primera da a dos calles.
  ['conjunto-9900486', 2000],
  ['edificio-712154999', 1500],
  ['edificio-712155023', 1500],
  ['conjunto-9900497', 1500],
  ['edificio-712155053', 1500],
  ['edificio-712155049', 1500],
  ['edificio-712155048', 1500],
  // Calle 4, de la carrera 7 a la 8
  ['edificio-712154984', 1500],
  ['edificio-712154986', 1500],
  ['conjunto-9900491', 1500],
  ['edificio-712154936', 1500],
  ['edificio-712154937', 1500],
  ['edificio-712154939', 1500],
  ['conjunto-9900474', 1500],
  // Solo La Cosecha: esquina muy visible desde el parque, con siete puertas-balcón y balcón corrido en el chaflán.
  ['conjunto-9900492', 2200],
  // Biblioteca del Banco de la República: 28 columnas
  ['edificio-558017227', 3000],
  // Carrera 6, de la calle 4 a la 3
  ['conjunto-9900471', 1500],
  ['edificio-712154899', 1500],
  ['edificio-712154904', 1500],
  ['conjunto-9900468', 1500],
  // Calle 3, de la carrera 6 a la 5
  ['conjunto-9900462', 3000],
  ['conjunto-9900470', 1500],
  ['conjunto-9900469', 1500],
  // Museo Guillermo Valencia
  ['conjunto-9900463', 3000],
  // Carrera 8, de la calle 5 a la 4
  ['edificio-238624950', 3000],
  ['edificio-712154973', 1500],
  ['edificio-712154989', 1500],
  ['edificio-712154990', 1500],
  ['edificio-712154992', 1500],
  ['edificio-712154993', 1500],
  // El teatro: edificio principal, con dos frentes a la vista, esquina redondeada, balaustrada y ocho musas.
  ['edificio-558017228', 6300],
  // Carrera 7, de la calle 4 a la 3. El conjunto junta la casa de balcones y la Plaza Colonial.
  ['conjunto-9900478', 2200],
  ['edificio-712154914', 1500],
  // Calle 3, de la carrera 7 a la 6. Cada uno junta una casa de dos pisos y una de uno; Artes da además a la carrera 6.
  ['conjunto-10302438', 2000],
  ['conjunto-7969311', 2800],
])('%s no pasa de %i triángulos', (id, tope) => {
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
