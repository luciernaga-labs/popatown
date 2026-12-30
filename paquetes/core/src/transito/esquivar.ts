import type { Punto } from '../mapa/proyeccion.ts';
import type { Circulacion } from './avanzar.ts';
import { dondeVa, type Pose, quedaLejos, type Vehiculos } from './carro.ts';
import type { Red } from './red.ts';

/** Lo que ocupa un carro en la calle, con las puntas redondas. */
export interface Bulto extends Pose {
  readonly largo: number;
  readonly ancho: number;
}

/** Lo que hace falta para mover los carros. No cambia al jugar. */
export interface Calles {
  readonly red: Red;
  readonly vehiculos: Vehiculos;
}

/** Los carros que quedan a menos de esos metros de un punto. */
export function bultosCerca(
  { carros }: Circulacion,
  { red, vehiculos }: Calles,
  punto: Punto,
  metros: number,
): Bulto[] {
  return carros.flatMap(({ vehiculo, ruta, avance, espera }) => {
    const medidas = vehiculos[vehiculo];
    if (!medidas || espera > 0) return [];
    const { largo, ancho } = medidas;
    const alcance = metros + largo / 2;
    if (quedaLejos(red, ruta, avance, punto, alcance)) return [];
    const pose = dondeVa(red, ruta, avance);
    if (Math.hypot(pose.x - punto.x, pose.z - punto.z) > alcance) return [];
    return [{ ...pose, largo, ancho }];
  });
}

/**
 * Le quita al paso lo que lo acerca a un carro. Nunca empuja: así un carro no puede meter a nadie en
 * un muro, y quien quede tocándolo siempre puede irse. Si nada estorba devuelve el mismo `hacia`.
 */
export function rodear(desde: Punto, hacia: Punto, radio: number, bultos: readonly Bulto[]): Punto {
  let [dx, dz] = [hacia.x - desde.x, hacia.z - desde.z];
  const queAcerca = (bulto: Bulto) => {
    const llega = { x: desde.x + dx, z: desde.z + dz };
    const [nx, nz, lejos] = alBulto(llega, bulto);
    const entra = dx * nx + dz * nz;
    return lejos < radio && entra < -1e-9 ? { nx, nz, entra } : undefined;
  };
  if (!bultos.some(queAcerca)) return hacia;
  // Al rodear un carro puede acercarse a otro: por eso se miran dos veces.
  for (const bulto of [...bultos, ...bultos]) {
    const golpe = queAcerca(bulto);
    if (!golpe) continue;
    dx -= golpe.entra * golpe.nx;
    dz -= golpe.entra * golpe.nz;
  }
  return bultos.some(queAcerca) ? desde : { x: desde.x + dx, z: desde.z + dz };
}

/** Hacia dónde queda afuera del carro, y a cuántos metros está su borde. */
function alBulto({ x, z }: Punto, bulto: Bulto): readonly [nx: number, nz: number, lejos: number] {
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
