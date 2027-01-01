import type { Ciudad } from '../ciudad/contrato.ts';
import { entrePuntos, type Linea, metrosEntre, parteDe, pedazosDe } from '../mapa/medir.ts';
import type { Proyeccion, Punto } from '../mapa/proyeccion.ts';

/** Un tramo de calle con nombre, de un cruce al otro. */
export interface Cuadra {
  readonly nombre: string;
  /** Las calles que la cierran. Trae una sola si por el otro lado no hay cruce, y ninguna si no cruza nada. */
  readonly entre: readonly string[];
  /** Pueden ser varias: una avenida trae una por cada calzada. */
  readonly lineas: readonly Linea[];
}

/** Metros a los que dos puntas son la misma. */
const MISMA_PUNTA = 1.5;
/** Metros a los que una calle ya toca a otra: en los datos no siempre se alcanzan a cruzar. */
const SE_TOCAN = 4;
/** Metros. Dos cruces más juntos son la misma esquina, como al pasar las dos calzadas de una avenida. */
const MISMA_ESQUINA = 25;

interface Calle {
  readonly nombre: string;
  readonly linea: Linea;
}

interface Cruce {
  /** Metros desde donde empieza la línea. */
  readonly en: number;
  readonly con: string;
  /** De 0, si siguen para el mismo lado, a 1, si se cruzan derecho. */
  readonly abre: number;
}

/** Parte las calles con nombre en cada cruce con otra de nombre distinto. */
export function partirCuadras({ vias }: Pick<Ciudad, 'vias'>, { aMetros }: Proyeccion): Cuadra[] {
  const calles = empalmar(
    vias.flatMap(({ nombre, trazado }) =>
      nombre ? [{ nombre, linea: trazado.map(aMetros) }] : [],
    ),
  );
  const juntas = new Map<string, Cuadra>();
  for (const calle of calles) {
    for (const { entre, linea } of cortar(calle, calles)) {
      const clave = [calle.nombre, ...[...entre].sort()].join('|');
      const igual = juntas.get(clave);
      const lineas = [...(igual?.lineas ?? []), linea];
      juntas.set(clave, { nombre: calle.nombre, entre: igual?.entre ?? entre, lineas });
    }
  }
  return [...juntas.values()];
}

/** Une punta con punta los pedazos que traen el mismo nombre. */
function empalmar(calles: readonly Calle[]): Calle[] {
  const faltan = [...calles];
  const enteras: Calle[] = [];
  for (let calle = faltan.shift(); calle; calle = faltan.shift()) {
    let { linea } = calle;
    const { nombre } = calle;
    for (let i = 0; i < faltan.length; i++) {
      const otra = faltan[i];
      const larga = otra?.nombre === nombre && unirPuntas(linea, otra.linea);
      if (!larga) continue;
      linea = larga;
      faltan.splice(i, 1);
      // La punta cambió: una que ya se miró ahora puede seguirle.
      i = -1;
    }
    enteras.push({ nombre, linea });
  }
  return enteras;
}

function unirPuntas(una: Linea, otra: Linea): Linea | undefined {
  const cerca = (a: Punto | undefined, b: Punto | undefined) =>
    a !== undefined && b !== undefined && metrosEntre(a, b) < MISMA_PUNTA;
  if (cerca(una.at(-1), otra[0])) return [...una, ...otra.slice(1)];
  if (cerca(una.at(-1), otra.at(-1))) return [...una, ...otra.toReversed().slice(1)];
  if (cerca(una[0], otra.at(-1))) return [...otra, ...una.slice(1)];
  if (cerca(una[0], otra[0])) return [...otra.toReversed(), ...una.slice(1)];
  return undefined;
}

function cortar(calle: Calle, calles: readonly Calle[]): { entre: string[]; linea: Linea }[] {
  const esquinas = juntarEsquinas(crucesDe(calle, calles));
  const largo = largoDe(calle.linea);
  const cortes = [{ en: 0 }, ...esquinas, { en: largo }];
  return cortes.slice(1).flatMap((hasta, i) => {
    const desde = cortes[i] ?? hasta;
    const linea = recortar(calle.linea, desde.en, hasta.en);
    // En las puntas de la calle queda un pedacito que es de la misma esquina.
    if (hasta.en - desde.en < SE_TOCAN && esquinas.length > 0) return [];
    const cierran = [desde, hasta].flatMap((corte) => ('con' in corte ? [corte.con] : []));
    return [{ entre: [...new Set(cierran)], linea }];
  });
}

function crucesDe({ nombre, linea }: Calle, calles: readonly Calle[]): Cruce[] {
  const otras = calles
    .filter((otra) => otra.nombre !== nombre)
    .flatMap((otra) => pedazosDe(otra.linea).map((pedazo) => ({ con: otra.nombre, pedazo })));
  let andado = 0;
  return pedazosDe(linea).flatMap(([a, b]) => {
    const antes = andado;
    const largo = metrosEntre(a, b);
    andado += largo;
    return otras.flatMap(({ con, pedazo }): Cruce[] => {
      const parte = dondeSeTocan([a, b], pedazo);
      if (parte === undefined) return [];
      const [c, d] = pedazo;
      const cruz = (b.x - a.x) * (d.z - c.z) - (b.z - a.z) * (d.x - c.x);
      return [
        { en: antes + largo * parte, con, abre: Math.abs(cruz) / (largo * metrosEntre(c, d) || 1) },
      ];
    });
  });
}

/** En qué parte del primero lo toca el otro. */
function dondeSeTocan(
  uno: readonly [Punto, Punto],
  otro: readonly [Punto, Punto],
): number | undefined {
  const [[a, b], [c, d]] = [uno, otro];
  if (
    Math.min(a.x, b.x) - SE_TOCAN > Math.max(c.x, d.x) ||
    Math.max(a.x, b.x) + SE_TOCAN < Math.min(c.x, d.x) ||
    Math.min(a.z, b.z) - SE_TOCAN > Math.max(c.z, d.z) ||
    Math.max(a.z, b.z) + SE_TOCAN < Math.min(c.z, d.z)
  ) {
    return undefined;
  }
  const [ux, uz, vx, vz] = [b.x - a.x, b.z - a.z, d.x - c.x, d.z - c.z];
  const cruz = ux * vz - uz * vx;
  if (cruz !== 0) {
    const parte = ((c.x - a.x) * vz - (c.z - a.z) * vx) / cruz;
    const suya = ((c.x - a.x) * uz - (c.z - a.z) * ux) / cruz;
    if (parte >= 0 && parte <= 1 && suya >= 0 && suya <= 1) return parte;
  }
  const puntas = [
    ...[c, d].map((punta) => {
      const parte = parteDe(punta, uno);
      return { parte, lejos: metrosEntre(punta, entrePuntos(a, b, parte)) };
    }),
    ...[a, b].map((punta, parte) => ({
      parte,
      lejos: metrosEntre(punta, entrePuntos(c, d, parteDe(punta, otro))),
    })),
  ];
  return puntas
    .filter(({ lejos }) => lejos < SE_TOCAN)
    .sort((una, otra) => una.lejos - otra.lejos)[0]?.parte;
}

/** Deja un cruce por esquina: el de la calle que más atraviesa. */
function juntarEsquinas(cruces: readonly Cruce[]): Cruce[] {
  const esquinas: Cruce[][] = [];
  for (const cruce of [...cruces].sort((a, b) => a.en - b.en)) {
    const ultima = esquinas.at(-1);
    if (ultima?.[0] && cruce.en - ultima[0].en < MISMA_ESQUINA) ultima.push(cruce);
    else esquinas.push([cruce]);
  }
  return esquinas.flatMap(
    (esquina) => esquina.toSorted((a, b) => b.abre - a.abre || a.en - b.en)[0] ?? [],
  );
}

const largoDe = (linea: Linea) =>
  pedazosDe(linea).reduce((suma, [a, b]) => suma + metrosEntre(a, b), 0);

function recortar(linea: Linea, desde: number, hasta: number): Linea {
  let andado = 0;
  return pedazosDe(linea).flatMap(([a, b], i) => {
    const largo = metrosEntre(a, b);
    const [empieza, termina] = [(desde - andado) / (largo || 1), (hasta - andado) / (largo || 1)];
    andado += largo;
    if (empieza > 1 || termina < 0) return [];
    const fin = entrePuntos(a, b, Math.min(termina, 1));
    return empieza >= 0 || i === 0 ? [entrePuntos(a, b, Math.max(empieza, 0)), fin] : [fin];
  });
}
