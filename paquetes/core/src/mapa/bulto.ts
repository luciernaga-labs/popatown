import type { Punto } from './proyeccion.ts';

/** Lo que ocupa un carro en la calle, con las puntas redondas. */
export interface Bulto extends Punto {
  /** En radianes: 0 es el norte y crece hacia el oriente. */
  readonly rumbo: number;
  readonly largo: number;
  readonly ancho: number;
}

/** El carro o la moto que se le puede venir encima a alguien. */
export interface VehiculoCerca extends Bulto {
  /** Metros por segundo, negativa si va para atrás. */
  readonly velocidad: number;
  /** Radianes que dobla por cada metro, positivos a la derecha. */
  readonly curva: number;
  /** Si va por encima de un puente. */
  readonly arriba: boolean;
}

/** Dónde queda un punto visto desde el vehículo. El lado se cuenta desde la curva que lleva. */
export function desdeElVehiculo(
  { x, z, rumbo }: Bulto,
  curva: number,
  punto: Punto,
): { readonly adelante: number; readonly derecha: number } {
  const [sen, cos] = [Math.sin(rumbo), Math.cos(rumbo)];
  const [dx, dz] = [punto.x - x, punto.z - z];
  const adelante = dx * sen - dz * cos;
  return { adelante, derecha: dx * cos + dz * sen - (curva * adelante ** 2) / 2 };
}

/** Metros de un punto al borde de un carro. Es negativo si está adentro. */
export const lejosDelBulto = (punto: Punto, bulto: Bulto) => alBulto(punto, bulto)[2];

/** El punto más cercano que queda a esos metros del borde. Si ya lo está, devuelve el mismo. */
export function sacarDelBulto(punto: Punto, bulto: Bulto, metros: number): Punto {
  const [nx, nz, lejos] = alBulto(punto, bulto);
  const falta = metros - lejos;
  return falta > 0 ? { x: punto.x + nx * falta, z: punto.z + nz * falta } : punto;
}

/** Hacia dónde queda afuera del carro, y a cuántos metros está su borde. */
export function alBulto(
  { x, z }: Punto,
  bulto: Bulto,
): readonly [nx: number, nz: number, lejos: number] {
  const [sen, cos] = [Math.sin(bulto.rumbo), Math.cos(bulto.rumbo)];
  const [dx, dz] = [x - bulto.x, z - bulto.z];
  const recto = Math.max(0, (bulto.largo - bulto.ancho) / 2);
  const alFrente = Math.min(Math.max(dx * sen - dz * cos, -recto), recto);
  const [ex, ez] = [dx - alFrente * sen, dz + alFrente * cos];
  const lejos = Math.hypot(ex, ez);
  // Justo en el eje, se sale por la derecha.
  return lejos < 1e-6
    ? [cos, sen, -bulto.ancho / 2]
    : [ex / lejos, ez / lejos, lejos - bulto.ancho / 2];
}
