import type { Edificio } from '../ciudad/contrato.ts';
import type { Proyeccion, Punto } from './proyeccion.ts';

/** Si un edificio tapa por completo la vista de un punto a otro. */
export type Mirada = (desde: Punto, hacia: Punto) => boolean;

/** Metros. Más allá no se dibuja nada. Sobra a propósito: los cerros se alejan cuando el mapa crece. */
export const ALCANCE_DE_LA_VISTA = 8000;

type Lado = readonly [Punto, Punto];

/** Metros. Lado de cada cuadro en que se reparten los muros, para mirar solo los del camino. */
const CUADRO = 16;
/** Metros. Uno más bajo deja ver por encima. */
const ALTO_QUE_TAPA = 3;

/** Mira solo el plano: no sabe de lomas ni de lo que se ve por encima de los techos. */
export function crearMirada(
  edificios: readonly Pick<Edificio, 'contorno' | 'altura'>[],
  { aMetros }: Proyeccion,
): Mirada {
  const cuadros = new Map<string, Lado[]>();
  for (const { contorno, altura } of edificios) {
    if (altura !== undefined && altura < ALTO_QUE_TAPA) continue;
    const puntos = contorno.map(aMetros);
    for (const [i, a] of puntos.entries()) {
      const b = puntos[(i + 1) % puntos.length];
      if (!b) continue;
      const lado: Lado = [a, b];
      for (const clave of cuadrosEntre(a, b)) {
        const lista = cuadros.get(clave);
        if (lista) lista.push(lado);
        else cuadros.set(clave, [lado]);
      }
    }
  }
  return (desde, hacia) => {
    for (const clave of cuadrosEntre(desde, hacia)) {
      if (cuadros.get(clave)?.some((lado) => seCruzan(desde, hacia, lado))) return true;
    }
    return false;
  };
}

/** Los cuadros que toca la línea entre dos puntos, y alguno de los vecinos en las esquinas. */
function* cuadrosEntre(a: Punto, b: Punto): Generator<string> {
  const veces = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / (CUADRO / 2)));
  const vistos = new Set<string>();
  let [xAntes, zAntes] = [indice(a.x), indice(a.z)];
  for (let i = 0; i <= veces; i++) {
    const x = indice(a.x + ((b.x - a.x) * i) / veces);
    const z = indice(a.z + ((b.z - a.z) * i) / veces);
    // Entre dos muestras en diagonal pudo pasar por cualquiera de las otras dos esquinas.
    for (const clave of [`${x},${zAntes}`, `${xAntes},${z}`, `${x},${z}`]) {
      if (vistos.has(clave)) continue;
      vistos.add(clave);
      yield clave;
    }
    [xAntes, zAntes] = [x, z];
  }
}

const indice = (metros: number) => Math.floor(metros / CUADRO);

const ladoDe = (a: Punto, b: Punto, p: Punto) =>
  (b.x - a.x) * (p.z - a.z) - (b.z - a.z) * (p.x - a.x);

const seCruzan = (a: Punto, b: Punto, [c, d]: Lado) =>
  ladoDe(a, b, c) * ladoDe(a, b, d) < 0 && ladoDe(c, d, a) * ladoDe(c, d, b) < 0;
