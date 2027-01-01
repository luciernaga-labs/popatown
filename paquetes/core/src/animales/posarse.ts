import { crearAzar } from '../azar/azar.ts';
import type { Ave, SePosa } from '../ciudad/contrato.ts';
import { suavizar } from '../gente/persona.ts';
import { giroCorto, rumboA } from '../mapa/medir.ts';
import type { Punto } from '../mapa/proyeccion.ts';
import { aletear, COLA_QUIETA, type PosturaDeAve } from './ave.ts';
import { type Percha, posada, viajar } from './paloma.ts';
import { alzadaDe } from './plumaje.ts';
import { prisa } from './prisa.ts';

/** Un ave, o unas pocas, que van de una parada a la otra, con los puestos en metros. */
export interface Posadas extends Omit<Ave, 'rutina'> {
  readonly rutina: Omit<SePosa, 'paradas'> & {
    readonly paradas: readonly {
      readonly puestos: readonly Percha[];
      readonly escondida?: boolean;
    }[];
  };
}

/** Segundos que tarda en salir cada una después de la anterior. */
const RELEVO = 0.35;
const MINIMO = 1.2;
/** Metros que sube el viaje en la mitad, y por cada metro que avanza. */
const COMBA = { minima: 1.2, porMetro: 0.09 };
/** Segundos en abrir las alas. */
const ABRIRSE = 0.12;
const GIRAR = 0.35;
/** Metros que se separa de la percha antes de seguir de largo, y segundos en que lo hace. */
const AFUERA = { metros: 1.3, dura: 0.6 };
/** Metros que sube y baja con cada tanda de golpes. */
const ONDA = 0.16;
/** Segundos en que crece al salir de entre las hojas. */
const ASOMO = 0.5;
/** Segundos de cada rato moviendo la cola, y qué parte de él la mueve. */
const COLEO = { dura: 9, parte: 0.65 };
/** Metros que se suman al susto, a lo sumo, si quien juega va rápido. Están en lo alto: menos que las del piso. */
const DE_AFAN = 2;

export const cuantas = ({ rutina }: Posadas) => rutina.paradas[0]?.puestos.length ?? 0;

const paradaDe = ({ rutina: { paradas } }: Posadas, numero: number) =>
  paradas[numero % paradas.length];

/** Si están donde no se ven. Ahí pasan la noche. */
export const seEsconden = (posadas: Posadas, numero: number) =>
  paradaDe(posadas, numero)?.escondida === true;

const lejos = (a: Percha, b: Percha) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

const tramo = (posadas: Posadas, numero: number, i: number) => {
  const de = paradaDe(posadas, numero)?.puestos[i];
  const a = paradaDe(posadas, numero + 1)?.puestos[i];
  if (!de || !a) throw new Error(`A ${posadas.id} le falta un puesto`);
  return { de, a, dura: Math.max(lejos(de, a) / posadas.velocidad, MINIMO) };
};

/** Segundos hasta que la última llega a la parada que sigue. */
export const duracionDelSalto = (posadas: Posadas, numero: number): number =>
  Math.max(
    ...Array.from(
      { length: cuantas(posadas) },
      (_, i) => tramo(posadas, numero, i).dura + i * RELEVO,
    ),
  );

/** Si alguien quedó tan cerca que se van. */
export const hayAlguien = (posadas: Posadas, numero: number, { x, z }: Punto, rapidez = 0) =>
  !seEsconden(posadas, numero) &&
  (paradaDe(posadas, numero)?.puestos ?? []).some(
    (percha) =>
      Math.hypot(percha.x - x, percha.z - z) < posadas.rutina.susto + prisa(rapidez, DE_AFAN),
  );

/** Mueve la cola un rato y descansa. */
function colear({ colea }: Posadas['rutina'], id: string, gesto: number) {
  if (!colea) return COLA_QUIETA;
  const va = (gesto + crearAzar(0, 'cola', id)() * COLEO.dura) % COLEO.dura;
  const mueve = COLEO.dura * COLEO.parte;
  const suelta = suavizar(Math.min(Math.max(Math.min(va, mueve - va), 0), 1));
  const angulo =
    ((colea.grados * Math.PI) / 180) * suelta * Math.sin((va / colea.segundos) * Math.PI * 2);
  return colea.hacia === 'lados' ? { lado: angulo, arriba: 0 } : { lado: 0, arriba: angulo };
}

/** Cómo está una de ellas. `gesto` son segundos que siempre corren, para mirar a los lados y mover la cola. */
export function posarAve(
  posadas: Posadas,
  { numero, reloj }: { readonly numero: number; readonly reloj: number },
  i: number,
  gesto: number,
): PosturaDeAve {
  const { id, cuerpo, aumento, aleteo, rutina } = posadas;
  const { de, a, dura } = tramo(posadas, numero, i);
  const suyo = `${id}-${i}`;
  const erguida = (rutina.erguida * Math.PI) / 180;
  const sube = alzadaDe(cuerpo, erguida) * aumento;
  const quieta = (percha: Percha, escondida: boolean): PosturaDeAve => {
    const { x, y, z, rumbo } = posada(suyo, percha, gesto);
    return {
      x,
      y: y + sube,
      z,
      rumbo,
      cabeceo: -erguida,
      ladeo: 0,
      alas: 0,
      golpe: 0,
      cuello: -erguida,
      cola: colear(rutina, suyo, gesto),
      tamano: escondida ? 0 : aumento,
    };
  };
  const [seEscondia, seEsconde] = [seEsconden(posadas, numero), seEsconden(posadas, numero + 1)];
  const [sale, llega] = [quieta(de, seEscondia), quieta(a, seEsconde)];
  const va = reloj - i * RELEVO;
  if (va <= 0) return sale;
  if (va >= dura) return llega;

  const compas = crearAzar(numero, 'compas', suyo)();
  const comba = COMBA.minima + lejos(de, a) * COMBA.porMetro;
  const en = (segundos: number) => {
    const parte = viajar(segundos / dura);
    const suelto = Math.min(Math.min(segundos, dura - segundos) / 0.5, 1);
    const onda =
      ((1 - Math.cos((segundos / aleteo.tanda) * Math.PI * 2)) / 2) * ONDA * Math.max(suelto, 0);
    const saliendo = AFUERA.metros * suavizar(Math.min(segundos / AFUERA.dura, 1)) * (1 - parte);
    const entrando = AFUERA.metros * suavizar(Math.min((dura - segundos) / AFUERA.dura, 1)) * parte;
    return {
      x: de.x + (a.x - de.x) * parte + Math.sin(de.rumbo) * saliendo + Math.sin(a.rumbo) * entrando,
      y: sube + de.y + (a.y - de.y) * parte + comba * 4 * parte * (1 - parte) + onda,
      z: de.z + (a.z - de.z) * parte - Math.cos(de.rumbo) * saliendo - Math.cos(a.rumbo) * entrando,
    };
  };
  const [antes, ahora, despues] = [en(va - 0.04), en(va), en(va + 0.04)];
  const plano = Math.hypot(despues.x - antes.x, despues.z - antes.z);
  const viaje = rumboA(de, a);
  const saliendo = 1 - Math.min(va / GIRAR, 1);
  const llegando = 1 - Math.min((dura - va) / GIRAR, 1);
  const alas = Math.min(Math.min(va, dura - va) / ABRIRSE, 1);
  const posandose = Math.max(saliendo, llegando);
  const { lado, arriba } = va < dura / 2 ? sale.cola : llega.cola;
  const asoma = Math.min(seEscondia ? va / ASOMO : 1, seEsconde ? (dura - va) / ASOMO : 1, 1);
  return {
    ...ahora,
    rumbo:
      viaje + giroCorto(sale.rumbo - viaje) * saliendo + giroCorto(llega.rumbo - viaje) * llegando,
    cabeceo:
      -Math.atan2(despues.y - antes.y, Math.max(plano, 0.05)) * 0.6 * (1 - posandose) -
      erguida * posandose,
    ladeo: 0,
    alas,
    golpe: (0.1 + aletear(aleteo, va, compas)) * alas,
    cuello: -erguida * posandose,
    cola: { lado: lado * posandose, arriba: arriba * posandose },
    tamano: aumento * suavizar(asoma),
  };
}
