import type { PerspectiveCamera } from 'three';
import type { Partes } from '../afluencia/afluencia.ts';
import { type EstadoDeAves, entreAves } from '../animales/aves.ts';
import { type EstadoDeCompanero, entreCompanero } from '../animales/companero.ts';
import { type EstadoDeAnimales, entreAnimales } from '../animales/manada.ts';
import { crearDetras, type Detras, seguirAlCarro } from '../camara/detras.ts';
import { crearOjos } from '../camara/ojos.ts';
import type { Ciudad } from '../ciudad/contrato.ts';
import type { Punto } from '../mapa/proyeccion.ts';
import { doblarManubrio, girarHacia } from '../mundo/monopatin.ts';
import {
  acompanar,
  avanzar,
  type Condiciones,
  carrosDelJugador,
  crearMundo,
  type Entorno,
  frenar,
  type Orden,
  PASO,
  PASOS_POR_CARRO,
  partesDe,
  ponerHora,
  repartirTiempo,
  seMueve,
} from '../mundo/mundo.ts';
import { bajarse, carroAlAlcance, subirse } from '../mundo/subirse.ts';
import type { Relieve } from '../suelo/relieve.ts';
import type { EstadoDelTiempo } from '../tiempo/tiempo.ts';
import type { Circulacion } from '../transito/avanzar.ts';
import type { Pose } from '../transito/carro.ts';
import type { Bulto } from '../transito/esquivar.ts';
import type { Parqueado } from '../transito/parqueados.ts';
import type { Foco } from '../transito/reparto.ts';
import type { Entrada } from './entrada.ts';

/** Metros. Así ni la esquina de la imagen alcanza el muro en el que uno se recuesta. */
export const CERCA_A_PIE = 0.1;
/** Metros. Más lejos, nadie se fija en que la gente atraviese un carro que el jugador dejó. */
const CARROS_DE_LA_GENTE = 60;
/** Metros. Lo que levanta la tabla del monopatín. */
const ALTO_DE_LA_TABLA = 0.15;

export interface Paseo {
  /** Dónde se dibuja al jugador en este cuadro. */
  readonly en: Punto;
  /** Si va por encima de un puente. */
  readonly arriba: boolean;
  /** Hacia dónde mira, en radianes: 0 es el norte y crece hacia el oriente. */
  readonly mira: number;
  /** Qué hora es en la ciudad. */
  readonly hora: number;
  /** Qué parte de la gente y de los vehículos debe haber ahora. */
  readonly partes: Partes;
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
  /** Cómo se dibuja el monopatín en este cuadro. Falta si va a pie. */
  readonly monopatin: Montura | undefined;
  /** El carro que maneja, como se dibuja en este cuadro. */
  readonly carro: CarroEnMano | undefined;
  readonly parqueados: readonly Parqueado[];
  /** Lo que ocupan el carro que maneja y los que ha dejado cerca. */
  readonly bultos: readonly Bulto[];
  /** Si hay un carro parqueado al que se pueda subir desde ahí. */
  readonly carroCerca: boolean;
  /** Se sube al carro que tenga al alcance. Dice si se subió. */
  subirse(): boolean;
  /** Se baja a un lado del carro. Dice si había por dónde. */
  bajarse(): boolean;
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
}

export interface Montura {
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
  /** Una sola vez, cuando la persona empieza a caminar. */
  readonly alArrancar?: (() => void) | undefined;
  /** El tiempo que hace al entrar. Si falta, la ciudad no tiene clima. */
  readonly tiempo?: EstadoDelTiempo | undefined;
}

const QUIETO: Orden = { adelante: 0, lado: 0, rumbo: 0, correr: false };

/** Un paseo a pie: junta lo que pide la persona, las reglas del mundo y los ojos. */
export function crearPaseo(
  ciudad: Ciudad,
  { alturaEn }: Pick<Relieve, 'alturaEn'>,
  entorno: Entorno,
  entrada: Entrada,
  { conVaiven, alArrancar, tiempo }: Ajustes,
): Paseo {
  let mundo = crearMundo(ciudad, entorno, tiempo);
  let antes = mundo;
  let carrosAntes = mundo.circulacion;
  let guardado = 0;
  let arranco = false;
  let en: Punto = mundo.jugador;
  const ojos = crearOjos(alturaEn(en), conVaiven);
  let altura = ojos.mover(alturaEn(en), 0, 0);

  /** Solo al manejar. */
  let detras: Detras | undefined;
  let ojo: (Punto & { readonly y: number }) | undefined;
  let rumboDelCarro = 0;
  let alcanza = { jugador: mundo.jugador, parqueados: mundo.parqueados, hay: false };

  /** Al subirse o bajarse no viaja de un sitio al otro: aparece. */
  const cambiar = (nuevo: typeof mundo): boolean => {
    if (nuevo === mundo) return false;
    mundo = nuevo;
    antes = { ...antes, jugador: mundo.jugador, parqueados: mundo.parqueados };
    en = mundo.jugador;
    rumboDelCarro = mundo.jugador.rumbo;
    detras = mundo.jugador.carro && crearDetras(entorno.choques, alturaEn);
    ojo = undefined;
    return true;
  };
  /** La cámara sigue al carro. Dice si todavía se mueve. */
  const seguirDetras = (rumbo: number, segundos: number): boolean => {
    if (!detras) return false;
    const mirada = { rumbo: entrada.orden().rumbo, inclinacion: entrada.inclinacion() };
    const giro = girarHacia(rumboDelCarro, rumbo);
    rumboDelCarro = rumbo;
    const nueva = seguirAlCarro(mirada, giro, rumbo, entrada.sinMirar(), segundos);
    entrada.ponerMirada(nueva);
    ojo = detras.mover(en, nueva, segundos);
    return !nueva.llego || !detras.quieta();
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
    get partes() {
      return partesDe(mundo, entorno.afluencia);
    },
    get monopatin() {
      const { rumbo: ahora, monopatin } = mundo.jugador;
      if (!monopatin) return undefined;
      const { rumbo } = antes.jugador;
      const apunta = antes.jugador.monopatin
        ? rumbo + girarHacia(rumbo, ahora) * (guardado / PASO)
        : ahora;
      return {
        ojos: altura,
        rumbo: apunta,
        dobla: doblarManubrio(apunta, entrada.orden().rumbo),
        rapidez: Math.abs(monopatin.velocidad),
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
      };
    },
    get bultos() {
      return carrosDelJugador(mundo, entorno.calles, CARROS_DE_LA_GENTE);
    },
    get parqueados() {
      return mundo.parqueados;
    },
    get carroCerca() {
      const { jugador, parqueados } = mundo;
      if (alcanza.jugador !== jugador || alcanza.parqueados !== parqueados) {
        alcanza = { jugador, parqueados, hay: carroAlAlcance(mundo, entorno) !== undefined };
      }
      return alcanza.hay;
    },
    subirse: () => cambiar(subirse(mundo, entorno)),
    bajarse: () => cambiar(bajarse(mundo, entorno)),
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
      mundo = ponerHora(mundo, hora, entorno.negocios);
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
      pasar(segundos, QUIETO, { ...alrededor, quietos, foco });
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
      const rueda = mundo.jugador.monopatin !== undefined || detras !== undefined;
      const piso =
        alturaEn(en, mundo.jugador.arriba) + (mundo.jugador.monopatin ? ALTO_DE_LA_TABLA : 0);
      altura = ojos.mover(piso, rueda ? 0 : andado, segundos);
      const rumbo = a.rumbo + girarHacia(a.rumbo, b.rumbo) * parte;
      const sigue = seguirDetras(rumbo, segundos);
      return gira || sigue || !parado || !ojos.quietos();
    },
    ponerCamara(camara) {
      if (ojo) camara.position.set(ojo.x, ojo.y, ojo.z);
      else camara.position.set(en.x, altura, en.z);
      camara.rotation.set(entrada.inclinacion(), -entrada.orden().rumbo, 0, 'YXZ');
    },
  };
}
