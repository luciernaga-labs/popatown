import type { Vector } from '../malla/malla.ts';
import { type Cuerpo, darPasos, medirZancada, type Postura, pasear } from './andar.ts';
import {
  cuantoAtiende,
  type EnVenta,
  entregaEnCurso,
  gestoDeVendedor,
  loQueLleva,
  lugarDeCliente,
} from './compra.ts';
import { EN_REPOSO } from './gesto.ts';
import { acercar, alzarMano, delHombro, mezclarPosturas } from './mano.ts';
import type { Atencion } from './notar.ts';
import type { Lugar, Persona } from './persona.ts';
import { quedarse } from './quedarse.ts';
import { enTramo, type Tramo } from './tramo.ts';

/** Dónde va la mano con lo que lleva, y al acercárselo a la boca. */
const LLEVANDO = { adelante: 0.17, abajo: 0.13, adentro: 0.04 };
const EN_LA_BOCA = { adelante: 0.125, abajo: -0.025, adentro: 0.085 };
/** Metros del piso a donde se encuentran las dos manos. */
const SE_ENCUENTRAN = 1.12;
/** A esta parte de su paso ya camina del todo. Por debajo se mezcla con estar de pie. */
const YA_CAMINA = 0.5;

/** Alguien de una venta, con la mano en que se pasa lo comprado. */
export interface EnSuVenta {
  readonly postura: Postura;
  readonly mano?: Vector;
}

/** Entre quien vende y quien compra, donde se pasan las cosas. */
const medio = ({ puesta: { vendedor, vuelta, nivel } }: EnVenta): Vector => {
  const ventana = vuelta[0] ?? vendedor;
  return [(vendedor.x + ventana.x) / 2, nivel + SE_ENCUENTRAN, (vendedor.z + ventana.z) / 2];
};

const pararEn = ({ x, y, z, rumbo }: Lugar) => ({
  recorrido: { tipo: 'sitio' as const, x, z, nivel: y, rumbo },
});

export function posarComprador(
  persona: Persona,
  cuerpo: Cuerpo,
  venta: EnVenta,
  cual: number,
  quietos: boolean,
  atencion?: Atencion,
): EnSuVenta {
  const { ahora, clientes } = venta;
  const lugar = lugarDeCliente(venta, cual);
  const mirada = pasear(ahora, cual * 23);
  const gesto = quietos ? EN_REPOSO : { ...EN_REPOSO, segundos: ahora, mirada };
  const tramo = clientes[cual]?.tramo;
  const anda = tramo && !quietos ? Math.min(lugar.ritmo / YA_CAMINA, 1) : 0;
  const dePie =
    anda < 1 ? quedarse({ ...persona, ...pararEn(lugar) }, cuerpo, gesto, atencion) : undefined;
  const pasos = tramo && !quietos ? andarTramo(tramo, cuerpo, ahora, mirada, atencion) : undefined;
  const suelta = pasos && dePie ? mezclarPosturas(dePie, pasos, anda) : (pasos ?? dePie);
  if (!suelta) throw new Error(`${persona.id} no camina ni está de pie`);
  const lleva = loQueLleva(venta, cual);
  const entrega = venta.cola[0] === cual ? entregaEnCurso(venta) : undefined;
  const estira = entrega?.estira ?? 0;
  const cuanto = Math.max(estira, lleva?.alza ?? 0);
  if (cuanto === 0) return { postura: suelta };
  const { altura } = cuerpo;
  const enReposo = acercar(
    delHombro(suelta, altura, LLEVANDO),
    delHombro(suelta, altura, EN_LA_BOCA),
    lleva?.muerde ?? 0,
  );
  const { postura, mano } = alzarMano(
    suelta,
    altura,
    cuanto,
    acercar(enReposo, medio(venta), estira),
  );
  return { postura, mano: mano.origen };
}

/** Los pasos de un tramo. Sale y llega con los dos pies en el piso. */
function andarTramo(
  tramo: Tramo,
  cuerpo: Cuerpo,
  segundos: number,
  mirada: number,
  atencion?: Atencion,
): Postura {
  const { dura, empieza, velocidad } = tramo;
  const zancada = medirZancada(cuerpo, velocidad);
  const ciclos = Math.max(Math.round((dura * velocidad * 2) / zancada), 1) / 2;
  const avance = Math.min(Math.max((segundos - empieza) / dura, 0), 1);
  return darPasos(
    cuerpo,
    {
      ciclo: LOS_DOS_PIES + avance * ciclos,
      enCiclo: (ciclo) =>
        enTramo(tramo, empieza + Math.min(Math.max((ciclo - LOS_DOS_PIES) / ciclos, 0), 1) * dura),
      zancada: (velocidad * dura) / ciclos,
      velocidad,
      mirada,
    },
    atencion,
  );
}
/** En esta parte del ciclo los dos pies están en el piso. */
const LOS_DOS_PIES = 0.25;

/** Quien vende: `suelta` es como iría si no estuviera atendiendo. */
export function posarVendedor(
  persona: Persona,
  cuerpo: Cuerpo,
  venta: EnVenta,
  suelta: Postura | undefined,
  lugar: Lugar,
  quietos: boolean,
  atencion?: Atencion,
): EnSuVenta {
  const gesto = quietos ? EN_REPOSO : gestoDeVendedor(venta, pasear(venta.ahora, 7));
  const atiende = suelta ? cuantoAtiende(venta) : 1;
  if (suelta && atiende === 0) return { postura: suelta };
  const parado = quedarse({ ...persona, ...pararEn(lugar) }, cuerpo, gesto, atencion);
  const postura = suelta ? mezclarPosturas(suelta, parado, atiende) : parado;
  const entrega = entregaEnCurso(venta);
  if (!entrega) return { postura };
  const alzada = alzarMano(postura, cuerpo.altura, entrega.estira, medio(venta));
  return { postura: alzada.postura, mano: alzada.mano.origen };
}
