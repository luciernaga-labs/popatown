// Adaptado de Bogotown (dist/vida.js), © 2026 Julián Núñez y colaboradores. MIT: apps/juego/public/licencias/bogotown.txt
import { crearAzar } from '../azar/azar.ts';
import type { Ciudad, Gente, Personaje } from '../ciudad/contrato.ts';
import type { Punto } from '../mapa/proyeccion.ts';
import { LARGO_MINIMO, lejosDe, type Ruta } from './rutas.ts';
import type { Sitio } from './sitio.ts';

export interface Persona {
  readonly id: string;
  /** Clave en `Gente.personajes`. */
  readonly personaje: string;
  readonly recorrido: Ruta | Sitio;
}

/** Quien va y vuelve por una ruta. */
export interface Caminante extends Persona {
  readonly recorrido: Ruta;
  /** En metros por segundo. */
  readonly velocidad: number;
  /** De 0 a 2: en qué parte de la ida y vuelta arranca. */
  readonly fase: number;
  /** Quienes tienen el mismo van juntos. */
  readonly grupo?: string;
  /** Clave en `Ciudad.modelos` del carrito que empuja. */
  readonly empuja?: string;
  /** Clave en `Ciudad.negocios`: solo sale mientras abre. */
  readonly negocio?: string;
  /** Trabaja ahí, haya la gente que haya. */
  readonly atiende?: true;
}

export interface Lugar {
  readonly x: number;
  /** Altura de los pies, en metros. */
  readonly y: number;
  readonly z: number;
  /** En radianes: 0 es el norte y crece hacia el oriente. */
  readonly rumbo: number;
  /** De 0 a 1: 0 es quieto y 1 es a su velocidad. */
  readonly ritmo: number;
}

/** En metros por segundo. */
const VELOCIDAD_MINIMA = 1.03;
const VELOCIDAD_MAXIMA = 1.51;
/** Metros antes de cada punta en los que frena para devolverse, y después en los que arranca. Da para unos tres pasos. */
const FRENADO = 1;

/** Metros entre dos rutas ocupadas. Como nunca se cruzan, nadie atraviesa a nadie. */
const SEPARACION = 0.8;
/** Medidas que salen de sumar y restar no dan exactas. */
const HOLGURA = 1e-6;
/** Metros entre los carriles de quienes van juntos, a lo sumo. */
const AL_LADO = 1.2;
/** Metros entre una fila y la de atrás, y lo que cada uno puede adelantarse a su vecino. */
const FILA = 1.35;
const DESFASE = 0.35;
/** Qué parte sale sola, de a dos, de a tres y así. En las fotos van de uno a nueve; es estimado. */
const GRUPOS = [0.42, 0.28, 0.12, 0.1, 0.04, 0.04];
/** En un andén angosto solo caben de a uno o en pareja, uno detrás del otro. */
const EN_ANDEN = 2;
/** Metros entre un grupo y el que lo sigue por el mismo andén. */
const SEGUIDOS = 6;
/** Metros: con más grupos en fila, cada uno se devolvería demasiado pronto. */
const PASEO_MINIMO = 22;
/** Andenes de una calle. */
const LADOS = 2;

/**
 * Reparte gente por las rutas, a lo sumo un grupo en cada una. Quienes van juntos toman las rutas de
 * al lado y hacen dos filas si no caben en una, siempre al mismo paso. La misma semilla da siempre las mismas personas.
 */
export function poblar({ gente }: Ciudad, rutas: readonly Ruta[], semilla: number): Caminante[] {
  return gente
    ? repartir(gente, rutas, semilla, {
        densidadEn: () => gente.densidad,
        ocupadas: [],
        maximo: GRUPOS.length,
      })
    : [];
}

/**
 * Gente sola o en pareja por las rutas de unos andenes: cada vez menos, hasta que `Gente.andenes` dice que
 * ya no hay. En un andén angosto nadie puede cruzarse: varios grupos comparten la ruta uno detrás de otro.
 * Deja libre por donde van los `otros`.
 */
export function poblarAndenes(
  { gente }: Ciudad,
  rutas: readonly Ruta[],
  semilla: number,
  otros: readonly Caminante[],
): Caminante[] {
  if (!gente?.andenes) return [];
  const { alcance, densidad } = gente.andenes;
  const densidadEn = ({ desde, hasta, carriles = LADOS }: Ruta) => {
    const lejos = Math.hypot((desde.x + hasta.x) / 2, (desde.z + hasta.z) / 2);
    const falta = (alcance - lejos) / (alcance - gente.alcance);
    // Entre todos los carriles de una calle peatonal va la misma gente que en sus dos andenes.
    return densidad * Math.min(Math.max(falta, 0), 1) * (LADOS / carriles);
  };
  const ocupadas = otros.map(({ recorrido }) => recorrido);
  return repartir(gente, rutas, semilla, { densidadEn, ocupadas, maximo: EN_ANDEN, enFila: true });
}

function repartir(
  gente: Gente,
  rutas: readonly Ruta[],
  semilla: number,
  reparto: {
    readonly densidadEn: (ruta: Ruta) => number;
    readonly ocupadas: readonly Ruta[];
    /** Un grupo más grande sale convertido en una persona sola. */
    readonly maximo: number;
    /** Si por una ruta sola pueden ir varios grupos. */
    readonly enFila?: boolean;
  },
): Caminante[] {
  const { densidadEn, maximo, enFila = false } = reparto;
  // El id sale del sitio y no del orden: una ruta nueva solo cambia a la gente que tiene cerca.
  const candidatas = rutas
    .map((ruta) => {
      const { desde, hasta, largo } = ruta;
      const puntas = [desde.x, desde.z, hasta.x, hasta.z];
      const id = `persona-${puntas.map((valor) => valor.toFixed(1)).join(',')}`;
      const grupos = (largo * densidadEn(ruta)) / 100 - crearAzar(semilla, 'cantidad', id)();
      return { id, ruta, grupos: Math.ceil(grupos), turno: crearAzar(semilla, 'orden', id)() };
    })
    .sort((a, b) => a.turno - b.turno);
  const ocupadas = [...reparto.ocupadas];
  const libre = (ruta: Ruta) =>
    ocupadas.every(
      (otra) =>
        // Quien va por el puente pasa por encima de quien va por debajo.
        otra.enPuente !== ruta.enPuente || separacion(ruta, otra) >= SEPARACION - HOLGURA,
    );

  const caminantes: Caminante[] = [];
  for (const { id, ruta, grupos } of candidatas) {
    if (grupos <= 0 || !libre(ruta)) continue;
    const velocidad =
      VELOCIDAD_MINIMA +
      crearAzar(semilla, 'velocidad', id)() * (VELOCIDAD_MAXIMA - VELOCIDAD_MINIMA);
    const fase = crearAzar(semilla, 'fase', id)() * 2;
    const tamanoDe = (suId: string) => {
      const quieren = escogerTamano(crearAzar(semilla, 'compañía', suId)());
      return quieren > maximo ? 1 : quieren;
    };
    if (enFila && !ruta.carriles) {
      ocupadas.push(ruta);
      for (const { grupo, recorrido, seAdelanta } of formarFila(ruta, id, grupos, tamanoDe)) {
        // Cada grupo se devuelve en otro momento. Solo se adelanta lo que no alcanza a tocar al vecino.
        const suerte = crearAzar(semilla, 'adelanto', grupo)() - 0.5;
        const suFase = fase + (suerte * seAdelanta) / recorrido[0].largo;
        for (const [i, suyo] of recorrido.entries()) {
          const suId = i === 0 ? grupo : `${grupo}-${i + 1}`;
          caminantes.push({
            id: suId,
            personaje: escoger(gente.personajes, semilla, suId),
            recorrido: suyo,
            velocidad,
            fase: suFase,
            ...(recorrido.length > 1 ? { grupo } : {}),
          });
        }
      }
      continue;
    }
    const cuantos = tamanoDe(id);
    const { caminos, ocupa } = acompanar(ruta, { rutas, libre }, cuantos, (i) =>
      crearAzar(semilla, 'desfase', `${id}-${i}`)(),
    );
    ocupadas.push(...ocupa);
    for (const [i, recorrido] of caminos.entries()) {
      const suId = i === 0 ? id : `${id}-${i + 1}`;
      const personaje = escoger(gente.personajes, semilla, suId);
      const grupo = caminos.length > 1 ? { grupo: id } : {};
      caminantes.push({ id: suId, personaje, recorrido, velocidad, fase, ...grupo });
    }
  }
  return caminantes;
}

/**
 * Reparte una ruta entre grupos que van uno detrás de otro. Todos caminan lo mismo y al mismo paso, cada
 * uno en su pedazo: por eso ninguno alcanza al de adelante, ni al devolverse.
 */
function formarFila(
  ruta: Ruta,
  id: string,
  grupos: number,
  tamanoDe: (grupo: string) => number,
): {
  readonly grupo: string;
  readonly recorrido: readonly [Ruta, ...Ruta[]];
  readonly seAdelanta: number;
}[] {
  const { desde, hasta, largo } = ruta;
  const caben = 1 + Math.max(Math.floor((largo - PASEO_MINIMO - FILA) / SEGUIDOS), 0);
  const cuantos = Math.min(grupos, caben);
  const conPareja = largo >= LARGO_MINIMO + FILA;
  const fila = Array.from({ length: cuantos }, (_, i) => {
    const grupo = i === 0 ? id : `${id}/${i + 1}`;
    return { grupo, desdeAhi: i * SEGUIDOS, pareja: conPareja && tamanoDe(grupo) > 1 };
  });
  const ultimo = fila.at(-1);
  const camina = largo - (ultimo ? ultimo.desdeAhi + (ultimo.pareja ? FILA : 0) : 0);
  const recortar = (inicio: number): Ruta => {
    const punto = (t: number) => ({
      x: desde.x + ((hasta.x - desde.x) * t) / largo,
      z: desde.z + ((hasta.z - desde.z) * t) / largo,
    });
    return { ...ruta, desde: punto(inicio), hasta: punto(inicio + camina), largo: camina };
  };
  return fila.map(({ grupo, desdeAhi, pareja }) => ({
    grupo,
    recorrido: [recortar(desdeAhi), ...(pareja ? [recortar(desdeAhi + FILA)] : [])],
    seAdelanta: cuantos > 1 ? SEGUIDOS - FILA - SEPARACION : 0,
  }));
}

function escogerTamano(suerte: number): number {
  let suma = 0;
  const i = GRUPOS.findIndex((parte) => {
    suma += parte;
    return suerte < suma;
  });
  return i < 0 ? 1 : i + 1;
}

/**
 * El camino de cada uno del grupo, y las rutas que ocupan entre todos. Los caminos miden lo mismo y
 * cada uno va corrido frente a los demás: así avanzan y se devuelven sin perder su lugar.
 */
function acompanar(
  ruta: Ruta,
  otras: { readonly rutas: readonly Ruta[]; readonly libre: (ruta: Ruta) => boolean },
  cuantos: number,
  suerte: (i: number) => number,
): { readonly caminos: readonly Ruta[]; readonly ocupa: readonly Ruta[] } {
  const solo = { caminos: [ruta], ocupa: [ruta] };
  if (cuantos === 1) return solo;
  const { desde, hasta, largo, nivel } = ruta;
  const [ux, uz] = [(hasta.x - desde.x) / largo, (hasta.z - desde.z) / largo];
  /** Cuánto avanza un punto a lo largo de la ruta y cuánto se aparta de ella. */
  const medir = ({ x, z }: Punto) => {
    const [dx, dz] = [x - desde.x, z - desde.z];
    return { avance: dx * ux + dz * uz, lado: dz * ux - dx * uz };
  };
  const recortar = (lado: number, inicio: number, fin: number): Ruta => {
    const punto = (t: number) => ({
      x: desde.x + ux * t - uz * lado,
      z: desde.z + uz * t + ux * lado,
    });
    return { ...ruta, desde: punto(inicio), hasta: punto(fin), largo: fin - inicio };
  };

  const minimo = LARGO_MINIMO + FILA + DESFASE;
  const lados = [0];
  let [inicio, fin] = [0, largo];
  const vecinas = otras.rutas
    .filter((otra) => otra !== ruta && otra.nivel === nivel)
    .map((otra) => ({ otra, a: medir(otra.desde), b: medir(otra.hasta) }))
    .filter(({ a, b }) => Math.abs(a.lado - b.lado) < 0.01)
    .sort((una, otra) => Math.abs(una.a.lado) - Math.abs(otra.a.lado));
  for (const { otra, a, b } of vecinas) {
    if (lados.length >= (cuantos <= 3 ? cuantos : Math.ceil(cuantos / 2))) break;
    const cerca = Math.min(...lados.map((lado) => Math.abs(lado - a.lado)));
    if (cerca < SEPARACION - HOLGURA || cerca > AL_LADO) continue;
    const desdeAhi = Math.max(inicio, Math.min(a.avance, b.avance));
    const hastaAhi = Math.min(fin, Math.max(a.avance, b.avance));
    if (hastaAhi - desdeAhi < minimo) continue;
    // De última: es la pregunta más lenta.
    if (!otras.libre(otra)) continue;
    [inicio, fin] = [desdeAhi, hastaAhi];
    lados.push(a.lado);
  }
  const caben = fin - inicio < minimo ? lados.length : lados.length * 2;
  const total = Math.min(cuantos, caben);
  if (total === 1) return solo;

  const corridos = Array.from({ length: total }, (_, i) => {
    const columna = i % lados.length;
    return {
      lado: lados[columna] ?? 0,
      corrido: Math.floor(i / lados.length) * FILA + suerte(columna) * DESFASE,
    };
  });
  const maximo = Math.max(...corridos.map(({ corrido }) => corrido));
  return {
    caminos: corridos.map(({ lado, corrido }) =>
      recortar(lado, inicio + corrido, fin - maximo + corrido),
    ),
    ocupa: lados.map((lado) => recortar(lado, inicio, fin)),
  };
}

/** Metros entre los dos puntos más cercanos de dos rutas. */
function separacion(a: Ruta, b: Ruta): number {
  const lado = ({ desde, hasta }: Ruta, { x, z }: Punto) =>
    Math.sign((hasta.x - desde.x) * (z - desde.z) - (hasta.z - desde.z) * (x - desde.x));
  const seCruzan = lado(a, b.desde) !== lado(a, b.hasta) && lado(b, a.desde) !== lado(b, a.hasta);
  if (seCruzan) return 0;
  return Math.min(
    lejosDe(a, b.desde),
    lejosDe(a, b.hasta),
    lejosDe(b, a.desde),
    lejosDe(b, a.hasta),
  );
}

/** Quien va solo es un grupo de uno. */
export function agrupar<Alguien extends Persona & { readonly grupo?: string }>(
  personas: readonly Alguien[],
): (readonly [Alguien, ...Alguien[]])[] {
  const grupos = new Map<string, [Alguien, ...Alguien[]]>();
  for (const persona of personas) {
    const { id, grupo = id } = persona;
    const juntos = grupos.get(grupo);
    if (juntos) juntos.push(persona);
    else grupos.set(grupo, [persona]);
  }
  return [...grupos.values()];
}

/** Deja a lo sumo `tope` personas, siempre las mismas para cada semilla. Un grupo sale completo o no sale. */
export function limitar<Alguien extends Persona & { readonly grupo?: string }>(
  personas: readonly Alguien[],
  tope: number,
  semilla: number,
): Alguien[] {
  const turnos = agrupar(personas)
    .map((quienes) => {
      const [{ id, grupo = id }] = quienes;
      return { quienes, turno: crearAzar(semilla, 'turno', grupo)() };
    })
    .sort((a, b) => a.turno - b.turno);
  const elegidas = new Set<Alguien>();
  for (const { quienes } of turnos) {
    if (elegidas.size + quienes.length > tope) continue;
    for (const quien of quienes) elegidas.add(quien);
  }
  return personas.filter((persona) => elegidas.has(persona));
}

/**
 * Sorteo por peso en el que cada personaje saca su propio número y gana el menor. Así, uno nuevo solo
 * toma a los que le gana: los demás se quedan como estaban.
 */
export function escoger(
  personajes: Readonly<Record<string, Pick<Personaje, 'peso'>>>,
  semilla: number,
  id: string,
): string {
  let ganador = '';
  let menor = Number.POSITIVE_INFINITY;
  for (const [clave, { peso }] of Object.entries(personajes)) {
    const turno = -Math.log(1 - crearAzar(semilla, `personaje ${clave}`, id)()) / peso;
    if (turno < menor) {
      menor = turno;
      ganador = clave;
    }
  }
  return ganador;
}

/** Dónde va alguien en ese segundo. No guarda nada: se puede preguntar por cualquier momento. */
export function dondeEsta({ recorrido, velocidad, fase }: Caminante, segundos: number): Lugar {
  const { desde, hasta, largo, nivel } = recorrido;
  const total = fase + (segundos * velocidad) / largo;
  // También sirve para segundos negativos: el paso pregunta un poco antes y un poco después.
  const vuelta = total - Math.floor(total / 2) * 2;
  // De 0 a 1 es la ida, y de 1 a 2 la vuelta.
  const avance = 1 - Math.abs(1 - vuelta);
  const alInicio = avance < 0.5;
  const hastaLaPunta = Math.min(avance, 1 - avance) * largo;
  const ritmo = Math.min(1, hastaLaPunta / FRENADO);
  // Con este corrimiento la velocidad baja parejo hasta cero en la punta, y nunca salta.
  const freno = ((FRENADO / 2) * (1 - ritmo) ** 2) / largo;
  const parte = avance + (alInicio ? freno : -freno);

  const yendo = vuelta < 1;
  const rumbo = Math.atan2(hasta.x - desde.x, desde.z - hasta.z);
  // Gira mientras frena y arranca: en la punta va por la mitad del giro.
  const llegando = yendo !== alInicio;
  const giro = suavizar(llegando ? (1 - ritmo) / 2 : (1 + ritmo) / 2);
  const antes = alInicio ? Math.PI : 0;
  return {
    x: desde.x + (hasta.x - desde.x) * parte,
    y: nivel,
    z: desde.z + (hasta.z - desde.z) * parte,
    rumbo: rumbo + antes + giro * Math.PI,
    ritmo,
  };
}

export const suavizar = (t: number) => t * t * (3 - 2 * t);

/** El mismo ángulo, entre -π y π: por el lado más corto. */
export const giroCorto = (angulo: number) => Math.atan2(Math.sin(angulo), Math.cos(angulo));
