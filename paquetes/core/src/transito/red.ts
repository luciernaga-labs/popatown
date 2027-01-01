// Los giros permitidos y el orden en que se arma la red se adaptan de Bogotown (MIT). Ver CREDITOS.md.
import type { PedazoDeCebra } from '../ciudad/cebras.ts';
import type { Ciudad, Via } from '../ciudad/contrato.ts';
import { metrosEntre } from '../mapa/medir.ts';
import type { Proyeccion, Punto } from '../mapa/proyeccion.ts';
import { tieneDosFilas } from './filas.ts';

export interface Nodo extends Punto {
  /** Índices en `Red.tramos`. */
  readonly entradas: readonly number[];
  readonly salidas: readonly number[];
  /** Se juntan o se separan varias calles, o una dobla: pasan por turnos. */
  readonly cruce: boolean;
  /** Aquí, o cerca, hay dos filas, una cebra o una calle con prioridad: ver `repartirTurnos`. */
  readonly amplio?: true;
}

/** La entrada o la salida de un cruce en el que la calle se corre hacia un lado. */
export interface Boca {
  /** Metros desde el inicio del tramo. */
  readonly avance: number;
  /** Metros a la derecha de la línea que une las dos esquinas. */
  readonly lado: number;
}

/** El pedazo de una cebra que pisan los carros de un tramo. */
export interface CebraEnTramo extends PedazoDeCebra {
  /** Índice en `Ciudad.cebras`. */
  readonly cual: number;
  /** Metros desde el inicio del tramo. */
  readonly empieza: number;
  readonly termina: number;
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
  /** Por donde van los que adelantan. Es el mismo carril si no caben dos en fila. */
  readonly alAdelantar: number;
  /** Los dos carriles son para todos: ver `vaPorLaIzquierda`. */
  readonly dosFilas?: true;
  /** Quien ya va por aquí pasa primero. */
  readonly prioridad?: true;
  /** Metros del centro del cruce a la trompa de quien espera, si algo lo hace parar antes. */
  readonly alto?: number;
  /** Las que cruzan por aquí, en orden. */
  readonly cebras?: readonly CebraEnTramo[];
  /** Por dónde va el centro de la calle, si no va recto de esquina a esquina. En orden de `avance`. */
  readonly bocas: readonly Boca[];
  /** En metros por segundo. */
  readonly velocidad: number;
  /** Por dónde se puede seguir. Vacío si por aquí se sale del mapa. */
  readonly siguientes: readonly number[];
  /** Índice en `Ciudad.semaforos`, si uno manda en el cruce del final. */
  readonly semaforo?: number;
  /** Metros que faltan, desde el final, para salir del mapa por el camino más corto. */
  readonly porSalir: number;
}

/** Las calles por donde pasan carros. No cambia al jugar. */
export interface Red {
  readonly nodos: readonly Nodo[];
  readonly tramos: readonly Tramo[];
  /** Por donde se entra desde el borde del mapa. */
  readonly entradas: readonly number[];
  /** Un punto cada tantos metros de calle: ahí se pueden poner carros. */
  readonly sitios: readonly Sitio[];
  /** Lo más que se aparta un carril de la línea entre dos esquinas, en metros. */
  readonly carrilMayor: number;
}

export interface Sitio extends Punto {
  /** Índice en `Red.tramos`, y metros desde su inicio. */
  readonly tramo: number;
  readonly avance: number;
}

interface Suelto extends Omit<Tramo, 'siguientes' | 'porSalir'> {}

/** Metros. Al centrar una calle entre sus muros, su punta deja de tocar la de la otra. */
const CASI_JUNTOS = 4;
/** Metros. Tan cerca de una esquina, un punto del trazado no es otra: es la boca de la cuadra. */
const EN_LA_BOCA = 6;
/** Metros. Al enderezar las calles, las que se cruzan comparten el punto. */
const MISMO_PUNTO = 0.05;
/** Coseno del giro más cerrado que se permite: un poco más que una esquina recta. */
const GIRO_MAXIMO = -0.22;
/** Metros. En una calle de un sentido de este ancho cabe una moto al lado de una buseta. */
const ANCHO_PARA_ADELANTAR = 5;
/** Coseno del giro que ya cuenta como una curva. */
const CASI_RECTO = 0.95;
/** Metros a la derecha del eje: quien va en fila, y quien adelanta por la izquierda. */
const EN_FILA = 0.8;
const ADELANTANDO = -1.65;
/**
 * Metros a la derecha del eje, a lo sumo, donde hay un carril por sentido. Lo que sobra es para parquear. Más hacia el
 * andén, quien dobla a la derecha se cierra y roza a quien viene detrás.
 */
const JUNTO_AL_EJE = 1.5;
/** Metros del centro de un cruce a la trompa de quien espera, si no hay una cebra antes. */
export const ANTES_DEL_CRUCE = 6;
/** Metros. Entre dos cruces más pegados no cabe un carro parado sin estorbar en alguno. */
const ENTRE_CRUCES = 16;
/** Metros entre dos sitios donde se pueden poner carros. */
export const CADA_SITIO = 10;

/**
 * Une las calles con tránsito en las esquinas. Solo deja las que sirven para cruzar el mapa: por una
 * que no lleva a ninguna parte, o a la que nadie puede llegar, no pasan carros.
 */
export function crearRed(
  ciudad: Pick<Ciudad, 'vias' | 'semaforos' | 'cebras'>,
  proyeccion: Proyeccion,
): Red {
  const lineas = ciudad.vias.map((via) => ({ via, puntos: via.trazado.map(proyeccion.aMetros) }));
  const puntos: Punto[] = [];
  const nodoEn = (punto: Punto) => {
    const conocido = puntos.findIndex((otro) => metrosEntre(punto, otro) < CASI_JUNTOS);
    return conocido === -1 ? puntos.push(punto) - 1 : conocido;
  };
  const deCarros = lineas.filter(({ via }) => via.transito);
  /** Por donde pasan dos calles hay una esquina, aunque la siguiente quede a pocos metros. */
  const seCruzan = (punto: Punto, propia: readonly Punto[]) =>
    deCarros.some(
      ({ puntos: otra }) =>
        otra !== propia && otra.some((p) => metrosEntre(p, punto) < MISMO_PUNTO),
    );
  const conCarros = deCarros.map(({ via, puntos: linea }) => {
    const bocas = linea.filter((punto, i) => esBoca(linea, i) && !seCruzan(punto, linea));
    return { via, bocas, nodos: linea.filter((punto) => !bocas.includes(punto)).map(nodoEn) };
  });
  const sueltos = conCarros.flatMap(({ via, bocas, nodos }) => {
    const camino = conEsquinas(nodos, puntos);
    return camino.slice(1).flatMap((hasta, i) => {
      const desde = camino[i];
      return desde === undefined || desde === hasta
        ? []
        : enSuSentido(via, desde, hasta, puntos, bocas);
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
      lineas.filter(({ puntos: linea }) => linea.some((p) => metrosEntre(p, punto) < CASI_JUNTOS))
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
  const deCorrido = [...nuevo.keys()].flatMap((i) => {
    const tramo = sueltos[i];
    return tramo
      ? [{ ...tramo, siguientes: renumerar(siguientes[i]), porSalir: porSalir[i] ?? 0 }]
      : [];
  });
  /** Si en esa punta la calle dobla y venían dos en fila: a la par no caben en la curva. */
  const doblan = (
    tramos: readonly Tramo[],
    entradas: readonly number[],
    salidas: readonly number[],
  ) =>
    entradas.some((i) =>
      salidas.some((j) => {
        const [antes, despues] = [tramos[i], tramos[j]];
        if (!antes || !despues || antes.carril === antes.alAdelantar) return false;
        return coseno(antes, despues) < CASI_RECTO;
      }),
    );
  /** Donde empiezan o se acaban dos filas de carros, unos se meten entre otros: también va por turnos. */
  const cambianLasFilas = (
    tramos: readonly Tramo[],
    entradas: readonly number[],
    salidas: readonly number[],
  ) =>
    entradas.some((i) =>
      salidas.some((j) => tieneDosFilas(tramos[i]) !== tieneDosFilas(tramos[j])),
    );
  const conCruces = (tramos: readonly Tramo[]) =>
    puntos.map((punto, nodo) => {
      const entradas = renumerar(vecinos[nodo]?.entradas);
      const salidas = renumerar(vecinos[nodo]?.salidas);
      const lados = new Set([
        ...entradas.map((i) => tramos[i]?.desde),
        ...salidas.map((i) => tramos[i]?.hasta),
      ]);
      return {
        ...punto,
        entradas,
        salidas,
        cruce:
          lados.size > 2 ||
          doblan(tramos, entradas, salidas) ||
          cambianLasFilas(tramos, entradas, salidas),
      };
    });
  const { tramos, nodos: sinMarcar } = enFilaPorLasCurvas(deCorrido, conCruces);
  const conCebras = ponerCebras(
    ponerSemaforos(
      emparejarCarriles(tramos, sinMarcar),
      sinMarcar,
      (ciudad.semaforos ?? []).map(({ en }) => proyeccion.aMetros(en)),
    ),
    sinMarcar,
    (ciudad.cebras ?? []).map(({ desde, hasta, ancho }) => ({
      a: proyeccion.aMetros(desde),
      b: proyeccion.aMetros(hasta),
      ancho,
    })),
  );
  const nodos = marcarAmplios(conCebras, sinMarcar);
  const parejos = apartarParadas(conCebras, nodos);
  return {
    nodos,
    tramos: parejos,
    entradas: renumerar(entran),
    sitios: parejos.flatMap(({ desde, hasta, rumbo, largo }, tramo) => {
      const { x, z } = nodos[desde] ?? { x: 0, z: 0 };
      // Entre dos cruces tan pegados nadie espera: quien apareciera ahí los trancaría a los dos.
      if (largo < ENTRE_CRUCES && nodos[desde]?.cruce && nodos[hasta]?.cruce) return [];
      return Array.from({ length: Math.round(largo / CADA_SITIO) }, (_, i) => {
        const avance = (i + 0.5) * CADA_SITIO;
        return { tramo, avance, x: x + rumbo.x * avance, z: z + rumbo.z * avance };
      });
    }),
    carrilMayor: Math.max(
      0,
      ...parejos.map(({ carril, alAdelantar, bocas }) => {
        const corrido = Math.max(0, ...bocas.map(({ lado }) => Math.abs(lado)));
        return Math.max(Math.abs(carril), Math.abs(alAdelantar)) + corrido;
      }),
    ),
  };
}

/** Cada semáforo manda en el primer cruce que sigue por su calle. */
function ponerSemaforos(
  tramos: readonly Tramo[],
  nodos: readonly Nodo[],
  semaforos: readonly Punto[],
): readonly Tramo[] {
  const donde = new Map<number, number>();
  for (const [semaforo, en] of semaforos.entries()) {
    const lejosDe = ({ desde, rumbo, largo }: Tramo) => {
      const { x, z } = nodos[desde] ?? { x: 0, z: 0 };
      const avance = (en.x - x) * rumbo.x + (en.z - z) * rumbo.z;
      const enLaCalle = Math.min(Math.max(avance, 0), largo);
      return metrosEntre(en, { x: x + rumbo.x * enLaCalle, z: z + rumbo.z * enLaCalle });
    };
    const lejos = tramos.map(lejosDe);
    let actual = lejos.indexOf(Math.min(...lejos));
    const seJuntan = (i: number) => (nodos[tramos[i]?.hasta ?? -1]?.entradas.length ?? 0) > 1;
    for (let i = 0; i < tramos.length && !seJuntan(actual); i++) {
      actual = tramos[actual]?.siguientes[0] ?? actual;
    }
    if (seJuntan(actual)) donde.set(actual, semaforo);
  }
  return tramos.map((tramo, i) => {
    const semaforo = donde.get(i);
    return semaforo === undefined ? tramo : { ...tramo, semaforo };
  });
}

/** Metros. Las calles que llegan a un cruce amplio se llenan con él, y les sirven las mismas reglas. */
const ALIMENTAN = 150;

function marcarAmplios(tramos: readonly Tramo[], nodos: readonly Nodo[]): readonly Nodo[] {
  const amplios = new Set(
    tramos.flatMap((tramo) =>
      tieneDosFilas(tramo) || tramo.prioridad || tramo.cebras ? [tramo.desde, tramo.hasta] : [],
    ),
  );
  if (amplios.size === 0) return nodos;
  const centros = [...amplios].flatMap((i) => nodos[i] ?? []);
  return nodos.map((nodo) =>
    centros.some((centro) => metrosEntre(centro, nodo) < ALIMENTAN)
      ? { ...nodo, amplio: true }
      : nodo,
  );
}

/** Metros entre los centros de quien espera y de quien le pasa al lado. */
const AL_LADO_DE_QUIEN_ESPERA = 2.7;
/** Lo más atrás que se le pide esperar, en metros del centro del cruce, y cada cuánto se mide. */
const ESPERA_MAXIMA = 14;
const CADA_MEDIDA = 0.5;

/** Donde una calle sale casi pegada a otra que llega, quien espera para antes: si no, los que salen lo rozan. */
function apartarParadas(tramos: readonly Tramo[], nodos: readonly Nodo[]): readonly Tramo[] {
  return tramos.map((tramo) => {
    const nodo = nodos[tramo.hasta];
    if (!nodo?.cruce || !nodo.amplio) return tramo;
    const salen = nodo.salidas.flatMap((i) => tramos[i] ?? []);
    const estorba = (metros: number) =>
      [tramo.carril, tramo.alAdelantar].some((suyo) => {
        // Quien llega queda a esos metros del centro, y quien sale se mide sobre la línea de su carril.
        const x = -tramo.rumbo.x * metros - tramo.rumbo.z * suyo;
        const z = -tramo.rumbo.z * metros + tramo.rumbo.x * suyo;
        return salen.some(({ rumbo, carril, alAdelantar }) => {
          if (x * rumbo.x + z * rumbo.z <= 0) return false;
          const lado = z * rumbo.x - x * rumbo.z;
          return [carril, alAdelantar].some(
            (otro) => Math.abs(lado - otro) < AL_LADO_DE_QUIEN_ESPERA,
          );
        });
      });
    const deAntes = tramo.alto ?? ANTES_DEL_CRUCE;
    let alto = deAntes;
    while (alto < ESPERA_MAXIMA && estorba(alto)) alto += CADA_MEDIDA;
    return alto === deAntes ? tramo : { ...tramo, alto };
  });
}

/** Medio carro ancho y lo que se le deja a quien pasa a pie: lo que pisa una fila a cada lado de su línea. */
const MEDIA_FILA = 2;
/** Metros del centro al costado de un carro ancho. */
const MEDIO_ANCHO = 1;
/** Metros de la cebra a la trompa de quien la deja pasar. */
const ANTES_DE_LA_CEBRA = 1;
/** Metros de la cebra a la cola de quien ya pasó. En una curva la cola se abre y queda más atrás que en el eje. */
const TRAS_LA_CEBRA = 1;

function ponerCebras(
  tramos: readonly Tramo[],
  nodos: readonly Nodo[],
  cebras: readonly { readonly a: Punto; readonly b: Punto; readonly ancho: number }[],
): readonly Tramo[] {
  if (cebras.length === 0) return tramos;
  return tramos.map((tramo) => {
    const { desde, rumbo, largo, carril, alAdelantar } = tramo;
    const inicio = nodos[desde] ?? { x: 0, z: 0 };
    const suyas = cebras
      .flatMap(({ a, b, ancho }, cual): CebraEnTramo[] => {
        const mide = metrosEntre(a, b);
        const [ux, uz] = [(b.x - a.x) / mide, (b.z - a.z) / mide];
        const deTraves = rumbo.x * uz - rumbo.z * ux;
        // Casi paralela a la calle, va por el andén.
        if (Math.abs(deTraves) < 0.5) return [];
        const [dx, dz] = [a.x - inicio.x, a.z - inicio.z];
        const avance = (dx * uz - dz * ux) / deTraves;
        const enLaCebra = (dx * rumbo.z - dz * rumbo.x) / deTraves;
        if (avance < 0 || avance > largo || enLaCebra < 0 || enLaCebra > mide) return [];
        const filas = [carril, alAdelantar].map((fila) => enLaCebra + fila * Math.sign(deTraves));
        const medio = ancho / 2 / Math.abs(deTraves);
        // Si la cruza sesgada, por un carril se sale más adelante que por el eje, y una esquina de la cola de última.
        const sesgo = (rumbo.x * ux + rumbo.z * uz) / deTraves;
        const masAlla =
          Math.max(carril * sesgo, alAdelantar * sesgo, 0) + MEDIO_ANCHO * Math.abs(sesgo);
        return [
          {
            cual,
            largo: mide,
            desde: Math.max(0, Math.min(...filas) - MEDIA_FILA),
            hasta: Math.min(mide, Math.max(...filas) + MEDIA_FILA),
            empieza: avance - medio - ANTES_DE_LA_CEBRA,
            termina: avance + medio + masAlla + TRAS_LA_CEBRA,
          },
        ];
      })
      .toSorted((una, otra) => una.empieza - otra.empieza);
    if (suyas.length === 0) return tramo;
    const ultima = largo - (suyas.at(-1)?.empieza ?? 0);
    return {
      ...tramo,
      cebras: suyas,
      ...(ultima < ENTRE_CRUCES && { alto: Math.max(ultima, ANTES_DEL_CRUCE) }),
    };
  });
}

/**
 * En una curva hecha de varios quiebres pegados se va en una sola fila. Con dos, cada quiebre pide turno y entre uno
 * y otro no cabe quien espera.
 */
function enFilaPorLasCurvas(
  antes: readonly Tramo[],
  conCruces: (tramos: readonly Tramo[]) => readonly Nodo[],
): { readonly tramos: readonly Tramo[]; readonly nodos: readonly Nodo[] } {
  const nodos = conCruces(antes);
  const esQuiebre = ({ entradas, salidas, cruce }: Nodo) =>
    cruce && entradas.length === 1 && salidas.length === 1;
  const pegados = ({ desde, hasta, largo, carril, alAdelantar }: Tramo) => {
    const [a, b] = [nodos[desde], nodos[hasta]];
    if (carril === alAdelantar || largo >= ENTRE_CRUCES || !a?.cruce || !b?.cruce) return false;
    return esQuiebre(a) || esQuiebre(b);
  };
  if (!antes.some(pegados)) return { tramos: antes, nodos };
  const enFila = antes.map((tramo) =>
    pegados(tramo) ? { ...tramo, carril: 0, alAdelantar: 0 } : tramo,
  );
  // Donde ya no hay quiebre, la fila sigue: puede quedar otro pegado más adelante.
  return enFilaPorLasCurvas(emparejarCarriles(enFila, conCruces(enFila)), conCruces);
}

/**
 * Deja un solo carril donde la calle se angosta antes de la próxima esquina: solo en los cruces, que
 * van por turnos, puede volver a la fila quien adelanta.
 */
function emparejarCarriles(tramos: readonly Tramo[], nodos: readonly Nodo[]): readonly Tramo[] {
  const angostos = new Set(
    tramos.flatMap(({ carril, alAdelantar }, i) => (carril === alAdelantar ? [i] : [])),
  );
  for (const i of angostos) {
    const { desde = -1, hasta = -1 } = tramos[i] ?? {};
    for (const nodo of [nodos[desde], nodos[hasta]]) {
      if (!nodo || nodo.cruce) continue;
      for (const otro of [...nodo.entradas, ...nodo.salidas]) angostos.add(otro);
    }
  }
  return tramos.map((tramo, i) => {
    if (!angostos.has(i)) return tramo;
    // De los dos carriles de una calle de un sentido queda el centro.
    const carril = tramo.carril === tramo.alAdelantar ? tramo.carril : 0;
    return { ...tramo, carril, alAdelantar: carril };
  });
}

const coseno = (a: Suelto, b: Suelto) => a.rumbo.x * b.rumbo.x + a.rumbo.z * b.rumbo.z;

/** Le suma a una calle las esquinas de otras que quedan sobre ella sin ser uno de sus puntos. */
function conEsquinas(nodos: readonly number[], puntos: readonly Punto[]): number[] {
  return nodos.flatMap((desde, i) => {
    const hasta = nodos[i + 1];
    const [a, b] = [puntos[desde], puntos[hasta ?? desde]];
    if (hasta === undefined || !a || !b) return [desde];
    const largo = metrosEntre(a, b);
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

/** Si es un punto de en medio pegado a otro: solo pasa en la entrada de un cruce. */
const esBoca = (linea: readonly Punto[], i: number) => {
  const [antes, punto, despues] = [linea[i - 1], linea[i], linea[i + 1]];
  if (!antes || !punto || !despues) return false;
  const [llega, sale] = [metrosEntre(antes, punto), metrosEntre(punto, despues)];
  return Math.min(llega, sale) < EN_LA_BOCA && Math.max(llega, sale) > EN_LA_BOCA;
};

/** Termina donde empieza. Ahí se va en fila: con dos carriles, cada quiebre del círculo sería un cruce. */
const esGlorieta = ({ trazado }: Via) => String(trazado[0]) === String(trazado.at(-1));

function enSuSentido(
  via: Via,
  a: number,
  b: number,
  puntos: readonly Punto[],
  bocas: readonly Punto[],
): Suelto[] {
  const { transito, nombre = '', ancho } = via;
  if (!transito) return [];
  const { sentido, velocidad, filas } = transito;
  const tramo = (desde: number, hasta: number): Suelto[] => {
    const [de, a] = [puntos[desde], puntos[hasta]];
    if (!de || !a) return [];
    const largo = metrosEntre(de, a);
    const rumbo = { x: (a.x - de.x) / largo, z: (a.z - de.z) / largo };
    const porSuLado = Math.min(ancho / 4, JUNTO_AL_EJE);
    const carriles =
      sentido === 'ambos'
        ? { carril: porSuLado, alAdelantar: porSuLado }
        : ancho < ANCHO_PARA_ADELANTAR || esGlorieta(via)
          ? { carril: 0, alAdelantar: 0 }
          : filas === 2
            ? { carril: ancho / 4, alAdelantar: -ancho / 4 }
            : { carril: EN_FILA, alAdelantar: ADELANTANDO };
    const suyas = bocas
      .map(({ x, z }): Boca => {
        const [dx, dz] = [x - de.x, z - de.z];
        return { avance: dx * rumbo.x + dz * rumbo.z, lado: dz * rumbo.x - dx * rumbo.z };
      })
      .filter(({ avance, lado }) => avance > 0 && avance < largo && Math.abs(lado) < CASI_JUNTOS)
      .sort((una, otra) => una.avance - otra.avance);
    const clase = {
      ...(filas === 2 && sentido !== 'ambos' && { dosFilas: true as const }),
      ...(transito.prioridad && { prioridad: true as const }),
    };
    return [{ nombre, desde, hasta, largo, rumbo, ...carriles, ...clase, bocas: suyas, velocidad }];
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
