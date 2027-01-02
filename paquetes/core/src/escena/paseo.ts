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
  seguirAlCarro,
} from '../camara/detras.ts';
import { crearOjos } from '../camara/ojos.ts';
import { type Apoyos, crearSuspension, enElCentro, type Suspension } from '../camara/suspension.ts';
import type { Ciudad, Fecha, Vehiculo } from '../ciudad/contrato.ts';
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
  /** En moto pasa de verse desde atrás a verse desde los ojos, o al revés. Dice si iba en una. */
  cambiarVista(): boolean;
  /** Si en moto se ve desde los ojos. Se recuerda al bajarse. */
  readonly desdeLosOjos: boolean;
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

interface Ajustes {
  /** Si la cámara sube y baja un poco con cada paso. */
  readonly conVaiven: boolean;
  /** Si en moto se ve desde los ojos. Si falta, desde atrás. */
  readonly desdeLosOjos?: boolean | undefined;
  /** Una sola vez, cuando la persona empieza a caminar. */
  readonly alArrancar?: (() => void) | undefined;
  /** El tiempo que hace al entrar. Si falta, la ciudad no tiene clima. */
  readonly tiempo?: EstadoDelTiempo | undefined;
}

const QUIETO = { adelante: 0, lado: 0, correr: false };
const EN_EL_SUELO: Apoyos = { delante: 0, detras: 0, izquierda: 0, derecha: 0 };

/** Un paseo a pie: junta lo que pide la persona, las reglas del mundo y los ojos. */
export function crearPaseo(
  ciudad: Ciudad,
  { alturaEn, terrenoEn }: Pick<Relieve, 'alturaEn' | 'terrenoEn'>,
  entorno: Entorno,
  entrada: Entrada,
  { conVaiven, alArrancar, tiempo, desdeLosOjos = false }: Ajustes,
): Paseo {
  let mundo = crearMundo(ciudad, entorno, tiempo);
  let antes = mundo;
  let carrosAntes = mundo.circulacion;
  let guardado = 0;
  let arranco = false;
  let en: Punto = mundo.jugador;
  const ojos = crearOjos(alturaEn(en, mundo.jugador.arriba), conVaiven);
  let altura = ojos.mover(alturaEn(en, mundo.jugador.arriba), 0, 0);

  /** Solo al manejar un carro, o una moto que se ve desde atrás. */
  let detras: Detras | undefined;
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
  const ponerDetras = () => {
    const vaAtras = mundo.jugador.carro && !(enMoto() && conSusOjos);
    detras = vaAtras ? crearDetras({ alcance }, pisoEn, enMoto() ? DE_MOTO : DE_CARRO) : undefined;
    ojo = undefined;
    curva = SIN_CURVA;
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
    const mirada = { rumbo: entrada.orden().rumbo, inclinacion: entrada.inclinacion() };
    const giro = girarHacia(rumboDelCarro, rumbo);
    rumboDelCarro = rumbo;
    const vuelveA = !detras ? DESDE_LA_SILLA : (enMoto() ? DE_MOTO : DE_CARRO).inclinacion;
    const nueva = seguirAlCarro(mirada, giro, rumbo, entrada.sinMirar(), segundos, vuelveA);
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
      if (!suya || !clase || detras) return undefined;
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
    subirse: (cual) => cambiar(subirse(mundo, entorno, cual, entrada.orden().rumbo)),
    bajarse: (presentes) => cambiar(bajarse(mundo, entorno, presentes)),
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
      const gira = entrada.girar(segundos);
      const orden = entrada.orden();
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
      altura = ojos.mover(piso, rueda ? 0 : andado, segundos);
      const rumbo = a.rumbo + girarHacia(a.rumbo, b.rumbo) * parte;
      const sigue = seguirAlFrente(rumbo, segundos, quietos);
      return gira || sigue || !parado || !ojos.quietos();
    },
    ponerCamara(camara) {
      if (ojo) camara.position.set(ojo.x, ojo.y, ojo.z);
      else camara.position.set(en.x, altura, en.z);
      const rumbo = entrada.orden().rumbo - curva.atraso;
      camara.rotation.set(entrada.inclinacion(), -rumbo, -curva.ladeo, 'YXZ');
    },
    get abre() {
      return curva.afan * AL_CORRER.grados;
    },
    cambiarVista() {
      if (!enMoto()) return false;
      conSusOjos = !conSusOjos;
      ponerDetras();
      return true;
    },
    get desdeLosOjos() {
      return conSusOjos;
    },
  };
}
