import type { Ciudad } from '../ciudad/contrato.ts';
import type { Proyeccion, Punto } from '../mapa/proyeccion.ts';

export interface Solido {
  /** Id del objeto. */
  readonly de: string;
  readonly centro: Punto;
  readonly radio: number;
  /** El negocio del objeto, si solo está mientras abre. */
  readonly negocio: string | undefined;
}

/** En radianes, para girar sobre el eje vertical un modelo cuyo frente mira hacia +z. */
export const giroDe = (grados = 0): number => Math.PI - (grados * Math.PI) / 180;

/** Lleva un punto medido desde el pie de un modelo a su sitio en la ciudad. */
export function ponerEn(pie: Punto, giro: number | undefined, [x, z]: readonly [number, number]) {
  const [cos, sen] = [Math.cos(giroDe(giro)), Math.sin(giroDe(giro))];
  return { x: pie.x + x * cos + z * sen, z: pie.z - x * sen + z * cos };
}

/** Los círculos que ocupan los objetos, ya puestos en la ciudad. */
export function solidosDe(
  { objetos = [], modelos = {} }: Pick<Ciudad, 'objetos' | 'modelos'>,
  proyeccion: Proyeccion,
): Solido[] {
  return objetos.flatMap(({ id, modelo, en, giro, negocio }) => {
    const pie = proyeccion.aMetros(en);
    return (modelos[modelo]?.solidos ?? []).map(({ en: desdeElPie, radio }) => ({
      de: id,
      centro: ponerEn(pie, giro, desdeElPie),
      radio,
      negocio,
    }));
  });
}
