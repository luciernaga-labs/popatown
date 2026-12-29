import type { Anillo } from '../malla/poligonos.ts';
import type { Punto } from '../mapa/proyeccion.ts';

/** Un pedazo derecho del eje, con el piso que le toca. */
export interface Tramo {
  /** Metros a lo largo del eje completo y metros a un lado, contados desde el centro. */
  medir(punto: Punto): readonly [largo: number, ancho: number];
  /** La parte de un contorno convexo que queda entre los dos quiebres. */
  recortar(contorno: Anillo): Anillo;
}

interface Corte {
  readonly en: Punto;
  /** Hacia dónde sigue el camino. */
  readonly hacia: Punto;
}

/** Parte un eje en tramos. En cada quiebre, el corte va por la mitad del ángulo, como un inglete. */
export function tramosDe(eje: readonly Punto[]): Tramo[] {
  const lados = eje.slice(1).flatMap((hasta, i) => {
    const desde = eje[i];
    if (!desde) return [];
    const largo = Math.hypot(hasta.x - desde.x, hasta.z - desde.z);
    const hacia = { x: (hasta.x - desde.x) / largo, z: (hasta.z - desde.z) / largo };
    return largo > 0 ? [{ desde, hasta, largo, hacia }] : [];
  });
  const [primero, ultimo] = [lados[0], lados.at(-1)];
  const daLaVuelta =
    lados.length > 2 &&
    primero !== undefined &&
    ultimo !== undefined &&
    Math.hypot(primero.desde.x - ultimo.hasta.x, primero.desde.z - ultimo.hasta.z) < 0.01;
  const centro = {
    x: lados.reduce((suma, { desde }) => suma + desde.x, 0) / lados.length,
    z: lados.reduce((suma, { desde }) => suma + desde.z, 0) / lados.length,
  };
  let recorrido = 0;
  return lados.map(({ desde, hasta, largo, hacia }, i) => {
    const antes = lados[i - 1] ?? (daLaVuelta ? ultimo : undefined);
    const despues = lados[i + 1] ?? (daLaVuelta ? primero : undefined);
    const comienzo = recorrido;
    recorrido += largo;
    // Por fuera de las puntas, el dibujo sigue derecho.
    const cortes: Corte[] = [];
    if (antes) cortes.push({ en: desde, hacia: sumar(antes.hacia, hacia) });
    if (despues) cortes.push({ en: hasta, hacia: invertir(sumar(hacia, despues.hacia)) });
    if (daLaVuelta) {
      // Lo que queda al otro lado del centro es del tramo de enfrente.
      const alLado = { x: -hacia.z, z: hacia.x };
      const haciaElCentro = (centro.x - desde.x) * alLado.x + (centro.z - desde.z) * alLado.z > 0;
      cortes.push({ en: centro, hacia: haciaElCentro ? invertir(alLado) : alLado });
    }
    return {
      medir: ({ x, z }) => {
        const [dx, dz] = [x - desde.x, z - desde.z];
        return [comienzo + dx * hacia.x + dz * hacia.z, dz * hacia.x - dx * hacia.z];
      },
      recortar: (contorno) => cortes.reduce(recortar, contorno),
    };
  });
}

/** Deja lo que queda del lado hacia donde mira el corte. */
function recortar(contorno: Anillo, { en, hacia }: Corte): Anillo {
  const avance = ({ x, z }: Punto) => (x - en.x) * hacia.x + (z - en.z) * hacia.z;
  return contorno.flatMap((b, i) => {
    const a = contorno.at(i - 1) ?? b;
    const [deA, deB] = [avance(a), avance(b)];
    const propio = deB >= 0 ? [b] : [];
    if (deA >= 0 === deB >= 0) return propio;
    const t = deA / (deA - deB);
    return [{ x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t }, ...propio];
  });
}

const sumar = (a: Punto, b: Punto): Punto => ({ x: a.x + b.x, z: a.z + b.z });
const invertir = ({ x, z }: Punto): Punto => ({ x: -x, z: -z });
