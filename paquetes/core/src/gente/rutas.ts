// Adaptado de Bogotown (dist/vida.js y dist/carriles.js), © 2026 Julián Núñez y colaboradores. MIT: apps/juego/public/licencias/bogotown.txt
import type { Ciudad, Via } from '../ciudad/contrato.ts';
import { type Caja, cajaDe, seTocan } from '../malla/cajas.ts';
import {
  type Anillo,
  desplazar,
  engrosar,
  orientar,
  recortarACaja,
  restarCercanos,
  unir,
} from '../malla/poligonos.ts';
import type { Proyeccion, Punto } from '../mapa/proyeccion.ts';
import { ponerEn, solidosDe } from '../objetos/solidos.ts';
import { ponerPuentes } from '../suelo/puentes.ts';
import type { ParteDeSuelo } from '../suelo/repartir.ts';
import { ANCHO_DE_CARRITO, GIRO_DE_CARRITO } from './ambulantes.ts';
import { AL_BAILAR, formar } from './formacion.ts';
import { vueltaDe } from './vuelta.ts';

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
  /** Va por encima de un puente: `nivel` cuenta desde su piso y no desde el terreno. */
  readonly enPuente?: true;
}

/** Medidas en metros. */
const LARGO_DE_TRAMO = 31;
/** En un andén van varios grupos en fila: más largo, para que cada uno camine un buen rato. */
const LARGO_EN_ANDEN = 55;
/** Hasta dónde se busca el andén desde el borde de la calzada, y cada cuánto. */
const ANDEN = 2.4;
const PASO_EN_ANDEN = 0.2;
/** Por esquivar, los hombros pueden acercarse al muro más que al caminar. */
const APRETARSE = 0.15;
export const LARGO_MINIMO = 5.5;
/** Metros que un perro puede salirse de su círculo, de la mitad del cuerpo a la nariz. */
const LARGO_DE_PERRO = 0.6;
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
/** Lo que un quiebre se puede apartar de la línea para pasarlo derecho. */
const DERECHO = 0.2;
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
  const zonas = prepararZonas(
    ciudad,
    suelo,
    proyeccion,
  )({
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

/** Un pedazo de cuadra con sus dos andenes, o de un sendero o un puente. */
export interface TramoDeAnden {
  readonly desde: Punto;
  readonly hasta: Punto;
  /** Una ruta a cada lado, y los carriles del centro si por ahí no pasan carros. */
  trazar(): Ruta[];
}

/**
 * Los tramos de `Gente.andenes` y de los puentes, sin buscarles todavía por dónde se camina: es lo que más
 * tarda. Como cada ruta sale de una sola cuadra y nunca toca la calzada, nadie cruza la calle.
 */
export function partirAndenes(
  ciudad: Ciudad,
  suelo: readonly ParteDeSuelo[],
  proyeccion: Proyeccion,
): TramoDeAnden[] {
  if (!ciudad.gente?.andenes) return [];
  const { vias: claves, senderos = [] } = ciudad.gente.andenes;
  const elegidas = new Set(claves);
  const buscarZonas = prepararZonas(ciudad, suelo, proyeccion);
  const cuantos = Math.round((ANDEN - CUERPO) / PASO_EN_ANDEN);
  /** A qué nivel queda el piso alrededor del tramo, hasta esos metros del eje. */
  const nivelAlrededor = (tramo: Tramo, afuera: number): NivelEn => {
    const { x0, x1, z0, z1 } = cajaDe(puntasDe(tramo));
    const area = { x0: x0 - afuera, x1: x1 + afuera, z0: z0 - afuera, z1: z1 + afuera };
    const zonas = buscarZonas(area);
    return (punto) => nivelDe(zonas, punto);
  };

  const deCalles = ciudad.vias
    .filter(({ id }) => elegidas.has(id))
    .flatMap((via) => {
      const { ancho } = via;
      return cortar(via.trazado.map(proyeccion.aMetros), (tramo) => {
        const nivelEn = nivelAlrededor(tramo, ancho / 2 + ANDEN);
        const lados = [-1, 1].flatMap((lado) => {
          const corrimientos = Array.from(
            { length: cuantos + 1 },
            (_, j) => lado * (ancho / 2 + CUERPO + j * PASO_EN_ANDEN),
          );
          return escogerLinea(tramo, corrimientos, nivelEn) ?? [];
        });
        return esPeatonal(via) ? [...lados, ...porElCentro(tramo, ancho, nivelEn)] : lados;
      });
    });
  const deSenderos = senderos.flatMap(({ trazado, ancho }) =>
    cortar(trazado.map(proyeccion.aMetros), (tramo) =>
      porElCentro(tramo, ancho, nivelAlrededor(tramo, ancho / 2 + ANDEN)),
    ),
  );
  const dePuentes = ponerPuentes(ciudad.puentes ?? [], proyeccion).flatMap((puente, i) => {
    const ancho = ciudad.puentes?.[i]?.ancho ?? 0;
    // Lejos de las barandas y de las puntas, donde ya está quien va por el suelo.
    const nivelEn: NivelEn = ({ x, z }) =>
      ALREDEDOR.every(([dx, dz]) => puente.alturaEn({ x: x + dx, z: z + dz }) !== undefined)
        ? 0
        : undefined;
    return cortar(enderezar(puente.eje), (tramo) =>
      porElCentro(tramo, ancho, nivelEn).map((ruta) => ({ ...ruta, enPuente: true as const })),
    );
  });
  return [...deCalles, ...deSenderos, ...dePuentes];
}

type NivelEn = (punto: Punto) => number | undefined;

/** Las cuatro puntas de alguien visto desde arriba. */
const ALREDEDOR = [
  [CUERPO, 0],
  [-CUERPO, 0],
  [0, CUERPO],
  [0, -CUERPO],
] as const;

function cortar(puntos: readonly Punto[], trazar: (tramo: Tramo) => Ruta[]): TramoDeAnden[] {
  return puntos.slice(1).flatMap((b, i) => {
    const a = puntos[i];
    if (!a) return [];
    return partir(a, b, LARGO_EN_ANDEN).map((tramo) => {
      const [desde, hasta] = puntasDe(tramo);
      return { desde, hasta, trazar: () => trazar(tramo) };
    });
  });
}

function puntasDe({ origen, u, inicio, fin }: Tramo): readonly [Punto, Punto] {
  const punto = (t: number) => ({ x: origen.x + u.x * t, z: origen.z + u.z * t });
  return [punto(inicio), punto(fin)];
}

/** Todos los carriles que caben en ese ancho. */
function porElCentro(tramo: Tramo, ancho: number, nivelEn: NivelEn): Ruta[] {
  const rutas = repartirCarriles(ancho).flatMap(
    (metros) => buscarLibre(tramo, metros, nivelEn) ?? [],
  );
  return rutas.map((ruta) => ({ ...conMargen(ruta, nivelEn), carriles: rutas.length }));
}

/** Sin los quiebres que casi no doblan: un puente con lomo es derecho aunque cambie de altura. */
function enderezar(eje: readonly Punto[]): Punto[] {
  const [primero, ...resto] = eje;
  if (!primero) return [];
  const quedan = [primero];
  let desde = 0;
  for (let hasta = 2; hasta < eje.length; hasta++) {
    const [a, b] = [eje[desde], eje[hasta]];
    if (!a || !b) break;
    const recta = {
      tipo: 'ruta',
      desde: a,
      hasta: b,
      largo: Math.hypot(b.x - a.x, b.z - a.z),
      nivel: 0,
    } as const;
    if (eje.slice(desde + 1, hasta).every((punto) => lejosDe(recta, punto) < DERECHO)) continue;
    desde = hasta - 1;
    quedan.push(eje[desde] ?? a);
  }
  return [...quedan, resto.at(-1) ?? primero];
}

/** La línea más larga. Entre las que empatan, la del medio, que deja campo a los dos lados. */
function escogerLinea(
  tramo: Tramo,
  corrimientos: readonly number[],
  nivelEn: NivelEn,
): Ruta | undefined {
  const lineas = corrimientos.flatMap((metros) => buscarLibre(tramo, metros, nivelEn) ?? []);
  const mayor = Math.max(...lineas.map(({ largo }) => largo));
  const largas = lineas.filter(({ largo }) => largo > mayor - PASO);
  const ruta = largas[Math.floor((largas.length - 1) / 2)];
  return ruta && conMargen(ruta, nivelEn);
}

const conMargen = (ruta: Ruta, nivelEn: NivelEn): Ruta => ({
  ...ruta,
  margen: {
    izquierda: medirMargen(ruta, -1, nivelEn),
    derecha: medirMargen(ruta, 1, nivelEn),
  },
});

/** Cuánto cabe toda la ruta hacia ese lado: -1 es a la izquierda de la ida y 1 a la derecha. */
function medirMargen({ desde, hasta, largo, nivel }: Ruta, lado: number, nivelEn: NivelEn): number {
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
  nivelEn: NivelEn,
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

/** Un borde con la caja que lo encierra: así se sabe rápido si toca un área. */
interface ConCaja {
  readonly anillo: Anillo;
  readonly caja: Caja;
}
const conCaja = (anillo: Anillo): ConCaja => ({ anillo, caja: cajaDe(anillo) });

/**
 * Lleva la ciudad a metros una sola vez. Lo que devuelve da, por nivel, el piso de un área que no es
 * calzada menos los muros, los objetos, los puestos y el paso de los carros.
 */
function prepararZonas(
  ciudad: Ciudad,
  suelo: readonly ParteDeSuelo[],
  proyeccion: Proyeccion,
): (area: Caja) => Zona[] {
  const { edificios, vias, puentes = [] } = ciudad;
  const macizos = [
    ...edificios.map(({ contorno }) => contorno),
    ...puentes.flatMap(({ apoyos = [] }) => apoyos),
  ];
  const muros = macizos.flatMap((contorno) =>
    orientar([contorno.map(proyeccion.aMetros)]).map(conCaja),
  );
  const carros = vias
    .filter((via) => !esPeatonal(via))
    .flatMap(({ trazado }) => {
      const puntos = trazado.map(proyeccion.aMetros);
      return puntos.slice(1).map((b, i) => conCaja([puntos[i] ?? b, b]));
    });
  const puestos = (ciudad.gente?.puestos ?? []).flatMap(({ en, giro, asiento }) => {
    const pie = proyeccion.aMetros(en);
    const rodillas = ponerEn(pie, giro, [0, RODILLAS]);
    return [pie, ...(asiento === undefined ? [] : [rodillas])].map((centro) => ({
      centro,
      radio: CUERPO,
    }));
  });
  const bailan = (ciudad.gente?.bailes ?? [])
    .flatMap((baile) => formar(baile, proyeccion))
    .map((centro) => ({ centro, radio: CUERPO + AL_BAILAR }));
  const perros = (ciudad.animales ?? []).flatMap((grupo) =>
    grupo.especie === 'perro'
      ? [{ centro: proyeccion.aMetros(grupo.en), radio: grupo.radio + LARGO_DE_PERRO }]
      : [],
  );
  const objetos = [...solidosDe(ciudad, proyeccion), ...puestos, ...bailan, ...perros].map(
    ({ centro, radio }) => conCaja(circulo(centro, radio + CUERPO)),
  );
  const paseos = (ciudad.gente?.ambulantes ?? []).map((quien) =>
    [quien.desde, quien.hasta].map(proyeccion.aMetros),
  );
  const carritos = [
    ...engrosar(paseos, ANCHO_DE_CARRITO + CUERPO * 2),
    ...paseos.flat().map((punta) => circulo(punta, GIRO_DE_CARRITO + CUERPO)),
  ].map(conCaja);
  const compras = (ciudad.gente?.ventas ?? []).flatMap((venta) => {
    const { linea, descansos } = vueltaDe(venta, proyeccion);
    const sitios = descansos.map((centro) => circulo(centro, CUERPO * 2));
    return [...engrosar([linea], CUERPO * 4), ...sitios].map(conCaja);
  });
  // Entre las gradas nadie camina: una ruta es toda de la misma altura sobre el terreno.
  const pisos = new Map<number, ConCaja[]>();
  for (const { superficie, cota, nivel, anillos } of suelo) {
    if (superficie === 'calzada' || cota) continue;
    pisos.set(nivel, [...(pisos.get(nivel) ?? []), ...anillos.map(conCaja)]);
  }

  return ({ x0, x1, z0, z1 }) => {
    const borde = PASO_DE_CARRO + CUERPO;
    const area: Caja = { x0: x0 - borde, x1: x1 + borde, z0: z0 - borde, z1: z1 + borde };
    // Un anillo que no toca el área no la cambia, sea borde o hueco: quitarlo ahorra casi todo el trabajo.
    const cercanos = (unos: readonly ConCaja[]) =>
      unos.filter(({ caja }) => seTocan(caja, area)).map(({ anillo }) => anillo);
    const estorbos = unir([
      ...desplazar(cercanos(muros), CUERPO),
      ...engrosar(cercanos(carros), PASO_DE_CARRO * 2),
      ...cercanos(objetos),
      ...cercanos(carritos),
      ...cercanos(compras),
    ]);
    return [...pisos].flatMap(([nivel, partes]) => {
      const suyos = cercanos(partes);
      if (suyos.length === 0) return [];
      // Un andén puede dar la vuelta a medio centro: solo importa el pedazo de aquí.
      const junto = desplazar(recortarACaja(suyos, area), RENDIJA);
      const libre = restarCercanos(desplazar(unir(junto), -RENDIJA - CUERPO), estorbos);
      return { nivel, franjas: enFranjas(libre) };
    });
  };
}

/** Metros de un punto a la ruta. */
export function lejosDe({ desde, hasta, largo }: Ruta, { x, z }: Punto): number {
  const [ux, uz] = [(hasta.x - desde.x) / largo, (hasta.z - desde.z) / largo];
  const avance = (x - desde.x) * ux + (z - desde.z) * uz;
  const t = Math.min(Math.max(avance, 0), largo);
  const [dx, dz] = [desde.x + ux * t - x, desde.z + uz * t - z];
  // `Math.hypot` es varias veces más lento, y se compara cada ruta con todas.
  return Math.sqrt(dx * dx + dz * dz);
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
  for (const franja of franjas.values()) franja.sort((a, b) => hastaDonde(b) - hastaDonde(a));
  return franjas;
}

/** Lo más al oriente que llega un borde. */
const hastaDonde = ([a, b]: Borde) => Math.max(a.x, b.x);

/** Cada borde que cruza una línea hacia el oriente cambia la respuesta: así los huecos salen solos. */
function estaAdentro({ x, z }: Punto, franjas: Zona['franjas']): boolean {
  let adentro = false;
  for (const borde of franjas.get(Math.floor(z)) ?? []) {
    // Van de oriente a occidente: los que siguen quedan todos atrás del punto.
    if (hastaDonde(borde) <= x) break;
    const [a, b] = borde;
    if (a.z > z !== b.z > z && x < a.x + ((z - a.z) / (b.z - a.z)) * (b.x - a.x)) {
      adentro = !adentro;
    }
  }
  return adentro;
}
