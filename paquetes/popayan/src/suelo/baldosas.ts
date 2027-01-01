import { crearProyeccion, type Punto, type Suelo } from '@popatown/core';
import { ORIGEN } from '../origen.ts';
import { type EnLaCalle, gastada, recorrer } from './pintura.ts';

// El andén nuevo de la calle 4: baldosa gris de 40 cm con una guía rojiza para quien no ve.

const { aCoordenada } = crearProyeccion(ORIGEN);

const GRIS = 0x85867f;
const ROJIZA = 0x7a6563;
/** Metros. Lo que ocupa el bordillo antes de la primera baldosa. */
export const BORDILLO = 0.15;
export const BALDOSA = 0.4;

/** De dónde a dónde, en metros desde el comienzo de la orilla y en baldosas desde el bordillo. */
export interface Pano {
  readonly id: string;
  readonly largo: readonly [desde: number, hasta: number];
  readonly baldosas: readonly [desde: number, hasta: number];
}

/** Cómo embaldosar un andén que sigue esa orilla. Las baldosas se cuentan hacia ese lado de ella. */
export function embaldosar(eje: readonly Punto[], lado: 1 | -1) {
  const anden = recorrer(eje);
  const quiebres = eje.slice(1, -1).map(anden.avanceDe);
  const dibujos = {
    lisa: gastada('baldosa-lisa', eje),
    surcos: gastada('baldosa-de-surcos', eje),
    ondas: gastada('baldosa-de-ondas', eje),
    botones: gastada('baldosa-de-botones', eje),
  };
  const contorno = ([desde, hasta]: Pano['largo'], [a, b]: readonly [number, number]) => {
    const cortes = [desde, ...quiebres.filter((en) => en > desde && en < hasta), hasta];
    return [
      ...cortes.map((en) => anden.en([en, a * lado])),
      ...cortes.toReversed().map((en) => anden.en([en, b * lado])),
    ].map(aCoordenada);
  };
  const pano = (cual: keyof typeof dibujos, { id, largo, baldosas: [a, b] }: Pano): Suelo => ({
    id: `anden-calle-4-${id}`,
    superficie: 'anden',
    contorno: contorno(largo, [a * BALDOSA, b * BALDOSA]),
    color: cual === 'lisa' ? GRIS : ROJIZA,
    dibujo: dibujos[cual],
  });
  const bordillo = (id: string, tono: 'amarillo' | 'blanco', largo: Pano['largo']): Suelo => ({
    id: `bordillo-${tono}-${id}`,
    superficie: 'piedra',
    // Apenas más alto: el bordillo gris se pone solo y le ganaría el sitio.
    nivel: 0.01,
    contorno: contorno(largo, [0.02 - BORDILLO, 0]),
    color: 0x6b6864,
    dibujo: gastada(tono === 'blanco' ? 'pintura-blanca' : 'pintura-amarilla', eje),
  });
  return { anden, contorno, pano, bordillo };
}

export const cuadro = (
  x: number,
  z: number,
  largo: number,
  ancho: number,
): readonly EnLaCalle[] => [
  [x, z],
  [x + largo, z],
  [x + largo, z + ancho],
  [x, z + ancho],
];

export const circulo = ([x, z]: EnLaCalle, radio: number, puntas = 12): readonly EnLaCalle[] =>
  Array.from({ length: puntas }, (_, i): EnLaCalle => {
    const angulo = (i / puntas) * Math.PI * 2;
    return [x + Math.cos(angulo) * radio, z + Math.sin(angulo) * radio];
  });

/** Una pieza de un solo color a ras del andén: una tapa, un cuadro de concreto, un parche pintado. */
export const pieza = (
  id: string,
  en: (donde: EnLaCalle) => Punto,
  puntas: readonly EnLaCalle[],
  color: number,
): Suelo => ({
  id,
  superficie: 'anden',
  contorno: puntas.map((punta) => aCoordenada(en(punta))),
  color,
});
