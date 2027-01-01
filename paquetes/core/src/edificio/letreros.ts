import type { Edificio, Estilo } from '../ciudad/contrato.ts';
import { Malla, type Vector } from '../malla/malla.ts';
import type { Proyeccion } from '../mapa/proyeccion.ts';
import { conDetalles, partir } from './partes.ts';
import { type Tramo, ubicar } from './tramo.ts';
import type { De } from './trazo.ts';

/** Metros de las letras a lo que tienen detrás. Más cerca, de lejos se confundirían con él. */
const DELANTE = 0.02;
/** Alto del rectángulo de un letrero, en altos de una mayúscula: también caben tildes y colas. */
export const RENGLON = 1.7;
/** Píxeles de alto de una mayúscula en la imagen de los textos. */
export const MAYUSCULA = 56;

/** Un letrero ya puesto en su muro. */
export interface Letrero extends Omit<De<'letrero'>, 'tipo' | 'en'> {
  readonly tramo: Tramo;
  /** Metros a lo largo del tramo. */
  readonly centro: number;
}

export const letrerosDe = (edificio: Edificio, estilo: Estilo, proyeccion: Proyeccion): Letrero[] =>
  partir(edificio, estilo, proyeccion)
    .flatMap(conDetalles)
    .flatMap(({ tramo, detalles }) =>
      detalles.flatMap((detalle) => {
        if (detalle.tipo !== 'letrero') return [];
        const { en, tipo: _, ...resto } = detalle;
        return en.map((puesto) => ({ ...resto, tramo, centro: tramo.largo / 2 - puesto }));
      }),
    );

/** Lo que ocupa un letrero en la imagen de los textos, en altos de una mayúscula. */
export const largoDe = ({ ancho, alto }: Letrero): number => ancho / alto;

/** Lo que se deja entre dos textos del mismo renglón, para que de lejos no se mezclen. */
const AIRE = 0.5;

/**
 * Lo menos que mide un renglón, en altos de una mayúscula: 1.008 píxeles. Si midiera solo lo del texto más largo, una
 * ciudad con muchos letreros cortos tendría una imagen angosta y muy alta.
 */
const LARGO_DE_RENGLON = 18;

/** Dónde lee un letrero su texto en la imagen. */
interface Puesto {
  readonly letrero: Letrero;
  readonly renglon: number;
  /** En altos de una mayúscula. */
  readonly inicio: number;
}

/** Reparte los textos en renglones del mismo largo. En altos de una mayúscula. */
export function acomodar(letreros: readonly Letrero[]) {
  const largo = Math.max(LARGO_DE_RENGLON, ...letreros.map(largoDe));
  // Del más largo al más corto, y cada uno en el primer renglón donde quepa: así la imagen sale más baja.
  const porLargo = [...letreros].sort((uno, otro) => largoDe(otro) - largoDe(uno));
  /** Lo ocupado de cada renglón. */
  const ocupado: number[] = [];
  /** Un texto repetido con la misma forma se escribe una sola vez. */
  const escritos = new Map<string, Puesto>();
  const puestos = porLargo.map((letrero) => {
    const clave = `${largoDe(letrero).toFixed(2)} ${letrero.texto}`;
    const escrito = escritos.get(clave);
    if (escrito) return { ...escrito, letrero };
    const cabe = ocupado.findIndex((inicio) => inicio + largoDe(letrero) <= largo);
    const renglon = cabe < 0 ? ocupado.length : cabe;
    const inicio = ocupado[renglon] ?? 0;
    ocupado[renglon] = inicio + largoDe(letrero) + AIRE;
    const puesto = { letrero, renglon, inicio };
    escritos.set(clave, puesto);
    return puesto;
  });
  return {
    largo,
    renglones: Math.max(ocupado.length, 1),
    puestos,
    escritos: [...escritos.values()],
  };
}

/** Un rectángulo por letrero y dónde lee cada punta en la imagen de los textos. */
export function armarLetreros(letreros: readonly Letrero[]): {
  readonly malla: Malla;
  readonly uv: readonly number[];
} {
  const malla = new Malla();
  const uv: number[] = [];
  const { largo, renglones, puestos } = acomodar(letreros);
  for (const { letrero, renglon, inicio: desde } of puestos) {
    const { tramo, centro, base, alto, ancho, color, separacion = 0 } = letrero;
    const y0 = base - ((RENGLON - 1) / 2) * alto;
    const y1 = y0 + RENGLON * alto;
    // El tramo avanza hacia la izquierda de quien mira: el texto empieza en su punta más lejana.
    const inicio = centro + ancho / 2;
    const fin = centro - ancho / 2;
    const punta = (largo: number, y: number): Vector =>
      ubicar(tramo, largo, y, separacion + DELANTE);
    malla.cuadro(
      punta(inicio, y0),
      punta(fin, y0),
      punta(fin, y1),
      punta(inicio, y1),
      [tramo.n.x, 0, tramo.n.z],
      color,
    );
    const [u0, u1] = [desde / largo, (desde + largoDe(letrero)) / largo];
    const [v0, v1] = [1 - (renglon + 1) / renglones, 1 - renglon / renglones];
    uv.push(u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1);
  }
  return { malla, uv };
}
