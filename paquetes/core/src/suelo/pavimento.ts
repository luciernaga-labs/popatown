import type { Via } from '../ciudad/contrato.ts';
import { type Caja, cajaDe, seTocan } from '../malla/cajas.ts';
import { type Anillo, cruzar, orientar, restar } from '../malla/poligonos.ts';
import { metrosEntre } from '../mapa/medir.ts';
import type { Proyeccion, Punto } from '../mapa/proyeccion.ts';

/** Metros. Al centrar una calle entre sus muros, su punta deja de tocar la de la otra. */
const CASI_JUNTOS = 4;
/** Metros que se pasa la franja de cada bordillo, para tomar también las esquinas redondas. */
const HASTA_LA_ESQUINA = 1.5;
/** Metros de más donde una calle termina sin cruce: el desgaste solo se borra al llegar a otra calle. */
const SIN_CRUCE = 40;
/** Cuántos pavimentos distintos hay antes de repetir uno. */
const SEMILLAS = 64;
/** Metros. Cabe la mitad de la calzada más ancha, y así viaja en el mismo número que la semilla. */
export const POR_SEMILLA = 16;
/** En ese mismo número, después de las semillas, va qué tan gastada está la cuadra. */
export const POR_GASTO = POR_SEMILLA * SEMILLAS;
const GASTOS = { gastado: 1, roto: 2 };
/** Un ángulo más cerrado sacaría la punta de la franja demasiado lejos. */
const INGLETE_MAXIMO = 0.4;

/**
 * Lo que se sabe de un punto de la calzada: metros desde el cruce anterior, metros a la derecha del eje, media
 * calzada con la semilla de su cuadra y su gasto (negativa si es de concreto) y metros al cruce siguiente.
 */
export type EnLaVia = readonly [desde: number, alLado: number, seccion: number, faltan: number];

/** Donde nadie dice por dónde va la calle: ahí solo se ve el grano. */
export const SIN_RUMBO: EnLaVia = [0, 0, POR_SEMILLA / 2, 0];

/** Un pedazo derecho de una cuadra, con los andenes de cada lado. */
export interface Franja {
  readonly contorno: Anillo;
  readonly caja: Caja;
  readonly concreto: boolean;
  medir(punto: Punto): EnLaVia;
}

interface Lado {
  readonly ancho: number;
  readonly concreto: boolean;
  readonly gasto: number;
}

interface Linea {
  readonly puntos: readonly Punto[];
  /** Uno menos que los puntos. */
  readonly lados: readonly Lado[];
  readonly deCarros: boolean;
}

/**
 * Parte las calzadas en cuadras, de cruce a cruce, y cada una en pedazos derechos. Es cruce donde se juntan tres
 * salidas; donde solo sigue la misma calle, la cuenta de los metros también sigue. Una vía sin tránsito, como la
 * entrada de un parqueadero, no corta a las demás.
 */
export function franjasDeCalzada(vias: readonly Via[], proyeccion: Proyeccion): Franja[] {
  const sueltas = vias
    .filter(({ superficie = 'calzada' }) => superficie === 'calzada')
    .flatMap(({ trazado, ancho, pavimento, gasto, transito }): Linea[] => {
      const puntos = trazado
        .map(proyeccion.aMetros)
        .filter((punto, i, todos) => i === 0 || metrosEntre(punto, todos[i - 1] ?? punto) > 0.01);
      if (puntos.length < 2) return [];
      const lado = { ancho, concreto: pavimento === 'concreto', gasto: gasto ? GASTOS[gasto] : 0 };
      return [{ puntos, lados: puntos.slice(1).map(() => lado), deCarros: Boolean(transito) }];
    });
  const lineas = encadenar(sueltas);
  const franjas = lineas.flatMap((linea, i) =>
    partirEnCuadras(linea, cortesDe(linea, lineas), i).map((franja) => ({
      ...franja,
      deCarros: linea.deCarros,
    })),
  );
  // En el cruce manda la primera: el asfalto pasa derecho sobre el concreto, y la más ancha sobre la otra.
  return franjas.sort(
    (a, b) =>
      Number(b.deCarros) - Number(a.deCarros) ||
      Number(a.concreto) - Number(b.concreto) ||
      b.ancho - a.ancho,
  );
}

const puntasDe = ({ puntos }: Linea) => [puntos[0], puntos.at(-1)].filter((p) => p !== undefined);

/** Une las vías que siguen una de la otra, para que el pavimento no vuelva a empezar donde solo cambia el ancho. */
function encadenar(lineas: readonly Linea[]): Linea[] {
  const cajas = lineas.map(({ puntos }) => cajaDe(puntos));
  /** La única otra vía que toca esa punta. Si hay más, es un cruce. */
  const siguienteDe = (i: number, punta: Punto): number | undefined => {
    const { x, z } = punta;
    const alrededor = {
      x0: x - CASI_JUNTOS,
      x1: x + CASI_JUNTOS,
      z0: z - CASI_JUNTOS,
      z1: z + CASI_JUNTOS,
    };
    const tocan = lineas.flatMap((otra, j) => {
      const caja = cajas[j];
      if (j === i || !otra.deCarros || !caja || !seTocan(caja, alrededor)) return [];
      return acercar(otra.puntos, punta).lejos < CASI_JUNTOS ? [j] : [];
    });
    const [unica] = tocan;
    const vecina = lineas[unica ?? -1];
    if (tocan.length !== 1 || !vecina) return undefined;
    return puntasDe(vecina).some((otra) => metrosEntre(otra, punta) < CASI_JUNTOS)
      ? unica
      : undefined;
  };
  const puestas = new Set<number>();
  /** Le agrega por el final las que siguen. */
  const alargar = (empieza: Linea, i: number): Linea => {
    let [linea, actual] = [empieza, i];
    for (;;) {
      const fin = linea.puntos.at(-1);
      const j = fin && siguienteDe(actual, fin);
      const otra = lineas[j ?? -1];
      if (!fin || j === undefined || !otra || puestas.has(j)) return linea;
      // Tiene que ser de los dos lados: si no, la otra llega a un cruce.
      const [ini, ultima] = puntasDe(otra);
      if (!ini || !ultima) return linea;
      const alReves = metrosEntre(ultima, fin) < metrosEntre(ini, fin);
      if (siguienteDe(j, alReves ? ultima : ini) !== actual) return linea;
      puestas.add(j);
      const derecha = alReves ? voltear(otra) : otra;
      const pegadas = metrosEntre(derecha.puntos[0] ?? fin, fin) < 0.05;
      const empalme = derecha.lados[0];
      linea = {
        ...linea,
        puntos: [...linea.puntos, ...derecha.puntos.slice(pegadas ? 1 : 0)],
        lados: [...linea.lados, ...(pegadas || !empalme ? [] : [empalme]), ...derecha.lados],
      };
      actual = j;
    }
  };
  return lineas.flatMap((linea, i) => {
    if (puestas.has(i)) return [];
    puestas.add(i);
    if (!linea.deCarros) return [linea];
    return [voltear(alargar(voltear(alargar(linea, i)), i))];
  });
}

const voltear = ({ puntos, lados, ...resto }: Linea): Linea => ({
  ...resto,
  puntos: puntos.toReversed(),
  lados: lados.toReversed(),
});

/** El punto de la línea que queda más cerca: a cuántos metros está y a cuántos del comienzo. */
function acercar(puntos: readonly Punto[], { x, z }: Punto) {
  let mejor = { lejos: Number.POSITIVE_INFINITY, avance: 0 };
  let recorrido = 0;
  for (const [i, b] of puntos.entries()) {
    const a = puntos[i - 1];
    if (!a) continue;
    const largo = metrosEntre(a, b);
    const [ux, uz] = [(b.x - a.x) / largo, (b.z - a.z) / largo];
    const t = Math.min(Math.max((x - a.x) * ux + (z - a.z) * uz, 0), largo);
    const lejos = Math.hypot(a.x + ux * t - x, a.z + uz * t - z);
    if (lejos < mejor.lejos) mejor = { lejos, avance: recorrido + t };
    recorrido += largo;
  }
  return mejor;
}

const largoDe = (puntos: readonly Punto[]) =>
  puntos.reduce((suma, b, i) => suma + metrosEntre(puntos[i - 1] ?? b, b), 0);

/** Metros del comienzo a cada cruce, en orden. */
function cortesDe(linea: Linea, todas: readonly Linea[]): number[] {
  const caja = cajaDe(linea.puntos);
  const cerca = {
    x0: caja.x0 - CASI_JUNTOS,
    x1: caja.x1 + CASI_JUNTOS,
    z0: caja.z0 - CASI_JUNTOS,
    z1: caja.z1 + CASI_JUNTOS,
  };
  const largo = largoDe(linea.puntos);
  const cortes = todas.flatMap((otra) => {
    if (otra === linea || !otra.deCarros || !seTocan(cajaDe(otra.puntos), cerca)) return [];
    const llegan = puntasDe(otra).map((punta) => acercar(linea.puntos, punta));
    const salen = puntasDe(linea).flatMap((punta, i) =>
      acercar(otra.puntos, punta).lejos < CASI_JUNTOS ? [i === 0 ? 0 : largo] : [],
    );
    return [
      ...llegan.flatMap(({ lejos, avance }) => (lejos < CASI_JUNTOS ? [avance] : [])),
      ...salen,
      ...dondeSeCruzan(linea.puntos, otra.puntos),
    ];
  });
  return cortes
    .sort((a, b) => a - b)
    .filter((corte, i, orden) => corte - (orden[i - 1] ?? -1) > 0.5);
}

/** El mapa no siempre pone un punto común donde dos calles se cruzan. */
function dondeSeCruzan(una: readonly Punto[], otra: readonly Punto[]): number[] {
  let recorrido = 0;
  return una.flatMap((b, i) => {
    const a = una[i - 1];
    if (!a) return [];
    const antes = recorrido;
    const [rx, rz] = [b.x - a.x, b.z - a.z];
    const largo = Math.hypot(rx, rz);
    recorrido += largo;
    return otra.flatMap((d, j) => {
      const c = otra[j - 1];
      if (!c) return [];
      const [sx, sz] = [d.x - c.x, d.z - c.z];
      const cruz = rx * sz - rz * sx;
      const enUna = ((c.x - a.x) * sz - (c.z - a.z) * sx) / cruz;
      const enOtra = ((c.x - a.x) * rz - (c.z - a.z) * rx) / cruz;
      return enUna >= 0 && enUna <= 1 && enOtra >= 0 && enOtra <= 1 ? [antes + enUna * largo] : [];
    });
  });
}

/** Los pedazos derechos de una línea, cada uno con las medidas de su cuadra. */
function partirEnCuadras({ puntos, lados }: Linea, cortes: readonly number[], cual: number) {
  const largo = largoDe(puntos);
  const rumbos = puntos.slice(1).map((b, i): Punto => {
    const a = puntos[i] ?? b;
    const mide = metrosEntre(a, b);
    return { x: (b.x - a.x) / mide, z: (b.z - a.z) / mide };
  });
  let recorrido = 0;
  return lados.flatMap(({ ancho, concreto, gasto }, i) => {
    const [a, b, hacia] = [puntos[i], puntos[i + 1], rumbos[i]];
    if (!a || !b || !hacia) return [];
    const desde = recorrido;
    const mide = metrosEntre(a, b);
    const hasta = desde + mide;
    recorrido = hasta;
    const medio = ancho / 2 + HASTA_LA_ESQUINA;
    const bordes = [
      { en: desde, hacia: inglete(rumbos[i - 1], hacia) },
      ...cortes
        .filter((corte) => corte > desde + 0.01 && corte < hasta - 0.01)
        .map((en) => ({ en, hacia })),
      { en: hasta, hacia: inglete(rumbos[i + 1], hacia) },
    ];
    /** Un punto de la orilla, a ese lado del eje. */
    const orilla = ({ en, hacia: { x, z } }: (typeof bordes)[number], lado: number): Punto => {
      const sale = (medio * lado) / (x * hacia.x + z * hacia.z);
      const t = en - desde;
      return { x: a.x + hacia.x * t - z * sale, z: a.z + hacia.z * t + x * sale };
    };
    return bordes.slice(1).flatMap((final, k) => {
      const inicio = bordes[k];
      if (!inicio) return [];
      const mitad = (inicio.en + final.en) / 2;
      const antes = cortes.findLast((corte) => corte <= mitad);
      const despues = cortes.find((corte) => corte > mitad);
      const cuadra = cortes.findLastIndex((corte) => corte <= mitad) + 1;
      const cero = antes ?? -SIN_CRUCE;
      const fin = despues ?? largo + SIN_CRUCE;
      const semilla = (cual * 7 + cuadra * 13) % SEMILLAS;
      const seccion =
        (gasto * POR_GASTO + semilla * POR_SEMILLA + Math.min(ancho / 2, POR_SEMILLA - 1)) *
        (concreto ? -1 : 1);
      const contorno = orientar([
        [orilla(inicio, -1), orilla(final, -1), orilla(final, 1), orilla(inicio, 1)],
      ])[0];
      if (!contorno) return [];
      const medir = ({ x, z }: Punto): EnLaVia => {
        const [dx, dz] = [x - a.x, z - a.z];
        const avance = desde + dx * hacia.x + dz * hacia.z;
        return [avance - cero, dz * hacia.x - dx * hacia.z, seccion, fin - avance];
      };
      return [{ contorno, caja: cajaDe(contorno), concreto, ancho, medir }];
    });
  });
}

/** Hacia dónde mira el corte entre dos lados seguidos: por la mitad del ángulo. En una punta, de frente. */
function inglete(vecino: Punto | undefined, hacia: Punto): Punto {
  if (!vecino) return hacia;
  const suma = { x: hacia.x + vecino.x, z: hacia.z + vecino.z };
  const mide = Math.hypot(suma.x, suma.z);
  const corte = { x: suma.x / mide, z: suma.z / mide };
  // Al revés da NaN, y también va de frente.
  return corte.x * hacia.x + corte.z * hacia.z >= INGLETE_MAXIMO ? corte : hacia;
}

/**
 * Reparte una zona de calzada entre las franjas que la tocan, sin que dos tomen el mismo pedazo. Lo que ninguna
 * toma, como el rincón de una esquina, sale sin franja.
 */
export function repartirEnFranjas(
  zona: readonly Anillo[],
  franjas: readonly Franja[],
): { readonly anillos: readonly Anillo[]; readonly franja?: Franja }[] {
  const caja = cajaDe(zona.flat());
  const pedazos: { readonly anillos: readonly Anillo[]; readonly franja?: Franja }[] = [];
  let falta = zona;
  for (const franja of franjas) {
    if (falta.length === 0) return pedazos;
    if (!seTocan(franja.caja, caja)) continue;
    // Casi todos los pedazos caen enteros en una franja o por fuera: mirarlo es mucho más rápido que recortar.
    const cae = dondeCae(falta, franja.contorno);
    if (cae === 'afuera') continue;
    if (cae === 'adentro') return [...pedazos, { anillos: falta, franja }];
    const anillos = cruzar(falta, [franja.contorno]);
    if (anillos.length === 0) continue;
    pedazos.push({ anillos, franja });
    falta = restar(falta, [franja.contorno]);
  }
  return falta.length > 0 ? [...pedazos, { anillos: falta }] : pedazos;
}

/** Dónde queda una zona frente a un contorno convexo. Entre dos aguas dice que lo cruza. */
function dondeCae(zona: readonly Anillo[], contorno: Anillo): 'adentro' | 'afuera' | 'cruza' {
  let adentro = true;
  for (const [i, b] of contorno.entries()) {
    const a = contorno.at(i - 1) ?? b;
    const [dx, dz] = [b.x - a.x, b.z - a.z];
    let [algunaAdentro, algunaAfuera] = [false, false];
    for (const anillo of zona) {
      for (const { x, z } of anillo) {
        if (dx * (z - a.z) - dz * (x - a.x) > 0) algunaAdentro = true;
        else algunaAfuera = true;
      }
    }
    if (!algunaAdentro) return 'afuera';
    if (algunaAfuera) adentro = false;
  }
  return adentro ? 'adentro' : 'cruza';
}
