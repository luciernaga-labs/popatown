import { type Material, Matrix4, Vector3 } from 'three';
import type { Ciudad } from '../ciudad/contrato.ts';
import type { Cuerpo, Postura } from '../gente/andar.ts';
import {
  type Alrededor,
  abrirVenta,
  avanzarVenta,
  type EnVenta,
  entregaEnCurso,
  estaComprando,
  loQueLleva,
  lugarDeCliente,
  ponerVentas,
} from '../gente/compra.ts';
import { type EnSuVenta, posarComprador, posarVendedor } from '../gente/comprar.ts';
import type { Atencion } from '../gente/notar.ts';
import type { Caminante, Lugar } from '../gente/persona.ts';
import type { Ocupante } from '../gente/sitio.ts';
import type { Proyeccion } from '../mapa/proyeccion.ts';
import type { ParteDeSuelo } from '../suelo/repartir.ts';
import { crearVasos } from './vasos.ts';

type Alguien = Caminante | Ocupante;

/** La parte de alguien en una venta. Sin `cual`, es quien vende. */
export interface Papel {
  readonly venta: EnVenta;
  readonly cual?: number;
  /** Dónde quedó su mano, si está pasando o llevando algo. */
  readonly mano: Vector3;
  conMano: boolean;
  /** De 0 a 1: de lejos se ve más chico. */
  tamano: number;
}

/** Más de un segundo perdido no se recupera de una. */
const PASO_MAXIMO = 1;

/** Quienes compran y venden, y lo que pasa de mano en mano. */
export function crearCompras(
  ciudad: Ciudad,
  suelo: readonly ParteDeSuelo[],
  proyeccion: Proyeccion,
  personas: readonly Alguien[],
  material: Material,
) {
  const ambulantes = personas.filter((uno): uno is Caminante => 'empuja' in uno);
  const ventas = ponerVentas(ciudad, suelo, proyeccion, ambulantes).map(abrirVenta);
  const papeles = new Map<Alguien, Papel>();
  for (const persona of personas) {
    const compra = 'compra' in persona ? persona.compra : undefined;
    const venta = ventas.find(({ puesta }) =>
      compra ? puesta.id === compra.venta : puesta.venta.vende === persona.id,
    );
    if (!venta) continue;
    const suyo = compra && { cual: compra.cual };
    papeles.set(persona, { venta, ...suyo, mano: new Vector3(), conMano: false, tamano: 1 });
  }
  const todos = [...papeles];
  const quienes = ventas.map((venta) => {
    const suyos = todos.filter(([, papel]) => papel.venta === venta);
    const deCliente = (cual: number) => suyos.find(([, papel]) => papel.cual === cual);
    const clientes = venta.clientes.flatMap((_, cual) => {
      const suyo = deCliente(cual);
      return suyo ? [{ persona: suyo[0], papel: suyo[1] }] : [];
    });
    return { venta, clientes, vende: suyos.find(([, { cual }]) => cual === undefined)?.[1] };
  });
  const cupo = quienes.reduce((suma, { clientes }) => suma + clientes.length, 0);
  const vasos = cupo > 0 ? crearVasos(cupo, material) : undefined;
  const servidos = quienes.map(({ venta: { puesta }, clientes }) =>
    vasos ? clientes.map((_, cual) => vasos.servir(puesta.venta, cual)) : [],
  );
  const matriz = new Matrix4();
  const en = new Vector3();
  let antes: number | undefined;

  return {
    copias: vasos?.copias,
    papelDe: (persona: Alguien) => papeles.get(persona),
    /** Si está comprando o todavía lleva lo suyo: debe seguir siendo la misma persona. */
    ocupado(persona: Alguien) {
      const papel = papeles.get(persona);
      return papel?.cual !== undefined && estaComprando(papel.venta, papel.cual);
    },
    /** Lleva las ventas hasta ese segundo. */
    avanzar(
      segundos: number,
      abiertos: readonly string[],
      lluvia: number,
      esta: (persona: Alguien) => boolean,
    ) {
      const pasaron = Math.min(Math.max(segundos - (antes ?? segundos), 0), PASO_MAXIMO);
      antes = segundos;
      if (pasaron === 0) return;
      for (const { venta, clientes } of quienes) {
        const alrededor: Alrededor = {
          abierto: abiertos.includes(venta.puesta.negocio),
          lluvia,
          esta: (cual) => {
            const cliente = clientes[cual];
            return cliente !== undefined && esta(cliente.persona);
          },
        };
        avanzarVenta(venta, pasaron, alrededor);
      }
    },
    /** Lo que lleva en la mano cada uno de los que se ven. */
    dibujar(seVe: (papel: Papel) => boolean) {
      if (!vasos) return;
      vasos.copias.empezar();
      for (const [i, { venta, clientes, vende }] of quienes.entries()) {
        const entrega = entregaEnCurso(venta);
        for (const [cual, { papel }] of clientes.entries()) {
          const copia = servidos[i]?.[cual];
          const pasa = entrega && venta.cola[0] === cual ? entrega : undefined;
          const tamano = pasa?.tamano ?? loQueLleva(venta, cual)?.tamano ?? 0;
          if (!copia || tamano === 0 || !seVe(papel) || !papel.conMano) continue;
          en.copy(papel.mano);
          if (pasa && vende?.conMano && seVe(vende)) en.lerp(vende.mano, 1 - pasa.pasa);
          const mide = tamano * papel.tamano;
          matriz.makeScale(mide, mide, mide).setPosition(en).toArray(copia.matrices);
          vasos.copias.agregar(copia, true);
        }
      }
      vasos.copias.terminar(true);
    },
  };
}

/** Dónde va quien compra. De quien vende se sabe por su paseo. */
export const lugarDePapel = ({ venta, cual }: Papel): Lugar | undefined =>
  cual === undefined ? undefined : lugarDeCliente(venta, cual);

export function posarPapel(
  { venta, cual }: Papel,
  persona: Alguien,
  cuerpo: Cuerpo,
  /** Cómo iría quien vende si no atendiera. */
  suelta: Postura | undefined,
  lugar: Lugar,
  quietos: boolean,
  atencion?: Atencion,
): EnSuVenta {
  return cual === undefined
    ? posarVendedor(persona, cuerpo, venta, suelta, lugar, quietos, atencion)
    : posarComprador(persona, cuerpo, venta, cual, quietos, atencion);
}
