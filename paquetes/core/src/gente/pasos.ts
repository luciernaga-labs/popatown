import { giroCorto, metrosEntre } from '../mapa/medir.ts';
import type { Punto } from '../mapa/proyeccion.ts';
import { apoyoAl, type Cuerpo, darPasos, medirZancada, type Postura } from './andar.ts';
import { type Lugar, suavizar } from './persona.ts';

/** Cómo va el cuerpo en un momento. Las piernas salen de aquí. */
export interface Marcha extends Punto {
  /** Si va por encima de un puente. */
  readonly arriba: boolean;
  /** Metros por segundo. */
  readonly rapidez: number;
  /** Hacia dónde gira el cuerpo y, si está quieto, hacia dónde voltea la cabeza, en radianes. */
  readonly rumbo: number;
  readonly mira: number;
  /** Dónde irá en esos segundos, si sigue igual. */
  readonly adelante: (segundos: number) => Punto;
}

/** Los pasos de alguien que va por donde quiera. */
export interface Pasos {
  /** Lo lleva ahí tras esos segundos. Dice si algo se le sigue moviendo. */
  avanzar(marcha: Marcha, segundos: number): boolean;
  /** Aparece de pie ahí, sin haber caminado. */
  plantar(en: Punto, rumbo: number, arriba: boolean): void;
  /** La altura es la de los pies. */
  readonly lugar: Lugar;
  posar(): Postura;
}

/** Metros. Más lejos en un solo cuadro no caminó: apareció allá. */
const SALTO = 2;
/** Segundos que puede avanzar un solo cuadro. */
const AVANCE_MAXIMO = 0.1;
/** Metros por segundo. */
const CAMINANDO = 1.7;
const CORRIENDO = 5.25;
/** Metros por segundo con los que ya va a su ritmo. */
const A_SU_RITMO = 1.1;
/** Ciclos por segundo: al correr, y lo menos, como al acomodar los pies. */
const CADENCIA = { corriendo: 1.75, minima: 0.9 };
/** Por segundo: qué tan pronto toma otra velocidad, otra altura y otro rumbo, y los radianes que alcanza a girar. */
const SE_ACOMODA = { rapidez: 10, altura: 10, rumbo: 11, gira: 8 };
/** Radianes que voltea la cabeza, y desde cuántos ya no mira: le queda atrás. */
const CABEZA = { gira: 0.7, atras: 2.2, rapidez: 7 };
/** Con los pies así de cerca de su sitio, ya puede quedarse quieto: metros, radianes y metros por segundo. */
const EN_SU_SITIO = { metros: 0.02, giro: 0.12, rapidez: 0.03 };
/** Metros del cuerpo al pie que está en el piso. Si queda más atrás, lo levanta antes: la pierna no da para más. */
const ZANCADA_COMODA = 0.38;
const SE_APURA = 9;
/** Metros. Al salir corriendo, un pie se queda atrás: mejor que se levante a que el cuerpo se hunda. */
const SE_AGACHA = 0.08;
/** Segundos entre estar quieto y andar. */
const CAMBIO = 0.3;
/** Parte del ciclo en que los dos pies están en el piso. Se repite cada medio ciclo. */
const DOS_PIES = 0.25;

/**
 * Mueve las piernas de alguien de quien solo se sabe dónde va. Cada pie se queda donde pisó hasta que le toca
 * levantarse, y el que va en el aire corrige dónde caer si la persona cambia de idea.
 */
export function crearPasos(
  cuerpo: Cuerpo,
  alturaEn: (punto: Punto, arriba?: boolean) => number,
  primero: Punto & { readonly rumbo: number; readonly arriba: boolean },
): Pasos {
  /** Dónde cae cada pisada, por el medio ciclo en que el cuerpo le pasa por encima. */
  const huellas = new Map<number, Lugar>();
  let lugar = pararEn(primero, primero.rumbo, primero.arriba);
  let ciclo = DOS_PIES;
  let parado = true;
  /** De 0 a 1: 1 es quieto del todo. */
  let quietud = 1;
  let cabeza = 0;
  let rapidez = 0;
  plantarse(lugar);

  function pararEn({ x, z }: Punto, rumbo: number, arriba: boolean): Lugar {
    return { x, y: alturaEn({ x, z }, arriba), z, rumbo, ritmo: 0 };
  }

  function plantarse(nuevo: Lugar): void {
    lugar = nuevo;
    ciclo = DOS_PIES;
    parado = true;
    quietud = 1;
    rapidez = 0;
    huellas.clear();
    huellas.set(0, nuevo);
    huellas.set(1, nuevo);
  }

  /** Cuánto se apura por el pie que va quedando atrás. */
  const apuro = (despues: number) => {
    let atras = 0;
    for (const [clave, huella] of huellas) {
      if (clave / 2 <= ciclo && clave / 2 >= ciclo - despues) {
        atras = Math.max(atras, metrosEntre(huella, lugar) - ZANCADA_COMODA);
      }
    }
    return 1 + atras * SE_APURA;
  };

  /** Escoge dónde caen los pies que van en el aire. Los que ya están en el piso no se tocan. */
  const buscarPisadas = (
    marcha: Marcha,
    cadencia: number,
    { antes, despues }: ReturnType<typeof apoyoAl>,
    segundos: number,
  ) => {
    const acerca = parteTras(12, segundos);
    for (const clave of huellas.keys()) if (clave / 2 < ciclo - 1.5) huellas.delete(clave);
    const primera = Math.floor((ciclo + antes) * 2) + 1;
    for (let clave = primera; clave / 2 <= ciclo + 1 - despues; clave++) {
      const faltan = (clave / 2 - ciclo) / cadencia;
      const gira = SE_ACOMODA.gira * faltan;
      const giro = entre(giroCorto(marcha.rumbo - lugar.rumbo), gira);
      const nueva = {
        ...pararEn(marcha.adelante(faltan), lugar.rumbo + giro, marcha.arriba),
        ritmo: Math.min(rapidez / A_SU_RITMO, 1),
      };
      const vieja = huellas.get(clave);
      huellas.set(clave, vieja ? mezclarLugares(vieja, nueva, acerca) : nueva);
    }
  };

  const yaLlego = (fase: number, rumbo: number) =>
    rapidez < EN_SU_SITIO.rapidez &&
    Math.abs(giroCorto(rumbo - lugar.rumbo)) < EN_SU_SITIO.giro &&
    [fase - DOS_PIES, fase + DOS_PIES].every((donde) => {
      const huella = huellas.get(Math.round(donde * 2));
      return (
        huella !== undefined &&
        metrosEntre(huella, lugar) < EN_SU_SITIO.metros &&
        Math.abs(giroCorto(huella.rumbo - lugar.rumbo)) < EN_SU_SITIO.giro
      );
    });

  /** Voltea a donde mira quien juega, si no le queda atrás. Dice si todavía se mueve. */
  const voltear = (mira: number, segundos: number): boolean => {
    const aLado = giroCorto(mira - lugar.rumbo);
    const quiere = Math.abs(aLado) > CABEZA.atras ? 0 : entre(aLado, CABEZA.gira);
    const falta = quiere - cabeza;
    cabeza += falta * parteTras(CABEZA.rapidez, segundos);
    return Math.abs(falta) > 0.01;
  };

  return {
    plantar(en, rumbo, arriba) {
      cabeza = 0;
      plantarse(pararEn(en, rumbo, arriba));
    },
    avanzar(marcha, pasaron) {
      if (metrosEntre(marcha, lugar) > SALTO) {
        plantarse(pararEn(marcha, marcha.rumbo, marcha.arriba));
        return false;
      }
      const segundos = Math.min(pasaron, AVANCE_MAXIMO);
      const voltea = voltear(marcha.mira, segundos);
      rapidez += (marcha.rapidez - rapidez) * parteTras(SE_ACOMODA.rapidez, segundos);
      if (marcha.rapidez === 0 && rapidez < EN_SU_SITIO.rapidez) rapidez = 0;
      const gira = Math.abs(giroCorto(marcha.rumbo - lugar.rumbo)) > EN_SU_SITIO.giro;
      if (parado && !gira && marcha.rapidez === 0) {
        quietud = Math.min(quietud + segundos / CAMBIO, 1);
        return voltea || quietud < 1;
      }
      parado = false;
      quietud = Math.max(quietud - segundos / CAMBIO, 0);

      const tope = SE_ACOMODA.gira * segundos;
      const giro = giroCorto(marcha.rumbo - lugar.rumbo) * parteTras(SE_ACOMODA.rumbo, segundos);
      const piso = alturaEn(marcha, marcha.arriba);
      lugar = {
        x: marcha.x,
        y: lugar.y + (piso - lugar.y) * parteTras(SE_ACOMODA.altura, segundos),
        z: marcha.z,
        rumbo: lugar.rumbo + entre(giro, tope),
        ritmo: Math.min(rapidez / A_SU_RITMO, 1),
      };
      const apoyo = apoyoAl(carreraA(rapidez));
      const cadencia = cadenciaDe(cuerpo, rapidez) * apuro(apoyo.despues);
      const fase = Math.floor((ciclo - DOS_PIES) * 2 + 1) / 2 + DOS_PIES;
      ciclo += cadencia * segundos;
      if (ciclo >= fase && yaLlego(fase, marcha.rumbo)) {
        ciclo = fase;
        parado = true;
        lugar = { ...lugar, y: piso, ritmo: 0 };
        return true;
      }
      buscarPisadas(marcha, cadencia, apoyo, segundos);
      return true;
    },
    get lugar() {
      return lugar;
    },
    posar: () =>
      darPasos(cuerpo, {
        ciclo,
        enCiclo: (otro) => (otro === ciclo ? lugar : (huellas.get(Math.round(otro * 2)) ?? lugar)),
        zancada: rapidez / cadenciaDe(cuerpo, rapidez),
        velocidad: rapidez,
        mirada: cabeza,
        carrera: carreraA(rapidez),
        seAgacha: SE_AGACHA,
        quietud: suavizar(quietud),
      }),
  };
}

/** Ciclos por segundo a esa velocidad. */
function cadenciaDe(cuerpo: Cuerpo, rapidez: number): number {
  const alPaso = rapidez / medirZancada(cuerpo, rapidez);
  if (rapidez <= CAMINANDO) return Math.max(alPaso, CADENCIA.minima);
  const deMas = Math.min((rapidez - CAMINANDO) / (CORRIENDO - CAMINANDO), 1);
  const caminando = CAMINANDO / medirZancada(cuerpo, CAMINANDO);
  return caminando + (CADENCIA.corriendo - caminando) * deMas;
}

/** De 0 a 1: qué tanto corre a esa velocidad. */
const carreraA = (rapidez: number) =>
  suavizar(Math.min(Math.max((rapidez - CAMINANDO * 1.2) / (CORRIENDO - CAMINANDO * 1.6), 0), 1));

/** Qué parte de lo que falta se recorre en esos segundos. */
const parteTras = (rapidez: number, segundos: number) => 1 - Math.exp(-rapidez * segundos);

const entre = (valor: number, tope: number) => Math.min(Math.max(valor, -tope), tope);

const mezclarLugares = (a: Lugar, b: Lugar, parte: number): Lugar => {
  const mezclar = (cual: 'x' | 'y' | 'z' | 'ritmo') => a[cual] + (b[cual] - a[cual]) * parte;
  return {
    x: mezclar('x'),
    y: mezclar('y'),
    z: mezclar('z'),
    rumbo: a.rumbo + giroCorto(b.rumbo - a.rumbo) * parte,
    ritmo: mezclar('ritmo'),
  };
};
