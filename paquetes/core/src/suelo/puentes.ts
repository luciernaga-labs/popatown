import type { Ciudad } from '../ciudad/contrato.ts';
import type { Lado } from '../malla/planos.ts';
import { type Anillo, orientar, rodea } from '../malla/poligonos.ts';
import type { Proyeccion, Punto } from '../mapa/proyeccion.ts';
import type { CotaPuesta } from './cota.ts';

/** Un pedazo derecho del piso de un puente. */
export interface Losa {
  readonly contorno: Anillo;
  readonly altura: CotaPuesta;
}

/** Un puente en metros. */
export interface PuentePuesto {
  readonly eje: readonly Punto[];
  readonly losas: readonly Losa[];
  /** Los dos bordes largos. Las puntas quedan abiertas. */
  readonly barandas: readonly Lado[];
  readonly apoyos: readonly Anillo[];
  readonly color: number;
  readonly dibujo?: string;
  /** Metros sobre el origen, o nada si el punto queda por fuera del puente. */
  alturaEn(punto: Punto): number | undefined;
}

export function ponerPuentes(
  puentes: NonNullable<Ciudad['puentes']>,
  proyeccion: Proyeccion,
): PuentePuesto[] {
  return puentes.map(({ eje, ancho, apoyos = [], color, dibujo }) => {
    const puntas = eje.map(({ en, altura }) => ({ ...proyeccion.aMetros(en), altura }));
    const orillas = puntas.map((_, i) => orillasEn(puntas, i, ancho / 2));
    const barandas: Lado[] = [];
    const losas = puntas.slice(1).flatMap((hasta, i): Losa[] => {
      const [desde, antes, despues] = [puntas[i], orillas[i], orillas[i + 1]];
      if (!desde || !antes || !despues) return [];
      const [a, b] = antes;
      const [d, c] = despues;
      barandas.push([a, d], [b, c]);
      // Entre los dos cortes, no a lo largo del eje: así dos tramos que doblan se juntan a la misma altura.
      const altura = (punto: Punto) => {
        const [recorrido, falta] = [lejosDe(a, b, punto), lejosDe(d, c, punto)];
        return (
          desde.altura + ((hasta.altura - desde.altura) * recorrido) / (recorrido + falta || 1)
        );
      };
      return [{ contorno: [a, b, c, d], altura }];
    });
    return {
      eje: puntas,
      losas,
      barandas,
      apoyos: apoyos.flatMap((apoyo) => orientar([apoyo.map(proyeccion.aMetros)])),
      color,
      ...(dibujo === undefined ? {} : { dibujo }),
      alturaEn: (punto) => losas.find(({ contorno }) => rodea(contorno, punto))?.altura(punto),
    };
  });
}

/** Metros de un punto a la recta que pasa por otros dos. */
const lejosDe = (a: Punto, b: Punto, { x, z }: Punto) =>
  Math.abs((b.x - a.x) * (z - a.z) - (b.z - a.z) * (x - a.x)) / Math.hypot(b.x - a.x, b.z - a.z);

/** Los dos bordes del puente en una punta de su eje. Donde dobla, van por la mitad del ángulo. */
function orillasEn(eje: readonly Punto[], i: number, medio: number): readonly [Punto, Punto] {
  const en = eje[i] ?? { x: 0, z: 0 };
  const llega = rumbo(eje[i - 1] ?? en, eje[i - 1] ? en : (eje[i + 1] ?? en));
  const sale = eje[i + 1] ? rumbo(en, eje[i + 1] ?? en) : llega;
  const suma = { x: llega.x + sale.x, z: llega.z + sale.z };
  // Más largo en la esquina: así el puente conserva su ancho.
  const lejos = medio / (suma.x * llega.x + suma.z * llega.z);
  const [x, z] = [-suma.z * lejos, suma.x * lejos];
  return [
    { x: en.x + x, z: en.z + z },
    { x: en.x - x, z: en.z - z },
  ];
}

function rumbo(desde: Punto, hasta: Punto): Punto {
  const largo = Math.hypot(hasta.x - desde.x, hasta.z - desde.z) || 1;
  return { x: (hasta.x - desde.x) / largo, z: (hasta.z - desde.z) / largo };
}
