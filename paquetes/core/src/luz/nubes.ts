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
  const cortes = Array.from({ length: 255 }, (_, i) => orden[((i + 1) * orden.length) >> 8] ?? 0);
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
  for (const [fila, y] of ejes.entries()) {
    for (const [columna, x] of ejes.entries()) {
      const mezclar = (altura: number) => {
        const a = nudo(x.desde, altura);
        return a + (nudo(x.desde + 1, altura) - a) * x.parte;
      };
      const arriba = mezclar(y.desde);
      const valor = arriba + (mezclar(y.desde + 1) - arriba) * y.parte;
      const lugar = fila * lado + columna;
      suma[lugar] = (suma[lugar] ?? 0) + valor * peso;
    }
  }
}

/** Cuántos de la lista, que va en orden, no pasan de ese valor. */
function contarMenores(orden: readonly number[], valor: number): number {
  let [desde, hasta] = [0, orden.length];
  while (desde < hasta) {
    const medio = (desde + hasta) >> 1;
    if ((orden[medio] ?? 0) <= valor) desde = medio + 1;
    else hasta = medio;
  }
  return desde;
}
