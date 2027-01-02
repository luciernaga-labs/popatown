import { cruz, punto, sumar } from '../malla/malla.ts';
import { entrePuntos, giroCorto, metrosEntre, rumboA } from '../mapa/medir.ts';
import type { Punto } from '../mapa/proyeccion.ts';
import {
  apoyoAl,
  type Cuerpo,
  darPasos,
  type Hueso,
  medirZancada,
  type Postura,
  pararseEn,
  unir,
} from './andar.ts';
import { acercar, alzarMano, delHombro, mezclarPosturas } from './mano.ts';
import { type Lugar, suavizar } from './persona.ts';

/** Dónde está alguien que se mueve desde afuera, y hacia dónde mira, en radianes. */
export interface PasoDeVisitante extends Punto {
  readonly rumbo: number;
  /** Si va por encima de un puente. */
  readonly arriba?: boolean;
}

/** Una persona de verdad: nadie sabe a dónde va, solo llegan pasos sueltos. */
export interface Visitante {
  recibir(paso: PasoDeVisitante, ahora: number): void;
  /** Lo lleva a ese momento, en segundos, y dice si algo se le mueve. */
  avanzar(ahora: number): boolean;
  /** Sin dar pasos: queda de pie en lo último que se supo. */
  plantar(ahora: number): void;
  /** Alza la mano y la mueve un momento, aunque vaya caminando. */
  saludar(ahora: number): void;
  readonly saludando: boolean;
  /** La altura es la de los pies. */
  readonly lugar: Lugar;
  posar(): Postura;
}

/** Segundos. Se dibuja un poco atrás: así casi siempre se conoce el paso que sigue y dónde va a caer el pie. */
const DEMORA = 0.62;
/** Segundos que se promedian para que arranque, frene y doble sin golpes. Atrasan la mitad más. */
const SUAVE = 0.24;
const MUESTRAS = 8;
/** Segundos entre un paso y otro, a lo menos. Si llegan juntos, los recupera poco a poco. */
const ENTRE_PASOS = 0.42;
/** Segundos. Quien estaba quieto avisa apenas se mueve: su primer paso es corto y no hay que alargarlo. */
const PRIMER_PASO = 0.15;
/** Metros. Más lejos no caminó: aparece allá. */
const SALTO = 15;
/** Metros por segundo. Ni para ponerse al día va más rápido. */
const TOPE = 6.5;
/** Segundos sin dibujarlo tras los que vuelve a pararse donde va, en lugar de dar todos los pasos que faltan. */
const PAUSA = 0.3;
/** Segundos que puede avanzar un solo cuadro. */
const AVANCE_MAXIMO = 0.1;

/** Metros por segundo. */
const CAMINANDO = 1.7;
const CORRIENDO = 5.25;
/** Desde aquí mira hacia donde va, y con esto ya va a su ritmo. */
const SE_NOTA = 0.25;
const A_SU_RITMO = 1.1;
/** Ciclos por segundo: al correr, y lo menos, como al acomodar los pies. */
const CADENCIA = { corriendo: 1.75, minima: 0.9 };
/** Radianes por segundo. */
const GIRA = 5;
/** Radianes que voltea la cabeza antes de girar todo el cuerpo. */
const SOLO_LA_CABEZA = 0.6;
/** Con los pies así de cerca de su sitio, ya puede quedarse quieto: metros, radianes y metros por segundo. */
const EN_SU_SITIO = { metros: 0.02, giro: 0.12, rapidez: 0.03 };
/** Metros del cuerpo al pie que está en el piso. Si queda más atrás, lo levanta antes: la pierna no da para más. */
const ZANCADA_COMODA = 0.38;
const SE_APURA = 9;
/** Metros. Al salir corriendo, un pie se queda atrás: mejor que se levante a que el cuerpo se hunda. */
const SE_AGACHA = 0.08;
/** Metros que se debe mover para volver a dar pasos. */
const ARRANCA = 0.05;
/** Segundos entre estar quieto y andar. */
const CAMBIO = 0.3;
/** Parte del ciclo en que los dos pies están en el piso. Se repite cada medio ciclo. */
const DOS_PIES = 0.25;

/** Segundos que dura un saludo, y lo que toma alzar o bajar la mano. */
const SALUDO = 2.4;
const ALZA = 0.35;
/** Veces por segundo que la mano va y vuelve, y cuánto se corre, en partes de la altura. */
const VAIVEN = { veces: 1.8, corre: 0.07 };
/** La mano abierta, al lado de la cabeza. */
const MANO_EN_ALTO = { adelante: 0.1, abajo: -0.19, adentro: -0.1 };

interface Parada extends PasoDeVisitante {
  readonly cuando: number;
}

/**
 * Lleva a alguien por los pasos que van llegando. Cada pie se queda donde pisó hasta que le toca levantarse, y el que
 * va en el aire corrige dónde caer si la persona cambia de idea.
 */
export function crearVisitante(
  cuerpo: Cuerpo,
  primero: PasoDeVisitante,
  ahora: number,
  alturaEn: (punto: Punto, arriba?: boolean) => number,
): Visitante {
  let camino: Parada[] = [];
  /** Dónde cae cada pisada, por el medio ciclo en que el cuerpo le pasa por encima. */
  const huellas = new Map<number, Lugar>();
  let lugar = pararEn(primero, primero.rumbo);
  /** Donde se quedó quieto por última vez. */
  let reposo = lugar;
  let ciclo = DOS_PIES;
  let parado = true;
  /** De 0 a 1: 1 es quieto del todo. */
  let quietud = 1;
  let cabeza = 0;
  let rapidez = 0;
  let antes: number | undefined;
  let saludo = Number.NEGATIVE_INFINITY;

  function pararEn(punto: PasoDeVisitante, rumbo: number): Lugar {
    const { x, z, arriba } = punto;
    return { x, y: alturaEn({ x, z }, arriba), z, rumbo, ritmo: 0 };
  }

  const plantarse = (nuevo: Lugar) => {
    lugar = nuevo;
    reposo = nuevo;
    ciclo = DOS_PIES;
    parado = true;
    quietud = 1;
    cabeza = 0;
    rapidez = 0;
    huellas.clear();
    huellas.set(0, nuevo);
    huellas.set(1, nuevo);
  };

  const empezarEn = (paso: PasoDeVisitante, cuando: number) => {
    camino = [{ ...paso, cuando }];
    plantarse(pararEn(paso, paso.rumbo));
  };

  /** Lo que se sabe de ese momento. Después del último paso se queda ahí. */
  const en = (cuando: number): PasoDeVisitante => {
    const i = camino.findIndex((parada) => parada.cuando > cuando);
    const [previa, sigue] = [camino[i - 1], camino[i]];
    if (!previa || !sigue) return sigue ?? camino.at(-1) ?? primero;
    const parte = (cuando - previa.cuando) / (sigue.cuando - previa.cuando);
    return {
      ...entrePuntos(previa, sigue, parte),
      rumbo: previa.rumbo + giroCorto(sigue.rumbo - previa.rumbo) * parte,
      arriba: previa.arriba || sigue.arriba || false,
    };
  };

  /** El mismo camino, con las esquinas y los cambios de velocidad más suaves. */
  const suave = (cuando: number): Punto => {
    let [x, z] = [0, 0];
    for (let i = 0; i < MUESTRAS; i++) {
      const punto = en(cuando - (SUAVE * (i + 0.5)) / MUESTRAS);
      x += punto.x / MUESTRAS;
      z += punto.z / MUESTRAS;
    }
    return { x, z };
  };

  /** Dónde irá. Más allá de lo que se sabe, supone que sigue igual. */
  const adelante = (cuando: number, visto: number): Punto => {
    const [previa, ultima] = camino.slice(-2);
    if (!previa || !ultima || cuando <= ultima.cuando || visto >= ultima.cuando) {
      return suave(cuando);
    }
    const { x, z } = suave(ultima.cuando);
    const sigue = Math.min(cuando - ultima.cuando, ENTRE_PASOS) / (ultima.cuando - previa.cuando);
    return { x: x + (ultima.x - previa.x) * sigue, z: z + (ultima.z - previa.z) * sigue };
  };

  const marchaEn = (cuando: number, visto: number) => {
    const [a, b] = [adelante(cuando - 0.04, visto), adelante(cuando + 0.04, visto)];
    const rapidez = Math.min(metrosEntre(a, b) / 0.08, TOPE);
    return { rapidez, rumbo: rapidez > SE_NOTA ? rumboA(a, b) : en(cuando).rumbo };
  };

  const cadenciaA = (metros: number) => {
    const alPaso = metros / medirZancada(cuerpo, metros);
    if (metros <= CAMINANDO) return Math.max(alPaso, CADENCIA.minima);
    const deMas = Math.min((metros - CAMINANDO) / (CORRIENDO - CAMINANDO), 1);
    const caminando = CAMINANDO / medirZancada(cuerpo, CAMINANDO);
    return caminando + (CADENCIA.corriendo - caminando) * deMas;
  };
  const carreraA = (metros: number) =>
    suavizar(Math.min(Math.max((metros - CAMINANDO * 1.2) / (CORRIENDO - CAMINANDO * 1.6), 0), 1));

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
    visto: number,
    cadencia: number,
    { antes, despues }: ReturnType<typeof apoyoAl>,
    pasaron: number,
  ) => {
    const acerca = 1 - Math.exp(-pasaron * 12);
    for (const clave of huellas.keys()) if (clave / 2 < ciclo - 1.5) huellas.delete(clave);
    const primera = Math.floor((ciclo + antes) * 2) + 1;
    for (let clave = primera; clave / 2 <= ciclo + 1 - despues; clave++) {
      const faltan = (clave / 2 - ciclo) / cadencia;
      const marcha = marchaEn(visto + faltan, visto);
      const gira = GIRA * faltan;
      const giro = Math.min(Math.max(giroCorto(marcha.rumbo - lugar.rumbo), -gira), gira);
      const punto = { ...adelante(visto + faltan, visto), arriba: en(visto).arriba ?? false };
      const nueva = {
        ...pararEn({ ...punto, rumbo: 0 }, lugar.rumbo + giro),
        ritmo: Math.min(marcha.rapidez / A_SU_RITMO, 1),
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

  const pasoDelSaludo = () => (antes ?? ahora) - saludo;
  const saluda = () => pasoDelSaludo() < SALUDO;
  const conSaludo = (postura: Postura): Postura => {
    if (!saluda()) return postura;
    const paso = Math.max(pasoDelSaludo(), 0);
    const cuanto = suavizar(Math.min(paso / ALZA, (SALUDO - paso) / ALZA, 1));
    const corre = Math.sin(paso * VAIVEN.veces * 2 * Math.PI) * VAIVEN.corre;
    const mano = { ...MANO_EN_ALTO, adentro: MANO_EN_ALTO.adentro + corre };
    const { altura } = cuerpo;
    const alzada = alzarMano(postura, altura, cuanto, delHombro(postura, altura, mano)).postura;
    return { ...alzada, antebrazos: [alzada.antebrazos[0], mostrarPalma(alzada, cuanto)] };
  };
  const posarSinSaludo = (): Postura => {
    const quieto = () => pararseEn(reposo, cuerpo, cabeza);
    if (quietud === 1) return quieto();
    const anda = darPasos(cuerpo, {
      ciclo,
      enCiclo: (otro) => (otro === ciclo ? lugar : (huellas.get(Math.round(otro * 2)) ?? reposo)),
      zancada: rapidez / cadenciaA(rapidez),
      velocidad: rapidez,
      mirada: cabeza,
      carrera: carreraA(rapidez),
      seAgacha: SE_AGACHA,
    });
    return quietud === 0 ? anda : mezclarPosturas(anda, quieto(), suavizar(quietud));
  };

  empezarEn(primero, ahora);
  return {
    recibir(paso, ahora) {
      const ultima = camino.at(-1);
      const metros = ultima ? metrosEntre(ultima, paso) : Number.POSITIVE_INFINITY;
      if (!ultima || metros > SALTO) {
        empezarEn(paso, ahora);
        return;
      }
      const visto = ahora - DEMORA;
      let sale = ultima.cuando;
      let dura = ENTRE_PASOS;
      if (visto > sale) {
        // Ya había llegado: sale de ahí, y no de medio camino.
        dura = Math.min(Math.max(metros / CAMINANDO, PRIMER_PASO), DEMORA);
        sale = ahora - dura;
        camino.push({ ...ultima, cuando: sale });
      }
      const cuando = Math.max(ahora, sale + Math.max(dura, metros / TOPE));
      camino.push({ ...paso, cuando });
    },
    avanzar(ahora) {
      const desdeEntonces = ahora - (antes ?? Number.NEGATIVE_INFINITY);
      antes = ahora;
      const visto = ahora - DEMORA;
      // Solo hace falta lo que todavía se promedia.
      while ((camino[1]?.cuando ?? Number.POSITIVE_INFINITY) < visto - SUAVE * 2) camino.shift();
      const marcha = marchaEn(visto, visto);
      const sitio = { ...suave(visto), arriba: en(visto).arriba ?? false };
      const porLlegar = (camino.at(-1)?.cuando ?? 0) + SUAVE * 2 > visto;
      const sigueAhi = parado && metrosEntre(sitio, reposo) < ARRANCA;
      if (desdeEntonces > PAUSA && !sigueAhi) {
        plantarse(pararEn({ ...sitio, rumbo: 0 }, marcha.rumbo));
        return porLlegar;
      }
      const pasaron = Math.min(desdeEntonces, AVANCE_MAXIMO);
      rapidez = marcha.rapidez;
      if (parado) {
        const gira = Math.abs(giroCorto(marcha.rumbo - lugar.rumbo)) > SOLO_LA_CABEZA;
        if (sigueAhi && !gira && rapidez < ARRANCA) {
          const falta = giroCorto(marcha.rumbo - lugar.rumbo) - cabeza;
          cabeza += falta * (1 - Math.exp(-pasaron * 8));
          quietud = Math.min(quietud + pasaron / CAMBIO, 1);
          return porLlegar || quietud < 1 || Math.abs(falta) > 0.01;
        }
        parado = false;
      }
      quietud = Math.max(quietud - pasaron / CAMBIO, 0);
      cabeza *= Math.exp(-pasaron * 8);

      const [pronto, tope] = [1 - Math.exp(-pasaron * 9), GIRA * pasaron];
      const giro = giroCorto(marcha.rumbo - lugar.rumbo) * pronto;
      const piso = alturaEn(sitio, sitio.arriba);
      lugar = {
        x: sitio.x,
        y: lugar.y + (piso - lugar.y) * (1 - Math.exp(-pasaron * 10)),
        z: sitio.z,
        rumbo: lugar.rumbo + Math.min(Math.max(giro, -tope), tope),
        ritmo: Math.min(rapidez / A_SU_RITMO, 1),
      };
      const apoyo = apoyoAl(carreraA(rapidez));
      const cadencia = cadenciaA(rapidez) * apuro(apoyo.despues);
      const fase = Math.floor((ciclo - DOS_PIES) * 2 + 1) / 2 + DOS_PIES;
      ciclo += cadencia * pasaron;
      if (ciclo >= fase && yaLlego(fase, marcha.rumbo)) {
        ciclo = fase;
        parado = true;
        reposo = { ...lugar, y: piso, ritmo: 0 };
        lugar = reposo;
        return true;
      }
      buscarPisadas(visto, cadencia, apoyo, pasaron);
      return true;
    },
    plantar(ahora) {
      antes = ahora;
      const ultima = camino.at(-1) ?? primero;
      plantarse(pararEn(ultima, ultima.rumbo));
    },
    get lugar() {
      return lugar;
    },
    saludar(ahora) {
      saludo = ahora;
    },
    get saludando() {
      return saluda();
    },
    posar: () => conSaludo(posarSinSaludo()),
  };
}

/** Gira el antebrazo derecho sobre sí mismo hasta que el pulgar queda hacia la cabeza, y la palma al frente. */
function mostrarPalma({ tronco, antebrazos: [, hueso] }: Postura, cuanto: number): Hueso {
  const aLaCabeza = cruz([0, 1, 0], tronco.frente);
  const pulgar = acercar(hueso.frente, aLaCabeza, cuanto);
  const sobra = punto(pulgar, hueso.arriba);
  return { ...hueso, frente: unir([0, 0, 0], sumar(pulgar, hueso.arriba, -sobra)) };
}

const mezclar = (a: number, b: number, parte: number) => a + (b - a) * parte;

const mezclarLugares = (a: Lugar, b: Lugar, parte: number): Lugar => ({
  x: mezclar(a.x, b.x, parte),
  y: mezclar(a.y, b.y, parte),
  z: mezclar(a.z, b.z, parte),
  rumbo: a.rumbo + giroCorto(b.rumbo - a.rumbo) * parte,
  ritmo: mezclar(a.ritmo, b.ritmo, parte),
});
