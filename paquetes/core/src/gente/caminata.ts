// Adaptado de Bogotown (dist/vida.js), © 2026 Julián Núñez y colaboradores. MIT: apps/juego/public/licencias/bogotown.txt
import { rumboA } from '../mapa/medir.ts';
import type { Punto } from '../mapa/proyeccion.ts';
import { type Caminante, type Lugar, suavizar } from './persona.ts';
import type { Margen, Ruta } from './rutas.ts';

/** Cómo va alguien en un momento. */
export interface Andar {
  /** Metros que lleva desde el segundo cero, sin contar los que estuvo quieto. Nunca baja. */
  readonly metros: number;
  /** De 0 a 1: 0 es quieto y 1 es a su velocidad. */
  readonly ritmo: number;
  /** De 0 a 1: cuánto está de pie y quieto, mirando a los lados antes de devolverse. */
  readonly espera: number;
}

/** Metros antes de cada punta en los que frena, y después en los que arranca. Da para unos tres pasos. */
const FRENADO = 1.2;
/** Lo mismo en una ruta recta, donde voltea mientras frena. */
const FRENADO_RECTO = 1;
/** Segundos que se queda mirando antes de devolverse, y los que tarda en quedarse quieto. */
const ESPERA = 3.4;
const SE_AQUIETA = 0.5;
/** Metros a cada lado del centro de la media vuelta: la da caminando, no sobre su eje. */
const MEDIA_VUELTA = 0.3;
/** Metros en los que se abre antes de darla. */
const SE_ABRE = 3;
/**
 * Metros que alguien se adelanta y se atrasa frente a su paso, y cada cuántos segundos: así no van todos como en un
 * desfile, y nadie alcanza al de adelante.
 */
const VAIVEN = { metros: 1.4, cada: 41 };
/** Metros a cada lado con los que se sabe hacia dónde va la línea. */
const MIRA = 0.45;

const mezclar = (a: number, b: number, parte: number) => a + (b - a) * parte;

/** Un punto de la línea y hacia dónde sigue. Por fuera de una línea abierta, sigue derecho. */
function enLinea({ linea, largo, desde, hasta }: Ruta, metros: number): Punto {
  const puntos = linea?.puntos ?? [desde, hasta];
  const n = puntos.length;
  const cada = largo / (linea?.cerrada ? n : n - 1);
  const parte = metros / cada;
  const i = linea?.cerrada ? Math.floor(parte) : Math.min(Math.max(Math.floor(parte), 0), n - 2);
  const a = puntos[linea?.cerrada ? ((i % n) + n) % n : i] ?? desde;
  const b = puntos[linea?.cerrada ? (((i + 1) % n) + n) % n : i + 1] ?? hasta;
  return { x: mezclar(a.x, b.x, parte - i), z: mezclar(a.z, b.z, parte - i) };
}

/** Cuánto puede correrse a cada lado quien va a esos metros. */
function margenEn({ linea, largo }: Ruta, metros: number): Margen | undefined {
  if (!linea) return undefined;
  const { margenes, cerrada } = linea;
  const n = margenes.length;
  const i = Math.round((metros / largo) * (cerrada ? n : n - 1));
  return margenes[cerrada ? ((i % n) + n) % n : Math.min(Math.max(i, 0), n - 1)];
}

/** Lo que va a la derecha sin salirse del andén. */
function apartarse(ruta: Ruta, metros: number, lado: number): number {
  if (!ruta.linea || lado === 0) return 0;
  // Entre dos puntos cambia parejo: los márgenes van a saltos.
  const cada = 1;
  const k = Math.floor(metros / cada);
  const en = (m: number) => {
    const { izquierda = 0, derecha = 0 } = margenEn(ruta, m) ?? {};
    return Math.min(Math.max(lado, -izquierda), derecha);
  };
  return mezclar(en(k * cada), en((k + 1) * cada), metros / cada - k);
}

/** Metros de una media vuelta y el camino que sigue. En los dos sentidos mide lo mismo. */
const ARCO = Math.PI * MEDIA_VUELTA;
const medirIda = ({ largo }: Ruta) => largo + ARCO;

/** Cuánto se abre para dar la media vuelta: menos si el andén es angosto. */
function radioEn(ruta: Ruta, metros: number, lado: number): number {
  const { izquierda = 0, derecha = 0 } = margenEn(ruta, metros) ?? {};
  // Igual para los dos de una pareja: si uno se abriera más, se tocarían.
  const suyo = Math.abs(apartarse(ruta, metros, lado));
  return Math.max(Math.min(MEDIA_VUELTA, izquierda - suyo, derecha - suyo), 0.04);
}

/** Segundos en caminar eso de quieto a quieto. */
const tardaEn = (metros: number, velocidad: number) => (metros + FRENADO * 2) / velocidad;

export function comoVa(
  { recorrido, velocidad, fase, vaiven = 0 }: Caminante,
  segundos: number,
): Andar {
  const { linea, largo } = recorrido;
  if (linea?.cerrada) {
    const w = (Math.PI * 2) / VAIVEN.cada;
    const angulo = segundos * w + vaiven;
    return {
      metros: fase * largo + segundos * velocidad + VAIVEN.metros * Math.sin(angulo),
      ritmo: 1 + (VAIVEN.metros * w * Math.cos(angulo)) / velocidad,
      espera: 0,
    };
  }
  if (!linea) return { metros: fase * largo + segundos * velocidad, ritmo: 1, espera: 0 };
  const ida = medirIda(recorrido);
  const camina = tardaEn(ida, velocidad);
  const turno = camina + ESPERA;
  const total = segundos + fase * turno;
  const veces = Math.floor(total / turno);
  const t = total - veces * turno;
  const alBorde = Math.min(t, camina - t);
  const frena = (2 * FRENADO) / velocidad;
  const ritmo = Math.min(Math.max(alBorde / frena, 0), 1);
  const desdeElBorde = ritmo < 1 ? FRENADO * ritmo ** 2 : FRENADO + (alBorde - frena) * velocidad;
  const quieto = Math.min(t - camina, turno - t) / SE_AQUIETA;
  return {
    metros: veces * ida + (t < camina / 2 ? desdeElBorde : ida - desdeElBorde),
    ritmo,
    espera: suavizar(Math.min(Math.max(quieto, 0), 1)),
  };
}

/** Dónde queda quien lleva esos metros. */
export function lugarA(
  { recorrido, lado = 0 }: Caminante,
  metros: number,
  suRitmo?: number,
): Lugar {
  const { linea, largo, nivel } = recorrido;
  if (!linea) return irYVolver(recorrido, metros);
  const ida = linea.cerrada ? 0 : medirIda(recorrido);
  const veces = linea.cerrada ? 0 : Math.floor(metros / ida);
  const camino = metros - veces * ida;
  const ritmo =
    suRitmo ??
    (linea.cerrada ? 1 : Math.min(Math.sqrt(Math.min(camino, ida - camino) / FRENADO), 1));
  const poner = (en: number, sentido: 1 | -1, corrido: number): Lugar => {
    const { x, z } = enLinea(recorrido, en);
    const [a, b] = [enLinea(recorrido, en - MIRA), enLinea(recorrido, en + MIRA)];
    const rumbo = rumboA(a, b) + (sentido < 0 ? Math.PI : 0);
    return {
      x: x + Math.cos(rumbo) * corrido,
      y: nivel,
      z: z + Math.sin(rumbo) * corrido,
      rumbo,
      ritmo,
    };
  };
  if (linea.cerrada) return poner(metros, 1, apartarse(recorrido, metros, lado));
  const sentido = veces % 2 === 0 ? 1 : -1;
  const [sale, llega] = sentido > 0 ? [0, largo] : [largo, 0];
  // Cada ida empieza por la media vuelta.
  if (camino < ARCO) {
    const centro = poner(sale, sentido, apartarse(recorrido, sale, lado) * sentido);
    const radio = radioEn(recorrido, sale, lado);
    const rumbo = centro.rumbo + Math.PI - camino / MEDIA_VUELTA;
    return {
      ...centro,
      x: centro.x + Math.cos(rumbo) * radio,
      z: centro.z + Math.sin(rumbo) * radio,
      rumbo,
    };
  }
  const avance = camino - ARCO;
  // De ahí vuelve a la mitad del andén, y al llegar se abre otra vez.
  const abierto = (metros: number, punta: number) =>
    (1 - suavizar(Math.min(metros / SE_ABRE, 1))) * radioEn(recorrido, punta, lado);
  const radio = abierto(avance, sale) + abierto(largo - avance, llega);
  const en = sale + avance * sentido;
  return poner(en, sentido, apartarse(recorrido, en, lado) * sentido + radio);
}

/** Qué parte de su paso da en la punta, parándose: los pies quedan casi juntos. */
const PASITO = 0.3;

/**
 * Los pasos de alguien por su ruta. Salen de los metros y no del tiempo: así el pie que pisó no se mueve aunque la
 * persona se adelante, se atrase o se quede quieta. Al parar son más cortos, y queda con los dos pies en el piso.
 */
export function pasosDe({ recorrido }: Caminante, zancada: number) {
  if (!recorrido.linea || recorrido.linea.cerrada)
    return {
      zancada,
      cicloEn: (metros: number) => metros / zancada,
      metrosEn: (ciclo: number) => ciclo * zancada,
    };
  const ida = medirIda(recorrido);
  const crece = 1 - PASITO;
  const alParar = (FRENADO / crece) * Math.log(1 / PASITO);
  /** Metros de ida si todos los pasos fueran enteros. */
  const enteros = ida - 2 * FRENADO + 2 * alParar;
  const medios = Math.max(Math.round((2 * enteros) / zancada), 1);
  const suya = (2 * enteros) / medios;
  const estirar = (metros: number) =>
    metros < FRENADO
      ? (FRENADO / crece) * Math.log((PASITO + (crece * metros) / FRENADO) / PASITO)
      : metros - FRENADO + alParar;
  const encoger = (metros: number) =>
    metros < alParar
      ? (FRENADO / crece) * PASITO * (Math.exp((crece * metros) / FRENADO) - 1)
      : metros - alParar + FRENADO;
  return {
    zancada: suya,
    cicloEn(metros: number) {
      const veces = Math.floor(metros / ida);
      const camino = metros - veces * ida;
      const va = camino < ida / 2 ? estirar(camino) : enteros - estirar(ida - camino);
      return (veces * medios) / 2 + 0.25 + va / suya;
    },
    metrosEn(ciclo: number) {
      const medio = (ciclo - 0.25) * 2;
      const veces = Math.floor(medio / medios);
      const va = ((medio - veces * medios) / 2) * suya;
      return veces * ida + (va < enteros / 2 ? encoger(va) : ida - encoger(enteros - va));
    },
  };
}

/** Dónde va alguien en ese segundo. No guarda nada: se puede preguntar por cualquier momento. */
export function dondeEsta(persona: Caminante, segundos: number): Lugar {
  const { metros, ritmo } = comoVa(persona, segundos);
  return lugarA(persona, metros, Math.min(ritmo, 1));
}

/** Hacia dónde va en ese segundo, y cuánto puede correrse a cada lado. */
export function alFrenteDe(persona: Caminante, lugar: Lugar, segundos: number): Ruta {
  const { recorrido, lado = 0 } = persona;
  const adelante = haciaAdelante(lugar);
  const { linea, largo } = recorrido;
  if (!linea) return adelante;
  const { metros } = comoVa(persona, segundos);
  const vuelta = linea.cerrada ? 0 : metros / medirIda(recorrido);
  const regresa = Math.floor(vuelta) % 2 !== 0;
  const avance = (vuelta - Math.floor(vuelta)) * largo;
  const en = linea.cerrada ? metros : regresa ? largo - avance : avance;
  const { izquierda = 0, derecha = 0 } = margenEn(recorrido, en) ?? {};
  const [aca, alla] = regresa ? [derecha, izquierda] : [izquierda, derecha];
  return {
    ...adelante,
    margen: { izquierda: Math.max(aca + lado, 0), derecha: Math.max(alla - lado, 0) },
    ...(recorrido.enPuente ? { enPuente: true } : {}),
  };
}

export const haciaAdelante = ({ x, y, z, rumbo }: Lugar): Ruta => ({
  tipo: 'ruta',
  desde: { x, z },
  hasta: { x: x + Math.sin(rumbo), z: z - Math.cos(rumbo) },
  largo: 1,
  nivel: y,
});

/** Por una ruta recta: frena en la punta, voltea y vuelve. */
function irYVolver({ desde, hasta, largo, nivel }: Ruta, metros: number): Lugar {
  const total = metros / largo;
  // También sirve para segundos negativos: el paso pregunta un poco antes y un poco después.
  const vuelta = total - Math.floor(total / 2) * 2;
  // De 0 a 1 es la ida, y de 1 a 2 la vuelta.
  const avance = 1 - Math.abs(1 - vuelta);
  const alInicio = avance < 0.5;
  const hastaLaPunta = Math.min(avance, 1 - avance) * largo;
  const ritmo = Math.min(1, hastaLaPunta / FRENADO_RECTO);
  // Con este corrimiento la velocidad baja parejo hasta cero en la punta, y nunca salta.
  const freno = ((FRENADO_RECTO / 2) * (1 - ritmo) ** 2) / largo;
  const parte = avance + (alInicio ? freno : -freno);

  const yendo = vuelta < 1;
  // Gira mientras frena y arranca: en la punta va por la mitad del giro.
  const llegando = yendo !== alInicio;
  const giro = suavizar(llegando ? (1 - ritmo) / 2 : (1 + ritmo) / 2);
  const antes = alInicio ? Math.PI : 0;
  return {
    x: desde.x + (hasta.x - desde.x) * parte,
    y: nivel,
    z: desde.z + (hasta.z - desde.z) * parte,
    rumbo: rumboA(desde, hasta) + antes + giro * Math.PI,
    ritmo,
  };
}
