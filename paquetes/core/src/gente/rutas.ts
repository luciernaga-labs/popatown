// Adaptado de Bogotown (dist/vida.js y dist/carriles.js), © 2026 Julián Núñez y colaboradores. MIT: apps/juego/public/licencias/bogotown.txt
import type { Ciudad, Via } from '../ciudad/contrato.ts';
import {
  type Anillo,
  desplazar,
  engrosar,
  orientar,
  restar,
  rodea,
  unir,
} from '../malla/poligonos.ts';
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
}

/** Medidas en metros. */
const LARGO_DE_TRAMO = 31;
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

/** Una zona del mismo nivel por donde se puede caminar, con la caja de cada anillo para descartar rápido. */
interface Zona {
  readonly nivel: number;
  readonly anillos: readonly { readonly anillo: Anillo; readonly caja: Caja }[];
}

/** Corta las calles peatonales y los senderos en tramos rectos, y se queda con la parte libre de cada carril. */
export function trazarRutas(
  ciudad: Ciudad,
  suelo: readonly ParteDeSuelo[],
  proyeccion: Proyeccion,
): Ruta[] {
  if (!ciudad.gente) return [];
  const { alcance } = ciudad.gente;
  const zonas = buscarZonas(ciudad, suelo, proyeccion, alcance);
  const nivelEn = (punto: Punto) =>
    Math.hypot(punto.x, punto.z) <= alcance
      ? zonas.find(({ anillos }) => estaAdentro(punto, anillos))?.nivel
      : undefined;

  return ciudad.vias.filter(esPeatonal).flatMap(({ trazado, ancho }) => {
    const puntos = trazado.map(proyeccion.aMetros);
    const tramos = puntos.slice(1).flatMap((hasta, i) => {
      const desde = puntos[i];
      return desde ? partir(desde, hasta) : [];
    });
    const borde = Math.max(ancho / 2 - CUERPO, 0);
    const espacios = Math.floor((borde * 2) / CARRIL);
    return Array.from({ length: espacios + 1 }, (_, i) =>
      espacios === 0 ? 0 : ((i * 2) / espacios - 1) * borde,
    ).flatMap((corrimiento) =>
      tramos.flatMap((tramo) => buscarLibre(tramo, corrimiento, nivelEn) ?? []),
    );
  });
}

const esPeatonal = ({ superficie = 'calzada' }: Via) => superficie !== 'calzada';

/** De `inicio` a `fin` sobre la recta que sale de `origen` en la dirección `u`. */
interface Tramo {
  readonly origen: Punto;
  readonly u: Punto;
  readonly inicio: number;
  readonly fin: number;
}

function partir(desde: Punto, hasta: Punto): Tramo[] {
  const largo = Math.hypot(hasta.x - desde.x, hasta.z - desde.z);
  if (largo < LARGO_MINIMO + PUNTA * 2) return [];
  const u = { x: (hasta.x - desde.x) / largo, z: (hasta.z - desde.z) / largo };
  const cantidad = Math.ceil(largo / LARGO_DE_TRAMO);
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

/** Por nivel, el piso que no es calzada menos los muros, los objetos, los puestos y el paso de los carros. */
function buscarZonas(
  ciudad: Ciudad,
  suelo: readonly ParteDeSuelo[],
  proyeccion: Proyeccion,
  alcance: number,
): Zona[] {
  const { edificios, vias } = ciudad;
  const radio = alcance + PASO_DE_CARRO + CUERPO;
  const area: Caja = { x0: -radio, x1: radio, z0: -radio, z1: radio };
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
    return { nivel, anillos: libre.map((anillo) => ({ anillo, caja: cajaDe(anillo) })) };
  });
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

/** Cada anillo que lo rodea cambia la respuesta: así los huecos salen solos. */
function estaAdentro(punto: Punto, anillos: Zona['anillos']): boolean {
  const { x, z } = punto;
  let adentro = false;
  for (const { anillo, caja } of anillos) {
    if (x > caja.x1 || x < caja.x0 || z > caja.z1 || z < caja.z0) continue;
    if (rodea(anillo, punto)) adentro = !adentro;
  }
  return adentro;
}
