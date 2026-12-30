import { type Anillo, desplazar, giro, restar } from '../malla/poligonos.ts';
import type { Punto } from '../mapa/proyeccion.ts';

/** Una altura que cambia parejo en planta: `x * a + z * b + c`. */
export interface Plano {
  readonly a: number;
  readonly b: number;
  readonly c: number;
}

/** Una cara del techo: sus contornos en planta y el plano que la levanta. */
export interface Agua {
  readonly anillos: readonly Anillo[];
  /** Altura sobre el alero, en metros. En la cima plana, `a` y `b` son 0. */
  readonly plano: Plano;
}

interface Borde {
  /** Donde este borde puede mandar. Siempre es convexa. */
  readonly zona: Anillo;
  /** Metros en planta desde la recta del borde hacia adentro. */
  readonly distancia: Plano;
  readonly caja: Caja;
}

interface Caja {
  readonly minX: number;
  readonly maxX: number;
  readonly minZ: number;
  readonly maxZ: number;
}

/** En metros. Un borde más corto no alcanza a dar una dirección confiable. */
const BORDE_MINIMO = 0.01;
/** Metros de ancho. Lo más fino son restos de redondear los recortes. */
const TIRA_MINIMA = 0.003;
/** Con milímetros, el redondeo abre hilos entre dos aguas casi alineadas y se cuela una lejana. */
const DECIMALES = 5;
const MARGEN_CIMA = 0.02;
/** Metros cuadrados. Si las aguas dejan menos que esto, lo que sobra es más angosto que el margen: no hay cima. */
const CIMA_MINIMA = 0.001;

export const alturaEn = ({ a, b, c }: Plano, { x, z }: Punto) => x * a + z * b + c;

/**
 * Reparte el techo en aguas. Cada borde del alero levanta un plano hacia adentro y en cada punto
 * gana el más bajo. Lo que quede a más de `tope` metros de todos los bordes es cima plana.
 */
export function repartirAguas(alero: readonly Anillo[], pendiente: number, tope: number): Agua[] {
  const bordes = alero.flatMap((anillo) => levantarBordes(anillo, tope));
  const afuera = restar([rodear(bordes.flatMap(({ zona }) => zona))], alero);

  const aguas = bordes.flatMap((borde, i): Agua[] => {
    const ajeno = bordes.flatMap((otro, j) => {
      if (i === j || !seCruzan(borde.caja, otro.caja)) return [];
      const ventaja = diferencia(borde.distancia, otro.distancia);
      // Dos bordes sobre la misma recta empatan en todas partes: se queda el primero.
      if (esCero(ventaja)) return j < i ? [otro.zona] : [];
      const gana = cortar(otro.zona, ventaja);
      return gana.length > 2 ? [gana] : [];
    });
    const anillos = restar([borde.zona], [...ajeno, ...afuera], DECIMALES).filter(tieneAncho);
    if (anillos.length === 0) return [];
    const { a, b, c } = borde.distancia;
    return [{ anillos, plano: { a: a * pendiente, b: b * pendiente, c: c * pendiente } }];
  });

  if (sumarAreas(alero) - sumarAreas(aguas.flatMap(({ anillos }) => anillos)) < CIMA_MINIMA)
    return aguas;
  const resto = restar(
    alero,
    aguas.flatMap(({ anillos }) => anillos),
  );
  const cima = desplazar(desplazar(resto, -MARGEN_CIMA), MARGEN_CIMA);
  if (cima.length === 0) return aguas;
  return [...aguas, { anillos: cima, plano: { a: 0, b: 0, c: tope * pendiente } }];
}

/** Los patios giran al revés, así que se restan solos. */
const sumarAreas = (anillos: readonly Anillo[]) =>
  Math.abs(anillos.reduce((suma, anillo) => suma + giro(anillo), 0)) / 2;

function levantarBordes(anillo: Anillo, tope: number): Borde[] {
  const puntos = anillo.filter((p, i) => {
    const q = anillo[(i + 1) % anillo.length] ?? p;
    return Math.hypot(q.x - p.x, q.z - p.z) > BORDE_MINIMO;
  });
  const lados = puntos.map((desde, i) => {
    const hasta = puntos[(i + 1) % puntos.length] ?? desde;
    const largo = Math.hypot(hasta.x - desde.x, hasta.z - desde.z);
    // Contornos y patios giran en sentidos contrarios: esta dirección siempre entra al techo.
    const adentro = { x: (desde.z - hasta.z) / largo, z: (hasta.x - desde.x) / largo };
    return { desde, hasta, adentro };
  });
  return lados.map(({ desde, hasta, adentro }, i) => {
    const antes = lados.at(i - 1)?.adentro ?? adentro;
    const despues = lados[(i + 1) % lados.length]?.adentro ?? adentro;
    const zona = [
      desde,
      hasta,
      avanzar(hasta, bisectriz(adentro, despues) ?? adentro, tope),
      avanzar(desde, bisectriz(antes, adentro) ?? adentro, tope),
    ];
    const distancia = {
      a: adentro.x,
      b: adentro.z,
      c: -(adentro.x * desde.x + adentro.z * desde.z),
    };
    return { zona, distancia, caja: medir(zona) };
  });
}

/**
 * En una esquina entrante las dos aguas se abren hasta encontrarse a mitad de camino; si no,
 * quedaría una cuña sin dueño. Avanza lo justo para que ambas ganen un metro. Nada si es saliente.
 */
function bisectriz(antes: Punto, despues: Punto): Punto | undefined {
  if (antes.x * despues.z - antes.z * despues.x >= 0) return undefined;
  // Un quiebre casi en U la mandaría al infinito.
  const largo = Math.max(1 + antes.x * despues.x + antes.z * despues.z, 0.01);
  return { x: (antes.x + despues.x) / largo, z: (antes.z + despues.z) / largo };
}

const avanzar = (p: Punto, hacia: Punto, metros: number): Punto => ({
  x: p.x + hacia.x * metros,
  z: p.z + hacia.z * metros,
});

const diferencia = (uno: Plano, otro: Plano): Plano => ({
  a: uno.a - otro.a,
  b: uno.b - otro.b,
  c: uno.c - otro.c,
});

const esCero = ({ a, b, c }: Plano) => Math.hypot(a, b) < 1e-6 && Math.abs(c) < 1e-3;

/** La parte de un anillo convexo donde el plano es positivo. */
function cortar(anillo: Anillo, plano: Plano): Anillo {
  return anillo.flatMap((p, i) => {
    const q = anillo[(i + 1) % anillo.length] ?? p;
    const enP = alturaEn(plano, p);
    const enQ = alturaEn(plano, q);
    const propio = enP >= 0 ? [p] : [];
    if (enP >= 0 === enQ >= 0) return propio;
    const parte = enP / (enP - enQ);
    return [...propio, { x: p.x + (q.x - p.x) * parte, z: p.z + (q.z - p.z) * parte }];
  });
}

function medir(puntos: readonly Punto[]): Caja {
  const xs = puntos.map(({ x }) => x);
  const zs = puntos.map(({ z }) => z);
  return {
    minX: Math.min(...xs),
    maxX: Math.max(...xs),
    minZ: Math.min(...zs),
    maxZ: Math.max(...zs),
  };
}

const seCruzan = (uno: Caja, otro: Caja) =>
  uno.minX < otro.maxX && otro.minX < uno.maxX && uno.minZ < otro.maxZ && otro.minZ < uno.maxZ;

function rodear(puntos: readonly Punto[]): Anillo {
  const { minX, maxX, minZ, maxZ } = medir(puntos);
  return [
    { x: minX - 1, z: minZ - 1 },
    { x: maxX + 1, z: minZ - 1 },
    { x: maxX + 1, z: maxZ + 1 },
    { x: minX - 1, z: maxZ + 1 },
  ];
}

function tieneAncho(anillo: Anillo): boolean {
  const vuelta = anillo.reduce((suma, p, i) => {
    const q = anillo[(i + 1) % anillo.length] ?? p;
    return suma + Math.hypot(q.x - p.x, q.z - p.z);
  }, 0);
  return Math.abs(giro(anillo)) > TIRA_MINIMA * vuelta;
}
