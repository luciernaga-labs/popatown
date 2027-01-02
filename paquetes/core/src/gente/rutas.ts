// Adaptado de Bogotown (dist/vida.js y dist/carriles.js), © 2026 Julián Núñez y colaboradores. MIT: apps/juego/public/licencias/bogotown.txt
import type { Ciudad, Via } from '../ciudad/contrato.ts';
import { type Caja, cajaDe, seTocan } from '../malla/cajas.ts';
import {
  type Anillo,
  cruzar,
  desplazar,
  engrosar,
  giro,
  orientar,
  recortarACaja,
  restarCercanos,
  unir,
} from '../malla/poligonos.ts';
import { masCerca, metrosEntre, pedazosDe } from '../mapa/medir.ts';
import type { Proyeccion, Punto } from '../mapa/proyeccion.ts';
import { ponerEn, solidosDe } from '../objetos/solidos.ts';
import { ponerPuentes } from '../suelo/puentes.ts';
import type { ParteDeSuelo } from '../suelo/repartir.ts';
import { ANCHO_DE_CARRITO, GIRO_DE_CARRITO } from './ambulantes.ts';
import { AL_BAILAR, formar } from './formacion.ts';
import {
  ANDEN,
  CAMPO,
  crearJunta,
  LARGO_MINIMO,
  type Linea,
  PASO,
  type PorPartes,
  repartirPuntos,
  terminar,
  trazarLineas,
  trazarVueltas,
} from './linea.ts';
import { vueltaDe } from './vuelta.ts';

/** Por donde alguien camina. Sin `linea` es un pedazo recto, y por él va y vuelve. */
export interface Ruta {
  readonly tipo: 'ruta';
  readonly desde: Punto;
  readonly hasta: Punto;
  readonly largo: number;
  /** Altura del piso, en metros. */
  readonly nivel: number;
  /** Metros que alguien puede correrse a cada lado sin salirse del andén. Si falta, hay campo. */
  readonly margen?: Margen;
  readonly linea?: Linea;
  /** Va por encima de un puente: `nivel` cuenta desde su piso y no desde el terreno. */
  readonly enPuente?: true;
}

export interface Margen {
  readonly izquierda: number;
  readonly derecha: number;
}

/** Medidas en metros. Lo que ocupa alguien hacia los lados: nada puede quedar más cerca. */
const CUERPO = 0.27;
/** Lo que se deja junto a un objeto o un animal: con eso, al mecerse o al abrirse en una esquina nadie lo roza. */
const AIRE = 0.4;
/** Metros de ancho, contando solo lo que sobra a cada lado: por uno más angosto no caben dos que van en contravía. */
const PASO_LIBRE = 0.8;
/** Metros que el piso de una calle peatonal puede salirse de su vía, a cada lado. */
const A_LOS_LADOS = 4;
/** Lo que se aparta del borde. */
const AL_BORDE = 0.1;
/** Por el frente de las casas el andén puede ser más ancho que lo dibujado por la vía. */
const JUNTO_A_LA_VIA = 8;
/** Junto a una plaza, el piso llega hasta las casas aunque la vía pase lejos. */
const JUNTO_A_LA_PLAZA = 25;
/**
 * Entre dos orillas: a menos, quienes van por una se cruzarían con los de la otra. Es lo que dos líneas se corren hacia
 * el mismo lado, y lo que ocupan dos parejas.
 */
const ENTRE_ORILLAS = 3.6;
/** Metros. Un solar más angosto que el doble de esto no corta la vuelta a la manzana. */
const ENTRE_CASAS = 2.3;
/** Una orilla más larga que esto no es una manzana: es el borde de la ciudad, y se parte. */
const LARGO_DE_MANZANA = 1400;
const LARGO_DE_ORILLA = 300;
/** Metros que un perro puede salirse de su círculo, de la mitad del cuerpo a la nariz. */
const LARGO_DE_PERRO = 0.6;
/** De la cadera a las rodillas de alguien sentado. */
const RODILLAS = 0.4;
/** Medio carro y un poco de aire, a cada lado del eje de la calle. */
const PASO_DE_CARRO = 1.6;
/** Tapa las rendijas de milímetros que quedan entre dos partes del suelo. */
const RENDIJA = 0.02;

/**
 * Una zona del mismo nivel por donde se puede caminar. Sus bordes van repartidos en franjas de un metro
 * de norte a sur: se pregunta por miles de puntos, y así cada uno solo mira los de su franja.
 */
interface Zona {
  readonly nivel: number;
  readonly libre: readonly Anillo[];
  readonly franjas: ReadonlyMap<number, readonly Borde[]>;
}

type Borde = readonly [a: Punto, b: Punto];

/** El borde de una manzana, de un jardín o de un sendero, por donde se puede caminar. */
export interface Orilla {
  readonly puntos: readonly Punto[];
  readonly cerrada: boolean;
  /** Busca por dónde se camina: es lo que más tarda. Deja libre por donde van los `otros`. */
  trazar(otros?: readonly Ruta[]): PorPartes<Ruta[]>;
}

/** Las vueltas que se pueden dar por las calles peatonales y los senderos, sin que ninguna toque a otra. */
export function trazarRutas(
  ciudad: Ciudad,
  suelo: readonly ParteDeSuelo[],
  proyeccion: Proyeccion,
): Ruta[] {
  if (!ciudad.gente) return [];
  const { alcance } = ciudad.gente;
  const caja = { x0: -alcance, x1: alcance, z0: -alcance, z1: alcance };
  const zonas = terminar(prepararZonas(ciudad, suelo, proyeccion)(caja));
  const adentro = ({ x, z }: Punto) => Math.hypot(x, z) <= alcance;
  const vias = ciudad.vias
    .filter(esPeatonal)
    .map(({ trazado, ancho }) => ({ eje: trazado.map(proyeccion.aMetros), ancho }));
  const anillos = zonas.flatMap((zona) => {
    // Una calle hundida llega hasta los bordillos, aunque su vía sea más angosta.
    const deMas = zona.nivel < 0 ? A_LOS_LADOS * 2 : 0;
    const paseos = rellenarRincones(
      vias.map(({ eje, ancho }) => ({ eje, ancho: ancho + deMas })),
      CUERPO,
    );
    return desplazar(
      desplazar(cruzar(paseos, zona.libre), -PASO_LIBRE / 2, 'redondas'),
      PASO_LIBRE / 2 - AL_BORDE,
      'redondas',
    )
      .map((anillo) => ({
        puntos: repartirPuntos(anillo, true),
        nivel: zona.nivel,
        cabe: (punto: Punto) => nivelDe([zona], punto) !== undefined,
      }))
      .filter(({ puntos }) => puntos.some(adentro));
  });
  return terminar(trazarVueltas(anillos));
}

/**
 * Las orillas de las manzanas que dan a `Gente.andenes`, y las de los senderos y los puentes. Como cada una sale de una
 * sola manzana y nunca toca la calzada, nadie cruza la calle. Con `caja` solo salen las de las manzanas que caben
 * completas en ella: así se puede empezar por unas pocas y pedir después las demás, con las que `ya` salieron.
 */
export function* buscarOrillas(
  ciudad: Ciudad,
  suelo: readonly ParteDeSuelo[],
  proyeccion: Proyeccion,
  { caja, ya }: { readonly caja?: Caja; readonly ya?: readonly Orilla[] } = {},
): PorPartes<Orilla[]> {
  if (!ciudad.gente?.andenes) return [];
  const { vias: claves, senderos = [] } = ciudad.gente.andenes;
  const elegidas = new Set(claves);
  const vias = ciudad.vias.filter(({ id }) => elegidas.has(id));
  const buscarZonas = prepararZonas(ciudad, suelo, proyeccion);
  yield;
  const enElSuelo = ({ puntos, cerrada }: Omit<Orilla, 'trazar'>): Orilla => ({
    puntos,
    cerrada,
    *trazar(otros) {
      const { x0, x1, z0, z1 } = cajaDe(puntos);
      const m = ANDEN + CAMPO;
      const zonas = yield* buscarZonas({ x0: x0 - m, x1: x1 + m, z0: z0 - m, z1: z1 + m });
      yield;
      return yield* trazarLineas(puntos, cerrada, (punto) => nivelDe(zonas, punto), otros);
    },
  });
  const peatonales = ciudad.vias.filter(esPeatonal);
  const candidatas = orillasDeManzanas(ciudad, suelo, [...vias, ...peatonales], proyeccion, caja);
  yield;
  // Donde las casas quedan lejos o no hay, se va por el borde del piso.
  if (!caja) candidatas.push(...orillasDelPiso(vias, suelo, proyeccion));
  yield;
  if (!caja) candidatas.push(...orillasDe([...vias.filter(esPeatonal), ...senderos], proyeccion));
  // Cada orilla se traza sola, cuando alguien se acerca: desde aquí tienen que quedar lejos unas de otras.
  const junta = crearJunta(ENTRE_ORILLAS);
  for (const { puntos } of ya ?? []) for (const punto of puntos) junta.agregar(punto);
  const orillas: Orilla[] = [];
  for (const orilla of candidatas) {
    const libre = (punto: Punto) => !junta.cerca(punto);
    // Dos pedazos de la misma también pueden ir uno junto al otro.
    const pedazos = soloDonde(orilla, libre);
    for (const pedazo of pedazos) {
      for (const suyo of pedazos.length > 1 ? soloDonde(pedazo, libre) : [pedazo]) {
        for (const punto of suyo.puntos) junta.agregar(punto);
        // De un pedazo tan corto no sale ninguna ruta, y averiguarlo cuesta.
        if (suyo.cerrada || suyo.puntos.length * PASO >= LARGO_MINIMO.abierta)
          orillas.push(enElSuelo(suyo));
      }
    }
    yield;
  }
  return caja ? orillas : [...orillas, ...orillasDePuentes(ciudad, proyeccion)];
}

const orillasDePuentes = ({ puentes = [] }: Ciudad, proyeccion: Proyeccion): Orilla[] =>
  ponerPuentes(puentes, proyeccion).flatMap((puente, i) => {
    const ancho = puentes[i]?.ancho ?? 0;
    // Lejos de las barandas y de las puntas, donde ya está quien va por el suelo.
    const nivelEn = ({ x, z }: Punto) =>
      ALREDEDOR.every(([dx, dz]) => puente.alturaEn({ x: x + dx, z: z + dz }) !== undefined)
        ? 0
        : undefined;
    return orillasDeBandas([{ eje: puente.eje, ancho }]).map((orilla) => ({
      ...orilla,
      *trazar() {
        const rutas = yield* trazarLineas(orilla.puntos, orilla.cerrada, nivelEn);
        return rutas.map((ruta) => ({ ...ruta, enPuente: true as const }));
      },
    }));
  });

/** Si un anillo cabe completo, lejos del borde: más allá puede faltarle un pedazo de la manzana. */
const cabeEn = (anillo: Anillo, caja: Caja | undefined): boolean => {
  if (!caja) return true;
  const { x0, x1, z0, z1 } = cajaDe(anillo);
  const m = ENTRE_CASAS * 2;
  return x0 > caja.x0 + m && x1 < caja.x1 - m && z0 > caja.z0 + m && z1 < caja.z1 - m;
};
const queTocan = (anillos: readonly Anillo[], caja: Caja | undefined) =>
  caja ? anillos.filter((anillo) => seTocan(cajaDe(anillo), caja)) : anillos;

const ejesDe = (vias: readonly Via[], aMetros: Proyeccion['aMetros']) =>
  vias.map((via) => ({
    eje: via.trazado.map(aMetros),
    lejos: via.ancho / 2 + (esPeatonal(via) ? JUNTO_A_LA_PLAZA : JUNTO_A_LA_VIA),
  }));

/** El piso por donde se camina, por nivel. Entre las gradas nadie: una ruta es toda de la misma altura sobre el terreno. */
function pisosDe(suelo: readonly ParteDeSuelo[]): ReadonlyMap<number, readonly Anillo[]> {
  const pisos = new Map<number, Anillo[]>();
  for (const { superficie, cota, nivel, anillos } of suelo) {
    if (superficie === 'calzada' || cota) continue;
    pisos.set(nivel, [...(pisos.get(nivel) ?? []), ...anillos]);
  }
  return pisos;
}

/** El borde del piso, por dentro, donde pasa junto a esas vías. */
function orillasDelPiso(
  vias: readonly Via[],
  suelo: readonly ParteDeSuelo[],
  { aMetros }: Proyeccion,
): Omit<Orilla, 'trazar'>[] {
  const juntoAUnaVia = crearCercaDe(ejesDe(vias, aMetros));
  return [...pisosDe(suelo).values()].flatMap((anillos) =>
    // Primero se unen: agrandar una por una las partes del piso tarda mucho más.
    desplazar(desplazar(unir(anillos), RENDIJA), -RENDIJA - CUERPO).flatMap((anillo) =>
      soloDonde({ puntos: repartirPuntos(anillo, true), cerrada: true }, juntoAUnaVia),
    ),
  );
}

/** El borde de cada manzana construida, por fuera, donde pasa junto a esas vías: siguiéndolo siempre se da la vuelta. */
function orillasDeManzanas(
  { edificios }: Ciudad,
  suelo: readonly ParteDeSuelo[],
  vias: readonly Via[],
  { aMetros }: Proyeccion,
  caja?: Caja,
): Omit<Orilla, 'trazar'>[] {
  const juntoAUnaVia = crearCercaDe(ejesDe(vias, aMetros));
  const casas = edificios.flatMap(({ contorno }) => orientar([contorno.map(aMetros)]));
  // Un atrio o unas gradas son parte de la manzana: nadie que va por el andén se sube.
  const atrios = suelo.flatMap(({ superficie, cota, nivel, anillos }) =>
    superficie !== 'calzada' && (cota || nivel > 0) ? anillos : [],
  );
  return desplazar(
    desplazar(unir(queTocan([...casas, ...atrios], caja)), ENTRE_CASAS),
    CUERPO - ENTRE_CASAS,
    'redondas',
  )
    .filter((anillo) => giro(anillo) > 0 && cabeEn(anillo, caja))
    .flatMap((anillo) =>
      // Al revés, para que el andén quede del lado en que se busca.
      soloDonde({ puntos: repartirPuntos(anillo.toReversed(), true), cerrada: true }, juntoAUnaVia),
    );
}

/** Metros. Cada cuadro sabe qué ejes le pasan cerca: así no hay que mirarlos todos por cada punto. */
const CUADRO = 16;

/** Si un punto está a menos de esos metros de alguno de los ejes. */
function crearCercaDe(ejes: readonly { readonly eje: readonly Punto[]; readonly lejos: number }[]) {
  const cuadros = new Map<string, { a: Punto; b: Punto; lejos: number }[]>();
  const numero = (metros: number) => Math.floor(metros / CUADRO);
  for (const { eje, lejos } of ejes) {
    for (const [a, b] of pedazosDe(eje)) {
      const { x0, x1, z0, z1 } = cajaDe([a, b]);
      for (let i = numero(x0 - lejos); i <= numero(x1 + lejos); i++) {
        for (let j = numero(z0 - lejos); j <= numero(z1 + lejos); j++) {
          const suyos = cuadros.get(`${i},${j}`);
          if (suyos) suyos.push({ a, b, lejos });
          else cuadros.set(`${i},${j}`, [{ a, b, lejos }]);
        }
      }
    }
  }
  return (punto: Punto) =>
    cuadros
      .get(`${numero(punto.x)},${numero(punto.z)}`)
      ?.some(({ a, b, lejos }) => metrosEntre(punto, masCerca(punto, [a, b])) < lejos) ?? false;
}

/** Las cuatro puntas de alguien visto desde arriba. */
const ALREDEDOR = [
  [0.4, 0],
  [-0.4, 0],
  [0, 0.4],
  [0, -0.4],
] as const;

const orillasDe = (
  vias: readonly Pick<Via, 'trazado' | 'ancho'>[],
  { aMetros }: Proyeccion,
): Omit<Orilla, 'trazar'>[] =>
  orillasDeBandas(vias.map(({ trazado, ancho }) => ({ eje: trazado.map(aMetros), ancho })));

/** Metros. Los rincones más cerrados que esto se rellenan: nadie entra a uno para devolverse. */
const RINCON = 2.3;

type Franja = { readonly eje: Anillo; readonly ancho: number };

/** Todo lo que cubren unas franjas, sin rincones cerrados. */
const rellenarRincones = (franjas: readonly Franja[], metros = 0) =>
  desplazar(
    desplazar(unir(franjas.flatMap(({ eje, ancho }) => engrosar([eje], ancho, 'rectas'))), RINCON),
    -RINCON - metros,
    'redondas',
  );

/** El borde de todo lo que cubren unas franjas, por dentro. */
const orillasDeBandas = (franjas: readonly Franja[]) =>
  rellenarRincones(franjas, CUERPO).map((anillo) => ({
    puntos: repartirPuntos(anillo, true),
    cerrada: true,
  }));

/** Los pedazos de una orilla que sirven. Si sirve toda, queda igual. */
function soloDonde(
  { puntos, cerrada }: Omit<Orilla, 'trazar'>,
  sirve: (punto: Punto) => boolean,
): Omit<Orilla, 'trazar'>[] {
  const sirven = puntos.map(sirve);
  const malo = sirven.indexOf(false);
  const tope =
    (puntos.length * PASO < LARGO_DE_MANZANA ? LARGO_DE_MANZANA : LARGO_DE_ORILLA) / PASO;
  if (malo < 0 && puntos.length <= tope) return [{ puntos, cerrada }];
  const pedazos: Punto[][] = [[]];
  const desde = cerrada ? Math.max(malo, 0) : 0;
  for (let k = 0; k < puntos.length; k++) {
    const i = (desde + k) % puntos.length;
    const punto = puntos[i];
    const ultimo = pedazos.at(-1);
    if (punto && sirven[i] && ultimo && ultimo.length < tope) ultimo.push(punto);
    else pedazos.push([]);
  }
  return pedazos
    .filter(({ length }) => length > 2)
    .map((suyos) => ({ puntos: suyos, cerrada: false }));
}

const esPeatonal = ({ superficie = 'calzada' }: Via) => superficie !== 'calzada';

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
): (area: Caja) => PorPartes<Zona[]> {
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
      radio: AIRE,
    }));
  });
  const bailan = (ciudad.gente?.bailes ?? [])
    .flatMap((baile) => formar(baile, proyeccion))
    .map((centro) => ({ centro, radio: CUERPO + AL_BAILAR }));
  const animales = (ciudad.animales ?? []).flatMap((grupo) => {
    if (grupo.especie === 'perro')
      return [{ centro: proyeccion.aMetros(grupo.en), radio: grupo.radio + LARGO_DE_PERRO }];
    // Las palomas comen siempre en el mismo sitio.
    const { sitio } = grupo;
    return sitio ? [{ centro: proyeccion.aMetros(sitio.en), radio: sitio.radio }] : [];
  });
  const objetos = [...solidosDe(ciudad, proyeccion), ...puestos, ...bailan, ...animales].map(
    ({ centro, radio }) => conCaja(circulo(centro, radio + AIRE)),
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
  const pisos = [...pisosDe(suelo)].map(
    ([nivel, anillos]) => [nivel, anillos.map(conCaja)] as const,
  );

  return function* ({ x0, x1, z0, z1 }) {
    const borde = PASO_DE_CARRO + CUERPO;
    const area: Caja = { x0: x0 - borde, x1: x1 + borde, z0: z0 - borde, z1: z1 + borde };
    // Un anillo que no toca el área no la cambia, sea borde o hueco: quitarlo ahorra casi todo el trabajo.
    const cercanos = (unos: readonly ConCaja[]) =>
      unos.filter(({ caja }) => seTocan(caja, area)).map(({ anillo }) => anillo);
    const gruesos = desplazar(cercanos(muros), CUERPO);
    yield;
    const estorbos = unir([
      ...gruesos,
      ...engrosar(cercanos(carros), PASO_DE_CARRO * 2),
      ...cercanos(objetos),
      ...cercanos(carritos),
      ...cercanos(compras),
    ]);
    const zonas: Zona[] = [];
    for (const [nivel, partes] of pisos) {
      yield;
      const suyos = cercanos(partes);
      if (suyos.length === 0) continue;
      // Un andén puede dar la vuelta a medio centro: solo importa el pedazo de aquí.
      const junto = desplazar(recortarACaja(suyos, area), RENDIJA);
      yield;
      const encogido = desplazar(unir(junto), -RENDIJA - CUERPO);
      yield;
      const libre = restarCercanos(encogido, estorbos);
      zonas.push({ nivel, libre, franjas: enFranjas(libre) });
    }
    return zonas;
  };
}

export function alMasCercano(puntos: readonly Punto[], { x, z }: Punto): number {
  let menor = Number.POSITIVE_INFINITY;
  for (const punto of puntos) menor = Math.min(menor, (punto.x - x) ** 2 + (punto.z - z) ** 2);
  return Math.sqrt(menor);
}

/** Metros de un punto a la ruta. */
export function lejosDe({ desde, hasta, largo, linea }: Ruta, { x, z }: Punto): number {
  if (linea) return alMasCercano(linea.puntos, { x, z });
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
