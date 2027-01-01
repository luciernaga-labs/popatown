/** Escribe números enteros como texto. En un JSON cada cifra decimal gasta un byte y comprime mal. */

const LETRAS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const PUESTO_DE = new Map([...LETRAS].map((letra, puesto) => [letra, puesto]));
/** Cada letra lleva una cifra en base 32. La otra mitad del alfabeto avisa que el número sigue en la que viene. */
const MITAD = LETRAS.length / 2;

const letraDe = (puesto: number) => LETRAS[puesto] ?? '';

function puestoDe(letra: string): number {
  const puesto = PUESTO_DE.get(letra);
  if (puesto === undefined) throw new Error(`«${letra}» no es una cifra`);
  return puesto;
}

/** Los números pequeños, con o sin signo, quedan de una sola letra. */
export function escribirCifras(numeros: readonly number[]): string {
  let texto = '';
  for (const numero of numeros) {
    // Los negativos van intercalados con los positivos: 0, -1, 1, -2, 2…
    let falta = numero < 0 ? -2 * numero - 1 : 2 * numero;
    for (; falta >= MITAD; falta = Math.floor(falta / MITAD)) {
      texto += letraDe(MITAD + (falta % MITAD));
    }
    texto += letraDe(falta);
  }
  return texto;
}

export function leerCifras(texto: string): number[] {
  const numeros: number[] = [];
  let [suma, peso] = [0, 1];
  for (const letra of texto) {
    const puesto = puestoDe(letra);
    suma += (puesto % MITAD) * peso;
    peso *= MITAD;
    if (puesto >= MITAD) continue;
    numeros.push(suma % 2 === 0 ? suma / 2 : -(suma + 1) / 2);
    [suma, peso] = [0, 1];
  }
  return numeros;
}

/** Números que se parecen en lo grueso y no en lo fino: por separado, lo grueso comprime mucho mejor. */
export type CifrasPartidas = readonly [gruesas: string, finas: string];

export const escribirPartidas = (numeros: readonly number[]): CifrasPartidas => [
  escribirCifras(numeros.map((numero) => Math.floor(numero / LETRAS.length))),
  numeros
    .map((numero) => letraDe(numero - Math.floor(numero / LETRAS.length) * LETRAS.length))
    .join(''),
];

export const leerPartidas = ([gruesas, finas]: CifrasPartidas): number[] =>
  leerCifras(gruesas).map((gruesa, i) => gruesa * LETRAS.length + puestoDe(finas[i] ?? ''));
