import type { Opcion, Tinte, Vestuario } from '../ciudad/contrato.ts';
import { type Aspecto, suelaDe } from './aspecto.ts';

const RASGOS = [
  'piel',
  'peinado',
  'pelo',
  'prenda',
  'arriba',
  'piernas',
  'abajo',
  'casco',
] as const satisfies readonly (keyof Vestuario)[];
export type Rasgo = (typeof RASGOS)[number];

/** Cómo escogió verse quien juega: una clave del vestuario por cada rasgo. Cabe en el navegador o en un recado. */
export type Eleccion = Readonly<Record<Rasgo, string>>;

/** Entiende una elección que pudo escribir cualquiera. Lo que falte o no exista queda en la primera opción. */
export function leerEleccion(vestuario: Vestuario, dato: unknown): Eleccion {
  const suyo: Partial<Record<Rasgo, unknown>> = typeof dato === 'object' && dato ? dato : {};
  const leer = (rasgo: Rasgo) => buscar<unknown>(vestuario[rasgo], suyo[rasgo]).clave;
  return {
    piel: leer('piel'),
    peinado: leer('peinado'),
    pelo: leer('pelo'),
    prenda: leer('prenda'),
    arriba: leer('arriba'),
    piernas: leer('piernas'),
    abajo: leer('abajo'),
    casco: leer('casco'),
  };
}

/** Cómo se ve a pie, y el casco que se pone en una moto. */
export interface Vestido {
  readonly aspecto: Aspecto;
  readonly casco: number;
}

export function vestirPropio(vestuario: Vestuario, eleccion: Eleccion): Vestido {
  const { altura, curvas, zapatos, medias } = vestuario.cuerpo;
  const color = (rasgo: 'piel' | 'pelo' | 'arriba' | 'abajo' | 'casco') =>
    buscar(vestuario[rasgo], eleccion[rasgo]).valor;
  const piernas = buscar(vestuario.piernas, eleccion.piernas).valor;
  return {
    aspecto: {
      ...{ altura, curvas, zapatos, medias, suela: suelaDe(zapatos) },
      ...{ ancho: 1, grosor: 1, barriga: 0, cabeza: 1, soltura: 1, braceo: 1, manera: 0.5 },
      piel: color('piel'),
      pelo: color('pelo'),
      arriba: color('arriba'),
      abajo: color('abajo'),
      peinado: buscar(vestuario.peinado, eleccion.peinado).valor,
      ...buscar(vestuario.prenda, eleccion.prenda).valor,
      gafas: false,
      falda: piernas === 'falda',
      pantaloneta: piernas === 'pantaloneta',
    },
    casco: color('casco'),
  };
}

/** Los mismos colores, para quien va sentado en una moto. */
export function tintesDe({ aspecto, casco }: Vestido): Readonly<Record<Tinte, number>> {
  const { piel, arriba, abajo, zapatos, mangaLarga, falda, pantaloneta } = aspecto;
  return {
    ...{ piel, arriba, abajo, zapatos, casco },
    mangas: mangaLarga ? arriba : piel,
    canillas: falda || pantaloneta ? piel : abajo,
  };
}

function buscar<Valor>(opciones: readonly Opcion<Valor>[], clave: unknown): Opcion<Valor> {
  const cual = opciones.find((una) => una.clave === clave) ?? opciones[0];
  if (!cual) throw new Error('El vestuario tiene una lista vacía');
  return cual;
}
