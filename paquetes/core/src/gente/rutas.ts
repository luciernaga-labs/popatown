// Adaptado de Bogotown (dist/vida.js y dist/carriles.js), © 2026 Julián Núñez y colaboradores. MIT: apps/juego/public/licencias/bogotown.txt
import type { Ciudad, Via } from '../ciudad/contrato.ts';
import { type Anillo, desplazar, engrosar, orientar, restar, unir } from '../malla/poligonos.ts';
import type { Proyeccion, Punto } from '../mapa/proyeccion.ts';
import { ponerEn, solidosDe } from '../objetos/solidos.ts';
import type { ParteDeSuelo } from '../suelo/repartir.ts';
import { ANCHO_DE_CARRITO, GIRO_DE_CARRITO } from './ambulantes.ts';

/** Un pedazo recto por donde alguien va y vuelve. */
export interface Ruta {
  readonly tipo: 'ruta';
  readonly desde: Punto;
  readonly hasta: Punto;
  readonly largo: number;
  /** Altura del piso, en metros. */
  readonly nivel: number;
  /** Metros que alguien puede correrse a cada lado de la ida sin salirse del andén. Si falta, hay campo. */
  readonly margen?: { readonly izquierda: number; readonly derecha: number };
  /** Cuántos carriles se reparten la gente de su tramo. Si falta, va solo. */
  readonly carriles?: number;
}

/** Medidas en metros. */
const LARGO_DE_TRAMO = 31;
/** En un andén va un solo grupo por tramo: más largo, para que no se devuelva a cada rato. */
const LARGO_EN_ANDEN = 40;
/** Hasta dónde se busca el andén desde el borde de la calzada, y cada cuánto. */
const ANDEN = 2.4;
const PASO_EN_ANDEN = 0.1;
/** Por esquivar, los hombros pueden acercarse al muro más que al caminar. */
const APRETARSE = 0.15;
export const LARGO_MINIMO = 5.5;
/** Lo que se deja libre en cada punta, para que dos rutas seguidas no se encuentren. */
const PUNTA = 1.64;
/** Entre una muestra y otra. La mitad debe ser menor que `CUERPO`, o una esquina pasaría sin verse. */
const PASO = 0.5;
/** Lo que ocupa alguien hacia los lados: muros, bordillos y desniveles quedan al menos a esa distancia. */
const CUERPO = 0.4;
/** De la cadera a las rodillas de alguien sentado. */
const RODILLAS = 0.4;
/** Medio carro y un poco de aire, a cada lado del eje de la calle. */
const PASO_DE_CARRO = 1.6;
/** Entre una ruta y la de al lado: caben dos personas hombro a hombro. */
const CARRIL = 0.8;
/** Tapa las rendijas de milímetros que quedan entre dos partes del suelo. */
const RENDIJA = 0.02;

/**
 * Una zona del mismo nivel por donde se puede caminar. Sus bordes van repartidos en franjas de un metro
 * de norte a sur: se pregunta por miles de puntos, y así cada uno solo mira los de su franja.
 */
interface Zona {
  readonly nivel: number;
  readonly franjas: ReadonlyMap<number, readonly Borde[]>;
}

type Borde = readonly [a: Punto, b: Punto];

/** Corta las calles peatonales y los senderos en tramos rectos, y se queda con la parte libre de cada carril. */
export function trazarRutas(
  ciudad: Ciudad,
  suelo: readonly ParteDeSuelo[],
  proyeccion: Proyeccion,
): Ruta[] {
  if (!ciudad.gente) return [];
  const { alcance } = ciudad.gente;
  const zonas = buscarZonas(ciudad, suelo, proyeccion, {
    x0: -alcance,
    x1: alcance,
    z0: -alcance,
    z1: alcance,
  });
  const nivelEn = (punto: Punto) =>
    Math.hypot(punto.x, punto.z) <= alcance ? nivelDe(zonas, punto) : undefined;

  return ciudad.vias.filter(esPeatonal).flatMap(({ trazado, ancho }) => {
    const puntos = trazado.map(proyeccion.aMetros);
    const tramos = puntos.slice(1).flatMap((hasta, i) => {
      const desde = puntos[i];
      return desde ? partir(desde, hasta) : [];
    });
    return repartirCarriles(ancho).flatMap((corrimiento) =>
      tramos.flatMap((tramo) => buscarLibre(tramo, corrimiento, nivelEn) ?? []),
    );
  });
}

/** A cuántos metros del eje va cada carril de una calle peatonal. */
function repartirCarriles(ancho: number): number[] {
  const borde = Math.max(ancho / 2 - CUERPO, 0);
  const espacios = Math.floor((borde * 2) / CARRIL);
  return Array.from({ length: espacios + 1 }, (_, i) =>
    espacios === 0 ? 0 : ((i * 2) / espacios - 1) * borde,
  );
}

/**
 * Una ruta por tramo a cada lado de las calles de `Gente.andenes`. Como sale de una sola cuadra y nunca
 * toca la calzada, nadie cruza la calle. Si la calle es peatonal, además hay carriles por todo su ancho.
 */
export function trazarAndenes(
  ciudad: Ciudad,
  suelo: readonly ParteDeSuelo[],
  proyeccion: Proyeccion,
): Ruta[] {
  const { vias: claves = [] } = ciudad.gente?.andenes ?? {};
  const calles = ciudad.vias
    .filter(({ id }) => claves.includes(id))
    .map((via) => ({
      puntos: via.trazado.map(proyeccion.aMetros),
      ancho: via.ancho,
      peatonal: esPeatonal(via),
    }));
  if (calles.length === 0) return [];
  const { x0, x1, z0, z1 } = cajaDe(calles.flatMap(({ puntos }) => puntos));
  const afuera = Math.max(...calles.map(({ ancho }) => ancho)) / 2 + ANDEN;
  const zonas = buscarZonas(ciudad, suelo, proyeccion, {
    x0: x0 - afuera,
    x1: x1 + afuera,
    z0: z0 - afuera,
    z1: z1 + afuera,
  });
  const nivelEn = (punto: Punto) => nivelDe(zonas, punto);
  const cuantos = Math.round((ANDEN - CUERPO) / PASO_EN_ANDEN);
  return calles.flatMap(({ puntos, ancho, peatonal }) =>
    puntos.slice(1).flatMap((hasta, i) => {
      const desde = puntos[i];
      if (!desde) return [];
      return partir(desde, hasta, LARGO_EN_ANDEN).flatMap((tramo) => {
        const lados = [-1, 1].flatMap((lado) => {
          const corrimientos = Array.from(
            { length: cuantos + 1 },
            (_, j) => lado * (ancho / 2 + CUERPO + j * PASO_EN_ANDEN),
          );
          return escogerLinea(tramo, corrimientos, nivelEn) ?? [];
        });
        if (!peatonal) return lados;
        const centro = repartirCarriles(ancho).flatMap(
          (metros) => buscarLibre(tramo, metros, nivelEn) ?? [],
        );
        const carriles = centro.length;
        return [...lados, ...centro.map((ruta) => ({ ...conMargen(ruta, nivelEn), carriles }))];
      });
    }),
  );
}

/** La línea más larga. Entre las que empatan, la del medio, que deja campo a los dos lados. */
function escogerLinea(
  tramo: Tramo,
  corrimientos: readonly number[],
  nivelEn: (punto: Punto) => number | undefined,
): Ruta | undefined {
  const lineas = corrimientos.flatMap((metros) => buscarLibre(tramo, metros, nivelEn) ?? []);
  const mayor = Math.max(...lineas.map(({ largo }) => largo));
  const largas = lineas.filter(({ largo }) => largo > mayor - PASO);
  const ruta = largas[Math.floor((largas.length - 1) / 2)];
  return ruta && conMargen(ruta, nivelEn);
}

const conMargen = (ruta: Ruta, nivelEn: (punto: Punto) => number | undefined): Ruta => ({
  ...ruta,
  margen: {
    izquierda: medirMargen(ruta, -1, nivelEn),
    derecha: medirMargen(ruta, 1, nivelEn),
  },
});

/** Cuánto cabe toda la ruta hacia ese lado: -1 es a la izquierda de la ida y 1 a la derecha. */
function medirMargen(
  { desde, hasta, largo, nivel }: Ruta,
  lado: number,
  nivelEn: (punto: Punto) => number | undefined,
): number {
  const u = { x: (hasta.x - desde.x) / largo, z: (hasta.z - desde.z) / largo };
  const muestras = Math.ceil(largo / PASO);
  const cabe = (metros: number) =>
    Array.from({ length: muestras + 1 }, (_, i) => (i * largo) / muestras).every(
      (t) =>
        nivelEn({
          x: desde.x + u.x * t - u.z * metros * lado,
          z: desde.z + u.z * t + u.x * metros * lado,
        }) === nivel,
    );
  let pasos = 0;
  while (pasos * PASO_EN_ANDEN < ANDEN && cabe((pasos + 1) * PASO_EN_ANDEN)) pasos++;
  return pasos * PASO_EN_ANDEN + APRETARSE;
}

const esPeatonal = ({ superficie = 'calzada' }: Via) => superficie !== 'calzada';

/** De `inicio` a `fin` sobre la recta que sale de `origen` en la dirección `u`. */
interface Tramo {
  readonly origen: Punto;
  readonly u: Punto;
  readonly inicio: number;
  readonly fin: number;
}

function partir(desde: Punto, hasta: Punto, largoDeTramo = LARGO_DE_TRAMO): Tramo[] {
  const largo = Math.hypot(hasta.x - desde.x, hasta.z - desde.z);
  if (largo < LARGO_MINIMO + PUNTA * 2) return [];
  const u = { x: (hasta.x - desde.x) / largo, z: (hasta.z - desde.z) / largo };
  const cantidad = Math.ceil(largo / largoDeTramo);
  return Array.from({ length: cantidad }, (_, i) => ({
    origen: desde,
    u,
    inicio: (i * largo) / cantidad + PUNTA,
    fin: ((i + 1) * largo) / cantidad - PUNTA,
  }));
}

/** El pedazo libre más largo, todo al mismo nivel, si alcanza para caminar. */
function buscarLibre(
  { origen, u, inicio, fin }: Tramo,
  corrimiento: number,
  nivelEn: (punto: Punto) => number | undefined,
): Ruta | undefined {
  const ubicar = (t: number): Punto => ({
    x: origen.x + u.x * t - u.z * corrimiento,
    z: origen.z + u.z * t + u.x * corrimiento,
  });
  let mejor: { a: number; b: number; nivel: number } | undefined;
  let actual: { a: number; nivel: number } | undefined;
  const muestras = Math.ceil((fin - inicio) / PASO);
  for (let i = 0; i <= muestras; i++) {
    const t = inicio + ((fin - inicio) * i) / muestras;
    const nivel = nivelEn(ubicar(t));
    if (nivel === undefined) {
      actual = undefined;
      continue;
    }
    if (actual?.nivel !== nivel) actual = { a: t, nivel };
    if (!mejor || t - actual.a > mejor.b - mejor.a) mejor = { a: actual.a, b: t, nivel };
  }
  if (!mejor || mejor.b - mejor.a < LARGO_MINIMO) return undefined;
  const { a, b, nivel } = mejor;
  return { tipo: 'ruta', desde: ubicar(a), hasta: ubicar(b), largo: b - a, nivel };
}

/** Por nivel, el piso de `area` que no es calzada menos los muros, los objetos, los puestos y el paso de los carros. */
function buscarZonas(
  ciudad: Ciudad,
  suelo: readonly ParteDeSuelo[],
  proyeccion: Proyeccion,
  { x0, x1, z0, z1 }: Caja,
): Zona[] {
  const { edificios, vias } = ciudad;
  const borde = PASO_DE_CARRO + CUERPO;
  const area: Caja = { x0: x0 - borde, x1: x1 + borde, z0: z0 - borde, z1: z1 + borde };
  // Un anillo que no toca el área no la cambia, sea borde o hueco: quitarlo ahorra casi todo el trabajo.
  const cercanos = (anillos: readonly Anillo[]) =>
    anillos.filter((anillo) => seTocan(cajaDe(anillo), area));

  const muros = desplazar(
    cercanos(edificios.flatMap(({ contorno }) => orientar([contorno.map(proyeccion.aMetros)]))),
    CUERPO,
  );
  const carros = engrosar(
    cercanos(
      vias.filter((via) => !esPeatonal(via)).map(({ trazado }) => trazado.map(proyeccion.aMetros)),
    ),
    PASO_DE_CARRO * 2,
  );
  const puestos = (ciudad.gente?.puestos ?? []).flatMap(({ en, giro, asiento }) => {
    const pie = proyeccion.aMetros(en);
    const rodillas = ponerEn(pie, giro, [0, RODILLAS]);
    return [pie, ...(asiento === undefined ? [] : [rodillas])].map((centro) => ({
      centro,
      radio: CUERPO,
    }));
  });
  const objetos = cercanos(
    [...solidosDe(ciudad, proyeccion), ...puestos].map(({ centro, radio }) =>
      circulo(centro, radio + CUERPO),
    ),
  );
  const paseos = (ciudad.gente?.ambulantes ?? []).map((quien) =>
    [quien.desde, quien.hasta].map(proyeccion.aMetros),
  );
  const carritos = [
    ...engrosar(paseos, ANCHO_DE_CARRITO + CUERPO * 2),
    ...paseos.flat().map((punta) => circulo(punta, GIRO_DE_CARRITO + CUERPO)),
  ];
  const estorbos = unir([...muros, ...carros, ...objetos, ...carritos]);

  // Entre las gradas nadie camina: una ruta es toda de la misma altura sobre el terreno.
  const piso = suelo.filter(({ superficie, cota }) => superficie !== 'calzada' && !cota);
  return [...new Set(piso.map(({ nivel }) => nivel))].map((nivel) => {
    const partes = piso.filter((parte) => parte.nivel === nivel);
    const junto = desplazar(cercanos(partes.flatMap(({ anillos }) => anillos)), RENDIJA);
    const libre = restar(desplazar(unir(junto), -RENDIJA - CUERPO), estorbos);
    return { nivel, franjas: enFranjas(libre) };
  });
}

/** Metros de un punto a la ruta. */
export function lejosDe({ desde, hasta, largo }: Ruta, { x, z }: Punto): number {
  const [ux, uz] = [(hasta.x - desde.x) / largo, (hasta.z - desde.z) / largo];
  const avance = (x - desde.x) * ux + (z - desde.z) * uz;
  const t = Math.min(Math.max(avance, 0), largo);
  return Math.hypot(desde.x + ux * t - x, desde.z + uz * t - z);
}

/** Un polígono que contiene el círculo completo. */
function circulo({ x, z }: Punto, radio: number): Anillo {
  const LADOS = 12;
  const esquina = radio / Math.cos(Math.PI / LADOS);
  return Array.from({ length: LADOS }, (_, i) => {
    const angulo = (i / LADOS) * Math.PI * 2;
    return { x: x + Math.cos(angulo) * esquina, z: z + Math.sin(angulo) * esquina };
  });
}

interface Caja {
  readonly x0: number;
  readonly x1: number;
  readonly z0: number;
  readonly z1: number;
}

function cajaDe(anillo: Anillo): Caja {
  const xs = anillo.map(({ x }) => x);
  const zs = anillo.map(({ z }) => z);
  return { x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs) };
}

const seTocan = (a: Caja, b: Caja) => a.x0 <= b.x1 && a.x1 >= b.x0 && a.z0 <= b.z1 && a.z1 >= b.z0;

const nivelDe = (zonas: readonly Zona[], punto: Punto) =>
  zonas.find(({ franjas }) => estaAdentro(punto, franjas))?.nivel;

function enFranjas(anillos: readonly Anillo[]): Zona['franjas'] {
  const franjas = new Map<number, Borde[]>();
  for (const anillo of anillos) {
    let a = anillo.at(-1);
    for (const b of anillo) {
      if (a) {
        const ultima = Math.floor(Math.max(a.z, b.z));
        for (let i = Math.floor(Math.min(a.z, b.z)); i <= ultima; i++) {
          const franja = franjas.get(i);
          if (franja) franja.push([a, b]);
          else franjas.set(i, [[a, b]]);
        }
      }
      a = b;
    }
  }
  return franjas;
}

/** Cada borde que cruza una línea hacia el oriente cambia la respuesta: así los huecos salen solos. */
function estaAdentro({ x, z }: Punto, franjas: Zona['franjas']): boolean {
  let adentro = false;
  for (const [a, b] of franjas.get(Math.floor(z)) ?? []) {
    if (a.z > z !== b.z > z && x < a.x + ((z - a.z) / (b.z - a.z)) * (b.x - a.x)) {
      adentro = !adentro;
    }
  }
  return adentro;
}
