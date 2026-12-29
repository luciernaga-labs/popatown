import { crearAzar } from '../azar/azar.ts';
import type { Ciudad, Foco } from '../ciudad/contrato.ts';
import { ubicar } from '../edificio/tramo.ts';
import type { Proyeccion, Punto } from '../mapa/proyeccion.ts';
import { ponerEn } from '../objetos/solidos.ts';
import { nivelEn } from '../suelo/nivel.ts';
import type { ParteDeSuelo } from '../suelo/repartir.ts';
import { recorrerDetalles } from './recorrer.ts';

/** Un foco en su sitio. */
export interface FocoPuesto {
  readonly id: string;
  readonly grupo: string;
  readonly en: Punto;
  readonly radio: number;
  readonly fuerza: number;
  /** Con la altura desde el nivel cero de la ciudad. */
  readonly lampara?: { readonly y: number; readonly radio: number };
  /** De 0 a 1: en qué orden prende. */
  readonly turno: number;
}

/** Los focos de los objetos, los de las fachadas y los sueltos. */
export function reunirFocos(
  ciudad: Ciudad,
  suelo: readonly ParteDeSuelo[],
  proyeccion: Proyeccion,
): FocoPuesto[] {
  const { objetos = [], modelos = {}, luz } = ciudad;
  if (!luz?.alumbrado) return [];
  return [
    ...objetos.flatMap(({ id, modelo, en, giro }) => {
      const foco = modelos[modelo]?.foco;
      if (!foco) return [];
      const pie = proyeccion.aMetros(en);
      return [poner(id, foco, ponerEn(pie, giro, foco.en ?? [0, 0]), nivelEn(suelo, pie))];
    }),
    ...recorrerDetalles(ciudad, proyeccion).flatMap(({ id, detalle, tramo, centro }) => {
      if (detalle.tipo !== 'adorno' || !detalle.foco) return [];
      const [x, y, z] = ubicar(tramo, centro, detalle.base, detalle.separacion ?? 0);
      return [poner(id, detalle.foco, { x, z }, y)];
    }),
    ...(luz.alumbrado.focos ?? []).map((foco) =>
      poner(foco.id, foco, proyeccion.aMetros(foco.en), 0),
    ),
  ];
}

const poner = (
  id: string,
  { grupo, radio, fuerza = 1, lampara }: Foco,
  en: Punto,
  pie: number,
): FocoPuesto => ({
  id,
  grupo,
  en,
  radio,
  fuerza,
  ...(lampara ? { lampara: { y: pie + lampara.altura, radio: lampara.radio } } : {}),
  turno: crearAzar(0, 'foco', id)(),
});
