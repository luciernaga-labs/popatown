// Preferir seguir derecho y suavizar las esquinas con tres puntos se adaptan de Bogotown (MIT). Ver CREDITOS.md.
import { crearAzar } from '../azar/azar.ts';
import type { Vehiculo } from '../ciudad/contrato.ts';
import type { Punto } from '../mapa/proyeccion.ts';
import type { Red, Tramo } from './red.ts';

/** Para mover los carros no hace falta saber cómo se ven. */
export type Vehiculos = Readonly<Record<string, Omit<Vehiculo, 'modelo'>>>;

/** Un vehículo en la calle. Son solo datos: se puede guardar y seguir después. */
export interface Carro {
  readonly id: number;
  /** Clave en `Ciudad.vehiculos`. */
  readonly vehiculo: string;
  /** Cuántas veces se le ha buscado sitio en la calle. */
  readonly viaje: number;
  /** Índices en `Red.tramos`. Sale de la semilla, el id y el viaje, y cambia si se desvía. */
  readonly ruta: readonly number[];
  /** Metros de la ruta que ya recorrió su centro. */
  readonly avance: number;
  /** Metros por segundo. */
  readonly marcha: number;
  /** Segundos que lleva detenido. Un empujón no los borra. */
  readonly quieto: number;
  /** Segundos que faltan para buscarle otro sitio. Mientras tanto no está en la calle. */
  readonly espera: number;
}

export interface Pose extends Punto {
  /** En radianes: 0 es el norte y crece hacia el oriente. */
  readonly rumbo: number;
}

/** Un tramo de una ruta y a cuántos metros de su inicio empieza. */
export interface Paso {
  readonly tramo: number;
  readonly inicio: number;
  readonly fin: number;
}

/** Un tramo por donde puede seguir una ruta. */
interface Opcion {
  readonly indice: number;
  readonly peso: number;
  /** Metros hasta salir del mapa. */
  readonly falta: number;
}

/** Metros. Desde ahí la ruta busca la salida, para que nadie dé vueltas sin fin. */
const PASEO_LARGO = 1500;
/** Cuánto pesa seguir derecho frente a doblar. */
const DERECHO = 3;
/** Coseno del giro que ya no cuenta como seguir derecho. */
const CASI_DERECHO = 0.7;
/** Metros antes y después de una esquina en que se reparte la curva. */
const CURVA = 4.5;

/** Escoge un camino desde un tramo hasta salir del mapa. */
export function trazarViaje(
  red: Red,
  semilla: number,
  id: number,
  viaje: number,
  desde: number,
): number[] {
  const azar = crearAzar(semilla, 'viaje', `${id}-${viaje}`);
  const ruta: number[] = [];
  let metros = 0;
  for (let actual: number | undefined = desde; actual !== undefined; ) {
    ruta.push(actual);
    const tramo: Tramo | undefined = red.tramos[actual];
    if (!tramo) break;
    metros += tramo.largo;
    const opciones: Opcion[] = tramo.siguientes.flatMap((indice) => {
      const otro = red.tramos[indice];
      if (!otro) return [];
      const derecho = tramo.rumbo.x * otro.rumbo.x + tramo.rumbo.z * otro.rumbo.z > CASI_DERECHO;
      return [{ indice, peso: derecho ? DERECHO : 1, falta: otro.largo + otro.porSalir }];
    });
    if (metros > PASEO_LARGO) {
      actual = opciones.toSorted((a, b) => a.falta - b.falta)[0]?.indice;
      continue;
    }
    let suerte = azar() * opciones.reduce((suma, { peso }) => suma + peso, 0);
    actual = opciones.find(({ peso }) => {
      suerte -= peso;
      return suerte < 0;
    })?.indice;
  }
  return ruta;
}

/** Los tramos de la ruta que quedan entre dos distancias. */
export function pasosEntre(
  red: Red,
  ruta: readonly number[],
  desde: number,
  hasta: number,
): Paso[] {
  const pasos: Paso[] = [];
  let inicio = 0;
  for (const tramo of ruta) {
    const fin = inicio + (red.tramos[tramo]?.largo ?? 0);
    if (inicio > hasta) break;
    if (fin >= desde) pasos.push({ tramo, inicio, fin });
    inicio = fin;
  }
  return pasos;
}

export const largoDe = (red: Red, ruta: readonly number[]) =>
  ruta.reduce((suma, tramo) => suma + (red.tramos[tramo]?.largo ?? 0), 0);

/** Dónde queda y hacia dónde mira quien lleva `avance` metros de esa ruta. */
export function dondeVa(red: Red, ruta: readonly number[], avance: number, adelanta = false): Pose {
  const pasos = pasosEntre(red, ruta, avance - CURVA, avance + CURVA);
  const antes = enElEje(red, pasos, avance - CURVA, adelanta);
  const centro = enElEje(red, pasos, avance, adelanta);
  const despues = enElEje(red, pasos, avance + CURVA, adelanta);
  const rumbo = Math.atan2(despues.x - antes.x, antes.z - despues.z);
  const carril = (antes.carril + 2 * centro.carril + despues.carril) / 4;
  return {
    x: (antes.x + 2 * centro.x + despues.x) / 4 + carril * Math.cos(rumbo),
    z: (antes.z + 2 * centro.z + despues.z) / 4 + carril * Math.sin(rumbo),
    rumbo,
  };
}

/**
 * Si seguro está a más de esos metros del punto. Mira solo el eje de la calle: así se descarta casi
 * toda la ciudad sin calcular dónde va cada carro.
 */
export function quedaLejos(
  red: Red,
  ruta: readonly number[],
  avance: number,
  punto: Punto,
  metros: number,
): boolean {
  let tramo: Tramo | undefined;
  let inicio = 0;
  let fin = 0;
  for (const indice of ruta) {
    if (tramo && avance <= fin) break;
    tramo = red.tramos[indice];
    inicio = fin;
    fin += tramo?.largo ?? 0;
  }
  const nodo = red.nodos[tramo?.desde ?? -1];
  if (!tramo || !nodo) return false;
  const dx = nodo.x + tramo.rumbo.x * (avance - inicio) - punto.x;
  const dz = nodo.z + tramo.rumbo.z * (avance - inicio) - punto.z;
  // Al doblar, `dondeVa` se sale del eje menos de lo que mide la curva, más el carril.
  return Math.hypot(dx, dz) > metros + CURVA + red.carrilMayor;
}

/** Sobre el eje de la calle. Antes del primer tramo y después del último sigue derecho. */
function enElEje(red: Red, pasos: readonly Paso[], avance: number, adelanta: boolean) {
  const paso = pasos.find(({ fin }) => avance <= fin) ?? pasos.at(-1);
  const tramo = red.tramos[paso?.tramo ?? -1];
  const { x = 0, z = 0 } = red.nodos[tramo?.desde ?? -1] ?? {};
  if (!paso || !tramo) return { x, z, carril: 0 };
  const metros = avance - paso.inicio;
  const lado = ladoEn(tramo, metros);
  return {
    x: x + tramo.rumbo.x * metros - tramo.rumbo.z * lado,
    z: z + tramo.rumbo.z * metros + tramo.rumbo.x * lado,
    carril: carrilEn(red, pasos, paso, avance, adelanta),
  };
}

/** Cuánto se aparta ahí el centro de la calle de la línea entre sus dos esquinas. */
function ladoEn({ bocas, largo }: Tramo, metros: number): number {
  let antes = { avance: 0, lado: 0 };
  for (const boca of [...bocas, { avance: largo, lado: 0 }]) {
    if (metros < boca.avance) {
      const t = Math.max(0, metros - antes.avance) / (boca.avance - antes.avance);
      return antes.lado + (boca.lado - antes.lado) * t;
    }
    antes = boca;
  }
  return 0;
}

/** El carril cambia de a poco alrededor de cada esquina: si no, el carro saltaría de lado. */
function carrilEn(
  red: Red,
  pasos: readonly Paso[],
  paso: Paso,
  avance: number,
  adelanta: boolean,
): number {
  const cual = adelanta ? 'alAdelantar' : 'carril';
  const propio = red.tramos[paso.tramo]?.[cual] ?? 0;
  const i = pasos.indexOf(paso);
  const haciaElOtro = (otro: Paso | undefined, metros: number) => {
    const suyo = red.tramos[otro?.tramo ?? -1]?.[cual] ?? propio;
    return propio + (suyo - propio) * Math.max(0, 0.5 - metros / (2 * CURVA));
  };
  const alFinal = paso.fin - avance;
  const alInicio = avance - paso.inicio;
  return alFinal < alInicio
    ? haciaElOtro(pasos[i + 1], alFinal)
    : haciaElOtro(pasos[i - 1], alInicio);
}
