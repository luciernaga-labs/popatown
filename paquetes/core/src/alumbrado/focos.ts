import { crearAzar } from '../azar/azar.ts';
import type { Ciudad, Detalle, Edificio, Foco } from '../ciudad/contrato.ts';
import type { Apoyos } from '../edificio/apoyo.ts';
import { ubicar } from '../edificio/tramo.ts';
import type { Proyeccion, Punto } from '../mapa/proyeccion.ts';
import { ponerEn } from '../objetos/solidos.ts';
import type { Relieve } from '../suelo/relieve.ts';
import { recorrerDetalles } from './recorrer.ts';

/** Un foco en su sitio. */
export interface FocoPuesto {
  readonly id: string;
  readonly grupo: string;
  readonly en: Punto;
  readonly radio: number;
  readonly fuerza: number;
  /** Altura del piso que alumbra, desde el nivel cero de la ciudad. */
  readonly piso: number;
  /** Con la altura desde el nivel cero de la ciudad. */
  readonly lampara?: { readonly y: number; readonly radio: number };
  /** De 0 a 1: en qué orden prende. */
  readonly turno: number;
}

/** Metros. Más cerca, el contorno de la casa puede quedar encima de su andén. */
const DELANTE_DEL_MURO = 1;

/** Los focos de los objetos, los de las fachadas y los sueltos. */
export function reunirFocos(
  ciudad: Ciudad,
  { alturaEn, terrenoEn }: Pick<Relieve, 'alturaEn' | 'terrenoEn'>,
  proyeccion: Proyeccion,
  apoyos: Apoyos,
): FocoPuesto[] {
  const { objetos = [], modelos = {}, luz } = ciudad;
  if (!luz?.alumbrado) return [];
  // Medir los muros demora, y casi ninguna casa tiene un foco.
  const conFocos = { ...ciudad, edificios: ciudad.edificios.filter(tieneFoco) };
  return [
    ...objetos.flatMap(({ id, modelo, en, giro, enPuente }) => {
      const pie = proyeccion.aMetros(en);
      return (modelos[modelo]?.focos ?? []).map((foco, i) => {
        const piso = alturaEn(pie, enPuente);
        const suyo = i === 0 ? id : `${id}-${i + 1}`;
        return poner(suyo, foco, ponerEn(pie, giro, foco.en ?? [0, 0]), piso);
      });
    }),
    ...recorrerDetalles(conFocos, proyeccion).flatMap(
      ({ id, edificio, detalle, tramo, centro }) => {
        if (detalle.tipo !== 'adorno' || !detalle.foco) return [];
        const [x, y, z] = ubicar(tramo, centro, detalle.base, detalle.separacion ?? 0);
        const [fueraX, , fueraZ] = ubicar(tramo, centro, 0, DELANTE_DEL_MURO);
        const piso = alturaEn({ x: fueraX, z: fueraZ });
        return [poner(id, detalle.foco, { x, z }, y + apoyos(edificio).base, piso)];
      },
    ),
    ...(luz.alumbrado.focos ?? []).map((foco) => {
      const pie = proyeccion.aMetros(foco.en);
      return poner(foco.id, foco, pie, terrenoEn(pie));
    }),
  ];
}

const tieneFoco = ({ fachada }: Edificio) =>
  [fachada, ...(fachada?.cuerpos ?? [])]
    .flatMap((acabado) => acabado?.frentes ?? [])
    .some(({ detalles = [] }) => detalles.some(alumbra));

const alumbra = (detalle: Detalle): boolean =>
  detalle.tipo === 'adorno'
    ? detalle.foco !== undefined
    : detalle.tipo === 'vano' && (detalle.dentro ?? []).some(alumbra);

const poner = (
  id: string,
  { grupo, radio, fuerza = 1, lampara }: Foco,
  en: Punto,
  pie: number,
  piso = pie,
): FocoPuesto => ({
  id,
  grupo,
  en,
  radio,
  fuerza,
  piso,
  ...(lampara ? { lampara: { y: pie + lampara.altura, radio: lampara.radio } } : {}),
  turno: crearAzar(0, 'foco', id)(),
});
