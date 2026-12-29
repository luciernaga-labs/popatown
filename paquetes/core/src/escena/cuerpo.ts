import {
  BoxGeometry,
  BufferGeometry,
  Float32BufferAttribute,
  LatheGeometry,
  SphereGeometry,
  Vector2,
  Vector3,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { CUERPO, type Postura } from '../gente/andar.ts';
import type { Vector } from '../malla/malla.ts';

type Perfil = readonly (readonly [radio: number, y: number])[];

const BORDE_FALDA = { radio: 0.13, y: -0.225, fondo: 0.86 };

/** Cuánto se abre la falda hacia adelante y atrás para que la pierna no la atraviese. */
export function abrirFalda({ sentada, tronco, muslos }: Postura): number {
  // Sentada, la tela descansa sobre las piernas.
  if (sentada) return 0.55;
  const { radio, y, fondo } = BORDE_FALDA;
  const [x, , z] = tronco.frente;
  const inclinaciones = muslos.map(({ arriba }) => Math.abs(arriba[0] * x + arriba[2] * z));
  const pierna = Math.max(...inclinaciones) * -y + 0.078;
  return Math.max(pierna / (radio * fondo), 1);
}

/**
 * Las partes del cuerpo, en partes de la altura. Cada una se apoya en el origen de su hueso y mira
 * hacia +z; las extremidades cuelgan hacia abajo. Algunas traen formas que cada persona toma en parte:
 * en el tronco, la barriga; en el tocado y la carga, cuáles se esconden. La carga además se acomoda sobre la barriga.
 */
export function crearPartes() {
  const { muslo, pierna, tobillo, talon, punta, brazo, cuello } = CUERPO;
  return {
    // Abajo queda abierto y más ancho que los muslos, como una camisa por fuera.
    tronco: conBarriga(
      tornear(
        [
          [0.107, -0.035],
          [0.1, 0.035],
          [0.087, 0.11],
          [0.1, 0.22],
          [0.108, 0.285],
          [0.084, 0.322],
          [0.03, cuello],
        ],
        8,
        0.78,
      ),
    ),
    cabeza: unir(
      tornear(
        [
          [0.032, -0.02],
          [0.028, 0.045],
        ],
        5,
      ),
      new SphereGeometry(1, 8, 6).scale(0.047, 0.064, 0.055).translate(0, 0.09, 0.008),
    ),
    peloCorto: casquete(),
    peloLargo: unir(
      casquete(),
      // Media vuelta por detrás, hasta los hombros.
      new LatheGeometry(
        [new Vector2(0.05, -0.035), new Vector2(0.056, 0.03), new Vector2(0.052, 0.1)],
        6,
        Math.PI / 2 + 0.15,
        Math.PI - 0.3,
      ).scale(1, 1, 1.1),
    ),
    falda: tornear(
      [
        [BORDE_FALDA.radio, BORDE_FALDA.y],
        // Cubre los muslos y se cierra debajo de la camisa.
        [0.115, -0.08],
        [0.074, 0],
      ],
      8,
      BORDE_FALDA.fondo,
    ),
    muslo: tornear(
      [
        [0.036, -muslo - 0.012],
        [0.047, -0.1],
        [0.036, 0.0],
      ],
      6,
    ),
    pierna: tornear(
      [
        [0.023, -pierna - 0.012],
        [0.026, -pierna * 0.8],
        [0.037, -pierna * 0.3],
        [0.035, 0.012],
        // La rodilla cierra el hueco cuando la pierna se dobla.
        [0, 0.034],
      ],
      6,
    ),
    pie: zapato(tobillo, talon, punta),
    brazo: tornear(
      [
        [0.026, -brazo - 0.008],
        [0.032, -0.03],
        [0.026, 0.012],
        [0, 0.026],
      ],
      5,
    ),
    antebrazo: tornear(
      [
        [0, -0.215],
        [0.018, -0.19],
        [0.0145, -0.14],
        [0.022, -0.04],
        [0.02, 0.012],
      ],
      5,
      0.85,
    ),
    tocado: conOpciones([
      gorra(),
      tornear(
        [
          [0.115, 0.112],
          [0.066, 0.12],
          [0.06, 0.178],
          [0, 0.19],
        ],
        6,
        1.1,
      ),
    ]),
    carga: conOpciones([morral(), bolso(), delantal()], sobreLaBarriga),
  };
}

export type Parte = keyof ReturnType<typeof crearPartes>;

function tornear(perfil: Perfil, lados: number, fondo = 1): BufferGeometry {
  const puntos = perfil.map(([radio, y]) => new Vector2(radio, y));
  const malla = new LatheGeometry(puntos, lados).scale(1, 1, fondo);
  // En una punta cerrada, la mitad de los triángulos no tiene área y solo gasta.
  const enPunta = (vertice: number) => perfil[vertice % perfil.length]?.[0] === 0;
  const indices = Array.from(malla.getIndex()?.array ?? []);
  const llenos: number[] = [];
  for (let i = 0; i < indices.length; i += 3) {
    const trio = indices.slice(i, i + 3);
    if (trio.filter(enPunta).length < 2) llenos.push(...trio);
  }
  malla.setIndex(llenos);
  return malla;
}

/** Cubre la cabeza por encima y por detrás, y deja la cara libre. */
const casquete = () =>
  new SphereGeometry(1, 8, 3, 0, Math.PI * 2, 0, Math.PI * 0.56)
    .scale(0.057, 0.074, 0.067)
    .rotateX(-0.72)
    .translate(0, 0.096, 0.002);

function zapato(alto: number, talon: number, punta: number): BufferGeometry {
  const caja = new BoxGeometry(0.046, alto, talon + punta);
  const puntos = caja.getAttribute('position');
  for (let i = 0; i < puntos.count; i++) {
    const adelante = puntos.getZ(i) > 0;
    // Baja hacia la punta y se angosta por encima, como un tenis.
    if (puntos.getY(i) > 0) {
      puntos.setX(i, puntos.getX(i) * 0.8);
      if (adelante) puntos.setY(i, alto * -0.05);
    }
  }
  caja.translate(0, -alto / 2, (punta - talon) / 2);
  caja.computeVertexNormals();
  return caja;
}

/** Hasta dónde sale la barriga hacia adelante y a los lados, y a qué altura. */
const BARRIGA = { adelante: 0.058, lado: 0.03, y: 0.075 };

/** Cuánto empuja la barriga más grande a un punto del tronco, o a lo que se apoya en él. */
function correrPorBarriga(x: number, y: number, z: number): Vector {
  const radio = Math.hypot(x, z) || 1;
  // Baja despacio hacia el pecho y cae casi recta hacia el borde de la camisa.
  const altura = (y - BARRIGA.y) / (y > BARRIGA.y ? 0.1 : 0.14);
  const cuanto = Math.exp(-altura * altura);
  const adelante = Math.max(z / radio, 0) ** 0.8;
  return [(x / radio) * BARRIGA.lado * cuanto, 0, adelante * BARRIGA.adelante * cuanto];
}

/** La barriga más grande va como una forma que cada quien toma en parte. */
function conBarriga(malla: BufferGeometry): BufferGeometry {
  const puntos = malla.getAttribute('position');
  const corridos = Array.from({ length: puntos.count }, (_, i) =>
    correrPorBarriga(puntos.getX(i), puntos.getY(i), puntos.getZ(i)),
  );
  const llena = malla.clone();
  const lleno = llena.getAttribute('position');
  for (const [i, [dx, dy, dz]] of corridos.entries()) {
    lleno.setXYZ(i, lleno.getX(i) + dx, lleno.getY(i) + dy, lleno.getZ(i) + dz);
  }
  const [antes, despues] = [normalesDe(malla), normalesDe(llena)];
  return conFormas(malla, [
    {
      posiciones: corridos.flat(),
      normales: despues.map((valor, i) => valor - (antes[i] ?? 0)),
    },
  ]);
}

/** Las normales suaves. Junta los puntos repetidos: el torno cierra la vuelta con una costura. */
function normalesDe(malla: BufferGeometry): number[] {
  const copia = malla.clone();
  copia.computeVertexNormals();
  const [puntos, normales] = [copia.getAttribute('position'), copia.getAttribute('normal')];
  const clave = (i: number) =>
    [puntos.getX(i), puntos.getY(i), puntos.getZ(i)].map((valor) => valor.toFixed(5)).join();
  const juntas = new Map<string, Vector3>();
  const una = new Vector3();
  for (let i = 0; i < puntos.count; i++) {
    const suma = juntas.get(clave(i)) ?? new Vector3();
    juntas.set(clave(i), suma.add(una.fromBufferAttribute(normales, i)));
  }
  return Array.from({ length: puntos.count }, (_, i) =>
    una
      .copy(juntas.get(clave(i)) ?? una)
      .normalize()
      .toArray(),
  ).flat();
}

/** Varias prendas en una sola malla, con una forma que esconde cada una: cada persona deja solo la suya. */
function conOpciones(
  prendas: readonly BufferGeometry[],
  otras: (malla: BufferGeometry) => readonly Forma[] = () => [],
): BufferGeometry {
  const malla = unir(...prendas);
  const posiciones = Array.from(malla.getAttribute('position').array);
  const deCual = prendas.flatMap((prenda, i) =>
    new Array<number>(prenda.getAttribute('position').count * 3).fill(i),
  );
  // Esconder es llevar todos sus puntos al origen: sin área no se pinta nada.
  const esconder = (cual: number) => ({
    posiciones: posiciones.map((valor, i) => (deCual[i] === cual ? -valor : 0)),
    normales: posiciones.map(() => 0),
  });
  return conFormas(malla, [...prendas.map((_, i) => esconder(i)), ...otras(malla)]);
}

/** Lo que va sobre el tronco sale con la barriga. */
function sobreLaBarriga(malla: BufferGeometry): readonly Forma[] {
  const puntos = malla.getAttribute('position');
  const posiciones = Array.from({ length: puntos.count }, (_, i) =>
    correrPorBarriga(puntos.getX(i), puntos.getY(i), puntos.getZ(i)),
  ).flat();
  return [{ posiciones, normales: posiciones.map(() => 0) }];
}

interface Forma {
  readonly posiciones: readonly number[];
  readonly normales: readonly number[];
}

/** Lo que se suma a cada punto y a su normal. */
function conFormas(malla: BufferGeometry, formas: readonly Forma[]): BufferGeometry {
  malla.morphTargetsRelative = true;
  malla.morphAttributes = {
    position: formas.map(({ posiciones }) => new Float32BufferAttribute(posiciones, 3)),
    normal: formas.map(({ normales }) => new Float32BufferAttribute(normales, 3)),
  };
  return malla;
}

/** Copa redonda y visera al frente, un poco caída. */
const gorra = () =>
  unir(
    new SphereGeometry(1, 7, 3, 0, Math.PI * 2, 0, Math.PI / 2)
      .scale(0.061, 0.066, 0.071)
      .translate(0, 0.113, -0.002),
    new LatheGeometry([new Vector2(0.058, 0.006), new Vector2(0.104, -0.006)], 3, -0.72, 1.44)
      .scale(0.86, 1, 1.18)
      .translate(0, 0.113, 0),
  );

type Fila = readonly [izquierda: Vector3, derecha: Vector3];

/** Una cinta que pasa por cada punto, tan ancha como `ancho`. */
function cinta(
  puntos: readonly (readonly [x: number, y: number, z: number])[],
  [dx, dy]: readonly [number, number],
): BufferGeometry {
  const filas = puntos.map(
    ([x, y, z]): Fila => [new Vector3(x - dx, y - dy, z), new Vector3(x + dx, y + dy, z)],
  );
  const malla = new BufferGeometry().setFromPoints(filas.flat());
  malla.setIndex(
    filas.slice(1).flatMap((_, i) => {
      const a = i * 2;
      return [a, a + 1, a + 2, a + 1, a + 3, a + 2];
    }),
  );
  // Las demás partes la traen y para unirlas deben tener lo mismo.
  malla.setAttribute('uv', new Float32BufferAttribute(new Array(filas.length * 4).fill(0), 2));
  malla.computeVertexNormals();
  return malla;
}

/** En la espalda, con una correa en cada hombro. */
const morral = () =>
  unir(
    new BoxGeometry(0.15, 0.2, 0.065).translate(0, 0.19, -0.112),
    new BoxGeometry(0.11, 0.085, 0.03).translate(0, 0.145, -0.158),
    ...[-0.055, 0.055].map((x) =>
      cinta(
        [
          [x, 0.29, -0.08],
          [x, 0.34, 0],
          [x, 0.324, 0.053],
          [x, 0.285, 0.071],
          [x * 1.1, 0.17, 0.059],
        ],
        [0.011, 0],
      ),
    ),
  );

/** Al frente de la cadera izquierda, con la correa desde el hombro derecho. */
const bolso = () =>
  unir(
    new BoxGeometry(0.09, 0.07, 0.03).translate(-0.07, -0.005, 0.083),
    cinta(
      [
        [-0.08, 0.03, 0.078],
        [-0.035, 0.14, 0.065],
        [0.03, 0.26, 0.082],
        [0.054, 0.32, 0.064],
        [0.062, 0.343, 0],
        [0.05, 0.3, -0.08],
        [-0.03, 0.15, -0.08],
        [-0.085, 0.03, -0.058],
      ],
      [0.009, -0.005],
    ),
  );

/** Peto y falda corta, con la tira que pasa por el cuello. Más largo atravesaría las piernas al sentarse. */
const delantal = () =>
  unir(
    cinta(
      [
        [0, 0.275, 0.084],
        [0, 0.12, 0.08],
      ],
      [0.055, 0],
    ),
    cinta(
      [
        [0, 0.12, 0.08],
        [0, 0.03, 0.084],
        [0, -0.075, 0.092],
      ],
      [0.082, 0],
    ),
    ...[-0.045, 0.045].map((x) =>
      cinta(
        [
          [x, 0.27, 0.084],
          [x * 0.95, 0.325, 0.056],
          [x * 0.8, 0.345, 0],
        ],
        [0.008, 0],
      ),
    ),
  );

function unir(...partes: BufferGeometry[]): BufferGeometry {
  const junta = mergeGeometries(partes);
  if (!junta) throw new Error('Las partes del cuerpo no se pueden unir');
  return junta;
}
