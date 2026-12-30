import { crearAzar } from '../azar/azar.ts';
import type { Dibujo } from '../ciudad/contrato.ts';
import type { Pintor } from './dibujos.ts';

type Empedrado = Extract<Dibujo, { tipo: 'empedrado' }>;

/** Un número par: las hiladas van trabadas y la última se une con la primera. */
const HILADAS = 28;
const PIEDRAS_POR_HILADA = 26;
/** Cuánto se corre cada piedra de su sitio, en partes de su tamaño. Con más, unas se montan en otras. */
const DESORDEN = 0.28;
/** Cuánto le gana una piedra grande a sus vecinas: así salen de tamaños mezclados. */
const VENTAJA = 0.16;
/** Las más cafés toman hasta esta parte del color del mortero. */
const CAFE = 0.4;
/** En partes de la piedra: qué tanto se redondean sus puntas y hasta dónde baja su lomo hacia la junta. */
const RODADA = { redondez: 0.13, lomo: 0.32 };
const PARTIDA = { redondez: 0.035, lomo: 0.1 };
const CLARIDAD_DEL_BORDE = 0.72;
const CLARIDAD_DEL_LOMO = 1.14;

/**
 * El dibujo que se repite, con las mismas piezas que los demás pintores de pisos: cuánto mide y qué se
 * ve en cada punto. `lado` son los puntos de la textura.
 */
export function pintarEmpedrado(
  { largo: dePiedra, ancho: deAncho, junta, variacion, partida }: Empedrado,
  lado: number,
) {
  const { redondez, lomo: hastaElLomo } = partida ? PARTIDA : RODADA;
  /** Lo que cuenta una vecina más allá del lomo. Restarlo evita un salto cuando una entra o sale de las nueve. */
  const lejana = Math.exp(-hastaElLomo / redondez);
  const [largo, ancho] = [dePiedra * HILADAS, deAncho * PIEDRAS_POR_HILADA];
  const menor = Math.min(dePiedra, deAncho);
  const punto = Math.max(largo, ancho) / lado;
  const azar = crearAzar(1, 'empedrado', '');
  const corrido = () => (azar() * 2 - 1) * DESORDEN;
  const total = HILADAS * PIEDRAS_POR_HILADA;
  const corridos = Float64Array.from({ length: total * 2 }, corrido);
  const tonos = Float64Array.from({ length: total }, () => 1 + (azar() * 2 - 1) * variacion);
  const ventajas = Float64Array.from({ length: total }, () => (azar() - 0.5) * VENTAJA);
  // Al cubo: casi todas quedan grises y unas pocas, cafés.
  const cafes = Float64Array.from({ length: total }, () => azar() ** 3 * CAFE);
  /** Las nueve piedras de alrededor. Se reusan: hacer listas nuevas en cada punto tarda el doble. */
  const [enA, enB, lejos] = [new Float64Array(9), new Float64Array(9), new Float64Array(9)];

  /** Cuál de las nueve es la del punto, y cuál es en toda la muestra. */
  let mia = 0;
  let piedraMia = 0;
  const buscar = (a: number, b: number): void => {
    let cuantas = 0;
    const primera = Math.floor(a) - 1;
    for (let hilada = primera; hilada < primera + 3; hilada++) {
      const fila = vuelta(hilada, HILADAS);
      const traba = (fila % 2) / 2;
      const inicio = Math.floor(b - traba) - 1;
      for (let cual = inicio; cual < inicio + 3; cual++) {
        const piedra = fila * PIEDRAS_POR_HILADA + vuelta(cual, PIEDRAS_POR_HILADA);
        const suA = hilada + 0.5 + (corridos[piedra * 2] ?? 0);
        const suB = cual + 0.5 + traba + (corridos[piedra * 2 + 1] ?? 0);
        const da = suA - a;
        const db = suB - b;
        const distancia = da * da + db * db - (ventajas[piedra] ?? 0);
        enA[cuantas] = suA;
        enB[cuantas] = suB;
        lejos[cuantas] = distancia;
        if (cuantas === 0 || distancia < (lejos[mia] ?? 0)) {
          mia = cuantas;
          piedraMia = piedra;
        }
        cuantas++;
      }
    }
  };

  const pintor: Pintor = (u, v, tinta) => {
    // Medido en piedras y no en metros: así las alargadas se reparten como si fueran redondas.
    buscar(u / dePiedra, v / deAncho);
    const miA = enA[mia] ?? 0;
    const miB = enB[mia] ?? 0;
    const miLejos = lejos[mia] ?? 0;
    let suma = lejana;
    for (let otra = 0; otra < 9; otra++) {
      if (otra === mia) continue;
      const da = (enA[otra] ?? 0) - miA;
      const db = (enB[otra] ?? 0) - miB;
      const alMedio = ((lejos[otra] ?? 0) - miLejos) / (2 * Math.sqrt(da * da + db * db));
      if (alMedio < hastaElLomo) suma += Math.exp(-alMedio / redondez) - lejana;
    }
    /** Hasta la orilla de la piedra. Al sumar a todas las vecinas, las puntas salen redondas. */
    const alBorde = -redondez * Math.log(suma);
    const lomo = suave(alBorde / hastaElLomo);
    const claridad = mezclar(CLARIDAD_DEL_BORDE, CLARIDAD_DEL_LOMO, lomo) * (tonos[piedraMia] ?? 1);
    const tapa = Math.min(Math.max((junta / 2 - alBorde * menor) / punto + 0.5, 0), 1);
    tinta.claridad = mezclar(claridad, 1, tapa);
    tinta.otro = mezclar(cafes[piedraMia] ?? 0, 1, tapa);
  };
  return { largo, ancho, pintor };
}

const vuelta = (cual: number, total: number) => ((cual % total) + total) % total;
const mezclar = (a: number, b: number, parte: number) => a + (b - a) * parte;
const suave = (parte: number) => {
  const t = Math.min(Math.max(parte, 0), 1);
  return t * t * (3 - 2 * t);
};
