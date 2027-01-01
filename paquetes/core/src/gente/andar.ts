// Adaptado de Bogotown (dist/vida.js), © 2026 Julián Núñez y colaboradores. MIT: apps/juego/public/licencias/bogotown.txt

import { cruz, sumar, type Vector } from '../malla/malla.ts';
import { type Atencion, atender } from './notar.ts';
import { type Caminante, dondeEsta, type Lugar, suavizar } from './persona.ts';

/** Lo que cambia de un cuerpo a otro y se nota al caminar. */
export interface Cuerpo {
  /** En metros. */
  readonly altura: number;
  /** Qué tan ancho es el tronco: 1 es lo normal. Separa los hombros y las piernas. */
  readonly ancho: number;
  /** Cuánto se alarga o se acorta el paso: 1 es lo normal. */
  readonly soltura: number;
  /** Cuánto mueve los brazos: 1 es lo normal. */
  readonly braceo: number;
  /** De 0 a 1: cuánto se inclina la espalda con la edad. */
  readonly encorvado?: number;
  /** De 0 a 1: su manera de pararse y de sentarse. */
  readonly manera?: number;
  /** Si está quieto, lo va mirando. */
  readonly celular?: boolean;
}

/** Una parte rígida del cuerpo. `arriba` y `frente` miden 1, pero no siempre forman un ángulo recto. */
export interface Hueso {
  /** La articulación de la que cuelga o en la que se apoya. */
  readonly origen: Vector;
  readonly arriba: Vector;
  readonly frente: Vector;
}

export type Par = readonly [izquierdo: Hueso, derecho: Hueso];

export interface Postura {
  readonly sentada: boolean;
  readonly tronco: Hueso;
  readonly cabeza: Hueso;
  readonly muslos: Par;
  readonly piernas: Par;
  /** El origen es el tobillo. */
  readonly pies: Par;
  readonly brazos: Par;
  readonly antebrazos: Par;
}

/** Proporciones del cuerpo, en partes de la altura. El dibujo usa las mismas. */
export const CUERPO = {
  cadera: 0.485,
  muslo: 0.225,
  pierna: 0.222,
  tobillo: 0.045,
  talon: 0.035,
  punta: 0.11,
  /** Del centro a cada lado. */
  ladoCadera: 0.048,
  hombro: 0.302,
  ladoHombro: 0.107,
  brazo: 0.165,
  /** Del codo a la palma. */
  antebrazo: 0.2,
  cuello: 0.345,
} as const;

/** Cuánto sube la cadera de quien está quieto y de pie: las rodillas quedan casi rectas. */
export const ESTIRADO = 0.006;
/** Parte del ciclo, a cada lado de la mitad de la pisada, en que el pie está en el piso. */
const APOYO = 0.26;
/** Entre un pie y el otro, en partes de la altura y del centro a cada lado. */
const LADO_PIE = 0.036;
/** En radianes: cuánto levanta el talón al despegar y la punta al llegar. */
const DESPEGUE = 0.52;
const LLEGADA = 0.26;
/** Cuánto sube el pie en el aire, en partes de la altura. */
const ALZADA = 0.03;
const GRAVEDAD = 9.8;
/** Al caminar el cuerpo se carga sobre el pie que apoya, y los hombros giran al contrario de la cadera. */
const CARGA = 0.009;
/** Lo que baja de más, para que el giro de la cadera no estire una pierna hasta el tope. */
const HOLGURA = 0.006;
const GIRO = { cadera: 0.1, hombros: 0.12 };
/** En radianes: cuánto se abren las puntas de los pies de quien está parado. */
export const PIES_ABIERTOS = 0.16;
/** Tangente del ángulo: cuánto se echa hacia adelante cualquiera, y cuánto más alguien muy encorvado. */
export const ERGUIDO = 0.035;
export const ENCORVADO = 0.17;

/** Metros que avanza en un ciclo: un paso con cada pie. */
export function medirZancada({ altura, soltura }: Cuerpo, velocidad: number): number {
  const pierna = CUERPO.cadera * altura;
  const v = Math.min(1.7, Math.max(0.8, velocidad));
  return 2.63 * pierna * (v / Math.sqrt(GRAVEDAD * pierna)) ** 0.55 * soltura;
}

/** Cómo se ve alguien en ese segundo. Igual que `dondeEsta`, no guarda nada. */
export function caminar(
  persona: Caminante,
  cuerpo: Cuerpo,
  segundos: number,
  atencion?: Atencion,
): Postura {
  const { velocidad, recorrido, fase, empuja } = persona;
  const zancada = medirZancada(cuerpo, velocidad);
  const ciclo = (segundos * velocidad + fase * recorrido.largo) / zancada;
  return darPasos(
    cuerpo,
    {
      ciclo,
      enCiclo: (otro) => dondeEsta(persona, segundos + ((otro - ciclo) * zancada) / velocidad),
      zancada,
      velocidad,
      mirada: pasear(segundos, fase * 40),
      empuja: empuja !== undefined,
    },
    atencion,
  );
}

/** Un momento de alguien que camina, por la línea que sea. */
export interface Andando {
  /** Pasos de a dos que lleva: crece uno cada vez que pisa con los dos pies. */
  readonly ciclo: number;
  /** Dónde va en cualquier otro momento, para saber dónde pisó y dónde va a pisar. */
  readonly enCiclo: (ciclo: number) => Lugar;
  /** Metros de un ciclo a su paso. */
  readonly zancada: number;
  /** En metros por segundo. */
  readonly velocidad: number;
  readonly mirada: number;
  readonly empuja?: boolean;
}

export function darPasos(
  cuerpo: Cuerpo,
  { ciclo, enCiclo, zancada, velocidad, mirada, empuja = false }: Andando,
  atencion?: Atencion,
): Postura {
  const lugar = enCiclo(ciclo);
  // Cada pisada queda fija donde el cuerpo pasa por encima de ella. Así el pie no resbala ni al girar.
  const pie = (desfase: number): Pie => {
    const u = ciclo - desfase;
    const pisada = Math.round(u);
    const s = u - pisada;
    const pisar = (n: number) => enCiclo(n + desfase);
    if (Math.abs(s) <= APOYO) return { ...pisar(pisada), alzada: 0, cabeceo: cabecear(s / APOYO) };
    const sale = s > 0 ? pisada : pisada - 1;
    return volar(pisar(sale), pisar(sale + 1), (u - sale - APOYO) / (1 - 2 * APOYO));
  };
  // Lo que debe bajar la cadera para que la pierna de adelante alcance el piso.
  const { cadera, muslo, pierna } = CUERPO;
  const talon = apoyar(-LLEGADA);
  const alcance = APOYO * zancada + talon.avance * cuerpo.altura;
  const estirada = Math.sqrt(((muslo + pierna) * cuerpo.altura) ** 2 - alcance ** 2);
  const caida =
    (Math.max((cadera - talon.alto) * cuerpo.altura - estirada, 0) + HOLGURA * cuerpo.altura) *
    lugar.ritmo;
  // Entre un pie y el otro las piernas están más abiertas y el cuerpo baja.
  const bajada = (caida * (1 - Math.cos(4 * Math.PI * ciclo))) / 2;
  const fuerza = (0.19 + velocidad * 0.09) * cuerpo.braceo * (0.55 + 0.45 * lugar.ritmo);
  return armar(cuerpo, lugar, {
    bajada,
    pies: [pie(0), pie(0.5)],
    ladeo: -CARGA * Math.cos(2 * Math.PI * ciclo) * lugar.ritmo,
    giroCadera: -GIRO.cadera * Math.sin(2 * Math.PI * ciclo) * lugar.ritmo,
    // Quien empuja lleva las manos quietas en la manija.
    giroHombros: empuja
      ? 0
      : GIRO.hombros * cuerpo.braceo * Math.sin(2 * Math.PI * ciclo) * lugar.ritmo,
    inclinacion: ERGUIDO + ENCORVADO * (cuerpo.encorvado ?? 0),
    mirada: atender(mirada, atencion?.giro, atencion),
    agacha: atender(0, atencion?.baja, atencion),
    bracear: empuja
      ? empujar(lugar, cuerpo.altura)
      : colgar((lado) => {
          const angulo = 2 * Math.PI * ciclo - 0.11;
          return {
            hombro: -lado * Math.sin(angulo) * fuerza + 0.05,
            codo: 0.33 - 0.2 * lado * Math.sin(angulo - 0.48),
          };
        }),
  });
}

/** Hacia dónde mira alguien que no mira nada en especial. Son vaivenes que no coinciden: no se nota que se repiten. */
export const pasear = (segundos: number, desfase: number): number => {
  const t = segundos + desfase;
  return 0.24 * Math.sin(t * 0.37) + 0.14 * Math.sin(t * 0.83);
};

/** De pie y quieto donde está en ese segundo. */
export function pararse(persona: Caminante, cuerpo: Cuerpo, segundos: number): Postura {
  const lugar = dondeEsta(persona, segundos);
  const pie = (lado: number): Pie => ({
    ...lugar,
    rumbo: lugar.rumbo + lado * PIES_ABIERTOS,
    alzada: 0,
    cabeceo: 0,
  });
  const bracear = persona.empuja
    ? empujar(lugar, cuerpo.altura)
    : colgar(() => ({ hombro: 0.03, codo: 0.2 }));
  const bajada = -ESTIRADO * cuerpo.altura;
  return armar(cuerpo, lugar, {
    bajada,
    pies: [pie(-1), pie(1)],
    bracear,
    ladeo: persona.empuja ? 0 : ((cuerpo.manera ?? 0.5) - 0.5) * 0.04,
    inclinacion: ERGUIDO + ENCORVADO * (cuerpo.encorvado ?? 0),
    mirada: pasear(0, persona.fase * 40),
  });
}

export interface Pie extends Lugar {
  /** De 0 a 1. */
  readonly alzada: number;
  /** En radianes: positivo levanta el talón y negativo la punta. */
  readonly cabeceo: number;
}

/** `s` va de -1, cuando toca el piso, a 1, cuando lo suelta. */
function cabecear(s: number): number {
  if (s < 0) return -LLEGADA * suavizar(Math.max(-s * 2 - 1, 0));
  return DESPEGUE * suavizar(Math.max(s * 1.4 - 0.4, 0));
}

function volar(desde: Lugar, hasta: Lugar, parte: number): Pie {
  const avance = suavizar(parte);
  const mezclar = (a: number, b: number) => a + (b - a) * avance;
  const giro = hasta.rumbo - desde.rumbo;
  return {
    x: mezclar(desde.x, hasta.x),
    y: mezclar(desde.y, hasta.y),
    z: mezclar(desde.z, hasta.z),
    // `rumbo` puede traer vueltas completas de más: se toma el giro corto.
    rumbo: desde.rumbo + Math.atan2(Math.sin(giro), Math.cos(giro)) * avance,
    ritmo: mezclar(desde.ritmo, hasta.ritmo),
    alzada: Math.sin(Math.PI * parte),
    cabeceo: mezclar(DESPEGUE, -LLEGADA),
  };
}

/** Hacia dónde sube cada hueso del brazo que nace en `hombro`. El lado es -1 a la izquierda y 1 a la derecha. */
export type Bracear = (
  lado: number,
  hombro: Vector,
  ejes: { readonly cadera: Vector; readonly frente: Vector; readonly derecha: Vector },
) => { readonly brazo: Vector; readonly antebrazo: Vector };

/** Hacia dónde sale el codo. */
export interface Codo {
  readonly abajo: number;
  readonly atras: number;
  readonly afuera: number;
}
const CODO: Codo = { abajo: 0.6, atras: 0.8, afuera: 0.35 };

/** Brazos que se doblan para que cada mano llegue a su punto. */
export const alcanzar =
  (
    altura: number,
    manoEn: (lado: number, ejes: Parameters<Bracear>[2]) => Vector,
    { abajo, atras, afuera }: Codo = CODO,
  ): Bracear =>
  (lado, hombro, ejes) => {
    const { frente, derecha } = ejes;
    const hacia = sumar(sumar([0, -abajo, 0], frente, -atras), derecha, lado * afuera);
    const { medio, fin } = doblar(
      hombro,
      manoEn(lado, ejes),
      hacia,
      CUERPO.brazo * altura,
      CUERPO.antebrazo * altura,
    );
    return { brazo: unir(medio, hombro), antebrazo: unir(fin, medio) };
  };

/** Metros desde los pies de quien empuja hasta la manija de su carrito. */
const MANIJA = { alto: 1, adelante: 0.42, lado: 0.2 };

const empujar = ({ x, y, z }: Lugar, altura: number): Bracear =>
  alcanzar(altura, (lado, { frente, derecha }) =>
    sumar(sumar([x, y + MANIJA.alto, z], frente, MANIJA.adelante), derecha, lado * MANIJA.lado),
  );

interface Pose {
  /** Cuánto baja la cadera frente a quien está de pie, en metros. */
  readonly bajada: number;
  readonly pies: readonly [Pie, Pie];
  readonly bracear: Bracear;
  readonly sentada?: boolean;
  /** Del centro a cada pie, en partes de la altura. */
  readonly ladoPie?: number;
  /** Cuánto se echa hacia adelante: la tangente del ángulo. */
  readonly inclinacion?: number;
  /** Hacia dónde gira la cabeza frente al cuerpo, en radianes. */
  readonly mirada?: number;
  /** Cuánto baja la cara, en radianes. */
  readonly agacha?: number;
  /** Cuánto se corre la cadera hacia la derecha para cargar ese pie, en partes de la altura. */
  readonly ladeo?: number;
  /** Cuánto giran frente al rumbo, en radianes. */
  readonly giroCadera?: number;
  readonly giroHombros?: number;
}

/** Brazos que cuelgan y se mecen, según el ángulo del hombro y el del codo. */
function colgar(
  angulos: (lado: number) => { readonly hombro: number; readonly codo: number },
): Bracear {
  return (lado, _, { frente, derecha }) => {
    const { hombro, codo } = angulos(lado);
    // Cuelga un poco abierto para no atravesar la cadera.
    const hacia = (angulo: number, abierto: number) =>
      normalizar(
        sumar(
          sumar(por(ARRIBA, Math.cos(angulo)), frente, -Math.sin(angulo)),
          derecha,
          -lado * abierto,
        ),
      );
    return { brazo: hacia(hombro, 0.13), antebrazo: hacia(hombro + codo, 0.03) };
  };
}

export function armar(
  { altura, ancho }: Pick<Cuerpo, 'altura' | 'ancho'>,
  { x, y, z, rumbo }: Lugar,
  pose: Pose,
): Postura {
  const { bajada, pies, bracear, sentada = false, ladoPie = LADO_PIE, ladeo = 0 } = pose;
  const { giroCadera = 0, giroHombros = 0, agacha = 0 } = pose;
  const frente = mirar(rumbo);
  const deLaCadera = aLaDerecha(rumbo + giroCadera);
  const alFrente = mirar(rumbo + giroHombros);
  const derecha = aLaDerecha(rumbo + giroHombros);
  const enElCentro: Vector = [x, y + CUERPO.cadera * altura - bajada, z];
  const tronco = normalizar(
    // Los hombros se quedan casi en su lugar: se ladea la cadera, no todo el cuerpo.
    sumar(sumar(ARRIBA, frente, pose.inclinacion ?? ERGUIDO), derecha, -ladeo * 2.2),
  );

  /** Dónde nace la pierna: del lado que no carga, un poco más abajo. */
  const ingle = (desde: Vector, lado: number) =>
    sumar(
      sumar(desde, deLaCadera, lado * CUERPO.ladoCadera * altura * ancho),
      ARRIBA,
      lado * ladeo * 0.4 * altura,
    );
  const apoyos = pies.map((pie, i) => {
    const lado = i === 0 ? -1 : 1;
    const punta = mirar(pie.rumbo);
    const { avance, alto } = apoyar(pie.cabeceo * pie.ritmo);
    const planta: Vector = [pie.x, pie.y + (alto + ALZADA * pie.alzada) * altura, pie.z];
    return sumar(
      sumar(planta, aLaDerecha(pie.rumbo), lado * ladoPie * altura * ancho),
      punta,
      avance * altura,
    );
  });
  const corrida = sumar(enElCentro, aLaDerecha(rumbo), ladeo * altura);
  const cadera = sumar(
    corrida,
    ARRIBA,
    -loQueFalta(apoyos, (i) => ingle(corrida, i * 2 - 1), altura),
  );

  const pierna = (pie: Pie, lado: number) => {
    const inicio = ingle(cadera, lado);
    const punta = mirar(pie.rumbo);
    const tobillo = apoyos[lado < 0 ? 0 : 1] ?? inicio;
    const hacia = normalizar(sumar(frente, punta, 1));
    const { medio: rodilla, fin } = doblar(
      inicio,
      tobillo,
      hacia,
      CUERPO.muslo * altura,
      CUERPO.pierna * altura,
    );
    const muslo = unir(rodilla, inicio);
    const inclinado = pie.cabeceo * pie.ritmo;
    return {
      // Sentado, el muslo va acostado: su frente no puede ser el mismo del cuerpo.
      muslo: { origen: inicio, arriba: muslo, frente: cruz(muslo, derecha) },
      pierna: { origen: rodilla, arriba: unir(fin, rodilla), frente: hacia },
      pie: {
        origen: fin,
        arriba: sumar(por(ARRIBA, Math.cos(inclinado)), punta, Math.sin(inclinado)),
        frente: sumar(por(punta, Math.cos(inclinado)), ARRIBA, -Math.sin(inclinado)),
      },
    };
  };
  const brazo = (lado: number) => {
    const origen = sumar(
      sumar(cadera, tronco, CUERPO.hombro * altura),
      derecha,
      lado * CUERPO.ladoHombro * altura * ancho,
    );
    const { brazo: arriba, antebrazo } = bracear(lado, origen, {
      cadera,
      frente: alFrente,
      derecha,
    });
    return {
      brazo: { origen, arriba, frente: cruz(arriba, derecha) },
      antebrazo: {
        origen: sumar(origen, arriba, -CUERPO.brazo * altura),
        arriba: antebrazo,
        frente: cruz(antebrazo, derecha),
      },
    };
  };

  const mira = mirar(rumbo + (pose.mirada ?? 0));
  const [izquierda, derechaP] = [pierna(pies[0], -1), pierna(pies[1], 1)];
  const [brazoI, brazoD] = [brazo(-1), brazo(1)];
  return {
    sentada,
    tronco: { origen: cadera, arriba: tronco, frente: alFrente },
    cabeza: {
      origen: sumar(cadera, tronco, CUERPO.cuello * altura),
      arriba: sumar(por(ARRIBA, Math.cos(agacha)), mira, Math.sin(agacha)),
      frente: sumar(por(mira, Math.cos(agacha)), ARRIBA, -Math.sin(agacha)),
    },
    muslos: [izquierda.muslo, derechaP.muslo],
    piernas: [izquierda.pierna, derechaP.pierna],
    pies: [izquierda.pie, derechaP.pie],
    brazos: [brazoI.brazo, brazoD.brazo],
    antebrazos: [brazoI.antebrazo, brazoD.antebrazo],
  };
}

/** Cuánto debe bajar la cadera para que las dos piernas lleguen a su pie. Así ninguno se despega del piso. */
function loQueFalta(
  tobillos: readonly Vector[],
  inglesEn: (lado: number) => Vector,
  altura: number,
): number {
  const largo = (CUERPO.muslo + CUERPO.pierna) * altura * 0.9998;
  return tobillos.reduce((falta, tobillo, i) => {
    const ingle = inglesEn(i);
    const alLado = Math.hypot(tobillo[0] - ingle[0], tobillo[2] - ingle[2]);
    const alto = ingle[1] - tobillo[1];
    return Math.max(falta, alto - Math.sqrt(Math.max(largo ** 2 - alLado ** 2, 0)));
  }, 0);
}

/** Dónde queda el tobillo si el pie se inclina sobre la punta o sobre el talón, sin hundirse. */
function apoyar(cabeceo: number): { readonly avance: number; readonly alto: number } {
  const eje = cabeceo > 0 ? CUERPO.punta : -CUERPO.talon;
  const [coseno, seno] = [Math.cos(cabeceo), Math.sin(cabeceo)];
  return {
    avance: eje - eje * coseno + CUERPO.tobillo * seno,
    alto: eje * seno + CUERPO.tobillo * coseno,
  };
}

/** Dobla la rodilla o el codo hacia `hacia` para que la punta llegue a su sitio. `a` y `b` son los largos de cada hueso. */
export function doblar(desde: Vector, hasta: Vector, hacia: Vector, a: number, b: number) {
  const abajo = unir(desde, hasta);
  const largo = Math.min(distancia(desde, hasta), (a + b) * 0.9999);
  const hastaElDoblez = (a * a - b * b + largo * largo) / (2 * largo);
  const salida = Math.sqrt(Math.max(a * a - hastaElDoblez ** 2, 0));
  const afuera = normalizar(sumar(hacia, abajo, -punto(hacia, abajo)));
  return {
    medio: sumar(sumar(desde, abajo, hastaElDoblez), afuera, salida),
    // Si alcanza, llega justo ahí: ni un redondeo mueve un pie apoyado.
    fin: distancia(desde, hasta) > largo ? sumar(desde, abajo, largo) : hasta,
  };
}

const ARRIBA: Vector = [0, 1, 0];
export const mirar = (rumbo: number): Vector => [Math.sin(rumbo), 0, -Math.cos(rumbo)];
const aLaDerecha = (rumbo: number): Vector => [Math.cos(rumbo), 0, Math.sin(rumbo)];
const por = ([x, y, z]: Vector, k: number): Vector => [x * k, y * k, z * k];
const punto = (a: Vector, b: Vector) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const distancia = (a: Vector, b: Vector) => Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
const normalizar = (v: Vector): Vector => por(v, 1 / Math.hypot(...v));
export const unir = (desde: Vector, hasta: Vector): Vector => normalizar(sumar(hasta, desde, -1));
