import { crearAzar } from '../azar/azar.ts';
import type { Choques } from '../choques/choques.ts';
import type { Parqueadero, Trafico } from '../ciudad/contrato.ts';
import { type Bulto, lejosDelBulto } from '../mapa/bulto.ts';
import type { Proyeccion, Punto } from '../mapa/proyeccion.ts';
import type { Calles } from './calles.ts';
import { dondeVa, enElCarril, type Pose, type Vehiculos } from './carro.ts';
import { tieneDosFilas } from './filas.ts';
import type { Red, Tramo } from './red.ts';

/** Un carro quieto. Son solo datos: se puede guardar y seguir después. */
export interface Parqueado extends Pose {
  readonly id: number;
  /** Clave en `Ciudad.vehiculos`. */
  readonly vehiculo: string;
  /** De 0 a 1: cuál de las pinturas de su modelo lleva. */
  readonly tono: number;
  /**
   * Está donde alguien lo puso: quien juega, o la ciudad al empezar. No se va con la hora, y como puede estorbar
   * en un carril, el tráfico lo mira.
   */
  readonly movido?: true;
  /** Si quedó encima de un puente. */
  readonly arriba?: true;
}

/** Todo en metros. */
/** Medio ancho de lo más ancho que va en fila, y de una moto que adelanta. */
const MEDIA_BUSETA = 1.05;
const MEDIA_MOTO = 0.4;
/** Lo que queda entre un parqueado y el carril, y entre él y el bordillo. */
const AL_CARRIL = 0.25;
const AL_BORDILLO = 0.05;
/** Las esquinas quedan libres: ahí doblan los demás. */
const A_LA_ESQUINA = 14;
/** De la punta de uno a la cebra: más cerca, taparía a quien va a cruzar. */
const A_LA_CEBRA = 5;
/** De un centro al siguiente: con menos no se podría salir. */
const DE_UNO_A_OTRO = 8;
/** Dónde se mira por dónde pasan los demás, desde el centro del carro. */
const JUNTO_AL_CARRO = [-6, -4, -2, 0, 2, 4, 6];
/** A cuánto puede estar otra calle para que sus carros pasen por aquí. */
const OTRA_CALLE = 14;
/** Lo que debe quedar despejado por delante. */
const SALIDA = 9;
/** Hasta dónde se busca el bordillo, y cuánto se corre en cada prueba para quedar pegado a él. */
const BUSCA = 7;
const PASO = 0.05;
const PRUEBAS = 6;

/** Cuántos círculos cubren un carro: con menos, una esquina cabría entre dos. */
const CIRCULOS = 5;

/** Los círculos que cubren un carro, de la trompa a la cola. */
export function circulosDe({ x, z, rumbo }: Pose, largo: number, ancho: number): Punto[] {
  const [sen, cos] = [Math.sin(rumbo), Math.cos(rumbo)];
  const punta = (largo - ancho) / 2;
  return Array.from({ length: CIRCULOS }, (_, i) => {
    const adelante = punta * (1 - (2 * i) / (CIRCULOS - 1));
    return { x: x + sen * adelante, z: z - cos * adelante };
  });
}

/** Reparte vehículos quietos junto a los andenes, solo donde no estorban a los que pasan. */
export function parquear(
  { red, vehiculos }: Calles,
  { semilla, parqueados }: Trafico,
  choques: Choques,
): readonly Parqueado[] {
  const puestos: Parqueado[] = [];
  for (const [i, grupo] of (parqueados ?? []).entries()) {
    // Cada grupo tiene su propio azar: agregar otro no mueve a los de antes.
    const cual = i === 0 ? 'parqueado' : `parqueado ${i}`;
    puestos.push(...repartir({ red, vehiculos }, grupo, semilla, cual, choques, puestos));
  }
  return puestos;
}

function repartir(
  { red, vehiculos }: Pick<Calles, 'red' | 'vehiculos'>,
  { ocupacion, vehiculos: claves }: Parqueadero,
  semilla: number,
  cual: string,
  choques: Choques,
  antes: readonly Parqueado[],
): Parqueado[] {
  const puestos: Parqueado[] = [];
  for (const [tramo, { desde, hasta, largo: metros, prioridad }] of red.tramos.entries()) {
    // Donde nadie cede el paso, uno quieto los frenaría a todos.
    if (prioridad) continue;
    const deVuelta = red.tramos.some((otro) => otro.desde === hasta && otro.hasta === desde);
    // En una de dos sentidos, la izquierda es la derecha de los que vienen.
    for (const lado of deVuelta ? [1] : [1, -1]) {
      const azar = crearAzar(semilla, cual, `${tramo} ${lado}`);
      let avance = A_LA_ESQUINA + azar() * DE_UNO_A_OTRO;
      while (avance < metros - A_LA_ESQUINA) {
        const [ocupado, prefiere, tono] = [azar() < ocupacion, azar(), azar()];
        const primero = Math.floor(prefiere * claves.length);
        // Si el que toca no cabe, puede que uno más angosto sí.
        for (const vehiculo of ocupado
          ? [...claves.slice(primero), ...claves.slice(0, primero)]
          : []) {
          const { largo = 0, ancho = 0 } = vehiculos[vehiculo] ?? {};
          const pose = orillar(red, tramo, avance, lado, { largo, ancho }, choques);
          if (!pose || [...antes, ...puestos].some((otro) => estanCerca(pose, otro))) continue;
          puestos.push({ ...pose, id: antes.length + puestos.length, vehiculo, tono });
          break;
        }
        avance += DE_UNO_A_OTRO;
      }
    }
  }
  return puestos;
}

/** Los que la ciudad puso a mano, con ids que siguen a los que ya hay. */
export const ponerALaMano = (
  { aLaMano = [] }: Trafico,
  { aMetros }: Proyeccion,
  desde: number,
): readonly Parqueado[] =>
  aLaMano.map(({ vehiculo, en, giro, aLaHora }, i) => ({
    ...aMetros(en),
    rumbo: (giro * Math.PI) / 180,
    id: desde + i,
    vehiculo,
    tono: (i % 5) / 5,
    ...(!aLaHora && { movido: true }),
  }));

type Medidas = Pick<Bulto, 'largo' | 'ancho'>;

/** Lo más pegado al bordillo que quede, sin meterse en el carril. */
function orillar(
  red: Red,
  tramo: number,
  avance: number,
  lado: number,
  medidas: Medidas,
  choques: Choques,
): Pose | undefined {
  const calle = red.tramos[tramo];
  const adelantan = lado < 0 && calle?.carril !== calle?.alAdelantar;
  const { x, z, rumbo } = enElCarril(red, tramo, avance, adelantan);
  const [ex, ez] = [Math.cos(rumbo) * lado, Math.sin(rumbo) * lado];
  const en = (metros: number) => ({ x: x + ex * metros, z: z + ez * metros, rumbo });
  const minimo = (adelantan ? alaIzquierda(calle) : MEDIA_BUSETA) + AL_CARRIL + medidas.ancho / 2;
  // Casi todas las calles son angostas: esto las descarta sin buscar más.
  if (!cabe(en(minimo), medidas, choques)) return undefined;
  // Se busca desde el carril: así no salta el bordillo.
  const alBordillo = choques.alcance({ x, z }, en(BUSCA), medidas.ancho / 2 + AL_BORDILLO);
  // Sin bordillo es una entrada: uno ahí la taparía.
  if (alBordillo > BUSCA - PASO) return undefined;
  let pose: Pose | undefined;
  for (let i = PRUEBAS; i >= 0 && !pose; i--) {
    const corre = alBordillo + (i - 1) * PASO;
    if (corre < minimo) return undefined;
    if (cabe(en(corre), medidas, choques)) pose = en(corre);
  }
  if (!pose) return undefined;
  // Una calle que un muro cierra ahí mismo no tiene salida.
  const adelante = dondeVa(red, [tramo], avance + SALIDA);
  const libre = choques.alcance(dondeVa(red, [tramo], avance), adelante, medidas.ancho / 2);
  if (libre < SALIDA * 0.95) return undefined;
  const bulto = { ...pose, ...medidas };
  const estorba = carrilesCerca(red, pose).some(
    ({ en, medio }) => lejosDelBulto(en, bulto) < medio + AL_CARRIL,
  );
  return estorba || tapaUnaCebra(red, pose, medidas.largo) ? undefined : pose;
}

/** El medio ancho de lo que va por la izquierda: motos que adelantan, o la otra fila de carros. */
const alaIzquierda = (tramo: Tramo | undefined) =>
  tieneDosFilas(tramo) ? MEDIA_BUSETA : MEDIA_MOTO;

/** Las calles que pasan cerca, y a cuántos metros de su inicio queda el punto. */
const callesCerca = (red: Red, { x, z }: Punto) =>
  red.tramos.flatMap((calle, tramo) => {
    const nodo = red.nodos[calle.desde];
    if (!nodo) return [];
    const { rumbo, largo } = calle;
    const [dx, dz] = [x - nodo.x, z - nodo.z];
    const avance = Math.min(Math.max(dx * rumbo.x + dz * rumbo.z, 0), largo);
    const lejos = Math.hypot(dx - rumbo.x * avance, dz - rumbo.z * avance);
    return lejos > OTRA_CALLE ? [] : [{ calle, tramo, avance }];
  });

const tapaUnaCebra = (red: Red, punto: Punto, largo: number) =>
  callesCerca(red, punto).some(({ calle, avance }) =>
    calle.cebras?.some(
      ({ empieza, termina }) =>
        avance > empieza - A_LA_CEBRA - largo / 2 && avance < termina + A_LA_CEBRA + largo / 2,
    ),
  );

/** Puntos por donde pasan los demás, con su medio ancho. También los de otra calle que vaya al lado. */
const carrilesCerca = (red: Red, punto: Punto) =>
  callesCerca(red, punto).flatMap(({ calle, tramo, avance }) =>
    JUNTO_AL_CARRO.flatMap((metros) => {
      const enFila = { en: enElCarril(red, tramo, avance + metros, false), medio: MEDIA_BUSETA };
      if (calle.carril === calle.alAdelantar) return [enFila];
      const alLado = enElCarril(red, tramo, avance + metros, true);
      return [enFila, { en: alLado, medio: alaIzquierda(calle) }];
    }),
  );

/** Metros de un punto al borde de lo que ocupan los que pasan. Es negativo si está en su camino. */
export const metrosAlCarril = (red: Red, punto: Punto): number =>
  Math.min(
    ...carrilesCerca(red, punto).map(
      ({ en, medio }) => Math.hypot(en.x - punto.x, en.z - punto.z) - medio,
    ),
  );

/** De centro a centro. Dos calles casi paralelas pueden compartir la orilla. */
const estanCerca = (a: Punto, b: Punto) => Math.hypot(a.x - b.x, a.z - b.z) < DE_UNO_A_OTRO * 0.75;

const cabe = (pose: Pose, { largo, ancho }: Medidas, choques: Choques) =>
  circulosDe(pose, largo, ancho).every((en) => choques.cabe(en, ancho / 2 + AL_BORDILLO));

/** Lo que ocupan los que están cerca de un punto, por el suelo. A los de un puente se les pasa por debajo. */
export const parqueadosCerca = (
  parqueados: readonly Parqueado[],
  vehiculos: Vehiculos,
  punto: Punto,
  metros: number,
): Bulto[] =>
  parqueados.flatMap(({ x, z, rumbo, vehiculo, arriba }) => {
    const medidas = vehiculos[vehiculo];
    if (!medidas || arriba) return [];
    const { largo, ancho } = medidas;
    return Math.hypot(x - punto.x, z - punto.z) < metros + largo / 2
      ? [{ x, z, rumbo, largo, ancho }]
      : [];
  });
