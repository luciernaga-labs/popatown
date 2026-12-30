import { crearAzar } from '../azar/azar.ts';

/** Cuántas manchas caben a lo ancho en la capa más gruesa. Cada capa siguiente tiene el doble. */
const MANCHAS = 4;
const CAPAS = 5;

/**
 * Manchas suaves que se repiten sin costura, para dibujar nubes. Todos los valores salen igual de
 * seguido: por eso, quedarse con los más altos tapa justo esa parte del cielo.
 */
export function crearManchas(lado: number): Uint8Array {
  const suma = new Float32Array(lado * lado);
  for (let capa = 0; capa < CAPAS; capa++) sumarCapa(suma, lado, MANCHAS * 2 ** capa, 0.5 ** capa);
  const orden = suma.toSorted();
  const cortes = Float32Array.from(
    { length: 255 },
    (_, i) => orden[((i + 1) * orden.length) >> 8] ?? 0,
  );
  return Uint8Array.from(suma, (valor) => contarMenores(cortes, valor));
}

function sumarCapa(suma: Float32Array, lado: number, veces: number, peso: number): void {
  const azar = crearAzar(0, 'nubes', String(veces));
  const nudos = Float32Array.from({ length: veces * veces }, azar);
  const nudo = (x: number, y: number) => nudos[(y % veces) * veces + (x % veces)] ?? 0;
  const ejes = Array.from({ length: lado }, (_, i) => {
    const lugar = (i * veces) / lado;
    const desde = Math.floor(lugar);
    const parte = lugar - desde;
    return { desde, parte: parte * parte * (3 - 2 * parte) };
  });
  /** Cada línea de nudos, ya mezclada a lo ancho. Muchas filas seguidas usan las mismas dos. */
  const lineas = Array.from({ length: veces + 1 }, (_, altura) =>
    Float64Array.from(ejes, ({ desde, parte }) => {
      const a = nudo(desde, altura);
      return a + (nudo(desde + 1, altura) - a) * parte;
    }),
  );
  let lugar = 0;
  for (const { desde, parte } of ejes) {
    const [arriba, abajo] = [lineas[desde], lineas[desde + 1]];
    for (let columna = 0; columna < lado; columna++) {
      const a = arriba?.[columna] ?? 0;
      suma[lugar] = (suma[lugar] ?? 0) + (a + ((abajo?.[columna] ?? 0) - a) * parte) * peso;
      lugar++;
    }
  }
}

/** Cuántos de la lista, que va en orden, no pasan de ese valor. */
function contarMenores(orden: Float32Array, valor: number): number {
  let [desde, hasta] = [0, orden.length];
  while (desde < hasta) {
    const medio = (desde + hasta) >> 1;
    if ((orden[medio] ?? 0) <= valor) desde = medio + 1;
    else hasta = medio;
  }
  return desde;
}
