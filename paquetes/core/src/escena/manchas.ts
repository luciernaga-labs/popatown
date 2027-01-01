import {
  BufferGeometry,
  CircleGeometry,
  Float32BufferAttribute,
  InstancedMesh,
  Matrix4,
  MeshBasicMaterial,
} from 'three';

/** Metros. La separa del piso para que no parpadee. */
export const ALTO_MANCHA = 0.015;
/** Metros. */
export const RADIO_MANCHA = 0.36;
/** Todo queda en un punto, que no pinta nada. */
export const SIN_DIBUJAR = new Matrix4().makeScale(0, 0, 0);

/** La sombra de quien se mueve: una mancha redonda que se desvanece hacia el borde. */
export const crearManchas = (cuantas: number) => enManchas(redonda(), cuantas);

function redonda(): BufferGeometry {
  const circulo = new CircleGeometry(RADIO_MANCHA, 10).rotateX(-Math.PI / 2);
  const { count } = circulo.getAttribute('position');
  // El primer punto es el centro; los demás van en el borde.
  const colores = Array.from({ length: count }, (_, i) => [0, 0, 0, i === 0 ? 0.5 : 0]).flat();
  // Sin lo que no usa: así comparte programa con la sombra de los carros, que tampoco lo trae.
  return circulo
    .deleteAttribute('normal')
    .deleteAttribute('uv')
    .setAttribute('color', new Float32BufferAttribute(colores, 4));
}

/** Cada anillo de la sombra de un carro, en partes de su medio ancho y su medio largo, y qué tan oscuro va. */
const BAJO_EL_CARRO = [
  { ancho: 0.8, largo: 0.9, oscuro: 0.86 },
  { ancho: 1, largo: 0.99, oscuro: 0.6 },
  { ancho: 1.16, largo: 1.06, oscuro: 0.2 },
  { ancho: 1.42, largo: 1.17, oscuro: 0 },
] as const;
const PUNTAS = 20;
/** Qué tan cuadradas quedan las esquinas: 1 sería un óvalo. */
const ESQUINA = 0.45;

/** La sombra que pega un carro al piso: oscura y pareja debajo, y suave al salir. Mide 2 por 2 metros. */
export function crearSombrasDeCarro(
  cuantas: number,
): InstancedMesh<BufferGeometry, MeshBasicMaterial> {
  const recta = (parte: number) => Math.sign(parte) * Math.abs(parte) ** ESQUINA;
  const anillos = BAJO_EL_CARRO.flatMap(({ ancho, largo }) =>
    Array.from({ length: PUNTAS }, (_, i) => {
      const angulo = ((i + 0.5) / PUNTAS) * Math.PI * 2;
      return [recta(Math.cos(angulo)) * ancho, 0, recta(Math.sin(angulo)) * largo];
    }),
  );
  const [adentro] = BAJO_EL_CARRO;
  const oscuros = BAJO_EL_CARRO.flatMap(({ oscuro }) => Array(PUNTAS).fill(oscuro));
  const caras = Array.from({ length: PUNTAS }, (_, i) => {
    const sigue = (i + 1) % PUNTAS;
    const franjas = BAJO_EL_CARRO.slice(1).flatMap((_, k) => {
      const [a, b] = [1 + k * PUNTAS, 1 + (k + 1) * PUNTAS];
      return [a + i, a + sigue, b + i, a + sigue, b + sigue, b + i];
    });
    return [0, 1 + sigue, 1 + i, ...franjas];
  }).flat();
  const sombra = new BufferGeometry();
  sombra.setAttribute('position', new Float32BufferAttribute([0, 0, 0, ...anillos.flat()], 3));
  sombra.setAttribute(
    'color',
    new Float32BufferAttribute(
      [adentro.oscuro, ...oscuros].flatMap((oscuro) => [0, 0, 0, oscuro]),
      4,
    ),
  );
  return enManchas(sombra.setIndex(caras), cuantas);
}

function enManchas(
  forma: BufferGeometry,
  cuantas: number,
): InstancedMesh<BufferGeometry, MeshBasicMaterial> {
  const material = new MeshBasicMaterial({
    vertexColors: true,
    transparent: true,
    depthWrite: false,
  });
  const malla = new InstancedMesh(forma, material, cuantas);
  malla.frustumCulled = false;
  return malla;
}
