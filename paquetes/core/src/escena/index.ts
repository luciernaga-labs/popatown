import { Group, type Object3D, PerspectiveCamera, type Ray, Scene } from 'three';
import { reunirAves } from '../animales/aves.ts';
import { reunirCompanero } from '../animales/companero.ts';
import { reunirAnimales } from '../animales/manada.ts';
import { crearCalendario } from '../calendario/calendario.ts';
import { A_LA_ESPALDA } from '../camara/hombro.ts';
import { aberturaAPie, campoAPie, campoDeToma } from '../camara/lente.ts';
import type { Libre } from '../camara/vitrina.ts';
import { type Arriba, crearArriba } from '../choques/arriba.ts';
import { crearChoquesDeCalzada } from '../choques/calzada.ts';
import { type Choques, crearChoques } from '../choques/choques.ts';
import { buscarLlegada, type Llegada } from '../choques/llegar.ts';
import { reunirEstorbos } from '../choques/reunir.ts';
import type { Ciudad, Coordenada, Vehiculo } from '../ciudad/contrato.ts';
import { apoyarCasas } from '../edificio/apoyo.ts';
import { reunirManecillas } from '../edificio/manecillas.ts';
import { crearEstimador } from '../estimadas/estimar.ts';
import {
  type Eleccion,
  leerEleccion,
  tintesDe,
  type Vestido,
  vestirPropio,
} from '../gente/propio.ts';
import { crearUbicar, type Donde, type Ubicar } from '../lugares/lugares.ts';
import { crearALaVista } from '../malla/a-la-vista.ts';
import type { Palanca, Toque } from '../mandos/dedos.ts';
import { ubicarCampanas } from '../mapa/campanas.ts';
import { ALCANCE_DE_LA_VISTA, crearMirada } from '../mapa/mirada.ts';
import { crearProyeccion, type Proyeccion, type Punto } from '../mapa/proyeccion.ts';
import { crearMundo, partesDe, quienesDe, RADIO_JUGADOR } from '../mundo/mundo.ts';
import type { Oido, Tapado } from '../sonido/oido.ts';
import { crearFirme } from '../suelo/firme.ts';
import { crearRelieve } from '../suelo/relieve.ts';
import { asentar, type EstadoDelTiempo, type Tiempo } from '../tiempo/tiempo.ts';
import { crearCalles } from '../transito/calles.ts';
import { parquear, ponerALaMano } from '../transito/parqueados.ts';
import { turnarParqueados } from '../transito/presentes.ts';
import type { Foco } from '../transito/reparto.ts';
import { type Adelanto, contarProgramas, crearPintor } from './adelanto.ts';
import { crearLucesDeNoche, materialesConLuz } from './alumbrado.ts';
import { crearAnimales } from './animales.ts';
import { crearArboles } from './arboles.ts';
import { crearAvance } from './avance.ts';
import { crearBucle } from './bucle.ts';
import { crearDensidad, elegirCalidad } from './calidad.ts';
import { crearClima } from './clima.ts';
import { crearCronometro } from './cronometro.ts';
import { crearEdificios } from './edificios.ts';
import { crearEntrada } from './entrada.ts';
import { dibujarAEscondidas, pedirSombra } from './estreno.ts';
import { crearGente } from './gente.ts';
import { crearHumo } from './humo.ts';
import { crearLetreros } from './letreros.ts';
import { crearLivianas, type LivianasEnEscena } from './livianas.ts';
import { iluminar } from './luz.ts';
import { crearMontura } from './montura.ts';
import { crearObjetos } from './objetos.ts';
import { crearOido } from './oido.ts';
import { CERCA_A_PIE, crearPaseo, type Propio, type Vistas } from './paseo.ts';
import { crearPausas, SEGUIDO_A_LA_VISTA } from './pausas.ts';
import { pesarMallas } from './peso.ts';
import { crearSuelo } from './suelo.ts';
import { crearTelas } from './telas.ts';
import { crearToques } from './toques.ts';
import { crearTransito } from './transito.ts';
import { crearBrisa, crearCercania, esferasDe } from './viento.ts';
import { type ComoEsVisitante, crearVisitantes, type VisitantesEnEscena } from './visitantes.ts';
import { crearVista } from './vista.ts';

/** Metros que hay que andar para volver a mirar en qué lugar se está. */
const OTRO_SITIO = 1;
const ORIGEN: Punto = { x: 0, z: 0 };
/** Segundos. Tras una pausa la gente sigue donde iba, sin dar un salto. */
const AVANCE_MAXIMO = 0.1;
/** Metros. Una toma suele ser desde el aire, y un valor grande evita que lo lejano parpadee. */
const CERCA_EN_UNA_TOMA = 1;
/** Metros. Lo más cercano se levanta antes del primer cuadro aunque no se vea: su sombra puede verse. */
const DAN_SOMBRA = 130;
/** Metros alrededor de los pies donde se ve el piso, aunque quede a los lados. */
const A_LOS_PIES = 5;
/** Metros. Una toma más alta ya no está en la calle. */
const DESDE_EL_AIRE = 12;
/** Metros a los que el carro del jugador ve a quien tiene al frente. Con toda, frena en menos. */
const VE_A_LA_GENTE = 20;
/** En partes de la pantalla: a donde se mira. */
const EN_EL_CENTRO = { x: 0.5, y: 0.5 };
/** Metros del piso a los ojos de quien va en moto: ahí lo miran, y no a la cámara. */
const OJOS_EN_MOTO = 1.6;
/** Lo mismo de quien camina, en partes de su altura. */
const A_LOS_OJOS = 0.94;
/** Metros del centro de alguien a un muro cuando se quita. */
const CUERPO_DE_ALGUIEN = 0.25;
/** Los pasos de la carga, en orden, con los milisegundos que tarda cada uno en un computador. */
const PASOS = {
  relieve: 100,
  apoyos: 10,
  luces: 45,
  adornos: 10,
  arboles: 35,
  objetos: 15,
  gente: 90,
  vida: 15,
  suelo: 120,
  edificios: 110,
  parqueados: 60,
  pintar: 90,
};

/** Una cámara puesta a mano, sin ajustes. Las alturas se cuentan desde el terreno. */
export interface Toma {
  readonly desde: Coordenada;
  readonly altura: number;
  readonly hacia: Coordenada;
  readonly alturaHacia: number;
}

/** En qué se fue el tiempo de `crearEscena`, en milisegundos y en el orden en que pasa. */
export interface Carga {
  /** Trabajo para dejar la ciudad lista para el primer cuadro, sin las pausas. */
  readonly generar: number;
  /** El mismo trabajo, paso por paso. */
  readonly pasos: Readonly<Record<string, number>>;
  /** Lo que se le cedió a la página entre un paso y otro. */
  readonly pausas: number;
  /** Lo que se espera a que la tarjeta termine los programas: los empieza desde antes de generar la ciudad. */
  readonly programas: number;
  /** Cuántos programas pidió el primer cuadro. Los demás se arman con la ciudad ya en la pantalla. */
  readonly alEntrar: number;
  /** Cuántos ya se habían pedido con `adelantarEscena`. Si son menos que `alEntrar`, le falta algo al ensayo. */
  readonly adelantados: number;
  /** El primer cuadro: ahí suben las mallas y las texturas. */
  readonly subir: number;
  /** Poner el piso y los edificios que no se ven al entrar, con la ciudad ya en la pantalla. */
  readonly completar: number;
  /** El segundo cuadro, ya con toda la ciudad, y el primer uso de lo que solo sale a ratos. */
  readonly pintar: number;
}

/** Lo que costó el último cuadro y el tamaño en que se pintó. */
export interface Contadores {
  readonly llamadas: number;
  readonly triangulos: number;
  readonly geometrias: number;
  readonly texturas: number;
  /** Los que tiene armados la tarjeta: uno por cada forma distinta de pintar. */
  readonly programas: number;
  /** Megas de las mallas. En un mismo equipo da siempre lo mismo. */
  readonly peso: number;
  readonly carga: Carga;
  /** Tamaño del lienzo en píxeles reales. */
  readonly ancho: number;
  readonly alto: number;
  readonly densidad: number;
}

/** Lo que la escena le cuenta a la página. */
export interface Avisos {
  /**
   * Espera a la tarjeta en cada cuadro de la carga, para saber cuánto tarda de verdad. Solo para medir: sin
   * esto, `Contadores.carga` cuenta lo que tarda el procesador en pedirle cada cosa.
   */
  readonly cronometrar?: boolean;
  /** Lo de `adelantarEscena`, con el mismo lienzo. Si falta, todo se hace ahora. */
  readonly adelanto?: Adelanto;
  /** A prueba: las sombras siguen a quien mira. Sin esto, solo las hay alrededor del origen de la ciudad. */
  readonly sombraQueAcompana?: boolean;
  /** Empieza sin `Ciudad.companero`. Con `Escena.acompanar` se trae después. */
  readonly sinCompanero?: boolean;
  /** Lo que al empezar se ve desde los ojos, a pie y en moto. Si falta, todo se ve desde atrás. */
  readonly desdeLosOjos?: Vistas;
  /** Cada vez que la persona cambia de vista. */
  readonly alCambiarVista?: (desdeLosOjos: Vistas) => void;
  /** Cómo se ve quien juega. Si falta, con lo primero de `Gente.propio`. */
  readonly eleccion?: Eleccion;
  /**
   * El tiempo que hace al entrar. Si falta, la ciudad no tiene clima: siempre está seca, no se prepara nada para
   * mojarla y `Escena.ponerTiempo` no hace nada.
   */
  readonly tiempo?: Tiempo | undefined;
  /**
   * Por dónde entrar, en lugar de `Ciudad.paseo`. Puede venir de cualquiera: si cae en un muro, encerrado o fuera de
   * la ciudad, se entra por el sitio libre más cercano.
   */
  readonly llegada?: Llegada | undefined;
  /** De 0 a 1 mientras se arma la ciudad. Nunca baja, y llega a 1 justo antes de `alPintar`. */
  readonly alAvanzar?: (parte: number) => void;
  /**
   * Una sola vez, cuando lo que se ve al entrar ya está en la pantalla. Falta levantar lo que queda de
   * espaldas: hasta que `crearEscena` se cumpla, la imagen está quieta y no oye.
   */
  readonly alPintar?: () => void;
  /** Una sola vez, cuando la persona empieza a caminar. */
  readonly alArrancar?: () => void;
  /** Cada vez que la palanca de los dedos aparece, se mueve o se va. */
  readonly alMoverPalanca?: (palanca: Palanca | undefined) => void;
  /** Cada vez que un vehículo queda a la mano o deja de estarlo, y al subirse o bajarse. Sin nada, falta. */
  readonly alCambiarVehiculo?: (vehiculo: VehiculoALaMano | undefined) => void;
  /** Cada vez que se llega a otro lugar o a otra calle, y al entrar. Falta donde no hay nada con nombre. */
  readonly alCambiarLugar?: (donde: Donde | undefined) => void;
}

export interface VehiculoALaMano {
  readonly clase: 'carro' | NonNullable<Vehiculo['clase']>;
  /** Si ya va en él. Si no, está al alcance. */
  readonly encima: boolean;
  /** Si lo ve desde encima, con el manubrio al frente, y no desde atrás. */
  readonly desdeLosOjos: boolean;
}

export interface AvisosDeVisitantes {
  /** Cada vez que alguien queda a la mano o deja de estarlo: el que se mira, o el más cercano si se juega con dedos. */
  readonly alCambiar: (id: string | undefined) => void;
  /** Lo tocaron con un dedo. */
  readonly alTocar: (id: string) => void;
}

export { type Adelanto, adelantarEscena } from './adelanto.ts';
export type { Muestra } from './ensayo.ts';
export type { Donde, Eleccion, Libre, Llegada, Palanca, Vistas };

export interface Escena {
  /** Pone la cámara y pinta en ese momento. Mientras dure, no se camina. */
  mover(toma: Toma): void;
  /** Quita la toma y devuelve la cámara a quien camina. */
  soltar(): void;
  /** Trae a `Ciudad.companero`, o lo manda a casa. Si la ciudad no tiene, no pasa nada. */
  acompanar(va: boolean): void;
  /** Cambia cómo se ve quien juega. Si la ciudad no tiene `Gente.propio`, no pasa nada. */
  vestir(eleccion: Eleccion): void;
  /**
   * Muestra a quien juega de frente en esa parte de la pantalla, a pie o en moto. Mientras tanto no anda. Sin
   * ella vuelve la cámara de siempre.
   */
  mostrarPropio(libre?: Libre): void;
  /** Dónde está quien juega y hacia dónde mira. Sirve para `Avisos.llegada`. */
  dondeEsta(): Llegada & { readonly hora: number; readonly aPie: boolean };
  /**
   * Pone a otra persona en la ciudad, o la lleva caminando hasta ahí si ya estaba. Sin sitio, la quita. Caben 30 y no
   * estorban el paso. Cómo es solo cuenta al llegar.
   */
  ponerVisitante(
    id: string,
    donde: Omit<Llegada, 'inclinacion'> | undefined,
    como?: ComoEsVisitante,
  ): void;
  /** Hace que esa persona salude con la mano. */
  saludarVisitante(id: string): void;
  /** Empieza a avisar cuál tiene cerca quien juega. */
  atenderVisitantes(avisos: AvisosDeVisitantes): void;
  contar(): Contadores;
  /** Lo que se oye desde donde está quien juega. No dibuja ni cambia nada. */
  oir(): Oido;
  readonly tapado: Tapado;
  /** Lleva la ciudad a esa hora del mismo día y la deja ahí. Sin hora, la detiene donde va. La gente y los carros se van acomodando. */
  fijarHora(hora?: number): void;
  /** El tiempo que viene. El cielo, la lluvia y el piso llegan a él poco a poco. */
  ponerTiempo(tiempo: Tiempo): void;
}

/**
 * Dibuja la ciudad en el lienzo y deja caminar por ella, desde donde diga `Ciudad.paseo`. Pinta
 * seguido solo si alguien se mueve, y despacio mientras solo pasa el día, para no gastar batería.
 *
 * Arma la ciudad por partes, para no congelar la página: primero lo que se ve al entrar, y con eso en la
 * pantalla, lo demás. La entrega completa. Antes de eso no oye teclas ni dedos: así nadie alcanza a ver lo
 * que falta.
 */
export async function crearEscena(
  lienzo: HTMLCanvasElement,
  pedida: Ciudad,
  avisos: Avisos = {},
): Promise<Escena> {
  const pausas = crearPausas();
  const avanzar = crearAvance(PASOS, avisos.alAvanzar);
  const empezo = performance.now();
  const pasos: Partial<Record<keyof typeof PASOS, number>> = {};
  let trabajado = 0;
  const ceder = (paso: keyof typeof PASOS, parte?: number) => {
    const ahora = pausas.trabajado();
    pasos[paso] = (pasos[paso] ?? 0) + ahora - trabajado;
    trabajado = ahora;
    avanzar(paso, parte);
    return pausas.ceder();
  };
  const proyeccion = crearProyeccion(pedida.origen);

  const tactil = matchMedia('(pointer: coarse)').matches;
  const calidad = elegirCalidad(tactil);
  const pintor = avisos.adelanto?.pintor ?? crearPintor(lienzo);
  const pisos = avisos.adelanto?.entregar(pedida.dibujos);
  const mundo = new Scene();
  const brisa = crearBrisa(pedida.viento);
  const relieve = crearRelieve(pedida, proyeccion);
  const conClima = avisos.tiempo !== undefined;
  const medirChoques = () => {
    const estorbos = reunirEstorbos(pedida, relieve, proyeccion, conClima);
    return { estorbos, choques: crearChoques(estorbos), arriba: crearArriba(relieve) };
  };
  // Antes que todo lo demás: lo primero que se levanta es lo que se ve desde ahí.
  const medidos = avisos.llegada && medirChoques();
  const ciudad =
    avisos.llegada && medidos
      ? entrarPor(avisos.llegada, pedida, proyeccion, medidos.choques, medidos.arriba)
      : pedida;
  await ceder('relieve');
  // Solo las piden las mallas y las ventanas encendidas: no traen letreros, telas ni nada con qué chocar.
  const estimar = crearEstimador(ciudad, proyeccion, relieve.terrenoEn);
  const apoyos = apoyarCasas(ciudad, proyeccion, relieve.terrenoEn, estimar);
  await ceder('apoyos');
  const rumbo = aRadianes(ciudad.paseo?.giro);
  /** Desde dónde se mira al entrar. */
  const entran = proyeccion.aMetros(ciudad.paseo?.desde ?? ciudad.origen);
  const aLaEspalda = ciudad.gente?.propio && !avisos.desdeLosOjos?.pie ? A_LA_ESPALDA : 0;
  const desdeDonde = {
    x: entran.x - Math.sin(rumbo) * aLaEspalda,
    z: entran.z + Math.cos(rumbo) * aLaEspalda,
  };
  const aspectoAhora = () => lienzo.clientWidth / lienzo.clientHeight || 1;
  const alaVista = (aspecto = aspectoAhora(), siempre = DAN_SOMBRA) =>
    crearALaVista(desdeDonde, rumbo, aberturaAPie(aspecto), siempre);
  const camara = new PerspectiveCamera();
  camara.far = ALCANCE_DE_LA_VISTA;
  const clima = conClima ? crearClima(pintor, mundo, brisa, tactil) : undefined;
  const conLuzAdentro = new Set(ciudad.luz?.alumbrado?.ventanas?.edificios);
  const alumbrada = {
    ...ciudad,
    edificios: ciudad.edificios.map((uno) => (conLuzAdentro.has(uno.id) ? estimar(uno) : uno)),
  };
  const lucesDeNoche = crearLucesDeNoche(alumbrada, relieve, proyeccion, apoyos);
  const { ladoSombra, paradasDelSol } = calidad;
  const { terrenoEn } = relieve;
  const ponerLuz = iluminar(ciudad, { mundo, pintor, ladoSombra, paradasDelSol, terrenoEn });
  const alumbrar = (cosas: readonly Object3D[]) => {
    for (const material of materialesConLuz(cosas)) lucesDeNoche?.alumbrar(material);
  };
  /**
   * Pone algo en la ciudad y le pide su programa a la tarjeta, que lo arma por su lado mientras aquí se levanta lo
   * demás. Su material ya no puede cambiar, y las luces deben estar puestas: de ellas depende el programa.
   */
  const estrenar = (cosa: Object3D | undefined) => {
    if (!cosa) return;
    mundo.add(cosa);
    pintor.compile(cosa, camara, mundo);
    pedirSombra(pintor, mundo, camara, cosa);
  };
  const estrenarConLuz = (cosa: Object3D | undefined) => {
    if (cosa) alumbrar([cosa]);
    estrenar(cosa);
  };
  // En este orden los pinta la tarjeta: los muros tapan el piso, que es lo que más cuesta por punto.
  const edificios = crearEdificios(ciudad, proyeccion, relieve, apoyos, estimar);
  const suelo = crearSuelo(relieve, ciudad, proyeccion, pisos);
  // Antes de alumbrar: el reflejo de los faroles usa lo que eso agrega.
  clima?.mojar(materialesConLuz([suelo.grupo, suelo.calzada]));
  clima?.anotar(edificios.grupo);
  // Van de primeros aunque se llenen al final: son los programas más largos de armar.
  for (const cosa of [suelo.grupo, suelo.calzada, edificios.grupo]) estrenarConLuz(cosa);
  await ceder('luces');
  const letreros = crearLetreros(ciudad, proyeccion, apoyos);
  const telas = crearTelas(ciudad, proyeccion, brisa, apoyos);
  estrenar(letreros);
  estrenarConLuz(telas?.malla);
  await ceder('adornos');
  const arboles = crearArboles(ciudad, relieve, proyeccion, tactil, brisa);
  estrenarConLuz(arboles.grupo);
  await arboles.levantar(pausas.ceder, alaVista());
  await ceder('arboles');
  const humo = crearHumo(ciudad, relieve, proyeccion, brisa);
  const manecillas = reunirManecillas(ciudad, proyeccion, apoyos);
  const objetos = crearObjetos(ciudad, relieve, proyeccion, tactil, manecillas);
  for (const malla of objetos?.mallas ?? []) estrenarConLuz(malla);
  await ceder('objetos');
  let viene = avisos.tiempo;
  const inicial = viene && asentar(viene);
  const calendario = crearCalendario(ciudad.festivos);
  const momento = crearMundo(ciudad, { calendario }, inicial);
  const segun = { ...ciudad, calendario };
  const [cuanta, quienes] = [partesDe(momento, segun), quienesDe(momento, segun)];
  const gente = crearGente(ciudad, relieve, proyeccion, tactil, cuanta, conClima, quienes);
  estrenarConLuz(gente.grupo);
  await ceder('gente');
  const fauna = reunirAnimales(ciudad, relieve.partes, proyeccion, tactil);
  const aves = reunirAves(ciudad, proyeccion, relieve);
  const campanas = ubicarCampanas(ciudad.sonidos, proyeccion);
  const animales = crearAnimales(
    { ...fauna, aves, companero: ciudad.companero, vehiculos: ciudad.vehiculos },
    relieve,
  );
  const calles = crearCalles(ciudad, proyeccion);
  const transito = calles && crearTransito(ciudad, calles, relieve);
  estrenarConLuz(animales.grupo);
  estrenarConLuz(transito?.grupo);
  await ceder('vida');
  // Como si la pantalla estuviera acostada: si giran el celular durante la carga, el piso ya alcanza.
  const acostada = Math.max(aspectoAhora(), 1 / aspectoAhora());
  const completarSuelo = await suelo.levantar(
    (parte) => ceder('suelo', parte),
    alaVista(acostada),
    alaVista(acostada, A_LOS_PIES),
  );
  await edificios.levantar((parte) => ceder('edificios', parte), alaVista());

  const montura = crearMontura(ciudad.vehiculos);
  const vestuario = ciudad.gente?.propio;
  let vestido: Vestido | undefined;
  const vestirse = (eleccion: unknown) => {
    if (!vestuario) return;
    vestido = vestirPropio(vestuario, leerEleccion(vestuario, eleccion));
    const tintes = tintesDe(vestido);
    transito?.vestir(tintes);
    montura.vestir(tintes);
  };
  vestirse(avisos.eleccion);
  const ponerMontura = () => {
    const suya = toma ? undefined : paseo.montura;
    montura.grupo.visible = suya !== undefined;
    if (suya) montura.poner(paseo.en, suya);
  };
  /** Lo que solo sale a ciertas horas, si llueve o al subirse a algo. */
  const aRatos: readonly Object3D[] = [
    ...(lucesDeNoche?.mallas ?? []),
    montura.grupo,
    ...(humo ? [humo.malla] : []),
    ...(clima ? [clima.gotas] : []),
  ];
  alumbrar(aRatos);

  const medirAlViento = () =>
    crearCercania([...esferasDe(arboles.grupo), ...(telas?.esferas ?? [])]);
  let alVientoCerca = medirAlViento();

  const vista = crearVista(
    camara,
    relieve.terrenoEn,
    calles?.tapa ?? crearMirada(ciudad.edificios, proyeccion),
  );

  let toma: Toma | undefined;
  const ponerCamara = () => {
    if (toma) {
      const ojo = proyeccion.aMetros(toma.desde);
      const mira = proyeccion.aMetros(toma.hacia);
      camara.position.set(ojo.x, relieve.terrenoEn(ojo) + toma.altura, ojo.z);
      camara.lookAt(mira.x, relieve.terrenoEn(mira) + toma.alturaHacia, mira.z);
    } else {
      paseo.ponerCamara(camara);
      const campo = campoAPie(camara.aspect) + paseo.abre;
      if (camara.fov !== campo) {
        camara.fov = campo;
        camara.updateProjectionMatrix();
      }
    }
  };

  /** Los carros andan alrededor de quien mira. Desde el aire, alrededor de lo que mira. */
  const dondeMirar = (): Foco => {
    if (!toma) return paseo.en;
    const desdeElAire = toma.altura > DESDE_EL_AIRE;
    return { ...proyeccion.aMetros(desdeElAire ? toma.hacia : toma.desde), desdeElAire };
  };

  const menosMovimiento = matchMedia('(prefers-reduced-motion: reduce)');
  let propioPuesto: Propio | undefined;
  let segundos = 0;
  let horaFija = false;
  let abiertos: readonly string[] | undefined;
  let tiempoPuesto: EstadoDelTiempo | undefined;
  let livianas: LivianasEnEscena | undefined;
  /** Falta hasta que llega alguien: quien anda solo no paga nada. */
  let visitantes: VisitantesEnEscena | undefined;
  gente.mover(segundos, menosMovimiento.matches);
  const toques = crearToques(camara, relieve.alturaEn, ciudad.vehiculos);
  const claseDe = (vehiculo = '') => ciudad.vehiculos?.[vehiculo]?.clase ?? 'carro';
  const verALaMano = (): VehiculoALaMano | undefined => {
    const { carro, montura: suya } = paseo;
    if (carro || suya) {
      const clase = claseDe((carro ?? suya)?.vehiculo);
      return { clase, encima: true, desdeLosOjos: suya !== undefined };
    }
    const cual = toma ? undefined : paseo.elQueMira;
    // Con dedos hay que tocarlo: si no está en la pantalla, no hay qué avisar.
    if (!cual || (tactil && !toques.enPantalla(cual))) return undefined;
    return { clase: claseDe(cual.vehiculo), encima: false, desdeLosOjos: false };
  };
  let aLaMano: VehiculoALaMano | undefined;
  const avisarVehiculo = () => {
    const ahora = verALaMano();
    if (
      ahora?.clase === aLaMano?.clase &&
      ahora?.encima === aLaMano?.encima &&
      ahora?.desdeLosOjos === aLaMano?.desdeLosOjos
    ) {
      return;
    }
    aLaMano = ahora;
    avisos.alCambiarVehiculo?.(ahora);
  };
  let atienden: AvisosDeVisitantes | undefined;
  let visitanteALaMano: string | undefined;
  /** Solo a pie, y si ningún edificio queda en medio. */
  const verVisitante = (rayo?: Ray): string | undefined => {
    if (toma || paseo.comoVa !== 'pie') return undefined;
    const cual = visitantes?.aLaMano(rayo);
    return cual && !calles?.tapa?.(paseo.en, cual.en) ? cual.id : undefined;
  };
  const avisarVisitante = () => {
    if (!atienden || !visitantes) return;
    const ahora = verVisitante(tactil ? undefined : toques.rayo(EN_EL_CENTRO));
    if (ahora === visitanteALaMano) return;
    visitanteALaMano = ahora;
    atienden.alCambiar(ahora);
  };
  const tocarVisitante = (parte: Toque) => {
    const cual = atienden && verVisitante(toques.rayo(parte));
    if (cual !== undefined) atienden?.alTocar(cual);
  };
  let ubicar: Ubicar | undefined;
  let miradoEn: Punto | undefined;
  let lugar: Donde | undefined;
  const avisarLugar = () => {
    const { en } = paseo;
    if (!ubicar || toma) return;
    if (miradoEn && Math.hypot(en.x - miradoEn.x, en.z - miradoEn.z) < OTRO_SITIO) return;
    miradoEn = en;
    const ahora = ubicar(en, lugar);
    if (ahora === lugar) return;
    lugar = ahora;
    avisos.alCambiarLugar?.(ahora);
  };
  const subirseOBajarse = () => {
    if (paseo.comoVa !== 'pie') return paseo.bajarse(gente.presentes);
    return !toma && paseo.subirse(paseo.elQueMira);
  };
  const cambiarVista = () => {
    if (toma || !paseo.cambiarVista()) return false;
    avisos.alCambiarVista?.(paseo.desdeLosOjos);
    return true;
  };
  /** A pie se toca el vehículo; con el manubrio al frente, el manubrio; desde atrás, el carro o la moto. */
  const tocar = (en: Toque, maneja: boolean) => {
    if (toma) return false;
    const { carro } = paseo;
    const parte = { x: en.x / lienzo.clientWidth, y: en.y / lienzo.clientHeight };
    if (paseo.comoVa === 'pie') {
      const sube = paseo.subirse(toques.cual(parte, paseo.alAlcance));
      if (!sube) tocarVisitante(parte);
      return sube;
    }
    // Mientras un pulgar maneja, el otro puede rozar el manubrio sin querer.
    if (maneja) return false;
    const loToca = paseo.montura
      ? montura.tocan(toques.rayo(parte))
      : carro && toques.cual(parte, [carro]) !== undefined;
    return loToca === true && paseo.bajarse(gente.presentes);
  };
  /** Si alguien cabe de pie en un punto. Solo se arma cuando hay un carro del que quitarse. */
  const dondeCabe = () => {
    const ocupados = paseo.estorbos(gente.presentes);
    return (punto: Punto, porElPuente: boolean) =>
      porElPuente && arriba
        ? arriba.quedaArriba(punto, true) && arriba.choques.cabe(punto, CUERPO_DE_ALGUIEN)
        : choques.cabe(punto, CUERPO_DE_ALGUIEN, ocupados);
  };
  /** De quién se aparta la gente: de quien camina, o del carro si maneja. */
  const porDondeVa = () => {
    if (toma) return {};
    const { carro, en, montura: suya, vehiculo } = paseo;
    const suyos = paseo.bultos;
    const carros =
      vehiculo || suyos.length > 0 ? { carros: suyos, vehiculo, cabe: dondeCabe() } : {};
    if (!carro || suya) {
      const companero = paseo.dondeCompanero;
      const { propio } = paseo;
      const aPie = { jugador: en, rapidez: suya?.rapidez, ...carros, companero };
      if (!propio || !vestido) return { ...aPie, ojos: camara.position };
      const { aspecto } = vestido;
      const ojos = { ...en, y: propio.lugar.y + aspecto.altura * A_LOS_OJOS };
      return { ...aPie, ojos, propio: { ...propio, aspecto } };
    }
    // La cámara va atrás: que nadie la tape.
    const suyo = { jugador: camara.position, rapidez: carro.rapidez, ...carros };
    if (claseDe(carro.vehiculo) !== 'moto') return suyo;
    const ojos = { ...en, y: relieve.alturaEn(en, paseo.arriba) + OJOS_EN_MOTO };
    return { ...suyo, ojos, companero: paseo.dondeCompanero };
  };
  /** Deja todo en su sitio para el cuadro que sigue y dice a cuántos por segundo seguir. */
  const acomodar = (pasaron = 0): number => {
    const avance = Math.min(pasaron, AVANCE_MAXIMO);
    const quietos = menosMovimiento.matches;
    const ritmo = quietos || horaFija ? undefined : ciudad.luz?.ritmo;
    const andan = paseo.carro && gente.losQueAndan(paseo.en, VE_A_LA_GENTE, paseo.arriba);
    // Todavía con la cámara del cuadro anterior: es lo que se está viendo.
    vista.enfocar();
    const alrededor = { vista: vista.ve, presentes: gente.presentes, tiempo: viene };
    const anda = !toma && paseo.seguir(avance, quietos, { ...alrededor, ritmo, gente: andan });
    if (toma) paseo.esperar(avance, quietos, dondeMirar(), alrededor);
    const cambiaron = paseo.abiertos !== abiertos;
    if (cambiaron) {
      abiertos = paseo.abiertos;
      objetos?.abrir(abiertos);
      gente.abrir(abiertos);
    }
    const { tiempo } = paseo;
    const cambiaElTiempo = tiempo !== tiempoPuesto;
    tiempoPuesto = tiempo;
    const seMojan = gente.mojar(tiempo?.lluvia ?? 0);
    ponerCamara();
    ponerMontura();
    avisarVehiculo();
    avisarLugar();
    const { circulacion } = paseo;
    const reloj = circulacion
      ? circulacion.antes.reloj +
        (circulacion.ahora.reloj - circulacion.antes.reloj) * circulacion.parte
      : 0;
    const otros = gente.acercar(camara);
    vista.enfocar();
    const { partes, quienes } = paseo;
    const llegaron = gente.ajustar(partes, segundos, reloj, vista.ve, quienes) || otros;
    const { hora, fecha } = paseo;
    const donde = avisos.sombraQueAcompana ? dondeMirar() : ORIGEN;
    const correLaSombra = ponerLuz({ hora, tiempo, fecha, donde, avance });
    animales.mover(paseo, quietos ? 0 : paseo.segundos);
    const vistos = animales.seVe(camara);
    lucesDeNoche?.poner(paseo.hora);
    objetos?.ponerHora(paseo.hora);
    if (transito && circulacion) {
      const { antes, ahora, parte } = circulacion;
      transito.alumbrar(lucesDeNoche?.nivel() ?? 0);
      transito.mover(antes, ahora, parte, dondeMirar());
      const { carro } = paseo;
      const soloLuz = !toma && paseo.montura !== undefined;
      const suyo = carro && { ...carro, soloLuz };
      // Quien maneja una moto baja el pie y rueda aunque lo demás esté quieto: lo mueve la persona.
      const seMece = !quietos || claseDe(carro?.vehiculo) === 'moto';
      transito.parquear(paseo.parqueados, dondeMirar(), suyo, seMece ? avance : 0);
    }
    const hayCarros = transito?.seVe(camara) ?? false;
    const sopla = brisa.soplar(avance, paseo.hora, quietos, tiempo?.viento);
    const llueve = (tiempo && clima?.poner(tiempo, avance, quietos, camara)) ?? false;
    const ruedan = livianas?.mover(camara, quietos ? 0 : avance) ?? false;
    const hayHumo = humo?.poner(paseo.abiertos, avance, quietos) ?? false;
    // Al manejar siguen andando aunque nadie los vea: si no, alguien quieto detrás no dejaría retroceder.
    const hayGente = gente.seVe(camara) || paseo.carro !== undefined;
    if (!quietos && hayGente) segundos += avance;
    // Aunque estén quietos, a pie hay que quitar de encima a quien quede en la cara.
    // Sin avance también: la cámara pudo girar, y solo está puesta la gente que se veía.
    // Al cerrar un negocio hay que quitar a los suyos aunque ya no quede nadie más a la vista. Igual con los de los andenes que se alejan.
    const suyo = toma ? undefined : paseo.propio;
    const cambioElPropio = suyo !== propioPuesto;
    propioPuesto = suyo;
    const seMueven = suyo !== undefined || hayGente;
    if (cambiaron || llegaron || seMojan || cambioElPropio || (seMueven && (anda || !quietos)))
      gente.mover(segundos, quietos, {
        camara,
        reloj,
        ...porDondeVa(),
      });
    const caminan = visitantes?.mover(camara, performance.now() / 1000, quietos) ?? false;
    avisarVisitante();
    if (anda || (vistos.volando && !quietos)) return calidad.cuadrosAlAndar;
    if (llueve || caminan || ((hayGente || hayCarros || vistos.alguno) && !quietos))
      return calidad.cuadros;
    if (ruedan || (sopla && alVientoCerca(camara)) || (hayHumo && humo?.seVe(camara))) {
      return calidad.cuadrosAlViento;
    }
    return ritmo || cambiaElTiempo || correLaSombra ? calidad.cuadrosDelCielo : 0;
  };
  const pintar = (pasaron?: number): number => {
    const cuadros = acomodar(pasaron);
    pintor.render(mundo, camara);
    return cuadros;
  };

  const densidad = crearDensidad(calidad.densidad, (valor) => pintor.setPixelRatio(valor));
  const bucle = crearBucle(calidad.cuadrosAlMirar, (cuadro) => {
    // Con una toma pinta quien la mueve: aquí se pintaría dos veces.
    if (toma) return 0;
    densidad.medir(cuadro);
    return pintar(cuadro.pasaron);
  });
  const { estorbos, choques, arriba } = medidos ?? medirChoques();
  const companero = reunirCompanero(ciudad, relieve, choques, arriba);
  const { trafico, afluencia } = ciudad;
  const estacionar = () => {
    if (!trafico || !calles) return undefined;
    const enLaCalle = parquear(calles, trafico, crearChoquesDeCalzada(relieve, choques));
    const inicio = [...enLaCalle, ...ponerALaMano(trafico, proyeccion, enLaCalle.length)];
    const conHora = inicio.filter(({ movido }) => !movido);
    const parqueo = afluencia && turnarParqueados(conHora, trafico.semilla);
    return { firme: crearFirme(relieve), inicio, parqueo };
  };
  const manejo = estacionar();
  const entrada = crearEntrada(
    lienzo,
    { rumbo, inclinacion: aRadianes(ciudad.paseo?.inclinacion) },
    {
      alCambiar: bucle.pedir,
      alMoverPalanca: avisos.alMoverPalanca,
      comoVa: () => paseo.comoVa,
      subirseOBajarse,
      tocar,
      cambiarVista,
    },
  );
  const conVaiven = !menosMovimiento.matches;
  const paseo = crearPaseo(
    ciudad,
    relieve,
    {
      choques,
      arriba,
      companero,
      animales: fauna,
      aves,
      campanas,
      negocios: estorbos.negocios,
      personas: estorbos.personas,
      afluencia,
      calendario,
      calles,
      manejo,
    },
    entrada,
    {
      conVaiven,
      desdeLosOjos: avisos.desdeLosOjos,
      cuerpo: vestido?.aspecto,
      alArrancar: avisos.alArrancar,
      tiempo: inicial,
    },
  );
  if (avisos.sinCompanero) paseo.acompanar(false);

  const oir = crearOido({ paseo, relieve, aves, animales: fauna, calles, gente }, () => segundos);
  let ultimaToma = 0;
  const ajustarLente = () => {
    const { clientWidth, clientHeight } = lienzo;
    if (clientWidth === 0 || clientHeight === 0) return;
    const aspecto = clientWidth / clientHeight;
    camara.fov = toma ? campoDeToma(aspecto) : campoAPie(aspecto);
    camara.near = toma ? CERCA_EN_UNA_TOMA : CERCA_A_PIE;
    camara.aspect = aspecto;
    montura.ajustar(aspecto);
    camara.updateProjectionMatrix();
  };
  /** Pone el lienzo a su tamaño. Si mide cero, no hay nada que pintar. */
  const ajustarLienzo = (): boolean => {
    const { clientWidth, clientHeight } = lienzo;
    if (clientWidth === 0 || clientHeight === 0) return false;
    ajustarLente();
    pintor.setPixelRatio(densidad.actual());
    pintor.setSize(clientWidth, clientHeight, false);
    return true;
  };

  await ceder('parqueados');
  const generar = trabajado;
  const generada = {
    generar,
    pasos: { ...pasos },
    pausas: performance.now() - empezo - generar,
    adelantados: avisos.adelanto?.programas ?? 0,
  };
  const cronometrar = crearCronometro(pintor, avisos.cronometrar);
  /** Lo que sale a ratos, si el lienzo todavía no medía nada al abrir. Se usa a escondidas apenas mida. */
  let porEstrenar: Object3D | undefined;
  const carga: Carga = { ...generada, ...(await abrir()) };

  /**
   * En los dos primeros cuadros la tarjeta termina sus programas: que sea aquí y no al empezar a caminar. Entre
   * uno y otro se levanta lo que quedó de espaldas, y el segundo rehace la sombra con todo.
   */
  async function abrir(): Promise<
    Pick<Carga, 'programas' | 'alEntrar' | 'subir' | 'completar' | 'pintar'>
  > {
    // Si giraron el celular durante la carga, ahora se ve más ancho.
    await arboles.levantar(pausas.ceder, alaVista());
    await edificios.levantar(pausas.ceder, alaVista());
    const mide = ajustarLienzo();
    // La gente de los andenes se busca mientras la tarjeta arma los programas: ahí no demora a nadie.
    const llegan = gente.levantar(desdeDonde, pausas.ceder, true);
    if (mide) acomodar();
    const despues = new Group();
    for (const cosa of aRatos) (mide && cosa.visible ? mundo : despues).add(cosa);
    const programas = await cronometrar(() => mide && pintor.compileAsync(mundo, camara));
    await llegan;
    if (mide) acomodar();
    const subir = await cronometrar(() => mide && pintor.render(mundo, camara));
    const alEntrar = contarProgramas(pintor);
    avanzar('pintar');
    avisos.alPintar?.();
    pintor.compile(despues, camara, mundo);
    const cortas = crearPausas(undefined, SEGUIDO_A_LA_VISTA);
    await pausas.ceder();
    const completar = await cronometrar(async () => {
      await arboles.levantar(cortas.ceder);
      await gente.levantar(desdeDonde, cortas.ceder);
      alVientoCerca = medirAlViento();
      await completarSuelo(cortas.ceder);
      await edificios.levantar(cortas.ceder);
      clima?.anotar(edificios.grupo);
    });
    regarLivianas();
    const pintarOtra = await cronometrar(() => {
      mundo.add(despues);
      porEstrenar = despues;
      if (mide) pintarConLoNuevo();
    });
    return { programas, alEntrar, subir, completar, pintar: pintarOtra };
  }

  function pintarConLoNuevo(): void {
    acomodar();
    if (porEstrenar) {
      clima?.seguir(camara);
      dibujarAEscondidas(pintor, mundo, camara, porEstrenar);
      porEstrenar = undefined;
    }
    pintor.render(mundo, camara);
  }

  /** Con la ciudad ya a la vista, para no demorarla: es lo que menos falta hace. */
  function regarLivianas(): void {
    const { alturaEn } = relieve;
    livianas = crearLivianas(ciudad, proyeccion, { choques, alturaEn }, brisa);
    if (!livianas) return;
    alumbrar([livianas.malla]);
    mundo.add(livianas.malla);
  }

  function recibirVisitantes({ gente: datos }: Ciudad): VisitantesEnEscena | undefined {
    if (!datos) return undefined;
    const nuevos = crearVisitantes(datos, relieve);
    alumbrar([nuevos.grupo]);
    mundo.add(nuevos.grupo);
    return nuevos;
  }

  if (avisos.alCambiarLugar) ubicar = crearUbicar(ciudad, proyeccion);
  // Después de la última pausa: antes la ciudad no está lista para responder.
  entrada.escuchar();
  menosMovimiento.addEventListener('change', ({ matches }) => {
    gente.mover(segundos, matches);
    bucle.pedir();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) bucle.parar();
    else bucle.pedir();
  });
  // Sin esto, al volver seguiría rodando con el impulso que traía.
  addEventListener('blur', paseo.frenar);
  document.addEventListener('visibilitychange', paseo.frenar);

  new ResizeObserver(() => {
    if (ajustarLienzo()) pintarConLoNuevo();
    bucle.pedir();
  }).observe(lienzo);

  return {
    mover(nueva) {
      const primera = !toma;
      toma = nueva;
      if (primera) ajustarLente();
      const ahora = performance.now();
      pintar(primera ? 0 : (ahora - ultimaToma) / 1000);
      ultimaToma = ahora;
    },
    soltar() {
      toma = undefined;
      ajustarLente();
      bucle.pedir();
    },
    fijarHora(hora = paseo.hora) {
      horaFija = true;
      paseo.ponerHora(hora);
      bucle.pedir();
    },
    ponerTiempo(tiempo) {
      if (!viene) return;
      viene = tiempo;
      // Con menos movimiento el bucle puede estar quieto: no hay quién lo lleve poco a poco.
      if (menosMovimiento.matches) paseo.ponerTiempo(asentar(tiempo));
      bucle.pedir();
    },
    vestir(eleccion) {
      vestirse(eleccion);
      propioPuesto = undefined;
      bucle.pedir();
    },
    mostrarPropio(libre) {
      paseo.mostrar(libre);
      bucle.pedir();
    },
    acompanar(va) {
      paseo.acompanar(va);
      bucle.pedir();
    },
    dondeEsta: () => ({
      desde: proyeccion.aCoordenada(paseo.en),
      giro: aGrados(paseo.mira),
      inclinacion: aGrados(entrada.inclinacion()),
      ...(paseo.arriba && { arriba: true }),
      hora: paseo.hora,
      aPie: paseo.comoVa === 'pie',
    }),
    ponerVisitante(id, donde, como) {
      if (donde) visitantes ??= recibirVisitantes(ciudad);
      const paso = donde && {
        ...proyeccion.aMetros(donde.desde),
        rumbo: aRadianes(donde.giro),
        arriba: donde.arriba ?? false,
      };
      visitantes?.poner(id, paso, performance.now() / 1000, como);
      bucle.pedir();
    },
    saludarVisitante(id) {
      visitantes?.saludar(id, performance.now() / 1000);
      bucle.pedir();
    },
    atenderVisitantes(nuevos) {
      atienden = nuevos;
    },
    oir,
    tapado: (hacia) => calles?.tapa?.(paseo.en, hacia) ?? false,
    contar: () => ({
      llamadas: pintor.info.render.calls,
      triangulos: pintor.info.render.triangles,
      geometrias: pintor.info.memory.geometries,
      texturas: pintor.info.memory.textures,
      programas: contarProgramas(pintor),
      peso: pesarMallas(mundo),
      carga,
      ancho: lienzo.width,
      alto: lienzo.height,
      densidad: pintor.getPixelRatio(),
    }),
  };
}

const aRadianes = (grados = 0) => (grados * Math.PI) / 180;
const aGrados = (radianes: number) => (radianes * 180) / Math.PI;

function entrarPor(
  llegada: Llegada,
  ciudad: Ciudad,
  proyeccion: Proyeccion,
  choques: Choques,
  arriba: Arriba | undefined,
): Ciudad {
  const libre = buscarLlegada(llegada, ciudad, proyeccion, choques, arriba, RADIO_JUGADOR);
  if (!libre) return ciudad;
  const { limite } = ciudad.paseo ?? {};
  return { ...ciudad, paseo: { ...libre, ...(limite && { limite }) } };
}
