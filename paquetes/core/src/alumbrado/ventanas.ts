import { crearAzar } from '../azar/azar.ts';
import type { Ciudad, Detalle } from '../ciudad/contrato.ts';
import type { Apoyos } from '../edificio/apoyo.ts';
import { ubicar } from '../edificio/tramo.ts';
import { Malla } from '../malla/malla.ts';
import type { Proyeccion } from '../mapa/proyeccion.ts';
import { type DetallePuesto, recorrerDetalles } from './recorrer.ts';

/** Metros. Lo que se adelanta el vidrio para no parpadear contra la hoja. */
const DELANTE = 0.02;
/** Metros que sale la hoja de un vano sin fondo. */
const VUELO_DE_LA_HOJA = 0.05;
/** Metros de madera entre los vidrios. */
const MADERA = 0.07;
const ALTO_DEL_VIDRIO = 0.6;
/** Parte del ancho que se lleva la curva de arriba. */
const CURVA = { recto: 0, rebajado: 0.2, arco: 0.5 };

export interface Ventanas {
  /** Los vidrios encendidos, de la primera ventana en prender a la última. */
  readonly malla: Malla;
  /** Por cada ventana, en orden: cuándo prende y cuántos triángulos van hasta ella. */
  readonly turnos: readonly { readonly turno: number; readonly hasta: number }[];
}

/** Escoge siempre las mismas ventanas y les pone vidrios de dos hojas. */
export function crearVentanas(ciudad: Ciudad, proyeccion: Proyeccion, apoyos: Apoyos): Ventanas {
  const malla = new Malla();
  const { ventanas } = ciudad.luz?.alumbrado ?? {};
  if (!ventanas) return { malla, turnos: [] };
  const conGente = new Set(ventanas.edificios);
  const edificios = ciudad.edificios.filter(({ id }) => conGente.has(id));
  const turnos = recorrerDetalles({ ...ciudad, edificios }, proyeccion)
    .flatMap((puesto) => {
      const { id, detalle } = puesto;
      const azar = crearAzar(0, 'ventana', id);
      if (!esVentana(detalle) || azar() >= ventanas.parte) return [];
      return [{ puesto, detalle, turno: azar() }];
    })
    .sort((a, b) => a.turno - b.turno)
    .map(({ puesto, detalle, turno }) => {
      const { base } = apoyos(puesto.edificio);
      ponerVidrios(malla, puesto, { ...detalle, base: base + detalle.base });
      return { turno, hasta: malla.posiciones.length / 9 };
    });
  return { malla, turnos };
}

type Ventana = Extract<Detalle, { tipo: 'vano' }>;

/** Metros. Un vano que nace a esta altura todavía es una puerta con gradas. */
const GRADA = 0.45;

/** Un vano que nace del piso es una puerta; uno con algo dentro puede ser una galería. */
const esVentana = (detalle: Detalle): detalle is Ventana =>
  detalle.tipo === 'vano' &&
  detalle.base > GRADA &&
  !detalle.abierto &&
  detalle.ancho < 2.5 &&
  detalle.alto > 1;

function ponerVidrios(
  malla: Malla,
  { tramo, centro }: DetallePuesto,
  { ancho, base, alto, forma = 'recto', fondo }: Ventana,
): void {
  const fuera = (fondo === undefined ? VUELO_DE_LA_HOJA : -fondo) + DELANTE;
  const util = alto - ancho * CURVA[forma];
  const filas = Math.max(1, Math.round(util / ALTO_DEL_VIDRIO));
  const paso = util / filas;
  const { n } = tramo;
  for (const lado of [-1, 1]) {
    const [s0, s1] = [centro + (lado * MADERA) / 2, centro + lado * (ancho / 2 - MADERA)];
    for (let fila = 0; fila < filas; fila++) {
      const [y0, y1] = [base + fila * paso + MADERA / 2, base + (fila + 1) * paso - MADERA / 2];
      const p = (s: number, y: number) => ubicar(tramo, s, y, fuera);
      malla.cuadro(p(s0, y0), p(s0, y1), p(s1, y1), p(s1, y0), [n.x, 0, n.z], 0xffffff);
    }
  }
}
