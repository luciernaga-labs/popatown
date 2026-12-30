import { BufferAttribute, BufferGeometry } from 'three';

/** Cuántas puntas hacia atrás se busca. Con cuatro basta para un cuadrado; con más, tarda más y baja poco. */
const ATRAS = 4;
/** Los datos se comparan y se copian de a cuatro bytes, sin importar qué guardan: es mucho más rápido. */
const PALABRA = 4;

/**
 * Guarda una sola vez las puntas iguales y seguidas, y deja una lista de cuáles usa cada triángulo. Un
 * cuadrado son dos triángulos que repiten dos puntas: con esto pesa menos y la tarjeta calcula menos. Se ve
 * idéntico porque solo junta las que son iguales en todo. Cada dato debe ocupar múltiplos de cuatro bytes.
 */
export function compartirPuntas(geometria: BufferGeometry): BufferGeometry {
  const datos = Object.entries(geometria.attributes).flatMap(([nombre, dato]) => {
    if (!(dato instanceof BufferAttribute)) return [];
    const { buffer, byteOffset, byteLength, BYTES_PER_ELEMENT } = dato.array;
    const de = (dato.itemSize * BYTES_PER_ELEMENT) / PALABRA;
    return [{ nombre, dato, de, lista: new Uint32Array(buffer, byteOffset, byteLength / PALABRA) }];
  });
  const total = datos[0]?.dato.count ?? 0;
  const cuales = new Uint32Array(total);
  /** De cada punta que se queda, dónde estaba. */
  const quedan = new Uint32Array(total);
  const iguales = (una: number, otra: number) => {
    for (const { lista, de } of datos) {
      for (let k = 0; k < de; k++) if (lista[una * de + k] !== lista[otra * de + k]) return false;
    }
    return true;
  };
  let cuantas = 0;
  for (let i = 0; i < total; i++) {
    const hasta = Math.max(cuantas - ATRAS, 0);
    let cual = cuantas - 1;
    while (cual >= hasta && !iguales(i, quedan[cual] ?? i)) cual--;
    if (cual < hasta) {
      cual = cuantas++;
      quedan[cual] = i;
    }
    cuales[i] = cual;
  }

  const compartida = new BufferGeometry();
  for (const { nombre, dato, lista, de } of datos) {
    const corta = dato.array.slice(0, cuantas * dato.itemSize);
    const copia = new Uint32Array(corta.buffer);
    for (let i = 0; i < cuantas; i++) {
      const desde = (quedan[i] ?? 0) * de;
      for (let k = 0; k < de; k++) copia[i * de + k] = lista[desde + k] ?? 0;
    }
    compartida.setAttribute(nombre, new BufferAttribute(corta, dato.itemSize, dato.normalized));
  }
  compartida.setIndex(new BufferAttribute(cuantas > 65535 ? cuales : Uint16Array.from(cuales), 1));
  return compartida;
}
