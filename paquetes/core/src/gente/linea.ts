import { cajaDe } from '../malla/cajas.ts';
import { metrosEntre } from '../mapa/medir.ts';
import type { Punto } from '../mapa/proyeccion.ts';
import type { Margen, Ruta } from './rutas.ts';

/** Una línea por la que se camina, con un punto cada tanto: así ubicar a alguien no cuesta más si es larga. */
export interface Linea {
  readonly puntos: readonly Punto[];
  /** Si da la vuelta completa, a una manzana o a un jardín: por ella nadie se devuelve. */
  readonly cerrada: boolean;
  /** Metros libres a cada lado, en cada punto. */
  readonly margenes: readonly Margen[];
}

/** Metros entre un punto y el siguiente, más o menos. */
export const PASO = 0.5;
/** Metros entre dos personas que van por líneas distintas. */
export const SEPARACION = 0.8;
/** Hasta dónde se busca piso desde la orilla, y cada cuánto. */
export const ANDEN = 3;
const AL_LADO = 0.2;
/** Lo que se usa del andén: quien va por la mitad de esto no roza el muro ni el bordillo. */
const CAMINO = 1.1;
/** Metros sin piso que se pasan sin cortar la línea: en una esquina angosta, el ancho no alcanza por un paso. */
const HUECO = 3;
/** Metros. Por un pedazo más corto habría que devolverse a cada rato. */
export const LARGO_MINIMO = { abierta: 60, cerrada: 40 };
/** Veces que se suaviza. */
const AL_CENTRO = 30;
const DERECHO = 0.002;
const EN_LAS_ESQUINAS = 24;
/** El borde de un piso ya viene con las esquinas redondas. */
const YA_REDONDAS = 10;
/** Con este margen ya se puede esquivar a cualquiera. */
export const CAMPO = 1;
/** Metros antes y después que también deben tener ese margen. */
const DE_UN_TIRON = 3;
/** Metros de línea entre dos puntos para que puedan quedar uno al lado del otro. */
const LA_MISMA_CURVA = 6;

/** Puntos que se miran de una sola vez. */
const TANDA = 60;

/** Algo demorado que se puede ir haciendo por partes, una en cada cuadro. */
export type PorPartes<T> = Generator<undefined, T, undefined>;

/** Lo termina de una sola vez. */
export function terminar<T>(partes: PorPartes<T>): T {
  for (;;) {
    const { done, value } = partes.next();
    if (done) return value;
  }
}

type NivelEn = (punto: Punto) => number | undefined;

/** La misma línea con los puntos a la misma distancia. */
export function repartirPuntos(linea: readonly Punto[], cerrada: boolean, cada = PASO): Punto[] {
  const puntas = cerrada ? [...linea, ...linea.slice(0, 1)] : linea;
  let largo = 0;
  const metros = puntas.map((punto, i) => {
    largo += metrosEntre(puntas[i - 1] ?? punto, punto);
    return largo;
  });
  const partes = Math.max(Math.round(largo / cada), 2);
  let i = 1;
  return Array.from({ length: cerrada ? partes : partes + 1 }, (_, k): Punto => {
    const s = (k * largo) / partes;
    while (i < puntas.length - 1 && (metros[i] ?? 0) < s) i++;
    const [a, b] = [puntas[i - 1], puntas[i]];
    if (!a || !b) return { x: 0, z: 0 };
    const [desde = 0, hasta = 0] = [metros[i - 1], metros[i]];
    const t = hasta > desde ? Math.min((s - desde) / (hasta - desde), 1) : 0;
    return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t };
  });
}

/** Si no hay nada entre los dos. Se mira más seguido que cada paso: la esquina de un muro cabe entre dos puntos. */
const seVaDerecho = (a: Punto, b: Punto, cabe: (punto: Punto) => boolean) =>
  repartirPuntos([a, b], false, 0.1).every(cabe);

/** Hacia adentro de la orilla, que siempre queda al mismo lado. */
function haciaAdentro(puntos: readonly Punto[], i: number, cerrada: boolean): Punto {
  const n = puntos.length;
  const en = (j: number) => puntos[cerrada ? (j + n) % n : Math.min(Math.max(j, 0), n - 1)];
  const [a, b] = [en(i - 1), en(i + 1)];
  if (!a || !b) return { x: 0, z: 0 };
  const largo = metrosEntre(a, b) || 1;
  return { x: (a.z - b.z) / largo, z: (b.x - a.x) / largo };
}

const correrse = ({ x, z }: Punto, hacia: Punto, metros: number): Punto => ({
  x: x + hacia.x * metros,
  z: z + hacia.z * metros,
});

/** El pedazo libre de piso parejo más ancho, medido desde la orilla. Si puede, el que sigue al de antes. */
function buscarPaso(
  punto: Punto,
  hacia: Punto,
  nivelEn: NivelEn,
  antes: { readonly nivel: number; readonly lo: number; readonly tope: number } | undefined,
) {
  let mejor: { nivel: number; lo: number; hi: number } | undefined;
  let actual: typeof mejor;
  const sigue = (uno: NonNullable<typeof mejor>) =>
    !antes || (uno.nivel === antes.nivel && uno.lo <= antes.tope && uno.hi >= antes.lo);
  for (let metros = 0; metros <= ANDEN; metros += AL_LADO) {
    const nivel = nivelEn(correrse(punto, hacia, metros));
    if (nivel === undefined) {
      actual = undefined;
      continue;
    }
    if (actual?.nivel === nivel) actual.hi = metros;
    else actual = { nivel, lo: metros, hi: metros };
    if (!mejor || (sigue(actual) && !sigue(mejor))) mejor = actual;
    else if (sigue(actual) === sigue(mejor) && actual.hi - actual.lo > mejor.hi - mejor.lo)
      mejor = actual;
  }
  return (
    mejor && {
      ...mejor,
      /** Hasta dónde hay piso, aunque no se use todo. */
      tope: mejor.hi,
      hi: Math.min(mejor.hi, mejor.lo + CAMINO),
      sigue: sigue(mejor),
    }
  );
}

/**
 * Por dónde se camina junto a una orilla: por la mitad del andén, rodeando lo que estorba y con las esquinas redondas. Si
 * algo cierra el paso salen varios pedazos abiertos, y ninguno queda pegado a otro ni a las rutas de los `otros`.
 */
export function* trazarLineas(
  borde: readonly Punto[],
  daLaVuelta: boolean,
  nivelEn: NivelEn,
  otros: readonly Ruta[] = [],
): PorPartes<Ruta[]> {
  const ocupado = crearOcupado(otros, borde);
  const libreEn: NivelEn = (punto) => (ocupado(punto) ? undefined : nivelEn(punto));
  type Paso = NonNullable<ReturnType<typeof buscarPaso>>;
  const orilla: Punto[] = [];
  const normales: Punto[] = [];
  const pasos: (Paso | undefined)[] = [];
  let huecos = 0;
  /** Un hueco corto se pasa derecho, de un lado al otro. Los dos lados quedan fijos: más acá o más allá hay un muro. */
  const pasarHueco = (punto: Punto, hacia: Punto, paso: Paso): [Paso, Paso] | undefined => {
    const i = orilla.length - 1 - huecos;
    const [a, suNormal, suyo] = [orilla[i], normales[i], pasos[i]];
    if (!a || !suNormal || suyo?.nivel !== paso.nivel) return undefined;
    const [desde, hasta] = [(suyo.lo + suyo.hi) / 2, (paso.lo + paso.hi) / 2];
    return seVaDerecho(
      correrse(a, suNormal, desde),
      correrse(punto, hacia, hasta),
      (uno) => libreEn(uno) === paso.nivel,
    )
      ? [
          { ...suyo, lo: desde, hi: desde },
          { ...paso, lo: hasta, hi: hasta },
        ]
      : undefined;
  };
  for (const [i, punto] of borde.entries()) {
    const hacia = haciaAdentro(borde, i, daLaVuelta);
    const paso = buscarPaso(punto, hacia, libreEn, pasos.at(-1 - huecos));
    const fijos = huecos > 0 && huecos <= HUECO / PASO && paso && pasarHueco(punto, hacia, paso);
    if (fijos) for (const uno of [orilla, normales, pasos]) uno.splice(-huecos);
    if (fijos) pasos[pasos.length - 1] = fijos[0];
    huecos = paso ? 0 : huecos + 1;
    orilla.push(punto);
    normales.push(hacia);
    pasos.push(fijos ? fijos[1] : paso);
    if (i % TANDA === TANDA - 1) yield;
  }
  const corta = (i: number) => !pasos[i] || (i > 0 && !pasos[i]?.sigue);
  const primero = orilla.findIndex((_, i) => corta(i));
  const seJunta = daLaVuelta && !seSueltan(pasos.at(-1), pasos[0]);
  const entera = primero < 0 && seJunta;
  const desde = entera || !daLaVuelta ? 0 : Math.max(primero, 0);
  const pedazos: number[][] = [[]];
  for (let k = 0; k < orilla.length; k++) {
    const i = (desde + k) % orilla.length;
    if (corta(i) || (i === 0 && !seJunta)) pedazos.push([]);
    if (pasos[i]) pedazos.at(-1)?.push(i);
  }
  /** Por donde ya quedó una línea de esta orilla. */
  const junta = crearJunta(SEPARACION + EN_DIAGONAL.lado * 2);
  const trazadas: Trazo[] = [];
  for (const indices of pedazos) {
    if (indices.length * PASO < LARGO_MINIMO.abierta) continue;
    const suyos = indices.flatMap((i) => pasos[i] ?? []);
    const nivel = suyos[0]?.nivel ?? 0;
    const metros = centrar(suyos, entera);
    const cabe = (punto: Punto) => libreEn(punto) === nivel;
    const gruesa = indices.map((i, k) =>
      correrse(orilla[i] ?? ORIGEN, normales[i] ?? ORIGEN, metros[k] ?? 0),
    );
    const redonda = yield* redondearEsquinas(gruesa, entera, cabe);
    for (const { puntos, cerrada } of separar(redonda, entera, junta, cabe)) {
      if (puntos.length * PASO >= LARGO_MINIMO[cerrada ? 'cerrada' : 'abierta'])
        trazadas.push({ puntos, cerrada, nivel, cabe });
    }
    yield;
  }
  return yield* armarRutas(trazadas);
}

/** Una boca más angosta que esto lleva a un pedazo de donde hay que devolverse, si adentro hay menos de esto. */
const BOCA = 3;
const CALLEJON = { desde: 5, hasta: 80, parte: 0.35, queda: 0.6 };

interface Trazo {
  readonly puntos: readonly Punto[];
  readonly cerrada: boolean;
  readonly nivel: number;
  /** Si ahí hay piso libre. */
  readonly cabe: (punto: Punto) => boolean;
}

/** Las vueltas completas que se pueden dar por el borde de un piso. Si dos quedan muy juntas, se va la más corta. */
export function* trazarVueltas(anillos: readonly Omit<Trazo, 'cerrada'>[]): PorPartes<Ruta[]> {
  const junta = crearJunta(SEPARACION);
  const trazadas: Trazo[] = [];
  for (const { puntos, nivel, cabe } of anillos.toSorted(
    (a, b) => b.puntos.length - a.puntos.length,
  )) {
    const derecha = saltarCallejones(puntos, cabe);
    if (derecha.length * PASO < LARGO_MINIMO.cerrada) continue;
    const redonda = yield* redondearEsquinas(derecha, true, cabe, YA_REDONDAS);
    yield;
    if (redonda.some((punto) => junta.cerca(punto))) continue;
    for (const punto of redonda) junta.agregar(punto);
    trazadas.push({ puntos: redonda, cerrada: true, nivel, cabe });
  }
  return yield* armarRutas(trazadas);
}

/** Pasa derecho frente a los callejones sin salida. */
function saltarCallejones(puntos: readonly Punto[], cabe: (punto: Punto) => boolean): Punto[] {
  let quedan = [...puntos];
  // La segunda vez arranca por la mitad: así también ve el que estaba en la punta.
  for (let vez = 0; vez < 2; vez++) {
    const mitad = quedan.length >> 1;
    const vuelta = [...quedan.slice(mitad), ...quedan.slice(0, mitad)];
    quedan = [];
    for (let i = 0; i < vuelta.length; i++) {
      const punto = vuelta[i] ?? ORIGEN;
      quedan.push(punto);
      // Más de una parte de la vuelta ya no es un callejón: es la vuelta misma.
      const hondo = Math.min(CALLEJON.hasta / PASO, puntos.length * CALLEJON.parte);
      const ultimo = Math.min(i + Math.floor(hondo), vuelta.length - 1);
      for (let j = ultimo; j >= i + CALLEJON.desde / PASO; j--) {
        const otro = vuelta[j];
        if (!otro || metrosEntre(punto, otro) > BOCA) continue;
        if (!seVaDerecho(punto, otro, cabe)) continue;
        i = j - 1;
        break;
      }
    }
  }
  // Si se fue casi todo, no eran callejones: es un sendero angosto, y la vuelta se da en las puntas.
  return quedan.length < puntos.length * CALLEJON.queda ? [...puntos] : quedan;
}

function* armarRutas(trazadas: readonly Trazo[]): PorPartes<Ruta[]> {
  const campoEn = repartirCampo(trazadas);
  const rutas: Ruta[] = [];
  for (const una of trazadas) rutas.push(yield* armarRuta(una, campoEn));
  return rutas;
}

/** Cuánto le toca a cada punto hasta la línea de al lado: la mitad de lo que sobra, para que nunca se toquen. */
function repartirCampo(lineas: readonly { readonly puntos: readonly Punto[] }[]) {
  const junta = crearJunta(SEPARACION + CAMPO * 2);
  const cuales = new Map<Punto, readonly [linea: number, i: number]>();
  for (const [linea, { puntos }] of lineas.entries()) {
    for (const [i, punto] of puntos.entries()) {
      junta.agregar(punto);
      cuales.set(punto, [linea, i]);
    }
  }
  const curva = LA_MISMA_CURVA / PASO;
  return (punto: Punto): number => {
    const [linea = 0, i = 0] = cuales.get(punto) ?? [];
    const largo = lineas[linea]?.puntos.length ?? 0;
    const cerca = junta.masCerca(punto, (otro) => {
      const [suya, j = 0] = cuales.get(otro) ?? [];
      const lejos = Math.abs(i - j);
      return suya !== linea || Math.min(lejos, largo - lejos) > curva;
    });
    return Math.max((cerca - SEPARACION) / 2, 0);
  };
}

const ORIGEN: Punto = { x: 0, z: 0 };

const seSueltan = (
  a: { readonly nivel: number; readonly lo: number; readonly hi: number } | undefined,
  b: typeof a,
) => !a || !b || a.nivel !== b.nivel || a.hi < b.lo || b.hi < a.lo;

/** Cuánto se aparta de la orilla en cada punto: parejo, y sin salirse de lo que está libre. */
function centrar(
  pasos: readonly { readonly lo: number; readonly hi: number }[],
  cerrada: boolean,
): number[] {
  let metros = pasos.map(({ lo, hi }) => (lo + hi) / 2);
  const n = pasos.length;
  for (let vez = 0; vez < AL_CENTRO; vez++) {
    metros = pasos.map(({ lo, hi }, i) => {
      const [a, b] = cerrada
        ? [metros[(i + n - 1) % n], metros[(i + 1) % n]]
        : [metros[Math.max(i - 1, 0)], metros[Math.min(i + 1, n - 1)]];
      const quiere = ((a ?? lo) + (b ?? lo)) * 0.45 + (lo + hi) * 0.05;
      return Math.min(Math.max(quiere, lo), hi);
    });
  }
  return metros;
}

function* redondearEsquinas(
  puntos: readonly Punto[],
  cerrada: boolean,
  cabe: (punto: Punto) => boolean,
  veces = EN_LAS_ESQUINAS,
): PorPartes<Punto[]> {
  let suaves = repartirPuntos(puntos, cerrada);
  const n = suaves.length;
  for (let vez = 0; vez < veces; vez++) {
    suaves = suaves.map((punto, i) => {
      const [a, b] = [
        suaves[cerrada ? (i + n - 1) % n : i - 1],
        suaves[cerrada ? (i + 1) % n : i + 1],
      ];
      if (!a || !b) return punto;
      const medio = { x: (a.x + b.x + punto.x * 2) / 4, z: (a.z + b.z + punto.z * 2) / 4 };
      // En lo recto no hay nada que redondear.
      return metrosEntre(medio, punto) > DERECHO && cabe(medio) ? medio : punto;
    });
    if (vez % 4 === 3) yield;
  }
  return repartirPuntos(suaves, cerrada).map((punto) => volverAlPiso(punto, cabe));
}

/** Al repartir los puntos, alguno corta la esquina de un muro: se corre lo justo. */
function volverAlPiso(punto: Punto, cabe: (punto: Punto) => boolean): Punto {
  if (cabe(punto)) return punto;
  for (const metros of [0.05, 0.1, 0.15]) {
    for (const hacia of OCHO_LADOS) {
      const otro = correrse(punto, hacia, metros);
      if (cabe(otro)) return otro;
    }
  }
  return punto;
}
const OCHO_LADOS = Array.from({ length: 8 }, (_, i): Punto => {
  const angulo = (i / 8) * Math.PI * 2;
  return { x: Math.cos(angulo), z: Math.sin(angulo) };
});

/** Si dobla más que una esquina en menos de dos metros: por ahí habría que voltear sobre los talones. */
function deGolpe(puntos: readonly Punto[], i: number, cerrada: boolean): boolean {
  const n = puntos.length;
  const [a, b, c] = [-2, 0, 2].map((j) => puntos[cerrada ? (i + j + n) % n : i + j]);
  if (!a || !b || !c) return false;
  const coseno = (b.x - a.x) * (c.x - b.x) + (b.z - a.z) * (c.z - b.z);
  return coseno < DE_GOLPE * metrosEntre(a, b) * metrosEntre(b, c);
}
/** Coseno de unos 120 grados: más cerrado que una media vuelta caminando. */
const DE_GOLPE = -0.5;
/** Lo menos que quedan, en línea recta, una fila y la de atrás: en una curva más cerrada se tocarían. */
const ENTRE_FILAS = 1.25;

/** Si en toda la línea caben dos que van juntos. */
export function cabenDos({ puntos, cerrada }: Linea): boolean {
  const pasos = EN_DIAGONAL.atras / PASO;
  const [salto, parte] = [Math.floor(pasos), pasos % 1];
  const n = puntos.length;
  return puntos.every((punto, i) => {
    const [a, b] = [salto, salto + 1].map((k) => puntos[cerrada ? (i + k) % n : i + k]);
    if (!a || !b) return true;
    const atras = { x: a.x + (b.x - a.x) * parte, z: a.z + (b.z - a.z) * parte };
    return metrosEntre(punto, atras) > ENTRE_FILAS;
  });
}

/** Corta donde se mete a un muro, donde dobla de golpe y donde vuelve a pasar junto a sí misma. */
function separar(
  puntos: readonly Punto[],
  cerrada: boolean,
  junta: ReturnType<typeof crearJunta>,
  cabe: (punto: Punto) => boolean,
): { readonly puntos: readonly Punto[]; readonly cerrada: boolean }[] {
  const pedazos: Punto[][] = [[]];
  const curva = LA_MISMA_CURVA / PASO;
  const recientes: Punto[] = [];
  for (const [i, punto] of puntos.entries()) {
    // Las puntas de una vuelta sí se juntan.
    const alCerrar = cerrada && i >= puntos.length - curva;
    if ((!alCerrar && junta.cerca(punto)) || deGolpe(puntos, i, cerrada) || !cabe(punto)) {
      pedazos.push([]);
      for (const pasado of recientes.splice(0)) junta.agregar(pasado);
      continue;
    }
    pedazos.at(-1)?.push(punto);
    recientes.push(punto);
    const pasado = recientes.length > curva && recientes.shift();
    if (pasado) junta.agregar(pasado);
  }
  for (const punto of recientes) junta.agregar(punto);
  if (pedazos.length === 1 && cerrada) return [{ puntos, cerrada }];
  // La media vuelta se da un poco más allá de la punta: ahí también tiene que haber piso.
  return pedazos.map((suyos) => ({ puntos: suyos.slice(1, -1), cerrada: false }));
}

/** Si un punto queda demasiado cerca de alguna de esas rutas, contando a quienes van al lado. */
function crearOcupado(rutas: readonly Ruta[], orilla: readonly Punto[]): (punto: Punto) => boolean {
  const { x0, x1, z0, z1 } = cajaDe(orilla);
  const lejos = ANDEN + SEPARACION + HOMBRO_A_HOMBRO;
  const junta = crearJunta(SEPARACION + EN_DIAGONAL.lado * 2);
  let hay = false;
  for (const { linea, desde, hasta } of rutas) {
    const puntos = linea ? linea.puntos : repartirPuntos([desde, hasta], false);
    const lado = linea ? ladoDe(linea) || EN_DIAGONAL.lado : 0;
    for (const [i, punto] of puntos.entries()) {
      if (punto.x < x0 - lejos || punto.x > x1 + lejos) continue;
      if (punto.z < z0 - lejos || punto.z > z1 + lejos) continue;
      const hacia = haciaAdentro(puntos, i, linea?.cerrada ?? false);
      for (const metros of lado > 0 ? [-lado, lado] : [0]) {
        junta.agregar(correrse(punto, hacia, metros));
        hay = true;
      }
    }
  }
  return hay ? junta.cerca : () => false;
}

/** Puntos por cuadros, para saber rápido si alguno queda a menos de esos metros. */
export function crearJunta(metros: number) {
  const cuadros = new Map<number, Punto[]>();
  const cuadroDe = ({ x, z }: Punto) => Math.floor(x / metros) * FILA + Math.floor(z / metros);
  return {
    agregar(punto: Punto) {
      const suyos = cuadros.get(cuadroDe(punto));
      if (suyos) suyos.push(punto);
      else cuadros.set(cuadroDe(punto), [punto]);
    },
    cerca: ({ x, z }: Punto) => {
      const suyo = cuadroDe({ x, z });
      for (const otro of VECINOS) {
        for (const uno of cuadros.get(suyo + otro) ?? NADIE) {
          const [dx, dz] = [uno.x - x, uno.z - z];
          if (dx * dx + dz * dz < metros * metros) return true;
        }
      }
      return false;
    },
    /** Metros al más cercano de los que cuentan. No busca más allá de un cuadro. */
    masCerca(punto: Punto, cuenta: (otro: Punto) => boolean): number {
      const suyo = cuadroDe(punto);
      let menor = Number.POSITIVE_INFINITY;
      for (const otro of VECINOS) {
        for (const uno of cuadros.get(suyo + otro) ?? NADIE) {
          if (cuenta(uno)) menor = Math.min(menor, metrosEntre(uno, punto));
        }
      }
      return menor;
    },
  };
}
const NADIE: readonly Punto[] = [];
const FILA = 65_536;
const VECINOS = [-1, 0, 1].flatMap((a) => [-1, 0, 1].map((b) => a * FILA + b));

/** Quien no cabe al lado va un poco atrás y hacia el otro costado. */
export const EN_DIAGONAL = { atras: 1.35, lado: 0.15 };
/** Metros del centro a cada uno de dos que van hombro a hombro. Es cero si en alguna parte no caben. */
export const HOMBRO_A_HOMBRO = 0.42;
export const ladoDe = ({ margenes }: Linea): number =>
  margenes.every(({ izquierda, derecha }) => Math.min(izquierda, derecha) >= HOMBRO_A_HOMBRO)
    ? HOMBRO_A_HOMBRO
    : 0;

function* armarRuta(
  { puntos, cerrada, nivel, cabe }: Trazo,
  campoEn: (punto: Punto) => number,
): PorPartes<Ruta> {
  const medir = (i: number, lado: number) => {
    const [punto, hacia] = [puntos[i] ?? ORIGEN, haciaAdentro(puntos, i, cerrada)];
    let metros = 0;
    while (metros < CAMPO && cabe(correrse(punto, hacia, (metros + AL_LADO) * lado)))
      metros += AL_LADO;
    return Math.min(metros, campoEn(punto));
  };
  // Adentro queda a la derecha de quien sigue los puntos en orden.
  const solos: Margen[] = [];
  for (const i of puntos.keys()) {
    solos.push({ izquierda: medir(i, -1), derecha: medir(i, 1) });
    if (i % TANDA === TANDA - 1) yield;
  }
  const n = puntos.length;
  const alcanza = Math.round(DE_UN_TIRON / PASO);
  const margenes = solos.map((_, i) => {
    let [izquierda, derecha] = [9, 9];
    for (let j = i - alcanza; j <= i + alcanza; j++) {
      const suyo = solos[cerrada ? (j + n) % n : Math.min(Math.max(j, 0), n - 1)];
      izquierda = Math.min(izquierda, suyo?.izquierda ?? 0);
      derecha = Math.min(derecha, suyo?.derecha ?? 0);
    }
    return { izquierda, derecha };
  });
  return rutaDe({ puntos, cerrada, margenes }, nivel);
}

export function rutaDe(linea: Linea, nivel: number): Ruta {
  const { puntos, cerrada } = linea;
  const [desde = ORIGEN, hasta = ORIGEN] = [
    puntos[0],
    cerrada ? puntos[puntos.length >> 1] : puntos.at(-1),
  ];
  let largo = cerrada ? metrosEntre(puntos.at(-1) ?? desde, desde) : 0;
  for (let i = 1; i < puntos.length; i++)
    largo += metrosEntre(puntos[i - 1] ?? desde, puntos[i] ?? desde);
  return { tipo: 'ruta', desde, hasta, largo, nivel, linea };
}

/** La misma línea en el otro sentido. */
export const alReves = ({ linea, ...ruta }: Ruta): Ruta =>
  linea
    ? {
        ...ruta,
        desde: linea.cerrada ? ruta.desde : ruta.hasta,
        hasta: linea.cerrada ? ruta.hasta : ruta.desde,
        linea: {
          cerrada: linea.cerrada,
          puntos: linea.puntos.toReversed(),
          margenes: linea.margenes
            .toReversed()
            .map(({ izquierda, derecha }) => ({ izquierda: derecha, derecha: izquierda })),
        },
      }
    : ruta;

/** El pedazo entre esos metros. Una ruta cerrada no se recorta. */
export function recortar(ruta: Ruta, desde: number, hasta: number): Ruta {
  const { linea, largo, nivel } = ruta;
  if (!linea) return ruta;
  const { puntos, margenes } = linea;
  const cada = largo / (puntos.length - 1);
  // Todos los de una ruta caminan lo mismo, al punto: si no, al rato se alcanzarían.
  const pasos = Math.floor((hasta - desde) / cada);
  const a = Math.min(Math.floor(desde / cada), puntos.length - 1 - pasos);
  const b = a + pasos + 1;
  const suya = {
    ...rutaDe(
      { cerrada: false, puntos: puntos.slice(a, b), margenes: margenes.slice(a, b) },
      nivel,
    ),
    largo: pasos * cada,
  };
  return ruta.enPuente ? { ...suya, enPuente: true } : suya;
}
