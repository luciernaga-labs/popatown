import { crearAzar } from '../azar/azar.ts';
import type { Dibujo } from '../ciudad/contrato.ts';
import { pintarEmpedrado } from './empedrado.ts';

/** Un pedazo de piso que se repite, visto desde arriba. */
export interface Muestra {
  /** Metros que cubre a lo largo y a lo ancho. */
  readonly largo: number;
  readonly ancho: number;
  /** Dónde queda el eje a lo ancho, de 0 a 1: lo que sobra a los lados sigue como el borde. Si falta, se repite. */
  readonly eje?: number;
  /** Dos números de 0 a 255 por punto: la claridad, donde `NEUTRO` deja el color igual, y cuánto hay del segundo color. */
  readonly datos: Uint8Array;
}

export const NEUTRO = 160;

/** Lo que se ve en un punto: la claridad, donde 1 es neutra, y cuánto hay del segundo color. */
export interface Tinta {
  claridad: number;
  otro: number;
}
/** Deja en `tinta` lo que se ve en ese punto. Se reusa la misma: una nueva en cada punto tarda el doble. */
export type Pintor = (u: number, v: number, tinta: Tinta) => void;

const JUNTA_DE_LOSA = 0.5;
/** El de una raja y el de la tierra que se asoma donde falta un pedazo. */
const RAJA = 0.6;
const PEDAZO_PERDIDO = 0.66;
const JUNTA_DE_LOSETA = 0.55;
const JUNTA_DE_LADRILLO = 0.8;
/** Antes de repetirse. Con más, cada punto de la textura sería tan grande que la junta se vería borrosa. */
const LOSAS_POR_HILADA = 4;
const VECES_LAS_HILADAS = 3;
/** Metros. Las piedritas del abanico y la línea entre ellas. */
const PIEDRITA = 0.065;
const LINEA = 0.014;
/** Metros entre los círculos en relieve de una loseta. */
const ENTRE_CIRCULOS = 0.05;
/** Metros. Las piezas de una cinta van atravesadas. */
const PIEZA_DE_CINTA = 0.1;
/** Las de un lado del cuadro que se repite: con más, los surcos se verían borrosos. */
const BALDOSAS_POR_LADO = 4;
/** Las lisas no tienen surcos que cuidar: van más, para que no se note cuáles se repiten. */
const LISAS_POR_LADO = 8;
/** En cada baldosa: cuántos surcos o botones caben a lo ancho, y qué parte del lado ocupa cada uno. */
const ONDAS = { cuantas: 7, grosor: 0.034, vaiven: 0.1 };
const SURCOS = { cuantos: 5, grosor: 0.036 };
const BOTONES = { cuantos: 8, radio: 0.036 };
const LADO_DE_CESPED = 3;
const HOJAS_POR_METRO = 1100;

/** Pinta el dibujo en un cuadro de `lado` por `lado` puntos. */
export function pintarDibujo(dibujo: Dibujo, lado: number): Muestra {
  if (dibujo.tipo === 'cesped') return pintarCesped(lado);
  const { pintor, ...muestra } = escogerPintor(dibujo, lado);
  const { largo, ancho } = muestra;
  const datos = new Uint8Array(lado * lado * 2);
  const tinta: Tinta = { claridad: 1, otro: 0 };
  for (let j = 0; j < lado; j++) {
    const v = ((j + 0.5) / lado) * ancho;
    for (let i = 0; i < lado; i++) {
      pintor(((i + 0.5) / lado) * largo, v, tinta);
      const donde = (j * lado + i) * 2;
      datos[donde] = Math.min(tinta.claridad * NEUTRO, 255);
      datos[donde + 1] = tinta.otro * 255;
    }
  }
  return { ...muestra, datos };
}

function escogerPintor(
  dibujo: Exclude<Dibujo, { tipo: 'cesped' }>,
  lado: number,
): Omit<Muestra, 'datos'> & { readonly pintor: Pintor } {
  switch (dibujo.tipo) {
    case 'losas':
      return pintarLosas(dibujo, lado);
    case 'losetas':
      return pintarLosetas(dibujo, lado);
    case 'baldosas':
      return pintarBaldosas(dibujo, lado);
    case 'ladrillos':
      return pintarLadrillos(dibujo, lado);
    case 'empedrado':
      return pintarEmpedrado(dibujo, lado);
    case 'moldura':
      return pintarMoldura(dibujo);
    case 'rayas':
      return pintarRayas(dibujo, lado);
  }
}

/** De 0 a 1: cuánto tapa una línea de ese grosor a un punto de tamaño `punto`, sin dientes. */
const cubrir = (lejos: number, grosor: number, punto: number) =>
  Math.min(Math.max((grosor / 2 - lejos) / punto + 0.5, 0), 1);
const mezclar = (a: number, b: number, parte: number) => a + (b - a) * parte;
const sumar = (medidas: readonly number[]) => medidas.reduce((suma, una) => suma + una, 0);
/** Metros hasta el múltiplo más cercano. */
const alMultiplo = (metros: number, cada: number) =>
  Math.abs(metros - Math.round(metros / cada) * cada);

function pintarLosas(
  {
    hiladas,
    largo: deLosa,
    junta,
    variacion,
    tonoDeJunta = JUNTA_DE_LOSA,
    rotas = 0,
  }: Extract<Dibujo, { tipo: 'losas' }>,
  lado: number,
) {
  const azar = crearAzar(1, 'losas', `${hiladas.length}`);
  const largo = deLosa * LOSAS_POR_HILADA;
  const todas = Array.from({ length: VECES_LAS_HILADAS }, () => hiladas).flat();
  const ancho = sumar(todas);
  const punto = Math.max(largo, ancho) / lado;
  let borde = 0;
  const filas = todas.map((una) => {
    const desde = borde;
    borde += una;
    const partes = Array.from({ length: LOSAS_POR_HILADA }, () => 0.75 + azar() * 0.5);
    const total = sumar(partes);
    let corte = 0;
    const cortes = partes.map((parte) => {
      corte += (parte / total) * largo;
      return corte;
    });
    const tonos = partes.map(() => 1 + (azar() * 2 - 1) * variacion);
    const corrida = azar() * largo;
    // Sin rotas no se sortea nada: así las demás losas quedan como estaban.
    const rajas = partes.map(() =>
      rotas > 0 && azar() < rotas
        ? { en: azar(), sesgo: azar() * 2.4 - 1.2, falta: azar() * 0.75 }
        : undefined,
    );
    return { desde, hasta: borde, corrida, cortes, tonos, rajas };
  });
  /** Cuánto queda de una losa rajada en ese punto, en metros desde su esquina. */
  const romper = (
    raja: { en: number; sesgo: number; falta: number },
    a: number,
    b: number,
    alBorde: number,
  ) => {
    const vaiven = 0.05 * Math.sin(b * 9 + raja.en * 20) + 0.02 * Math.sin(b * 31);
    const una = a - deLosa * (0.25 + raja.en * 0.5) - b * raja.sesgo - vaiven;
    // La otra sale de la primera, hacia el lado contrario.
    const otra = a - deLosa * (0.9 - raja.en * 0.5) + b * (0.5 + raja.falta) + vaiven;
    const linea = Math.min(Math.abs(una), una < 0 ? Number.POSITIVE_INFINITY : Math.abs(otra));
    const esquina = a + alBorde + 0.05 * Math.sin(a * 23 + raja.en * 9) + 0.03 * Math.sin(b * 41);
    const tono = mezclar(1, RAJA, cubrir(linea, 0.026, punto));
    return mezclar(tono, PEDAZO_PERDIDO, cubrir(esquina, raja.falta * 2, punto));
  };
  const pintor: Pintor = (u, v, tinta) => {
    const fila = filas.find(({ hasta }) => v < hasta) ?? filas[0];
    if (!fila) return;
    const en = (u + fila.corrida) % largo;
    const cual = fila.cortes.findIndex((corte) => en < corte);
    const aLoLargo = Math.min(en - (fila.cortes[cual - 1] ?? 0), (fila.cortes[cual] ?? largo) - en);
    const alBorde = Math.min(v - fila.desde, fila.hasta - v);
    const lejos = Math.min(aLoLargo, alBorde);
    const raja = fila.rajas[cual];
    const entera = raja
      ? romper(raja, en - (fila.cortes[cual - 1] ?? 0), v - fila.desde, alBorde)
      : 1;
    const tono = (fila.tonos[cual] ?? 1) * entera;
    tinta.claridad = mezclar(tono, tonoDeJunta, cubrir(lejos, junta, punto));
  };
  return { largo, ancho, pintor };
}

function pintarLosetas(
  { motivo, lado: deLoseta, franjas, cruzada }: Extract<Dibujo, { tipo: 'losetas' }>,
  lado: number,
) {
  const largo = cruzada.cada;
  const ancho = sumar(franjas);
  const punto = Math.max(largo, ancho) / lado;
  let borde = 0;
  const bandas = franjas.map((una, i) => {
    const desde = borde;
    borde += una;
    const aLoAncho = una / Math.max(1, Math.round(una / deLoseta));
    return { desde, hasta: borde, aLoAncho, esCinta: i % 2 === 0 };
  });
  /** La cinta atravesada va partida: media al comienzo y media al final. */
  const libre = largo - cruzada.ancho;
  const aLoLargo = libre / Math.max(1, Math.round(libre / deLoseta));
  // Un número entero de piezas: si no, se vería el corte donde el dibujo se repite.
  const enPiezas = (total: number) => total / Math.round(total / PIEZA_DE_CINTA);
  const piezas = { largo: enPiezas(largo), ancho: enPiezas(ancho) };
  const figura = motivo === 'abanico' ? pintarAbanico : pintarCirculos;
  const pintor: Pintor = (u, v, tinta) => {
    const banda = bandas.find(({ hasta }) => v < hasta) ?? bandas[0];
    if (!banda) return;
    const enCruzada = u < cruzada.ancho / 2 || u > largo - cruzada.ancho / 2;
    if (banda.esCinta || enCruzada) {
      const lejos = banda.esCinta ? alMultiplo(u, piezas.largo) : alMultiplo(v, piezas.ancho);
      tinta.claridad = mezclar(1, JUNTA_DE_LADRILLO, cubrir(lejos, 0.008, punto));
      tinta.otro = 1;
      return;
    }
    const { aLoAncho } = banda;
    const a = u - cruzada.ancho / 2;
    const b = v - banda.desde;
    const claridad = figura(a, b, aLoLargo, aLoAncho, punto);
    const lejos = Math.min(alMultiplo(a, aLoLargo), alMultiplo(b, aLoAncho));
    tinta.claridad = mezclar(claridad, JUNTA_DE_LOSETA, cubrir(lejos, 0.01, punto));
    tinta.otro = 0;
  };
  return { largo, ancho, eje: 0.5, pintor };
}

type Figura = (a: number, b: number, largo: number, ancho: number, punto: number) => number;

/** Piedritas en arcos: cada cuatro losetas forman un círculo. */
const pintarAbanico: Figura = (a, b, largo, ancho, punto) => {
  const x = a - Math.round(a / (largo * 2)) * largo * 2;
  const z = b - Math.round(b / (ancho * 2)) * ancho * 2;
  // `Math.hypot` es varias veces más lento, y esto se repite en cientos de miles de puntos.
  const lejos = Math.sqrt(x * x + z * z);
  const arco = Math.floor(lejos / PIEDRITA);
  const radio = (arco + 0.5) * PIEDRITA;
  const cuantas = Math.max(4, Math.round((Math.PI * 2 * radio) / (PIEDRITA * 1.25)));
  // Medio paso de más en un arco sí y otro no, para que queden trabadas.
  const paso = (Math.atan2(z, x) / (Math.PI * 2) + 0.5) * cuantas + (arco % 2) / 2;
  const alLado = (Math.abs(paso - Math.round(paso)) / cuantas) * Math.PI * 2 * radio;
  const linea = Math.min(alMultiplo(lejos, PIEDRITA), alLado);
  return mezclar(1.08, 0.62, cubrir(linea, LINEA, punto));
};

/** Círculos en relieve: unos desde el centro de cada loseta y otros desde sus esquinas. */
const pintarCirculos: Figura = (a, b, largo, ancho, punto) => {
  const alCentro = Math.hypot(alMultiplo(a - largo / 2, largo), alMultiplo(b - ancho / 2, ancho));
  const aLaEsquina = Math.hypot(alMultiplo(a, largo), alMultiplo(b, ancho));
  const lejos = Math.min(alCentro, aLaEsquina);
  return mezclar(1.06, 0.7, cubrir(alMultiplo(lejos, ENTRE_CIRCULOS), LINEA, punto));
};

function pintarBaldosas(
  { motivo, lado: deBaldosa, junta, partidas = 0 }: Extract<Dibujo, { tipo: 'baldosas' }>,
  lado: number,
) {
  const cuantas = motivo === 'lisas' ? LISAS_POR_LADO : BALDOSAS_POR_LADO;
  const largo = deBaldosa * cuantas;
  const punto = largo / lado;
  const azar = crearAzar(1, 'baldosas', motivo);
  const tonos = Array.from({ length: cuantas ** 2 }, () => 0.96 + azar() * 0.1);
  /** Casi todos los cortes van a lo largo. */
  const cortes = tonos.map(() => {
    if (azar() >= partidas) return undefined;
    return azar() < 0.75 ? 'a lo largo' : 'a lo ancho';
  });
  const surco = (lejos: number, grosor: number) =>
    mezclar(1.05, 0.55, cubrir(lejos * deBaldosa, grosor * deBaldosa, punto));
  /** De 0 a 1 dentro de la baldosa. */
  const relieve = {
    lisas: () => 1,
    ondas: (a: number, b: number) => {
      const corrida = b + Math.sin(a * Math.PI * 2) * ONDAS.vaiven;
      return surco(alMultiplo(corrida, 1 / ONDAS.cuantas), ONDAS.grosor);
    },
    surcos: (_: number, b: number) =>
      surco(alMultiplo(b - 0.5 / SURCOS.cuantos, 1 / SURCOS.cuantos), SURCOS.grosor),
    botones: (a: number, b: number) => {
      const cada = 1 / BOTONES.cuantos;
      const x = alMultiplo(a - cada / 2, cada);
      const z = alMultiplo(b - cada / 2, cada);
      const lejos = Math.sqrt(x * x + z * z) * deBaldosa;
      return mezclar(0.9, 1.22, cubrir(lejos, BOTONES.radio * 2 * deBaldosa, punto));
    },
  }[motivo];
  const pintor: Pintor = (u, v, tinta) => {
    const [i, j] = [Math.floor(u / deBaldosa), Math.floor(v / deBaldosa)];
    const cual = (j % cuantas) * cuantas + (i % cuantas);
    const [a, b] = [u / deBaldosa - i, v / deBaldosa - j];
    const claridad = relieve(a, b) * (tonos[cual] ?? 1);
    const corte = cortes[cual];
    const alCorte = corte ? Math.abs((corte === 'a lo largo' ? b : a) - 0.5) * deBaldosa : Infinity;
    const lejos = Math.min(alMultiplo(u, deBaldosa), alMultiplo(v, deBaldosa), alCorte);
    tinta.claridad = mezclar(claridad, JUNTA_DE_LOSETA, cubrir(lejos, junta, punto));
    tinta.otro = 0;
  };
  return { largo, ancho: largo, pintor };
}

function pintarLadrillos(
  { ancho: deAncho, largo: deLargo, junta, viejos }: Extract<Dibujo, { tipo: 'ladrillos' }>,
  lado: number,
) {
  // Los viejos son todos distintos: si se repitieran tan seguido como los nuevos, se notaría.
  const [porHilada, hiladas] = viejos ? [12, 40] : [8, 16];
  const [largo, ancho] = [deLargo * porHilada, deAncho * hiladas];
  const azar = crearAzar(1, 'ladrillos', '');
  const total = porHilada * hiladas;
  const variacion = viejos?.variacion ?? 0.05;
  const tonos = Array.from({ length: total }, () => 1 + (azar() * 2 - 1) * variacion);
  // Al cubo: casi todos quedan del color del muro y unos pocos, del otro.
  const otros = Array.from({ length: total }, () => (viejos ? azar() ** 3 : 0));
  /** Cuánto se corre la junta que va antes de cada uno, en partes de su largo. */
  const corridas = Array.from({ length: total }, () => (viejos ? (azar() - 0.5) * 0.4 : 0));
  const punto = Math.max(largo, ancho) / lado;
  const oscura = viejos ? 0.62 : JUNTA_DE_LADRILLO;
  const pintor: Pintor = (u, v, tinta) => {
    const fila = Math.min(Math.floor(v / deAncho), hiladas - 1);
    const corrida = u / deLargo + (fila % 2) / 2;
    const cual = (i: number) => fila * porHilada + (((i % porHilada) + porHilada) % porHilada);
    const cerca = Math.round(corrida);
    const junto = corrida - cerca - (corridas[cual(cerca)] ?? 0);
    const mio = cual(junto < 0 ? cerca - 1 : cerca);
    const lejos = Math.min(Math.abs(junto) * deLargo, alMultiplo(v, deAncho));
    tinta.claridad = mezclar(tonos[mio] ?? 1, oscura, cubrir(lejos, junta, punto));
    tinta.otro = otros[mio] ?? 0;
  };
  return { largo, ancho, pintor };
}

/** El costado de un bordillo: una tapa que sobresale y su sombra sobre la base. */
function pintarMoldura({ alto, tapa }: Extract<Dibujo, { tipo: 'moldura' }>) {
  // De arriba hacia abajo. El filo queda gastado, del color de encima.
  const pintor: Pintor = (_, v, tinta) => {
    const enLaTapa = v < tapa;
    tinta.claridad = enLaTapa ? 1 : mezclar(0.6, 1, Math.min((v - tapa) / 0.07, 1));
    tinta.otro = enLaTapa ? Math.min(v / 0.03, 1) : 1;
  };
  return { largo: 1, ancho: alto, eje: 0, pintor };
}

/** Metros de cada mancha en que se borra la pintura. */
const PELADA = 0.35;

/** Pintura gastada a parches: donde ya no queda, se ve la calzada. */
function pintarRayas(
  { ancho, cada, rayas, gasto }: Extract<Dibujo, { tipo: 'rayas' }>,
  lado: number,
) {
  const [alLargo, alAncho] = [cada, ancho].map((metros) => Math.max(1, Math.ceil(metros / PELADA)));
  const azar = crearAzar(1, 'rayas', '');
  const peladas = Array.from({ length: (alLargo ?? 1) * (alAncho ?? 1) }, () => azar());
  /** Entre cuatro parches, para que el desgaste no se vea en cuadros. */
  const peladaEn = (u: number, v: number) => {
    const [i, j] = [(u / cada) * (alLargo ?? 1), (v / ancho) * (alAncho ?? 1)];
    const [a, b] = [Math.floor(i), Math.floor(j)];
    const una = (di: number, dj: number) =>
      peladas[((b + dj) % (alAncho ?? 1)) * (alLargo ?? 1) + ((a + di) % (alLargo ?? 1))] ?? 0;
    return mezclar(
      mezclar(una(0, 0), una(1, 0), i - a),
      mezclar(una(0, 1), una(1, 1), i - a),
      j - b,
    );
  };
  const [porLargo, porAncho] = [cada / lado, ancho / lado];
  const pintor: Pintor = (u, v, tinta) => {
    tinta.claridad = 1;
    tinta.otro = 0;
    for (const { entre, pinta } of rayas) {
      const aLoAncho = cubrir(
        Math.abs(v - (entre[0] + entre[1]) / 2),
        entre[1] - entre[0],
        porAncho,
      );
      const aLoLargo = pinta >= cada ? 1 : cubrir(Math.abs(u - pinta / 2), pinta, porLargo);
      tinta.otro = Math.max(tinta.otro, aLoAncho * aLoLargo);
    }
    if (tinta.otro === 0) return;
    const queda = Math.min(Math.max((peladaEn(u, v) - gasto) * 5 + 0.5, 0), 1);
    tinta.otro *= 0.25 + 0.65 * queda;
  };
  return { largo: cada, ancho, eje: 0.5, pintor };
}

/** Rayas cortas en todas las direcciones, unas más claras que otras. */
function pintarCesped(lado: number): Muestra {
  const azar = crearAzar(1, 'cesped', '');
  const datos = new Uint8Array(lado * lado * 2);
  for (let i = 0; i < datos.length; i += 2) datos[i] = NEUTRO * 0.82;
  const punto = LADO_DE_CESPED / lado;
  // La hoja que se sale por un borde sigue por el otro.
  const dentro = (donde: number) => (Math.floor(donde) + lado) % lado;
  const hojas = HOJAS_POR_METRO * LADO_DE_CESPED ** 2;
  for (let i = 0; i < hojas; i++) {
    const [x, z, angulo] = [azar() * lado, azar() * lado, azar() * Math.PI * 2];
    const tono = NEUTRO * (0.62 + azar() * 0.75);
    const pasos = (0.03 + azar() * 0.05) / punto;
    for (let paso = 0; paso < pasos; paso++) {
      const a = dentro(x + Math.cos(angulo) * paso);
      const b = dentro(z + Math.sin(angulo) * paso);
      datos[(b * lado + a) * 2] = tono;
    }
  }
  return { largo: LADO_DE_CESPED, ancho: LADO_DE_CESPED, datos };
}
