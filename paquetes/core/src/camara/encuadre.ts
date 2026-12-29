import type { Vector } from '../malla/malla.ts';

/** Campo vertical en grados. Se abre en pantallas angostas, sin pasar del punto en que deforma. */
const CAMPO_NORMAL = 40;
const CAMPO_MAXIMO = 90;
/** Aire alrededor de lo encuadrado. */
const HOLGURA = 1.12;
/** Del espacio libre a lo alto, la parte que queda debajo; el resto es cielo. */
const PARTE_SUELO = 0.45;

export interface Lente {
  /** Campo vertical en grados. */
  readonly campo: number;
  /** Cuánto se sube la imagen, en partes del alto de la pantalla. Si es negativo, baja. */
  readonly corrimiento: number;
}

/** Un punto en el mismo rumbo del centro de lo encuadrado, a su distancia media y a la altura pedida. */
export function apuntar(desde: Vector, puntos: readonly Vector[], altura: number): Vector {
  const [x, , z] = desde;
  const centro = Math.atan2(
    suma(puntos, 2) - z * puntos.length,
    suma(puntos, 0) - x * puntos.length,
  );
  // Medir desde el centro evita el salto de 180° a -180°.
  const desvios = puntos.map(([px, , pz]) => {
    const angulo = Math.atan2(pz - z, px - x) - centro;
    return Math.atan2(Math.sin(angulo), Math.cos(angulo));
  });
  const rumbo = centro + (Math.min(...desvios) + Math.max(...desvios)) / 2;
  const distancia =
    puntos.reduce((total, [px, , pz]) => total + Math.hypot(px - x, pz - z), 0) / puntos.length;
  return [x + Math.cos(rumbo) * distancia, altura, z + Math.sin(rumbo) * distancia];
}

/**
 * La lente que hace caber los puntos en una pantalla. Solo depende de su forma, así que al girar
 * el celular la cámara no se mueve de donde la dejó la persona.
 */
export function crearLente(
  desde: Vector,
  hacia: Vector,
  puntos: readonly Vector[],
): (aspecto: number) => Lente {
  const vistos = puntos.map((punto) => proyectar(desde, hacia, punto));
  const semiancho = Math.max(...vistos.map(({ x }) => Math.abs(x)));
  const abajo = Math.min(...vistos.map(({ y }) => y));
  const alto = Math.max(...vistos.map(({ y }) => y)) - abajo;

  return (aspecto) => {
    const necesario = Math.max((semiancho * HOLGURA) / aspecto, (alto / 2) * HOLGURA);
    const mitad = Math.min(Math.max(necesario, tangente(CAMPO_NORMAL)), tangente(CAMPO_MAXIMO));
    const libre = 1 - alto / (2 * mitad);
    return {
      campo: (Math.atan(mitad) * 360) / Math.PI,
      corrimiento: libre * PARTE_SUELO - 0.5 - abajo / (2 * mitad),
    };
  };
}

/** Dónde se ve un punto a un metro de la cámara. */
function proyectar(desde: Vector, hacia: Vector, punto: Vector): { x: number; y: number } {
  const [ax, ay, az] = restar(hacia, desde);
  const [px, py, pz] = restar(punto, desde);
  const plano = Math.hypot(ax, az);
  const largo = Math.hypot(plano, ay);
  const adelante = (px * ax + pz * az) / plano;
  const fondo = (adelante * plano + py * ay) / largo;
  if (fondo <= 0) throw new Error('La vista encuadra algo que está detrás de la cámara');
  return {
    x: (pz * ax - px * az) / plano / fondo,
    y: (py * plano - adelante * ay) / largo / fondo,
  };
}

const restar = (a: Vector, b: Vector): Vector => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const suma = (puntos: readonly Vector[], eje: 0 | 2) =>
  puntos.reduce((total, punto) => total + punto[eje], 0);
const tangente = (campo: number) => Math.tan((campo * Math.PI) / 360);
