import type { PerspectiveCamera } from 'three';
import type { Partes, Quienes } from '../afluencia/afluencia.ts';
import { type EstadoDeAves, entreAves } from '../animales/aves.ts';
import { type EstadoDeCompanero, entreCompanero } from '../animales/companero.ts';
import { type EstadoDeAnimales, entreAnimales } from '../animales/manada.ts';
import {
  AL_CORRER,
  type Curva,
  haciaDondeSeEcha,
  SIN_CURVA,
  sentirCurva,
  sigueIgual,
} from '../camara/curva.ts';
import {
  crearDetras,
  DE_CARRO,
  DE_MOTO,
  DESDE_LA_SILLA,
  type Detras,
  type Encuadre,
  seguirAlCarro,
} from '../camara/detras.ts';
import { A_LA_ESPALDA, crearHombro, type Hombro, NO_CABE } from '../camara/hombro.ts';
import { campoAPie } from '../camara/lente.ts';
import { ALTURA, crearOjos } from '../camara/ojos.ts';
import { type Apoyos, crearSuspension, enElCentro, type Suspension } from '../camara/suspension.ts';
import { crearVitrina, type Libre, type Vista } from '../camara/vitrina.ts';
import type { Ciudad, Fecha, Vehiculo } from '../ciudad/contrato.ts';
import type { Cuerpo, Postura } from '../gente/andar.ts';
import { crearPasos } from '../gente/pasos.ts';
import type { Lugar } from '../gente/persona.ts';
import type { Bulto, VehiculoCerca } from '../mapa/bulto.ts';
import type { Punto } from '../mapa/proyeccion.ts';
import { ENTRE_EJES } from '../mundo/manejo.ts';
import { doblarManubrio, girarHacia } from '../mundo/monopatin.ts';
import {
  acompanar,
  avanzar,
  type Condiciones,
  carrosDelJugador,
  crearMundo,
  type Entorno,
  estorbosCerca,
  frenar,
  type Orden,
  PASO,
  PASOS_POR_CARRO,
  partesDe,
  ponerHora,
  quienesDe,
  repartirTiempo,
  seMueve,
  vehiculoDe,
} from '../mundo/mundo.ts';
import { alAlcance, bajarse, elQueMira, subirse } from '../mundo/subirse.ts';
import type { Relieve } from '../suelo/relieve.ts';
import type { EstadoDelTiempo } from '../tiempo/tiempo.ts';
import type { Circulacion } from '../transito/avanzar.ts';
import type { Pose } from '../transito/carro.ts';
import { acostarse, haciaElLado } from '../transito/gesto.ts';
import type { Parqueado } from '../transito/parqueados.ts';
import type { Foco } from '../transito/reparto.ts';
import type { Entrada } from './entrada.ts';

/** Metros. Así ni la esquina de la imagen alcanza el muro en el que uno se recuesta. */
export const CERCA_A_PIE = 0.1;
/** Metros. Más lejos, nadie se fija en que la gente atraviese un carro que el jugador dejó. */
const CARROS_DE_LA_GENTE = 60;
/** Metros. Lo que levanta la tabla del monopatín. */
const ALTO_DE_LA_TABLA = 0.15;
/** Radianes. A quien va en moto se le muestra un poco de lado: de frente lo tapa el manubrio. */
const DE_LADO = 0.5;
/** Metros. Sentado en una moto se mira desde más abajo que de pie. */
const EN_LA_SILLA = -0.17;

export interface Paseo {
  /** Dónde se dibuja al jugador en este cuadro. */
  readonly en: Punto;
  /** Si va por encima de un puente. */
  readonly arriba: boolean;
  /** Hacia dónde mira, en radianes: 0 es el norte y crece hacia el oriente. */
  readonly mira: number;
  /** Qué hora es en la ciudad. */
  readonly hora: number;
  /** Falta si la ciudad es igual todos los días. */
  readonly fecha: Fecha | undefined;
  /** Qué parte de la gente y de los vehículos debe haber ahora. */
  readonly partes: Partes;
  /** Quiénes deben salir ahora. Falta si son siempre los mismos. */
  readonly quienes: Quienes | undefined;
  ponerHora(hora: number): void;
  /** Falta si la ciudad no tiene clima. Mientras no cambie, es el mismo. */
  readonly tiempo: EstadoDelTiempo | undefined;
  /** Lo cambia de una, sin pasar por lo que hay en medio. */
  ponerTiempo(tiempo: EstadoDelTiempo): void;
  /** Cómo se dibujan los animales en este cuadro. */
  readonly animales: EstadoDeAnimales;
  readonly aves: EstadoDeAves;
  /** Falta si nadie acompaña a quien camina. */
  readonly companero: EstadoDeCompanero | undefined;
  /** Dónde quedó en el último paso, sin afinar para dibujarlo. Falta también si va subido en el carro. */
  readonly dondeCompanero: EstadoDeCompanero | undefined;
  /** Claves de los negocios abiertos. Mientras no cambie, es la misma lista. */
  readonly abiertos: readonly string[];
  /** Los carros antes y después de su último paso, y cuánto va de uno a otro, de 0 a 1. */
  readonly circulacion:
    | { readonly antes: Circulacion; readonly ahora: Circulacion; readonly parte: number }
    | undefined;
  /** Segundos de juego. */
  readonly segundos: number;
  /** Pasa el tiempo y dice si quien camina o su mirada siguen moviéndose. Sin `ritmo`, la hora no cambia. */
  seguir(
    segundos: number,
    quietos: boolean,
    alrededor?: Alrededor & Pick<Condiciones, 'ritmo' | 'gente'>,
  ): boolean;
  /** Pasa el tiempo sin que nadie camine ni cambie la hora, como cuando la cámara la lleva una toma. */
  esperar(segundos: number, quietos: boolean, foco: Foco, alrededor?: Alrededor): void;
  ponerCamara(camara: PerspectiveCamera): void;
  /** Grados que la vista se abre de más por ir rápido. */
  readonly abre: number;
  /** Pasa de verse desde atrás a verse desde los ojos, o al revés. Dice qué vista cambió, si alguna puede. */
  cambiarVista(): keyof Vistas | undefined;
  /** Muestra a quien juega de frente en esa parte de la pantalla, y mientras tanto no anda. Sin ella, vuelve. */
  mostrar(libre: Libre | undefined): void;
  /** Si se ve desde los ojos, a pie y en moto. */
  readonly desdeLosOjos: Vistas;
  /** Cómo se dibuja quien juega, a pie y desde atrás. Falta si no se ve. Mientras no se mueva, es el mismo. */
  readonly propio: Propio | undefined;
  /** Cómo va ahora. No mira la entrada: ella misma lo pregunta. */
  readonly comoVa: 'pie' | 'monopatin' | 'volante';
  /** Cómo se dibuja la moto o el monopatín desde los ojos de quien va encima. Falta si no va en uno o si se ve desde atrás. */
  readonly montura: Montura | undefined;
  /** El carro o la moto que maneja, como se dibuja en este cuadro. */
  readonly carro: CarroEnMano | undefined;
  readonly parqueados: readonly Parqueado[];
  /** Lo que ocupa el que maneja y para dónde va. */
  readonly vehiculo: VehiculoCerca | undefined;
  /** Animales, puestos abiertos y gente quieta a su alrededor. */
  estorbos(presentes?: Condiciones['presentes']): ReturnType<typeof estorbosCerca>;
  /** Lo que ocupan los que ha dejado cerca. */
  readonly bultos: readonly Bulto[];
  /** A cuáles se puede subir desde ahí. Mientras no cambie, es la misma lista. */
  readonly alAlcance: readonly Parqueado[];
  /** De esos, el que mira. */
  readonly elQueMira: Parqueado | undefined;
  /** Se sube a ese. Dice si se subió. */
  subirse(cual: Parqueado | undefined): boolean;
  /** Se baja a un lado y lo deja ahí. Dice si había por dónde. */
  bajarse(presentes?: Condiciones['presentes']): boolean;
  /** Trae a quien acompaña, o lo manda a casa. */
  acompanar(va: boolean): void;
  /** Lo detiene en seco. */
  frenar(): void;
}

/** Lo que se ve, quiénes están y qué tiempo viene. */
type Alrededor = Pick<Condiciones, 'vista' | 'presentes' | 'tiempo'>;

export interface CarroEnMano extends Pose, Pick<Parqueado, 'id' | 'vehiculo' | 'tono'> {
  /** Metros por segundo: negativa si va para atrás. */
  readonly velocidad: number;
  /** Radianes que están torcidas las llantas de adelante, positivos a la derecha. */
  readonly timon: number;
  /** Metros por segundo, siempre positiva. */
  readonly rapidez: number;
  /** Si va por encima de un puente. */
  readonly arriba?: true;
  /** Lo que lo separa del terreno, suavizado: sube y baja los andenes sin brincos. */
  readonly apoyos: Apoyos;
}

export interface Montura extends Pick<Parqueado, 'vehiculo' | 'tono'> {
  readonly clase: NonNullable<Vehiculo['clase']>;
  /** Altura de los ojos. Sube y baja con ellos, para que no tiemble al frente. */
  readonly ojos: number;
  readonly rumbo: number;
  /** Radianes que gira el manubrio. */
  readonly dobla: number;
  /** Metros por segundo. */
  readonly rapidez: number;
}

/** A pie y en moto se recuerdan por separado. */
export interface Vistas {
  readonly pie: boolean;
  readonly moto: boolean;
}

export interface Propio {
  readonly postura: Postura;
  /** Dónde tiene los pies. */
  readonly lugar: Lugar;
}

interface Ajustes {
  /** Si la cámara sube y baja un poco con cada paso. */
  readonly conVaiven: boolean;
  /** Lo que se ve desde los ojos. Si falta, todo se ve desde atrás. */
  readonly desdeLosOjos?: Vistas | undefined;
  /** El cuerpo de quien juega. Si falta, a pie siempre se ve desde los ojos. */
  readonly cuerpo?: Cuerpo | undefined;
  /** Una sola vez, cuando la persona empieza a caminar. */
  readonly alArrancar?: (() => void) | undefined;
  /** El tiempo que hace al entrar. Si falta, la ciudad no tiene clima. */
  readonly tiempo?: EstadoDelTiempo | undefined;
}

const DESDE_ATRAS: Vistas = { pie: false, moto: false };
const QUIETO = { adelante: 0, lado: 0, correr: false };
const EN_EL_SUELO: Apoyos = { delante: 0, detras: 0, izquierda: 0, derecha: 0 };

/** Un paseo a pie: junta lo que pide la persona, las reglas del mundo y los ojos. */
export function crearPaseo(
  ciudad: Ciudad,
  { alturaEn, terrenoEn }: Pick<Relieve, 'alturaEn' | 'terrenoEn'>,
  entorno: Entorno,
  entrada: Entrada,
  { conVaiven, alArrancar, tiempo, cuerpo, desdeLosOjos = DESDE_ATRAS }: Ajustes,
): Paseo {
  let mundo = crearMundo(ciudad, entorno, tiempo);
  let antes = mundo;
  let carrosAntes = mundo.circulacion;
  let guardado = 0;
  let arranco = false;
  let en: Punto = mundo.jugador;
  const ojos = crearOjos(alturaEn(en, mundo.jugador.arriba), conVaiven);
  let altura = ojos.mover(alturaEn(en, mundo.jugador.arriba), 0, 0);

  /** Falta al ver desde los ojos. */
  let detras: Detras | undefined;
  let hombro: Hombro | undefined;
  let conSusOjos = desdeLosOjos;
  let curva: Curva = SIN_CURVA;
  let ojo: (Punto & { readonly y: number }) | undefined;
  let rumboDelCarro = 0;
  let suspension: Suspension | undefined;
  let apoyos: Apoyos = EN_EL_SUELO;
  let alcanza:
    | (Pick<typeof mundo, 'jugador' | 'parqueados'> & { readonly cuales: readonly Parqueado[] })
    | undefined;

  const claseDe = (vehiculo: string) => entorno.calles?.vehiculos[vehiculo]?.clase;
  const enMoto = () => claseDe(mundo.jugador.carro?.vehiculo ?? '') === 'moto';
  /** A quiénes tiene a la mano. Solo se vuelve a buscar si algo cambió de sitio. */
  const buscarAlAlcance = () => {
    const { jugador, parqueados } = mundo;
    if (alcanza?.jugador !== jugador || alcanza.parqueados !== parqueados) {
      alcanza = { jugador, parqueados, cuales: alAlcance(mundo, entorno) };
    }
    return alcanza.cuales;
  };

  const pisoEn = (punto: Punto) => alturaEn(punto, mundo.jugador.arriba);
  const alcance: Entorno['choques']['alcance'] = (...tramo) => {
    const { choques, arriba } = entorno;
    return (mundo.jugador.arriba && arriba ? arriba.choques : choques).alcance(...tramo);
  };
  const encuadre = (): Encuadre | undefined => {
    const { carro } = mundo.jugador;
    if (enMoto()) return conSusOjos.moto ? undefined : DE_MOTO;
    return carro && DE_CARRO;
  };
  const aPie = () => !mundo.jugador.carro && !mundo.jugador.monopatin;
  const vitrina = crearVitrina({ alcance }, pisoEn);
  const pasos = cuerpo && crearPasos(cuerpo, alturaEn, { ...mundo.jugador, arriba: false });
  let propio: Propio | undefined;
  const ponerDetras = () => {
    const suyo = encuadre();
    // En un monopatín siempre se ve desde los ojos.
    hombro = cuerpo && aPie() && !conSusOjos.pie ? crearHombro({ alcance }, pisoEn) : undefined;
    detras = hombro ?? (suyo && crearDetras({ alcance }, pisoEn, suyo));
    ojo = undefined;
    curva = SIN_CURVA;
    propio = undefined;
    const { rumbo, arriba = false } = mundo.jugador;
    pasos?.plantar(en, rumbo, arriba);
  };
  const mirada = () => ({ rumbo: entrada.orden().rumbo, inclinacion: entrada.inclinacion() });
  ponerDetras();
  /** Lleva a quien camina y a la cámara que lo sigue. Dice si algo se mueve todavía. */
  const seguirAPie = (
    { rumbo, va }: { readonly rumbo: number; readonly va: Punto },
    segundos: number,
    quietos: boolean,
  ): boolean => {
    const { cara } = vitrina;
    if (!pasos || !aPie()) return false;
    if (!hombro && cara === undefined) {
      propio = undefined;
      return false;
    }
    const { x, z } = en;
    const { arriba = false } = mundo.jugador;
    const marcha = {
      ...{ x, z, arriba, rumbo: cara ?? rumbo },
      rapidez: Math.hypot(va.x, va.z),
      mira: cara ?? entrada.orden().rumbo,
      adelante: (falta: number) => ({ x: x + va.x * falta, z: z + va.z * falta }),
    };
    // Con menos movimiento aparece ya volteado.
    if (quietos && cara !== undefined && Math.abs(girarHacia(pasos.lugar.rumbo, cara)) > 0.1) {
      pasos.plantar(en, cara, arriba);
      propio = undefined;
    }
    const anda = pasos.avanzar(marcha, segundos);
    // Con menos movimiento la cámara no llega tarde a nada.
    const tarda = quietos ? Number.POSITIVE_INFINITY : segundos;
    ojo = hombro?.mover(en, mirada(), tarda, altura - ALTURA);
    const tapa = (hombro?.tapa() ?? true) && vitrina.parte * A_LA_ESPALDA < NO_CABE;
    if (tapa) propio = undefined;
    else if (anda || !propio) propio = { postura: pasos.posar(), lugar: pasos.lugar };
    return anda || hombro?.quieta() === false;
  };
  /** La cámara de la moto siente la curva: se ladea, llega tarde y se aleja con la velocidad. */
  const tomarLaCurva = (giro: number, segundos: number, quietos: boolean): boolean => {
    const { carro } = mundo.jugador;
    const suyo = entorno.calles?.vehiculos[carro?.vehiculo ?? ''];
    const antes = curva;
    if (quietos || !detras || !enMoto() || !carro || !suyo) curva = SIN_CURVA;
    else {
      const { velocidad, timon } = carro;
      const acostada = acostarse(haciaElLado(velocidad, timon, suyo.largo * ENTRE_EJES));
      const rapidez = Math.abs(velocidad) / suyo.velocidad;
      curva = sentirCurva(curva, { giro, acostada, rapidez }, segundos);
    }
    return !sigueIgual(antes, curva);
  };
  /** Al subirse o bajarse no viaja de un sitio al otro: aparece. */
  const cambiar = (nuevo: typeof mundo): boolean => {
    if (nuevo === mundo) return false;
    mundo = nuevo;
    antes = { ...antes, jugador: mundo.jugador, parqueados: mundo.parqueados };
    en = mundo.jugador;
    rumboDelCarro = mundo.jugador.rumbo;
    const { carro, rumbo } = mundo.jugador;
    ponerDetras();
    const { largo = 0, ancho = 0 } = entorno.calles?.vehiculos[carro?.vehiculo ?? ''] ?? {};
    suspension =
      carro && crearSuspension((punto) => pisoEn(punto) - terrenoEn(punto), largo / 3, ancho / 2);
    apoyos = suspension?.mover({ ...en, rumbo }, 0) ?? EN_EL_SUELO;
    return true;
  };
  /** La mirada sigue al carro o a la moto. Dice si todavía se mueve. */
  const seguirAlFrente = (rumbo: number, segundos: number, quietos: boolean): boolean => {
    if (!mundo.jugador.carro) return false;
    const giro = girarHacia(rumboDelCarro, rumbo);
    rumboDelCarro = rumbo;
    const vuelveA = !detras ? DESDE_LA_SILLA : (enMoto() ? DE_MOTO : DE_CARRO).inclinacion;
    const nueva = seguirAlCarro(mirada(), giro, rumbo, entrada.sinMirar(), segundos, vuelveA);
    entrada.ponerMirada(nueva);
    apoyos = suspension?.mover({ ...en, rumbo }, segundos) ?? EN_EL_SUELO;
    const sigue = tomarLaCurva(giro, segundos, quietos);
    ojo = detras?.mover(
      en,
      { ...nueva, rumbo: nueva.rumbo - curva.atraso },
      segundos,
      terrenoEn(en) + enElCentro(apoyos),
      curva.afan * AL_CORRER.metros,
      haciaDondeSeEcha(curva),
    );
    return sigue || !nueva.llego || detras?.quieta() === false || suspension?.quieta() === false;
  };

  const pasar = (segundos: number, orden: Orden, condiciones: Condiciones) => {
    const reparto = repartirTiempo(guardado, segundos);
    guardado = reparto.guardado;
    for (let i = 0; i < reparto.pasos; i++) {
      antes = mundo;
      mundo = avanzar(mundo, orden, entorno, condiciones);
      if (mundo.circulacion !== antes.circulacion) carrosAntes = antes.circulacion;
    }
  };

  return {
    get en() {
      return en;
    },
    get arriba() {
      return mundo.jugador.arriba === true;
    },
    get mira() {
      return entrada.orden().rumbo;
    },
    get hora() {
      return mundo.hora;
    },
    get fecha() {
      return mundo.fecha;
    },
    get partes() {
      return partesDe(mundo, entorno);
    },
    get quienes() {
      return quienesDe(mundo, entorno);
    },
    get comoVa() {
      const { carro, monopatin } = mundo.jugador;
      return carro ? 'volante' : monopatin ? 'monopatin' : 'pie';
    },
    get montura() {
      const { rumbo: ahora, monopatin, carro } = mundo.jugador;
      const suya = monopatin ?? carro;
      const clase = claseDe(suya?.vehiculo ?? '');
      if (!suya || !clase || detras || (enMoto() && vitrina.cara !== undefined)) return undefined;
      const { rumbo } = antes.jugador;
      const apunta = rumbo + girarHacia(rumbo, ahora) * (guardado / PASO);
      return {
        clase,
        vehiculo: suya.vehiculo,
        tono: suya.tono,
        ojos: altura,
        rumbo: apunta,
        dobla: carro?.timon ?? doblarManubrio(apunta, entrada.orden().rumbo),
        rapidez: Math.abs(suya.velocidad),
      };
    },
    get carro() {
      const { carro, rumbo: ahora } = mundo.jugador;
      if (!carro) return undefined;
      const { id, vehiculo, tono, velocidad, timon } = carro;
      const { rumbo } = antes.jugador;
      return {
        ...{ id, vehiculo, tono, velocidad, timon, x: en.x, z: en.z },
        rumbo: rumbo + girarHacia(rumbo, ahora) * (guardado / PASO),
        rapidez: Math.abs(velocidad),
        ...(mundo.jugador.arriba && { arriba: mundo.jugador.arriba }),
        apoyos,
      };
    },
    get vehiculo() {
      return vehiculoDe({ ...mundo.jugador, x: en.x, z: en.z }, entorno.calles);
    },
    get bultos() {
      const { carro: _, ...aPie } = mundo.jugador;
      return carrosDelJugador({ ...mundo, jugador: aPie }, entorno.calles, CARROS_DE_LA_GENTE);
    },
    get parqueados() {
      return mundo.parqueados;
    },
    get alAlcance() {
      return buscarAlAlcance();
    },
    get elQueMira() {
      return elQueMira(buscarAlAlcance(), mundo.jugador, entrada.orden().rumbo);
    },
    subirse: (cual) =>
      vitrina.cara === undefined && cambiar(subirse(mundo, entorno, cual, entrada.orden().rumbo)),
    bajarse: (presentes) =>
      vitrina.cara === undefined && cambiar(bajarse(mundo, entorno, presentes)),
    estorbos: (presentes) => estorbosCerca(mundo, entorno, presentes),
    frenar() {
      mundo = frenar(mundo);
      antes = { ...antes, jugador: mundo.jugador };
    },
    acompanar(va) {
      mundo = acompanar(mundo, entorno, va);
      // Aparece donde queda: no viene andando desde donde estaba.
      antes = acompanar(antes, entorno, false);
    },
    ponerHora(hora) {
      mundo = ponerHora(mundo, hora, entorno.negocios, undefined, entorno.calendario);
    },
    get tiempo() {
      return mundo.tiempo;
    },
    ponerTiempo(nuevo) {
      if (mundo.tiempo) mundo = { ...mundo, tiempo: nuevo };
    },
    get animales() {
      return entreAnimales(antes.animales, mundo.animales, guardado / PASO);
    },
    get aves() {
      return entreAves(antes.aves, mundo.aves, guardado / PASO);
    },
    get companero() {
      const { companero } = mundo;
      return companero && entreCompanero(antes.companero ?? companero, companero, guardado / PASO);
    },
    get dondeCompanero() {
      return mundo.companero?.subido ? undefined : mundo.companero;
    },
    get abiertos() {
      return mundo.abiertos;
    },
    get circulacion() {
      const { circulacion: ahora, paso } = mundo;
      if (!ahora || !carrosAntes) return undefined;
      const parte = ((paso % PASOS_POR_CARRO) + guardado / PASO) / PASOS_POR_CARRO;
      return { antes: carrosAntes, ahora, parte: Math.min(parte, 1) };
    },
    get segundos() {
      return mundo.paso * PASO + guardado;
    },
    esperar(segundos, quietos, foco, alrededor) {
      const { rumbo } = mundo.jugador;
      pasar(segundos, { ...QUIETO, rumbo }, { ...alrededor, quietos, foco });
    },
    seguir(segundos, quietos, alrededor) {
      const seMuestra = vitrina.cara !== undefined;
      const llega = vitrina.avanzar(quietos ? Number.POSITIVE_INFINITY : segundos);
      const gira = !seMuestra && entrada.girar(segundos);
      const orden = seMuestra ? { ...QUIETO, rumbo: mundo.jugador.rumbo } : entrada.orden();
      pasar(segundos, orden, { ...alrededor, quietos });
      const parado = !seMueve(mundo.jugador, orden);
      // Al parar se dibuja donde quedó de verdad: entre dos pasos se vería un temblor al volver a arrancar.
      if (parado) antes = { ...antes, jugador: mundo.jugador };
      const parte = guardado / PASO;
      const [a, b] = [antes.jugador, mundo.jugador];
      const nueva = { x: a.x + (b.x - a.x) * parte, z: a.z + (b.z - a.z) * parte };
      const andado = Math.hypot(nueva.x - en.x, nueva.z - en.z);
      if (andado > 0 && !arranco) {
        arranco = true;
        alArrancar?.();
      }
      en = nueva;
      const { monopatin, carro } = mundo.jugador;
      const rueda = monopatin !== undefined || carro !== undefined;
      const sube = monopatin ? ALTO_DE_LA_TABLA : enMoto() ? EN_LA_SILLA : 0;
      const piso = alturaEn(en, mundo.jugador.arriba) + sube;
      altura = ojos.mover(piso, rueda || detras ? 0 : andado, segundos);
      const rumbo = a.rumbo + girarHacia(a.rumbo, b.rumbo) * parte;
      const sigue = seguirAlFrente(rumbo, segundos, quietos);
      const va = { x: (b.x - a.x) / PASO, z: (b.z - a.z) / PASO };
      const camina = seguirAPie({ rumbo: b.rumbo, va }, segundos, quietos);
      return llega || gira || sigue || camina || !parado || !ojos.quietos();
    },
    ponerCamara(camara) {
      const { rumbo, inclinacion } = mirada();
      const normal = {
        ...(ojo ?? { ...en, y: altura }),
        ...{ rumbo: rumbo - curva.atraso, inclinacion },
      };
      if (vitrina.cara === undefined) {
        ponerVista(camara, normal, curva.ladeo);
        if (camara.view) camara.clearViewOffset();
        camara.view = null;
        return;
      }
      const { aspect } = camara;
      const vista = vitrina.mirar(en, pisoEn(en), normal, campoAPie(aspect), aspect);
      ponerVista(camara, vista, curva.ladeo * (1 - vitrina.parte));
      camara.setViewOffset(aspect, 1, -vista.corre.x * aspect, -vista.corre.y, aspect, 1);
    },
    get abre() {
      return curva.afan * AL_CORRER.grados;
    },
    cambiarVista() {
      if (vitrina.cara !== undefined) return undefined;
      const cual = enMoto() ? 'moto' : aPie() && cuerpo ? 'pie' : undefined;
      if (!cual) return undefined;
      conSusOjos = { ...conSusOjos, [cual]: !conSusOjos[cual] };
      ponerDetras();
      return cual;
    },
    mostrar(libre) {
      if (!libre || !(enMoto() || (cuerpo && aPie()))) return vitrina.cerrar();
      const { rumbo } = enMoto() ? mundo.jugador : mirada();
      vitrina.abrir(en, libre, rumbo + (enMoto() ? DE_LADO : Math.PI));
    },
    get propio() {
      return propio;
    },
    get desdeLosOjos() {
      return conSusOjos;
    },
  };
}

function ponerVista(
  camara: PerspectiveCamera,
  { x, y, z, rumbo, inclinacion }: Vista,
  ladeo: number,
) {
  camara.position.set(x, y, z);
  camara.rotation.set(inclinacion, -rumbo, -ladeo, 'YXZ');
}
