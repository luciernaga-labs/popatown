import type { Detalle, Edificio, Estilo } from '../ciudad/contrato.ts';
import { type Lado, ladosDe } from '../malla/planos.ts';
import { alinear } from '../malla/poligonos.ts';
import type { Proyeccion, Punto } from '../mapa/proyeccion.ts';
import { type Hueco, muradasDe } from './pared.ts';
import { frentesDe, type Parte, partir } from './partes.ts';
import { elMasLargo, type Tramo, ubicar } from './tramo.ts';

/** Un círculo que no deja pasar. */
export interface Poste {
  readonly centro: Punto;
  readonly radio: number;
}

export interface Estorbos {
  readonly muros: readonly Lado[];
  readonly postes: readonly Poste[];
}

/** Metros. Lo que empieza más arriba pasa por encima de la cabeza. */
const SOBRE_LA_CABEZA = 2;
/** Metros. Un vano menos hondo que esto es una puerta cerrada, no un portal. */
const FONDO_DE_PORTAL = 1;
/** Metros. Lo que sale menos que esto del muro no alcanza a tocar a quien camina pegado a él. */
const VUELO_QUE_ESTORBA = 0.3;
/** Un escalón más bajo se pasa por encima. */
const ALTO_QUE_ESTORBA = 0.4;
/** El pedestal y el capitel son más anchos que el fuste. */
const ANCHO_CON_PEDESTAL = 1.5;

/** Lo que un edificio pone en el camino de quien va a pie: muros, portales por dentro y columnas. */
export function estorbosDe(edificio: Edificio, estilo: Estilo, proyeccion: Proyeccion): Estorbos {
  const partes = partir(edificio, estilo, proyeccion).filter(
    ({ desde }) => desde < SOBRE_LA_CABEZA,
  );
  const deFrentes = partes.flatMap(frentes);
  return {
    muros: [
      ...partes.flatMap(murosDe),
      ...deFrentes.flatMap(({ tramo, detalles }) => salientes(tramo, detalles)),
    ],
    postes: deFrentes.flatMap(({ tramo, detalles }) => columnas(tramo, detalles)),
  };
}

const frentes = (parte: Parte) =>
  (parte.acabado?.frentes ?? []).flatMap(({ mira, detalles = [] }) => {
    const tramo = elMasLargo(frentesDe(parte, mira));
    return tramo ? [{ tramo, detalles }] : [];
  });

/** Los muros de la calle y los patios. Donde hay un portal, el muro se corta y sigue por dentro. */
function murosDe(parte: Parte): Lado[] {
  const muradas = muradasDe(parte);
  return parte.anillos.flatMap((anillo) =>
    ladosDe(alinear(anillo)).flatMap((lado): Lado[] => {
      const [a] = lado;
      const murada = muradas.find(
        ({ tramo: { origen } }) => Math.hypot(origen.x - a.x, origen.z - a.z) < 0.001,
      );
      const portales = (murada?.huecos ?? [])
        .filter(esPortal)
        .toSorted((uno, otro) => uno.centro - otro.centro);
      if (!murada || portales.length === 0) return [lado];
      const { tramo } = murada;
      const puntos = portales.flatMap(({ centro, vano: { ancho, fondo = 0 } }) => [
        enTramo(tramo, centro - ancho / 2, 0),
        enTramo(tramo, centro - ancho / 2, -fondo),
        enTramo(tramo, centro + ancho / 2, -fondo),
        enTramo(tramo, centro + ancho / 2, 0),
      ]);
      return seguidos([enTramo(tramo, 0, 0), ...puntos, enTramo(tramo, tramo.largo, 0)]);
    }),
  );
}

const esPortal = ({ vano: { base, alto, fondo = 0 } }: Hueco) =>
  fondo >= FONDO_DE_PORTAL && base < ALTO_QUE_ESTORBA && base + alto > SOBRE_LA_CABEZA;

/** Un pedestal, una reja o un mostrador que salga del muro. */
const salientes = (tramo: Tramo, detalles: readonly Detalle[]): Lado[] =>
  detalles.flatMap((detalle) => {
    if (detalle.tipo !== 'relieve') return [];
    const { en = [0], ancho = tramo.largo, base, alto, vuelo } = detalle;
    const estorba =
      vuelo > VUELO_QUE_ESTORBA && base < SOBRE_LA_CABEZA && base + alto > ALTO_QUE_ESTORBA;
    if (!estorba) return [];
    return en.flatMap((puesto) => {
      const centro = tramo.largo / 2 - puesto;
      const [desde, hasta] = [centro - ancho / 2, centro + ancho / 2];
      return seguidos([
        enTramo(tramo, desde, 0),
        enTramo(tramo, desde, vuelo),
        enTramo(tramo, hasta, vuelo),
        enTramo(tramo, hasta, 0),
      ]);
    });
  });

const columnas = (tramo: Tramo, detalles: readonly Detalle[]): Poste[] =>
  detalles.flatMap((detalle) => {
    if (detalle.tipo !== 'columna' || detalle.base >= SOBRE_LA_CABEZA) return [];
    const { en, ancho, separacion, pedestal } = detalle;
    return en.map((puesto) => ({
      centro: enTramo(tramo, tramo.largo / 2 - puesto, separacion),
      radio: (ancho / 2) * (pedestal ? ANCHO_CON_PEDESTAL : 1),
    }));
  });

function enTramo(tramo: Tramo, largo: number, fuera: number): Punto {
  const [x, , z] = ubicar(tramo, largo, 0, fuera);
  return { x, z };
}

const seguidos = (puntos: readonly Punto[]): Lado[] =>
  puntos.slice(1).flatMap((b, i): Lado[] => {
    const a = puntos[i];
    return a ? [[a, b]] : [];
  });
