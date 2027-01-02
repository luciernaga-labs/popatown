import type { Ciudad } from '../ciudad/contrato.ts';
import type { Proyeccion, Punto } from '../mapa/proyeccion.ts';
import type { ParteDeSuelo } from '../suelo/repartir.ts';
import type { PorPartes } from './linea.ts';
import { type Caminante, poblarAndenes } from './persona.ts';
import { alMasCercano, buscarOrillas, type Orilla, type Ruta } from './rutas.ts';

/** Metros. */
export interface Vecindad {
  /** Hasta aquí todos los andenes ya tienen su gente, cueste lo que cueste. */
  readonly lista: number;
  /** De ahí hasta aquí se van llenando de a pocos, un pedazo por llamada. Quien camina nunca llega a uno vacío. */
  readonly alistar: number;
}

/** Uno de cada tantos puntos de una orilla basta para saber si queda cerca. */
const SALTEADOS = 8;

/** Metros alrededor de los parques y las plazas: ahí quedan completas las manzanas que se ven al entrar. */
const ALREDEDOR = 120;
/** Metros. Lo que se llena de primero: más allá, la gente es un punto. */
const AL_ENTRAR = 60;

export interface Andenes {
  /** La gente nueva que hace falta para quien está en ese punto. Después nadie se va ni cambia. */
  llenar(punto: Punto): readonly Caminante[];
  /**
   * Busca los andenes y entrega por partes la gente de los que quedan cerca. Con `loPrimero`, solo la que se alcanza a
   * ver bien desde un parque; después se pide lo demás. Mientras trabaja, `llenar` no hace nada.
   */
  completar(punto: Punto, loPrimero?: boolean): PorLlegadas;
}
/** Lo que no trae a nadie es un pedazo de trabajo que todavía no termina. */
type PorLlegadas = Generator<readonly Caminante[] | undefined, void, undefined>;

/**
 * Llena los andenes a medida que alguien se acerca: hacerlo con todo el centro al comienzo tardaría más
 * que armar los edificios. Primero solo salen los de las manzanas del parque, sea cual sea el punto: así la misma
 * semilla da siempre la misma gente. Como su lugar sale del tiempo, da igual en qué momento se creó.
 */
export function crearAndenes(
  ciudad: Ciudad,
  suelo: readonly ParteDeSuelo[],
  proyeccion: Proyeccion,
  semilla: number,
  { lista, alistar }: Vecindad,
  otros: readonly Ruta[],
): Andenes {
  const borde = (ciudad.gente?.alcance ?? 0) + ALREDEDOR;
  const caja = { x0: -borde, x1: borde, z0: -borde, z1: borde };
  const preparar = (orilla: Orilla) => ({
    orilla,
    pocos: orilla.puntos.filter((_, i) => i % SALTEADOS === 0),
  });
  type Pendiente = ReturnType<typeof preparar>;
  let pendientes: readonly Pendiente[] = [];
  /** Las del parque. Faltan si no se han buscado. */
  let primeras: readonly Orilla[] | undefined;
  let completo = false;
  let trabajando = false;
  let enCurso: { readonly uno: Pendiente; readonly partes: PorPartes<Ruta[]> } | undefined;

  const cercaDe = (punto: Punto, metros: number) =>
    pendientes
      .map((uno) => ({ uno, lejos: alMasCercano(uno.pocos, punto) }))
      .filter(({ lejos }) => lejos < metros)
      .sort((a, b) => a.lejos - b.lejos);
  /** Da un paso con esa orilla, o con la que esté a medias. */
  const avanzar = (uno: Pendiente): readonly Caminante[] => {
    enCurso ??= { uno, partes: uno.orilla.trazar(otros) };
    const { done, value } = enCurso.partes.next();
    if (!done) return [];
    const { uno: lista } = enCurso;
    enCurso = undefined;
    pendientes = pendientes.filter((otro) => otro !== lista);
    return poblarAndenes(ciudad, value, semilla);
  };
  function* buscar(opciones: Parameters<typeof buscarOrillas>[3]): PorPartes<Orilla[]> {
    const orillas = yield* buscarOrillas(ciudad, suelo, proyeccion, opciones);
    pendientes = [...pendientes, ...orillas.map(preparar)];
    return orillas;
  }
  function* llenarHasta(punto: Punto, metros: number): PorLlegadas {
    for (;;) {
      const [urgente] = cercaDe(punto, metros);
      if (!urgente) return;
      yield avanzar(urgente.uno);
    }
  }
  function* completar(punto: Punto, loPrimero = false): PorLlegadas {
    trabajando = true;
    try {
      primeras ??= yield* buscar({ caja });
      yield* llenarHasta(punto, Math.min(lista, AL_ENTRAR));
      if (loPrimero && adentro(punto)) return;
      if (!completo) yield* buscar({ ya: primeras });
      completo = true;
      yield* llenarHasta(punto, lista);
    } finally {
      trabajando = false;
    }
  }
  const adentro = ({ x, z }: Punto) => Math.max(Math.abs(x), Math.abs(z)) < borde;
  return {
    completar,
    llenar(punto) {
      if (trabajando) return [];
      if (!completo)
        return primeras && adentro(punto)
          ? []
          : [...completar(punto)].flatMap((llegan) => llegan ?? []);
      const llegan: Caminante[] = [];
      for (;;) {
        const [primero] = cercaDe(punto, alistar);
        if (!primero) return llegan;
        llegan.push(...avanzar(primero.uno));
        if (primero.lejos >= lista) return llegan;
      }
    },
  };
}
