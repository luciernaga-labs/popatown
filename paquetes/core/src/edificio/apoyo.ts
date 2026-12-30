import type { Ciudad, Edificio, Estilo } from '../ciudad/contrato.ts';
import { cabe, cajaDe } from '../malla/cajas.ts';
import type { Malla } from '../malla/malla.ts';
import { ladosDe } from '../malla/planos.ts';
import { restar } from '../malla/poligonos.ts';
import type { Proyeccion, Punto } from '../mapa/proyeccion.ts';
import { lugaresDe } from './fachada.ts';
import { estaDisenada, frentesDe, partir, tramoDe } from './partes.ts';
import { type Tramo, ubicar } from './tramo.ts';

/** Cómo se para una casa en un terreno inclinado. Metros sobre el origen. */
export interface Apoyo {
  /** El piso de la casa: de aquí hacia arriba se cuentan sus alturas. */
  readonly base: number;
  /** Hasta dónde bajan los muros, para que no se vea por debajo. Igual a `base` si no hace falta. */
  readonly pie: number;
}

/** Lo que debe subir cada casa y todo lo que lleva encima: letreros, banderas, vidrios y faroles. */
export type Apoyos = (id: string) => Apoyo;

const EN_EL_PISO: Apoyo = { base: 0, pie: 0 };
export const SIN_DESNIVEL: Apoyos = () => EN_EL_PISO;

/** Metros. Un vano que nace más abajo es una puerta, aunque tenga una grada. */
const GRADA = 0.45;
/** Metros de muro que deben quedar entre el piso y una ventana. */
const BAJO_LA_VENTANA = 0.2;
/** Metros que se entierran los muros. */
const ENTERRADO = 0.2;
/** Metros entre los sitios de un muro donde se mira el terreno. */
const CADA = 4;
/** Metros. Lo que nace más abajo toca el piso, como una hoja de puerta con su rendija. */
const AL_PISO = 0.05;
/** Metros. Menos no se nota. */
const PAREJO = 0.001;

/** Metros. Los recortes de polígonos redondean al milímetro. */
const REDONDEO = 0.01;

/** Calcula una sola vez el apoyo de cada casa, cuando alguien lo pide: si cada quien lo hiciera aparte, un letrero se despegaría. */
export function apoyarCasas(
  { edificios, estilo, suelos = [] }: Pick<Ciudad, 'edificios' | 'estilo' | 'suelos'>,
  proyeccion: Proyeccion,
  terrenoEn: (punto: Punto) => number,
  /** Lo que se le agrega a una casa antes de pararla: sus puertas deciden la altura. */
  completar = (edificio: Edificio) => edificio,
): Apoyos {
  const zonas = suelos.flatMap(({ contorno, cota }) => {
    if (typeof cota !== 'number') return [];
    const zona = contorno.map(proyeccion.aMetros);
    return [{ zona, caja: cajaDe(zona), cota }];
  });
  /** La última zona de altura fija donde cabe entera. Una rampa no sirve: la casa quedaría en el aire. */
  const zonaDe = ({ contorno }: Edificio) => {
    const casa = contorno.map(proyeccion.aMetros);
    const suya = cajaDe(casa);
    return zonas.findLast(
      ({ zona, caja }) => cabe(suya, caja, REDONDEO) && restar([casa], [zona]).length === 0,
    );
  };
  const casas = new Map(edificios.map((edificio) => [edificio.id, edificio]));
  const apoyos = new Map<string, Apoyo>();
  return (id) => {
    const listo = apoyos.get(id);
    if (listo) return listo;
    const edificio = casas.get(id);
    if (!edificio) return EN_EL_PISO;
    const cota = zonaDe(edificio)?.cota;
    const apoyo =
      cota === undefined
        ? apoyar(completar(edificio), estilo, proyeccion, terrenoEn)
        : { base: cota, pie: cota };
    apoyos.set(id, apoyo);
    return apoyo;
  };
}

/**
 * La casa sube hasta que ninguna puerta quede enterrada ni ninguna ventana al ras del andén. Por eso manda
 * la puerta del lado alto y no el muro: con el muro, todas las puertas quedarían en el aire.
 */
function apoyar(
  edificio: Edificio,
  estilo: Estilo,
  proyeccion: Proyeccion,
  terrenoEn: (punto: Punto) => number,
): Apoyo {
  const contorno = edificio.contorno.map(proyeccion.aMetros);
  const alturas = ladosDe(contorno).flatMap(([a, b]) => {
    const cuantos = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / CADA) || 1;
    return Array.from({ length: cuantos }, (_, i) => {
      const t = i / cuantos;
      return terrenoEn({ x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t });
    });
  });
  const [minima, maxima] = [Math.min(...alturas), Math.max(...alturas)];
  if (maxima - minima < PAREJO) return { base: maxima, pie: maxima };
  const vanos = vanosDe(edificio, estilo, proyeccion).flatMap(({ tramo, centro, ancho, base }) => {
    const libre = base < GRADA ? 0 : base - BAJO_LA_VENTANA;
    return [centro - ancho / 2, centro + ancho / 2].map((largo) => {
      const [x, , z] = ubicar(tramo, largo, 0, 0);
      return terrenoEn({ x, z }) - libre;
    });
  });
  // Sin puertas ni ventanas nada puede quedar mal: el promedio es lo que menos cambia su altura.
  const base = vanos.length > 0 ? Math.max(...vanos) : (minima + maxima) / 2;
  return { base, pie: minima < base - PAREJO ? minima - ENTERRADO : base };
}

interface VanoDeAbajo {
  readonly tramo: Tramo;
  readonly centro: number;
  readonly ancho: number;
  readonly base: number;
}

/**
 * Las puertas y ventanas del primer piso que dan a la calle. Las estimadas no cuentan si la casa tiene algo
 * diseñado: su altura ya la decidió la receta.
 */
export function vanosDe(
  edificio: Edificio,
  estilo: Estilo,
  proyeccion: Proyeccion,
): readonly VanoDeAbajo[] {
  const { fachada } = edificio;
  if (!fachada) return [];
  const conReceta = estaDisenada(fachada);
  return partir(edificio, estilo, proyeccion)
    .filter(({ desde }) => desde === 0)
    .flatMap((parte) =>
      (parte.acabado?.frentes ?? []).flatMap((frente) => {
        if (conReceta && frente.estimado) return [];
        const tramos = frentesDe(parte, frente.mira);
        const tramo = tramoDe(parte, frente);
        if (!tramo) return [];
        const sueltos = (frente.detalles ?? []).flatMap((detalle) =>
          detalle.tipo === 'vano' && detalle.base < parte.altura / 2
            ? detalle.en.map((en) => {
                const { ancho, base } = detalle;
                return { tramo, centro: tramo.largo / 2 - en, ancho, base };
              })
            : [],
        );
        return [...sueltos, ...lugaresDe(tramos, frente, parte.altura)];
      }),
    );
}

/** Sube lo que la malla tenga de más y baja hasta el pie lo que tocaba el piso. */
export function subir({ posiciones }: Pick<Malla, 'posiciones'>, desde: number, apoyo: Apoyo) {
  const { base, pie } = apoyo;
  if (base === 0 && pie === 0) return;
  for (let i = desde + 1; i < posiciones.length; i += 3) {
    const y = posiciones[i] ?? 0;
    posiciones[i] = y < AL_PISO ? pie + y : base + y;
  }
}
