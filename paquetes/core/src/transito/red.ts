// Los giros permitidos y el orden en que se arma la red se adaptan de Bogotown (MIT). Ver CREDITOS.md.
import type { Ciudad, Via } from '../ciudad/contrato.ts';
import type { Proyeccion, Punto } from '../mapa/proyeccion.ts';

export interface Nodo extends Punto {
  /** Índices en `Red.tramos`. */
  readonly entradas: readonly number[];
  readonly salidas: readonly number[];
  /** Llegan carros de varias calles: pasan por turnos. */
  readonly cruce: boolean;
}

/** Un pedazo recto de calle, en un solo sentido. */
export interface Tramo {
  readonly nombre: string;
  /** Índices en `Red.nodos`. */
  readonly desde: number;
  readonly hasta: number;
  readonly largo: number;
  /** Hacia dónde va. */
  readonly rumbo: Punto;
  /** Metros a la derecha del eje. */
  readonly carril: number;
  /** En metros por segundo. */
  readonly velocidad: number;
  /** Por dónde se puede seguir. Vacío si por aquí se sale del mapa. */
  readonly siguientes: readonly number[];
  /** Metros que faltan, desde el final, para salir del mapa por el camino más corto. */
  readonly porSalir: number;
}

/** Las calles por donde pasan carros. No cambia al jugar. */
export interface Red {
  readonly nodos: readonly Nodo[];
  readonly tramos: readonly Tramo[];
  /** Por donde se entra desde el borde del mapa. */
  readonly entradas: readonly number[];
  /** El carril más corrido del eje, en metros. */
  readonly carrilMayor: number;
}

interface Suelto extends Omit<Tramo, 'siguientes' | 'porSalir'> {}

/** Metros. Al centrar una calle entre sus muros, su punta deja de tocar la de la otra. */
const CASI_JUNTOS = 4;
/** Coseno del giro más cerrado que se permite: un poco más que una esquina recta. */
const GIRO_MAXIMO = -0.22;

/**
 * Une las calles con tránsito en las esquinas. Solo deja las que sirven para cruzar el mapa: por una
 * que no lleva a ninguna parte, o a la que nadie puede llegar, no pasan carros.
 */
export function crearRed(ciudad: Pick<Ciudad, 'vias'>, proyeccion: Proyeccion): Red {
  const lineas = ciudad.vias.map((via) => ({ via, puntos: via.trazado.map(proyeccion.aMetros) }));
  const puntos: Punto[] = [];
  const nodoEn = (punto: Punto) => {
    const conocido = puntos.findIndex((otro) => distancia(punto, otro) < CASI_JUNTOS);
    return conocido === -1 ? puntos.push(punto) - 1 : conocido;
  };
  const conCarros = lineas
    .filter(({ via }) => via.transito)
    .map(({ via, puntos: linea }) => ({ via, nodos: linea.map(nodoEn) }));
  const sueltos = conCarros.flatMap(({ via, nodos }) => {
    const camino = conEsquinas(nodos, puntos);
    return camino.slice(1).flatMap((hasta, i) => {
      const desde = camino[i];
      return desde === undefined || desde === hasta ? [] : enSuSentido(via, desde, hasta, puntos);
    });
  });

  const vecinos = puntos.map((_, nodo) => ({
    entradas: sueltos.flatMap((tramo, i) => (tramo.hasta === nodo ? [i] : [])),
    salidas: sueltos.flatMap((tramo, i) => (tramo.desde === nodo ? [i] : [])),
  }));
  // Una de un solo sentido que se acaba sigue fuera del mapa, y una de dos es una calle ciega. Si a la
  // punta llega otra, aunque sea peatonal, la ciudad sigue y por ahí tampoco se entra ni se sale.
  const sola = puntos.map(
    (punto) =>
      lineas.filter(({ puntos: linea }) => linea.some((p) => distancia(p, punto) < CASI_JUNTOS))
        .length === 1,
  );
  const siguientes = sueltos.map((tramo) =>
    (vecinos[tramo.hasta]?.salidas ?? []).filter((i) => {
      const otro = sueltos[i];
      return otro && otro.hasta !== tramo.desde && coseno(tramo, otro) >= GIRO_MAXIMO;
    }),
  );
  const entran = sueltos.flatMap(({ desde }, i) =>
    sola[desde] && vecinos[desde]?.entradas.length === 0 ? [i] : [],
  );
  const salen = sueltos.map(
    ({ hasta }) => sola[hasta] === true && vecinos[hasta]?.salidas.length === 0,
  );

  const porSalir = medirSalidas(sueltos, siguientes, salen);
  const visitados = new Set(entran);
  for (const i of visitados) for (const otro of siguientes[i] ?? []) visitados.add(otro);
  const sirve = (i: number) => visitados.has(i) && Number.isFinite(porSalir[i]);

  const nuevo = new Map(sueltos.flatMap((_, i) => (sirve(i) ? [i] : [])).map((i, k) => [i, k]));
  const renumerar = (indices: readonly number[] = []) => indices.flatMap((i) => nuevo.get(i) ?? []);
  const tramos = [...nuevo.keys()].flatMap((i) => {
    const tramo = sueltos[i];
    return tramo
      ? [{ ...tramo, siguientes: renumerar(siguientes[i]), porSalir: porSalir[i] ?? 0 }]
      : [];
  });
  return {
    nodos: puntos.map((punto, nodo) => {
      const entradas = renumerar(vecinos[nodo]?.entradas);
      const salidas = renumerar(vecinos[nodo]?.salidas);
      const lados = new Set([
        ...entradas.map((i) => tramos[i]?.desde),
        ...salidas.map((i) => tramos[i]?.hasta),
      ]);
      return { ...punto, entradas, salidas, cruce: entradas.length > 1 && lados.size > 2 };
    }),
    tramos,
    entradas: renumerar(entran),
    carrilMayor: Math.max(0, ...tramos.map(({ carril }) => Math.abs(carril))),
  };
}

const distancia = (a: Punto, b: Punto) => Math.hypot(b.x - a.x, b.z - a.z);
const coseno = (a: Suelto, b: Suelto) => a.rumbo.x * b.rumbo.x + a.rumbo.z * b.rumbo.z;

/** Le suma a una calle las esquinas de otras que quedan sobre ella sin ser uno de sus puntos. */
function conEsquinas(nodos: readonly number[], puntos: readonly Punto[]): number[] {
  return nodos.flatMap((desde, i) => {
    const hasta = nodos[i + 1];
    const [a, b] = [puntos[desde], puntos[hasta ?? desde]];
    if (hasta === undefined || !a || !b) return [desde];
    const largo = distancia(a, b);
    const enMedio = puntos
      .map((punto, nodo) => {
        const [dx, dz] = [punto.x - a.x, punto.z - a.z];
        const avance = (dx * (b.x - a.x) + dz * (b.z - a.z)) / (largo || 1);
        const lado = Math.abs(dx * (b.z - a.z) - dz * (b.x - a.x)) / (largo || 1);
        return { nodo, avance, lado };
      })
      .filter(
        ({ nodo, avance, lado }) =>
          !nodos.includes(nodo) && lado < CASI_JUNTOS && avance > 0 && avance < largo,
      )
      .sort((uno, otro) => uno.avance - otro.avance);
    return [desde, ...enMedio.map(({ nodo }) => nodo)];
  });
}

function enSuSentido(via: Via, a: number, b: number, puntos: readonly Punto[]): Suelto[] {
  const { transito, nombre = '', ancho } = via;
  if (!transito) return [];
  const { sentido, velocidad } = transito;
  const tramo = (desde: number, hasta: number): Suelto[] => {
    const [de, a] = [puntos[desde], puntos[hasta]];
    if (!de || !a) return [];
    const largo = distancia(de, a);
    const rumbo = { x: (a.x - de.x) / largo, z: (a.z - de.z) / largo };
    const carril = sentido === 'ambos' ? ancho / 4 : 0;
    return [{ nombre, desde, hasta, largo, rumbo, carril, velocidad }];
  };
  return [...(sentido === 'vuelta' ? [] : tramo(a, b)), ...(sentido === 'ida' ? [] : tramo(b, a))];
}

/** Cuánto le falta a cada tramo para salir del mapa. Infinito si no se puede. */
function medirSalidas(
  tramos: readonly Suelto[],
  siguientes: readonly (readonly number[])[],
  salen: readonly boolean[],
): number[] {
  const faltan = tramos.map((_, i) => (salen[i] ? 0 : Number.POSITIVE_INFINITY));
  for (let cambio = true; cambio; ) {
    cambio = false;
    for (const [i, otros] of siguientes.entries()) {
      for (const otro of otros) {
        const metros = (faltan[otro] ?? 0) + (tramos[otro]?.largo ?? 0);
        if (metros < (faltan[i] ?? 0)) {
          faltan[i] = metros;
          cambio = true;
        }
      }
    }
  }
  return faltan;
}
