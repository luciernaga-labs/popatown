import { BoxGeometry, type BufferGeometry, LatheGeometry, SphereGeometry, Vector2 } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { CUERPO, type Postura } from '../gente/andar.ts';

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
 * hacia +z; las extremidades cuelgan hacia abajo.
 */
export function crearPartes() {
  const { muslo, pierna, tobillo, talon, punta, brazo, cuello } = CUERPO;
  return {
    // Abajo queda abierto y más ancho que los muslos, como una camisa por fuera.
    tronco: tornear(
      [
        [0.112, -0.035],
        [0.102, 0.03],
        [0.084, 0.12],
        [0.1, 0.22],
        [0.108, 0.285],
        [0.084, 0.322],
        [0.03, cuello],
      ],
      8,
      0.78,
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
        [0.105, -0.09],
        // Se cierra debajo de la camisa.
        [0.07, 0],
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
    sombrero: tornear(
      [
        [0.115, 0.112],
        [0.066, 0.12],
        [0.06, 0.178],
        [0, 0.19],
      ],
      6,
      1.1,
    ),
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

function unir(...partes: BufferGeometry[]): BufferGeometry {
  const junta = mergeGeometries(partes);
  if (!junta) throw new Error('Las partes del cuerpo no se pueden unir');
  return junta;
}
