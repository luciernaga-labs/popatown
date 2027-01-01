import type { Ciudad, Paseo } from '../ciudad/contrato.ts';
import { rodea } from '../malla/poligonos.ts';
import type { Proyeccion, Punto } from '../mapa/proyeccion.ts';
import type { Arriba } from './arriba.ts';
import type { Choques } from './choques.ts';

/** Por dónde se entra a la ciudad. */
export type Llegada = Omit<Paseo, 'limite'>;

/** Metros de una casilla a la otra al buscar salida. Menos que dos veces el radio: así no salta un muro delgado. */
const CASILLA = 0.6;
/** Casillas que se miran antes de darse por encerrado. Alcanzan para salir del centro de una plaza. */
const CASILLAS = 40_000;
/** Metros al eje de una calle en los que ya se está en ella. */
const EN_LA_CALLE = 2;
/** Metros. Hasta dónde se busca otro sitio, y cada cuánto: fino al lado y grueso lejos. */
const BUSCAR_HASTA = 120;
const FINO = 0.5;
const GRUESO = 2;
const CAMBIA_A_GRUESO = 6;
/** Metros. Corrido menos que esto, es la misma esquina y se respeta la mirada. */
const MISMO_SITIO = 1;
/** Metros libres al frente con los que ya se ve algo, y hasta dónde se mira. */
const DESPEJADO = 6;
const A_LO_LEJOS = 40;
/** Grados entre una mirada y la siguiente. */
const CADA_MIRADA = 15;

/**
 * Corrige un sitio pedido desde afuera, del que no se puede uno fiar. Si está libre y de ahí se puede salir a la
 * calle, queda igual. Si no, da el más cercano que sí; y si no hay, falta. Si quedó lejos del pedido y contra un
 * muro, mira hacia lo más despejado.
 */
export function buscarLlegada(
  pedida: Llegada,
  { paseo, vias, edificios }: Pick<Ciudad, 'paseo' | 'vias' | 'edificios'>,
  { aMetros, aCoordenada }: Proyeccion,
  choques: Choques,
  arriba: Arriba | undefined,
  radio: number,
): Llegada | undefined {
  const { arriba: pideArriba, ...resto } = pedida;
  const limite = paseo?.limite?.map(aMetros);
  const adentro = (en: Punto) => !limite || rodea(limite, en);
  const quiere = aMetros(pedida.desde);
  if (
    pideArriba &&
    arriba?.quedaArriba(quiere, true) &&
    arriba.choques.cabe(quiere, radio) &&
    adentro(quiere)
  ) {
    return pedida;
  }

  const calles = sembrar(vias, aMetros);
  const casas = edificios.map(({ contorno }) => contorno.map(aMetros));
  const enLaCalle = (en: Punto) =>
    (calles.get(claveDe(en, EN_LA_CALLE)) ?? []).some(
      (punto) => Math.hypot(punto.x - en.x, punto.z - en.z) < EN_LA_CALLE,
    ) && !casas.some((casa) => rodea(casa, en));
  /** De aquí ya se sabe que no hay salida. */
  const encerradas = new Set<string>();
  const haySalida = (desde: Punto): boolean => {
    const vistas = new Set([claveDe(desde, CASILLA)]);
    const cola = [desde];
    for (let i = 0; i < cola.length && i < CASILLAS; i++) {
      const en = cola[i] ?? desde;
      if (enLaCalle(en)) return true;
      for (const [dx, dz] of VECINAS) {
        const otra = { x: en.x + dx * CASILLA, z: en.z + dz * CASILLA };
        const clave = claveDe(otra, CASILLA);
        if (vistas.has(clave) || !choques.cabe(otra, radio)) continue;
        vistas.add(clave);
        cola.push(otra);
      }
    }
    for (const clave of vistas) encerradas.add(clave);
    return false;
  };
  const sirve = (en: Punto) =>
    adentro(en) &&
    choques.cabe(en, radio) &&
    !encerradas.has(claveDe(en, CASILLA)) &&
    haySalida(en);

  const centro = limite && !adentro(quiere) ? alBorde(quiere, limite) : quiere;
  for (const en of alrededorDe(centro)) {
    if (!sirve(en)) continue;
    if (en === quiere) return resto;
    const llega = { ...resto, desde: aCoordenada(en) };
    const corrido = Math.hypot(en.x - quiere.x, en.z - quiere.z);
    return corrido < MISMO_SITIO ? llega : { ...llega, ...despejar(pedida, en, choques, radio) };
  }
  return undefined;
}

function despejar(
  { giro }: Llegada,
  en: Punto,
  choques: Choques,
  radio: number,
): Pick<Llegada, 'giro' | 'inclinacion'> | undefined {
  const libres = (grados: number) => {
    const rumbo = (grados * Math.PI) / 180;
    const hacia = {
      x: en.x + Math.sin(rumbo) * A_LO_LEJOS,
      z: en.z - Math.cos(rumbo) * A_LO_LEJOS,
    };
    return choques.alcance(en, hacia, radio);
  };
  if (libres(giro) >= DESPEJADO) return undefined;
  const miradas = Array.from({ length: 360 / CADA_MIRADA }, (_, i) => i * CADA_MIRADA);
  const mejor = miradas.reduce((a, b) => (libres(b) > libres(a) ? b : a));
  return { giro: mejor, inclinacion: 0 };
}

const VECINAS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
] as const;

const claveDe = ({ x, z }: Punto, lado: number) =>
  `${Math.round(x / lado)},${Math.round(z / lado)}`;

/** Puntos a lo largo de las calles con nombre y de los caminos de a pie, repartidos en casillas. */
function sembrar(vias: Ciudad['vias'], aMetros: Proyeccion['aMetros']): Map<string, Punto[]> {
  const casillas = new Map<string, Punto[]>();
  const abiertas = vias.filter(({ nombre, superficie }) => nombre ?? superficie);
  for (const { trazado } of abiertas) {
    const puntos = trazado.map(aMetros);
    for (const [i, a] of puntos.entries()) {
      const b = puntos[i + 1] ?? a;
      const veces = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z)));
      for (let j = 0; j < veces; j++) {
        const punto = { x: a.x + ((b.x - a.x) * j) / veces, z: a.z + ((b.z - a.z) * j) / veces };
        // En las vecinas también: el que pregunta puede estar al otro lado de la raya.
        for (const dx of [-1, 0, 1]) {
          for (const dz of [-1, 0, 1]) {
            const clave = claveDe(
              { x: punto.x + dx * EN_LA_CALLE, z: punto.z + dz * EN_LA_CALLE },
              EN_LA_CALLE,
            );
            const lista = casillas.get(clave);
            if (lista) lista.push(punto);
            else casillas.set(clave, [punto]);
          }
        }
      }
    }
  }
  return casillas;
}

/** El punto del borde más cercano. */
function alBorde(en: Punto, limite: readonly Punto[]): Punto {
  let mejor = en;
  let menor = Number.POSITIVE_INFINITY;
  let a = limite.at(-1);
  for (const b of limite) {
    if (a) {
      const [dx, dz] = [b.x - a.x, b.z - a.z];
      const parte = ((en.x - a.x) * dx + (en.z - a.z) * dz) / (dx * dx + dz * dz || 1);
      const t = Math.min(Math.max(parte, 0), 1);
      const punto = { x: a.x + dx * t, z: a.z + dz * t };
      const lejos = Math.hypot(punto.x - en.x, punto.z - en.z);
      if (lejos < menor) [menor, mejor] = [lejos, punto];
    }
    a = b;
  }
  return mejor;
}

/** El punto y, en vueltas cada vez más grandes, los que lo rodean. */
function* alrededorDe(centro: Punto): Generator<Punto> {
  yield centro;
  for (let lejos = FINO; lejos <= BUSCAR_HASTA; ) {
    const paso = lejos < CAMBIA_A_GRUESO ? FINO : GRUESO;
    const cuantos = Math.max(8, Math.ceil((2 * Math.PI * lejos) / (2 * paso)));
    for (let i = 0; i < cuantos; i++) {
      const giro = (i / cuantos) * 2 * Math.PI;
      yield { x: centro.x + Math.sin(giro) * lejos, z: centro.z - Math.cos(giro) * lejos };
    }
    lejos += paso;
  }
}
