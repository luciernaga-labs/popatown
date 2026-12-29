import type { Ciudad } from '../ciudad/contrato.ts';
import type { Proyeccion, Punto } from '../mapa/proyeccion.ts';

export interface Solido {
  /** Id del objeto. */
  readonly de: string;
  readonly centro: Punto;
  readonly radio: number;
}

/** En radianes, para girar sobre el eje vertical un modelo cuyo frente mira hacia +z. */
export const giroDe = (grados = 0): number => Math.PI - (grados * Math.PI) / 180;

/** Los círculos que ocupan los objetos, ya puestos en la ciudad. */
export function solidosDe(
  { objetos = [], modelos = {} }: Pick<Ciudad, 'objetos' | 'modelos'>,
  proyeccion: Proyeccion,
): Solido[] {
  return objetos.flatMap(({ id, modelo, en, giro }) => {
    const pie = proyeccion.aMetros(en);
    const [cos, sen] = [Math.cos(giroDe(giro)), Math.sin(giroDe(giro))];
    return (modelos[modelo]?.solidos ?? []).map(({ en: [x, z], radio }) => ({
      de: id,
      centro: { x: pie.x + x * cos + z * sen, z: pie.z - x * sen + z * cos },
      radio,
    }));
  });
}
