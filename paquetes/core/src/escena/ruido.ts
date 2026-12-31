import {
  DataTexture,
  LinearFilter,
  LinearMipmapLinearFilter,
  RedFormat,
  RepeatWrapping,
} from 'three';
import { crearAzar } from '../azar/azar.ts';

const LADO = 128;
/** Celdas a lo ancho de cada capa de ruido: de la mancha grande al grano. Cada una pesa la mitad. */
const CAPAS = [4, 9, 21, 43];
/** Fija: la misma mancha en cada carga y en cada equipo. */
const SEMILLA = 1;

let hechas: DataTexture | undefined;

/** Ruido suave que se repite sin costura. El piso y los muros comparten la misma textura. */
export function pedirManchas(): DataTexture {
  hechas ??= crearManchas();
  return hechas;
}

/** Lo que da la textura en promedio, de 0 a 1: así termina viéndose de lejos. */
export function promediar({ image }: DataTexture): number {
  const datos: ArrayLike<number> = image.data ?? [];
  let suma = 0;
  for (let i = 0; i < datos.length; i++) suma += datos[i] ?? 0;
  return suma / (datos.length || 1) / 255;
}

function crearManchas(): DataTexture {
  const capas = CAPAS.map((celdas, i) => {
    const azar = crearAzar(SEMILLA, 'muros', `${i}`);
    const rejilla = Array.from({ length: celdas * celdas }, azar);
    return { celdas, peso: 0.5 ** i, rejilla };
  });
  const total = capas.reduce((suma, { peso }) => suma + peso, 0);
  const datos = Uint8Array.from({ length: LADO * LADO }, (_, i) => {
    const [x, y] = [(i % LADO) / LADO, Math.floor(i / LADO) / LADO];
    const suma = capas.reduce(
      (junto, { celdas, peso, rejilla }) =>
        junto + peso * leer(rejilla, celdas, x * celdas, y * celdas),
      0,
    );
    return Math.round((suma / total) * 255);
  });
  const textura = new DataTexture(datos, LADO, LADO, RedFormat);
  textura.wrapS = textura.wrapT = RepeatWrapping;
  textura.magFilter = LinearFilter;
  // Sin las versiones pequeñas, las manchas titilarían de lejos.
  textura.minFilter = LinearMipmapLinearFilter;
  textura.generateMipmaps = true;
  textura.needsUpdate = true;
  return textura;
}

/** El valor entre las cuatro puntas de la celda. La última celda se une con la primera. */
function leer(rejilla: readonly number[], celdas: number, x: number, y: number): number {
  const [ix, iy] = [Math.floor(x), Math.floor(y)];
  const [tx, ty] = [curva(x - ix), curva(y - iy)];
  const en = (dx: number, dy: number) =>
    rejilla[((iy + dy) % celdas) * celdas + ((ix + dx) % celdas)] ?? 0;
  const fila = (dy: number) => en(0, dy) * (1 - tx) + en(1, dy) * tx;
  return fila(0) * (1 - ty) + fila(1) * ty;
}

const curva = (t: number) => t * t * (3 - 2 * t);
