import {
  Frustum,
  Group,
  Matrix4,
  type PerspectiveCamera,
  Sphere,
  Vector3,
  type Vector3Like,
} from 'three';
import type { Quienes } from '../afluencia/afluencia.ts';
import type { Ciudad } from '../ciudad/contrato.ts';
import { GIRO_DE_CARRITO, sacarAmbulantes } from '../gente/ambulantes.ts';
import { caminar, type Hueso, type Postura, pararse } from '../gente/andar.ts';
import { crearAndenes } from '../gente/andenes.ts';
import { type Aspecto, vestir } from '../gente/aspecto.ts';
import { bailar } from '../gente/bailar.ts';
import { alFrenteDe, dondeEsta, haciaAdelante } from '../gente/caminata.ts';
import { crearCercanos } from '../gente/cercanos.ts';
import { esPeaton, sacarPeatones, segundosCaminando } from '../gente/cruzar.ts';
import { type Encuentro, esquivar } from '../gente/esquivar.ts';
import { EN_REPOSO, gestoDe } from '../gente/gesto.ts';
import {
  type Atencion,
  crearAtencion,
  desatender,
  notar,
  sobresaltar,
  type Turno,
} from '../gente/notar.ts';
import { type Caminante, type Lugar, limitar, poblar } from '../gente/persona.ts';
import { type CuantaGente, crearPresencia } from '../gente/presencia.ts';
import { quedarse } from '../gente/quedarse.ts';
import { crearRelevo } from '../gente/relevo.ts';
import { trazarRutas } from '../gente/rutas.ts';
import { A_LOS_PIES, type Ocupante, ocupar, pararEnSuPiso } from '../gente/sitio.ts';
import { cuantoAbre, llevaSombrilla, sostener } from '../gente/sombrilla.ts';
import {
  asustar,
  crearSusto,
  estaCorrido,
  quitarse,
  type Susto,
  saltar,
  sigueMirando,
} from '../gente/susto.ts';
import type { Vector } from '../malla/malla.ts';
import { type Bulto, lejosDelBulto, type VehiculoCerca } from '../mapa/bulto.ts';
import type { Proyeccion, Punto } from '../mapa/proyeccion.ts';
import type { Vista } from '../mapa/vista.ts';
import { armar } from '../objetos/modelo.ts';
import type { Relieve } from '../suelo/relieve.ts';
import { LLUVIA_FUERTE } from '../tiempo/tiempo.ts';
import { crearCompras, lugarDePapel, type Papel, posarPapel } from './compras.ts';
import { crearCopia, crearCopias, crearMaterialDeGente } from './copias.ts';
import { type Armado, acomodar, crearCuerpos } from './cuerpos.ts';
import { aGeometria, crearMaterial } from './geometria.ts';
import { ALTO_MANCHA, crearManchas } from './manchas.ts';
import type { Propio } from './paseo.ts';
import { crearModelos, type Escala, type Nivel } from './piezas.ts';
import { crearSombrillas } from './sombrillas.ts';

/** Metros. Más lejos alguien mide unos seis puntos en pantalla: no vale la pena moverlo. */
const LEJOS = 200;
/** Metros. Desde aquí alguien se ve cada vez más chico, hasta nada en `LEJOS`: así nunca aparece de golpe. */
const SE_ENCOGE = 160;
/** Metros. Los andenes tienen su gente desde antes de que se alcancen a ver. */
const VECINDAD = { lista: LEJOS + 15, alistar: LEJOS + 80 };
/** De los andenes, a la vez. Las mallas se reservan con esto y no crecen con cada calle. */
const CUPO_EN_ANDENES = 280;
/** Caminantes en un aparato táctil. Quienes están en un sitio salen todos. */
const CAMINANTES_EN_CELULAR = 140;
/**
 * Hasta cuántos metros alguien tiene cara, manos y ropa con detalle, y cuántos caben a la vez: si hay más,
 * los más cercanos. En un celular se ven más chicos y la tarjeta puede menos.
 */
const DE_CERCA = {
  computador: { metros: 14, cupo: 20 },
  tactil: { metros: 10, cupo: 12 },
};
/** Metros de más antes de volver a lo simple: en el borde no parpadea entre lo uno y lo otro. */
const SE_QUEDA = 1.5;
/** Metros que se mueve la cámara antes de volver a escoger quiénes van con detalle, si todos están quietos. */
const VUELVE_A_ESCOGER = 0.5;
/** Metros de quien empuja un carrito al centro de su sombra, y cuánto crece frente a la de una persona. */
const SOMBRA_DE_CARRITO = { adelante: 0.92, veces: 2 };
/** Metros. Más cerca, la cámara vería a la persona por dentro. */
const EN_LA_CARA = 0.5;
/** Lo mismo con la cámara que va detrás de quien juega: entre los dos nadie debe tapar la vista. */
const ANTE_LA_CAMARA = 0.9;
/** Metros de alguien a un carro: más cerca, saldría por entre las latas. */
const CONTRA_EL_CARRO = 0.1;
/** Metros a los que alguien empieza a fijarse en un carro. */
const VE_EL_CARRO = 16;
/** Metros. Quien baja más que esto se bajó del andén. */
const BAJO_EL_ANDEN = 0.05;
/** Metros a los que alguien se mueve en todos los cuadros por si el vehículo se le viene, aunque nadie lo vea. */
const PENDIENTE = 20;
/** Metros por segundo con que los pies bajan o suben del andén al quitarse. */
const SUBE_EL_ANDEN = 1.4;
/** Metros del piso a donde mira quien se asusta. */
const ALTO_DEL_VEHICULO = 1;
/** Desde esos metros, alguien se mueve en uno de cada tantos cuadros: de lejos no se nota. */
const TURNOS = [
  { desde: 55, cada: 3 },
  { desde: 25, cada: 2 },
];
/** Metros. Lo que ocupa alguien alrededor de su cadera, con el paso más largo. */
const ALCANCE = 1.1;

/** Desde dónde se mira a la gente. */
export interface Mirada {
  /** Solo se mueve y se dibuja a quien se ve. Si falta, o si van quietos, a todos. */
  readonly camara?: PerspectiveCamera;
  /** Quien camina lo esquiva, y quien aun así le quede en la cara no se dibuja. */
  readonly jugador?: Punto;
  /** Metros por segundo del jugador si va en monopatín: se le quitan desde más lejos. */
  readonly rapidez?: number | undefined;
  /** Los ojos de quien juega: algunos voltean a mirarlo. Falta si va en un carro cerrado. */
  readonly ojos?: Vector3Like | undefined;
  /** Quien juega, si se ve desde atrás. */
  readonly propio?: (Propio & { readonly aspecto: Aspecto }) | undefined;
  /** El perro que lo acompaña. También lo miran. */
  readonly companero?: (Punto & { readonly arriba?: true }) | undefined;
  /** El de los carros, en segundos: con él pasan quienes cruzan una calle. */
  readonly reloj?: number;
  /** Los carros que el jugador ha dejado cerca: se apartan de ellos antes que de él. */
  readonly carros?: readonly Bulto[];
  /** El que maneja ahora. De él se asustan. */
  readonly vehiculo?: VehiculoCerca | undefined;
  /** Si alguien cabe de pie ahí, por el suelo o por un puente. Solo hace falta con carros. */
  readonly cabe?: (en: Punto, arriba: boolean) => boolean;
}

export interface GenteEnEscena {
  readonly grupo: Group;
  /** Desde el próximo `mover`, de quienes son de un negocio solo salen los de estos. */
  abrir(abiertos: readonly string[]): void;
  /** Desde el próximo `mover`, los que llevan sombrilla la abren según cuánto llueva. Dice si cambió. */
  mojar(lluvia: number): boolean;
  /** Deja listos a los de los andenes que queden cerca. Dice si son otros. */
  acercar(camara: PerspectiveCamera): boolean;
  /**
   * Busca los andenes que se ven desde ahí y los llena, o con `loPrimero` solo los más cercanos. Tarda más que todo lo
   * otro junto, y por eso entre un pedazo y otro llama a `ceder`. Si nadie la llama, lo hace `acercar` de una vez.
   */
  levantar(desde: Punto, ceder: () => Promise<void>, loPrimero?: boolean): Promise<void>;
  /**
   * Acerca la gente que hay a esas partes y a quienes deben salir. Con `ve`, solo llegan, se van o cambian donde
   * nadie los ve. Dice si cambió alguien.
   */
  ajustar(
    cuanta: CuantaGente,
    segundos: number,
    reloj: number,
    ve?: Vista,
    quienes?: Quienes,
  ): boolean;
  /** Quiénes de los quietos están, y en qué cebras hay quien cruce. */
  readonly presentes: Presentes;
  /** Pone a cada quien donde va en ese segundo. Quietos, no se mueven de ahí. */
  mover(segundos: number, quietos: boolean, mirada?: Mirada): void;
  /** Dónde van los que caminan a menos de esos metros, por el suelo o por un puente. */
  losQueAndan(cerca: Punto, metros: number, arriba: boolean): Punto[];
  /** El último que se asustó. `numero` cambia con cada susto. */
  readonly susto: (Punto & { readonly numero: number }) | undefined;
  /** Si la cámara alcanza a ver a alguien. No sabe si un edificio lo tapa. */
  seVe(camara: PerspectiveCamera): boolean;
}

export interface Presentes {
  readonly quietos: ReadonlySet<string>;
  readonly cebras: ReadonlySet<string>;
}

/** Dibuja a la gente con una malla por parte del cuerpo, repetida para todos: unas de cerca y otras de lejos. */
export function crearGente(
  ciudad: Ciudad,
  relieve: Relieve,
  proyeccion: Proyeccion,
  tactil: boolean,
  cuanta: CuantaGente = { gente: 1, quietos: 1, andenes: 1 },
  /** Si en la ciudad puede llover. */
  conClima = false,
  /** Si falta, son siempre los mismos. */
  quienes?: Quienes,
): GenteEnEscena {
  const grupo = new Group();
  const vacio = {
    grupo,
    abrir() {},
    mojar: () => false,
    acercar: () => false,
    levantar: async () => {},
    ajustar: () => false,
    presentes: { quietos: new Set<string>(), cebras: new Set<string>() },
    mover() {},
    losQueAndan: () => [],
    susto: undefined,
    seVe: () => false,
  };
  if (!ciudad.gente) return vacio;
  const { semilla } = ciudad.gente;
  const { partes: suelo, terrenoEn } = relieve;
  /** De dónde se cuenta el nivel de alguien. */
  const pisoDe = (persona: Caminante | Ocupante, punto: Punto) =>
    'enPuente' in persona.recorrido || esPeaton(persona)
      ? relieve.alturaEn(punto, 'enPuente' in persona.recorrido)
      : terrenoEn(punto);
  const rutas = trazarRutas(ciudad, suelo, proyeccion);
  const caminantes = poblar(ciudad, rutas, semilla);
  const peatones = sacarPeatones(ciudad, proyeccion);
  const fijos = [
    ...peatones,
    ...(tactil ? limitar(caminantes, CAMINANTES_EN_CELULAR, semilla) : caminantes),
    ...sacarAmbulantes(ciudad, suelo, proyeccion),
    ...pararEnSuPiso(relieve, ocupar(ciudad, suelo, proyeccion, semilla)),
  ];
  const cupo = ciudad.gente.andenes ? CUPO_EN_ANDENES : 0;
  const { gente: datos } = ciudad;
  /** Quien juega va en las mismas mallas: no suma llamadas. */
  const conPropio = datos.propio ? 1 : 0;
  if (fijos.length + cupo + conPropio === 0) return vacio;
  const relevo = quienes && crearRelevo(datos, quienes);
  const aspectos = vestir(datos, relevo?.agregar(fijos) ?? fijos);

  const modelos = crearModelos();
  const deCerca = DE_CERCA[tactil ? 'tactil' : 'computador'];
  const material = crearMaterialDeGente();
  const crearNivel = (nivel: Nivel) =>
    crearCuerpos(modelos[nivel], material, (lleva) => {
      // Si cambian, a cualquiera le puede tocar cualquier cosa.
      const todos = (relevo ? fijos : aspectos.filter(lleva)).length + cupo;
      return nivel === 'cerca' ? Math.min(todos, deCerca.cupo) + conPropio : todos;
    });
  const niveles = { lejos: crearNivel('lejos'), cerca: crearNivel('cerca') };
  const carritos = crearCarritos(ciudad, fijos);
  const compras = crearCompras(ciudad, suelo, proyeccion, fijos, material);
  const sombrillaDe = (persona: Caminante | Ocupante) => llevaSombrilla(persona, semilla);
  const conSombrilla = conClima ? fijos.filter(sombrillaDe).length + cupo : 0;
  const sombrillas = conSombrilla > 0 ? crearSombrillas(conSombrilla) : undefined;
  const manchas = crearManchas(fijos.length + cupo + fijos.filter(llevaCarrito).length + conPropio);
  const mallas = [
    ...niveles.lejos.mallas,
    ...niveles.cerca.mallas,
    ...carritos.values(),
    ...(sombrillas ? [sombrillas] : []),
  ];
  grupo.add(...mallas.map(({ malla }) => malla), manchas);
  if (compras.copias) grupo.add(compras.copias.malla);

  /** Lo que depende de quién es, y no de dónde está. */
  const encarnar = (persona: Caminante | Ocupante, aspecto: Aspecto) => ({
    aspecto,
    // De cerca se ven muy pocos: cada quien arma su detalle la primera vez que lo necesita.
    piezas: { lejos: niveles.lejos.armar(aspecto) } as Partial<Record<Nivel, Armado>>,
    /** Quien baila está en lo suyo. */
    atencion:
      'baile' in persona && persona.baile
        ? undefined
        : crearAtencion({
            id: persona.id,
            altura: aspecto.altura,
            distraido: aspecto.celular === true || ('charla' in persona && !!persona.charla),
          }),
  });
  const piezasDe = ({ piezas, nivel, aspecto }: Pick<Alguien, 'piezas' | 'nivel' | 'aspecto'>) => {
    piezas[nivel] ??= niveles[nivel].armar(aspecto);
    return piezas[nivel];
  };
  const crearAlguien = (persona: Caminante | Ocupante, aspecto: Aspecto) => {
    const sombrilla = sombrillas && sombrillaDe(persona);
    return {
      persona,
      ...encarnar(persona, aspecto),
      papel: compras.papelDe(persona),
      esfera: new Sphere(new Vector3(), llevaCarrito(persona) ? GIRO_DE_CARRITO + 0.5 : ALCANCE),
      nivel: 'lejos' as Nivel,
      carrito: llevaCarrito(persona) ? carritos.get(persona.empuja) : undefined,
      carritoPuesto: crearCopia(1, [BLANCO, BLANCO, BLANCO]),
      sombrilla: sombrilla && {
        ...sombrilla,
        puesta: crearCopia(1, [sombrilla.color, BLANCO, BLANCO]),
      },
      /** Metros que va apartado de su ruta. */
      apartado: 0,
      /** Lo mismo, en el mapa, con lo que se ha quitado de un vehículo. */
      corrido: SIN_CORRERSE,
      susto: crearSusto(),
      /** Metros que bajan sus pies por haberse salido de su ruta. */
      baja: 0,
      /** Dónde quedó. Falta si no se ha calculado. */
      en: undefined as Punto | undefined,
      /** El segundo de la última vez que se calculó. */
      puesto: undefined as number | undefined,
      seDibuja: true,
      manchas: llevaCarrito(persona) ? [new Matrix4(), new Matrix4()] : [new Matrix4()],
    };
  };
  type Alguien = ReturnType<typeof crearAlguien>;
  const siempre = aspectos.flatMap((aspecto, i) => {
    const persona = fijos[i];
    return persona ? [crearAlguien(persona, aspecto)] : [];
  });
  const deAndenes = new Map<Caminante, Alguien>();
  const andenes = crearAndenes(ciudad, suelo, proyeccion, semilla, VECINDAD, [
    ...rutas,
    ...peatones.map(({ recorrido }) => recorrido),
  ]);
  const enAndenes = crearCercanos(LEJOS, cupo);
  let cercanos: readonly Caminante[] = [];
  /** El segundo del último `mover`. */
  let ahora = 0;
  const presencia = crearPresencia(semilla, cuanta);
  presencia.agregar(
    fijos.filter((persona) => 'velocidad' in persona && !esPeaton(persona)),
    'gente',
  );
  presencia.agregar(
    fijos.filter((persona) => !('velocidad' in persona)),
    'quietos',
  );
  presencia.agregar(peatones, 'andenes');
  let gente: readonly Alguien[] = [];
  let lluvia = 0;
  /** Deja en la lista solo a los que están: los demás no cuestan nada. */
  const contar = () => {
    const suyos = cercanos.flatMap((persona) => deAndenes.get(persona) ?? []);
    gente = [...siempre, ...suyos].filter((alguien) => {
      const esta = presencia.esta(alguien.persona);
      if (!esta) alguien.puesto = undefined;
      return esta;
    });
  };
  const verPresentes = (): Presentes => {
    const estan = fijos.filter(presencia.esta);
    return {
      quietos: new Set(estan.map(({ id }) => id)),
      cebras: new Set(estan.filter(esPeaton).map(({ cruza }) => cruza.cebra)),
    };
  };
  let presentes = verPresentes();
  /** Si alguien cambió desde el último `mover`: sus colores ya no son los de la malla. */
  let otraRopa = false;
  const deSiempre = new Map(siempre.map((alguien) => [alguien.persona, alguien]));
  const buscar = (persona: Caminante | Ocupante) =>
    deSiempre.get(persona) ?? ('velocidad' in persona ? deAndenes.get(persona) : undefined);
  const relevar = (nuevos: Quienes, seVe: (persona: Caminante | Ocupante) => boolean) => {
    const cambios =
      relevo?.pasar(nuevos, (uno) => presencia.esta(uno) && seVe(uno), compras.ocupado) ?? [];
    for (const juntos of cambios) {
      const cambian = new Set(juntos.map(({ persona }) => persona));
      const suyos = cercanos.flatMap((persona) => deAndenes.get(persona) ?? []);
      const otros = [...siempre, ...suyos].filter((uno) => !cambian.has(uno.persona));
      const ropa = vestir(
        datos,
        juntos.map(({ ahora }) => ahora),
        otros,
      );
      for (const [i, { persona, ahora }] of juntos.entries()) {
        const [alguien, aspecto] = [buscar(persona), ropa[i]];
        if (alguien && aspecto)
          Object.assign(alguien, encarnar(ahora, aspecto), { puesto: undefined });
      }
      otraRopa = true;
    }
    return cambios.length > 0;
  };
  const recibir = (llegan: readonly Caminante[]) => {
    if (llegan.length === 0) return;
    const ropa = vestir(datos, relevo?.agregar(llegan) ?? llegan, [
      ...siempre,
      ...deAndenes.values(),
    ]);
    for (const [i, aspecto] of ropa.entries()) {
      const persona = llegan[i];
      if (persona) deAndenes.set(persona, crearAlguien(persona, aspecto));
    }
    enAndenes.agregar(llegan);
    presencia.agregar(llegan, 'andenes');
  };
  /** Cambia de lista solo si cambió alguien. */
  const acercarA = (punto: Punto): boolean => {
    recibir(andenes.llenar(punto));
    const nuevos = enAndenes.buscar(punto, ahora);
    if (nuevos === cercanos) return false;
    // Quien vuelva a entrar se calcula de una, aunque ese cuadro no sea su turno.
    const siguen = new Set(cercanos);
    for (const persona of nuevos) {
      const alguien = deAndenes.get(persona);
      if (alguien && !siguen.has(persona)) alguien.puesto = undefined;
    }
    cercanos = nuevos;
    contar();
    return true;
  };
  contar();

  const cono = new Frustum();
  const vista = new Matrix4();
  const matriz = new Matrix4();
  const ojos = new Vector3();
  const delPerro = new Vector3();
  const turno: Turno = { desde: 0 };
  const enfocar = (camara: PerspectiveCamera) => {
    camara.updateMatrixWorld();
    cono.setFromProjectionMatrix(
      vista.multiplyMatrices(camara.projectionMatrix, camara.matrixWorldInverse),
    );
  };
  const estaEnVista = ({ esfera }: Alguien, camara: PerspectiveCamera) =>
    esfera.center.distanceTo(camara.position) < LEJOS && cono.intersectsSphere(esfera);

  let ultimoSusto: GenteEnEscena['susto'];
  /** Se asusta o se quita del vehículo que tenga cerca. */
  const atenderAlVehiculo = (
    alguien: Alguien,
    { vehiculo, cabe }: Mirada,
    lugar: Punto,
    segundos: number,
    pasaron: number,
    quietos: boolean,
  ) => {
    const { persona, susto } = alguien;
    const enPuente = 'enPuente' in persona.recorrido;
    const suyo = vehiculo?.arriba === enPuente ? vehiculo : undefined;
    const en = { x: lugar.x + susto.x, z: lugar.z + susto.z };
    if (suyo && !quietos && asustar(susto, en, suyo, segundos)) {
      ultimoSusto = { ...en, numero: (ultimoSusto?.numero ?? 0) + 1 };
    }
    if (!('velocidad' in persona) || (!suyo && !estaCorrido(susto))) return;
    const suNivel = relieve.alturaEn(lugar, enPuente);
    quitarse(
      susto,
      lugar,
      suyo,
      quietos ? Number.POSITIVE_INFINITY : pasaron,
      (punto, sinBajar) =>
        (cabe?.(punto, enPuente) ?? true) &&
        (!sinBajar || relieve.alturaEn(punto, enPuente) > suNivel - BAJO_EL_ANDEN),
    );
  };

  const poner = (
    alguien: Alguien,
    segundos: number,
    /** Lo que lleva moviéndose. Es distinto en quien espera para cruzar. */
    suyos: number,
    lugar: Lugar,
    quietos: boolean,
    lejos: number,
    mirada: Mirada,
  ) => {
    const { jugador, vehiculo, ojos: suyosDelJugador, companero } = mirada;
    const { persona, aspecto, esfera, sombrilla, atencion, papel } = alguien;
    const { rumbo } = lugar;
    if (atencion) {
      if (alguien.puesto === undefined || quietos) desatender(atencion, segundos);
      const { x, y, z } = esfera.center;
      const { corrido } = alguien;
      ojos.set(x + corrido.x, y + OJOS * aspecto.altura, z + corrido.z);
      const desdeEntonces = segundos - (alguien.puesto ?? segundos);
      const perro = companero && delPerro;
      if (!quietos)
        notar(atencion, segundos, desdeEntonces, ojos, rumbo, suyosDelJugador, perro, turno);
      if (vehiculo && !quietos && sigueMirando(alguien.susto, segundos)) {
        const alto = y + ALTO_DEL_VEHICULO - ALTO_DE_LA_CADERA;
        const aQue = { x: vehiculo.x, y: alto, z: vehiculo.z };
        sobresaltar(atencion, ojos, rumbo, aQue, desdeEntonces);
      }
    }
    const comoSiempre = () =>
      posar(persona, aspecto, suyos, quietos, lluvia < LLUVIA_FUERTE, atencion);
    const conCarrito = papel && 'velocidad' in persona ? comoSiempre() : undefined;
    const enVenta =
      papel && posarPapel(papel, persona, aspecto, conCarrito, lugar, quietos, atencion);
    const suelta = enVenta?.postura ?? comoSiempre();
    const abre = sombrilla ? cuantoAbre(sombrilla, lluvia) : 0;
    const sostiene = abre > 0 ? sostener(suelta, aspecto.altura, abre) : undefined;
    const postura = sostiene?.postura ?? suelta;
    const pasaron = Math.max(segundos - (alguien.puesto ?? segundos), 0);
    alguien.puesto = segundos;
    const [x, y, z] = postura.tronco.origen;
    const { frente } = postura.tronco;
    const apartado = jugador
      ? correrse(alguien, lugar, suyos, jugador, pasaron, frente, mirada, (punto) =>
          atenderAlVehiculo(alguien, mirada, punto, segundos, pasaron, quietos),
        )
      : SIN_CORRERSE;
    if (!jugador) {
      alguien.apartado = 0;
      alguien.susto = crearSusto();
    }
    alguien.corrido = apartado ?? SIN_CORRERSE;
    alguien.seDibuja = apartado !== undefined;
    if (!apartado) return;
    const queda = { x: x + apartado.x, z: z + apartado.z };
    alguien.en = queda;
    const suPiso = pisoDe(persona, queda);
    // Su ruta va por el andén: si se salió de ella, lo que tiene debajo puede ser la calle.
    const debajo =
      'velocidad' in persona && !esPeaton(persona) && apartado !== SIN_CORRERSE
        ? relieve.alturaEn(queda, 'enPuente' in persona.recorrido) - suPiso - lugar.y
        : 0;
    const tope = quietos ? Number.POSITIVE_INFINITY : SUBE_EL_ANDEN * pasaron;
    alguien.baja += Math.min(Math.max(debajo - alguien.baja, -tope), tope);
    const piso = suPiso + alguien.baja + (quietos ? 0 : saltar(alguien.susto, segundos));
    const corrido = { ...apartado, y: piso };
    const tamano = Math.min(Math.max((LEJOS - lejos) / (LEJOS - SE_ENCOGE), 0), 1);
    const alPie = { x: x + corrido.x, y: piso + persona.recorrido.nivel, z: z + corrido.z };
    esfera.center.set(x + corrido.x, y + piso, z + corrido.z);
    for (const { huesos, escala, copia } of piezasDe(alguien)) {
      const estirada = escala(aspecto, postura);
      for (const [j, hueso] of huesos(postura).entries()) {
        acomodar(matriz, hueso, aspecto.altura, estirada, corrido);
        encoger(matriz, tamano, alPie).toArray(copia.matrices, j * 16);
      }
    }
    if (sombrilla && sostiene) {
      acomodar(matriz, sostiene.mano, 1, [abre, 1, abre], corrido);
      encoger(matriz, tamano, alPie).toArray(sombrilla.puesta.matrices);
    }
    if (papel) {
      papel.conMano = enVenta?.mano !== undefined;
      papel.tamano = tamano;
      if (enVenta?.mano) {
        papel.mano.fromArray(enVenta.mano);
        papel.mano.set(papel.mano.x + corrido.x, papel.mano.y + piso, papel.mano.z + corrido.z);
      }
    }
    // Sentado en un bordillo, bajo la cadera no se vería.
    const adelante = 'asiento' in persona.recorrido ? A_LOS_PIES : 0;
    const { nivel } = persona.recorrido;
    const [fx, , fz] = frente;
    const [suya, delCarrito] = alguien.manchas;
    suya
      ?.makeScale(tamano, 1, tamano)
      .setPosition(
        x + corrido.x + fx * adelante,
        piso + nivel + ALTO_MANCHA,
        z + corrido.z + fz * adelante,
      );
    if (!delCarrito) return;
    // Quien atiende se balancea, pero el carrito no.
    const pie: Hueso = { origen: [lugar.x, nivel, lugar.z], arriba: [0, 1, 0], frente };
    acomodar(matriz, pie, 1, SIN_ESTIRAR, corrido);
    encoger(matriz, tamano, alPie).toArray(alguien.carritoPuesto.matrices);
    const { adelante: alCarrito, veces } = SOMBRA_DE_CARRITO;
    delCarrito
      .makeScale(veces * tamano, 1, veces * tamano)
      .setPosition(
        x + corrido.x + fx * alCarrito,
        piso + nivel + ALTO_MANCHA,
        z + corrido.z + fz * alCarrito,
      );
  };

  /** El detalle de quien juega. Se arma otra vez si cambia de ropa. */
  let suyo: { readonly aspecto: Aspecto; readonly piezas: Armado } | undefined;
  const sombraPropia = new Matrix4();
  const ponerPropio = ({ aspecto, postura, lugar }: NonNullable<Mirada['propio']>): Armado => {
    if (suyo?.aspecto !== aspecto) {
      suyo = { aspecto, piezas: niveles.cerca.armar(aspecto) };
      otraRopa = true;
    }
    for (const { huesos, escala, copia } of suyo.piezas) {
      const estirada = escala(aspecto, postura);
      for (const [j, hueso] of huesos(postura).entries()) {
        acomodar(matriz, hueso, aspecto.altura, estirada, EN_SU_SITIO).toArray(
          copia.matrices,
          j * 16,
        );
      }
    }
    sombraPropia.makeTranslation(lugar.x, lugar.y + ALTO_MANCHA, lugar.z);
    return suyo.piezas;
  };

  let abiertos: readonly string[] = [];
  const falta = ({ persona: { negocio } }: Alguien) =>
    negocio !== undefined && !abiertos.includes(negocio);

  /** Dónde va alguien, sin contar lo que se aparta. */
  const enDondeVa = (persona: Caminante | Ocupante, segundos: number, reloj: number) => {
    const papel = compras.papelDe(persona);
    const enSuVenta = papel && lugarDePapel(papel);
    if (enSuVenta) return { lugar: enSuVenta, suyos: segundos };
    const suyos = esPeaton(persona)
      ? segundosCaminando(persona, reloj)
      : (papel?.venta.reloj ?? segundos);
    return {
      lugar: 'velocidad' in persona ? dondeEsta(persona, suyos) : enSitio(persona),
      suyos,
    };
  };

  /** El centro de su cuerpo, para saber si se ve. */
  const centroDe = (persona: Caminante | Ocupante, { x, y, z }: Lugar) => ({
    x,
    y: pisoDe(persona, { x, z }) + y + ALTO_DE_LA_CADERA,
    z,
  });

  /** Les da detalle a los más cercanos. Dice quiénes cambiaron. */
  const repartirDetalle = (
    vistos: readonly { readonly alguien: Alguien; readonly metros: number }[],
  ): ReadonlySet<Alguien> => {
    const elegidos = new Set(
      vistos
        .filter(
          ({ alguien: { nivel }, metros }) =>
            metros < deCerca.metros + (nivel === 'cerca' ? SE_QUEDA : 0),
        )
        .sort((a, b) => a.metros - b.metros)
        .slice(0, deCerca.cupo)
        .map(({ alguien }) => alguien),
    );
    const cambiaron = new Set<Alguien>();
    for (const { alguien } of vistos) {
      const nivel = elegidos.has(alguien) ? 'cerca' : 'lejos';
      if (nivel === alguien.nivel) continue;
      alguien.nivel = nivel;
      cambiaron.add(alguien);
    }
    return cambiaron;
  };

  /** Desde dónde se escogió quiénes van con detalle. */
  const escogidoDesde = new Vector3(Number.POSITIVE_INFINITY);
  let cuadro = 0;
  let quietosAntes: boolean | undefined;
  let dibujados: readonly Alguien[] = [];
  let seVeia = false;
  let abiertasAntes = 0;
  return {
    grupo,
    abrir(cuales) {
      abiertos = cuales;
    },
    mojar(cuanta) {
      if (!sombrillas || cuanta === lluvia) return false;
      lluvia = cuanta;
      return true;
    },
    acercar({ position }) {
      const { x, z } = position;
      const son = acercarA({ x, z });
      // Con todos quietos nadie más pide volver a dibujar cuando la cámara se acerca a alguien.
      const lejos = position.distanceTo(escogidoDesde) > VUELVE_A_ESCOGER;
      return son || (quietosAntes === true && lejos);
    },
    async levantar(desde, ceder, loPrimero) {
      for (const llegan of andenes.completar(desde, loPrimero)) {
        if (llegan) recibir(llegan);
        await ceder();
      }
    },
    ajustar(cuantos, segundos, reloj, ve, nuevos) {
      const seVe = (persona: Caminante | Ocupante) => {
        const { negocio } = persona;
        if (negocio !== undefined && !abiertos.includes(negocio)) return false;
        const radio = llevaCarrito(persona) ? GIRO_DE_CARRITO : ALCANCE;
        const { lugar } = enDondeVa(persona, segundos, reloj);
        return ve?.(centroDe(persona, lugar), radio, LEJOS) ?? false;
      };
      // Primero, para que quien llega ya sea de esa hora.
      const cambiaron = nuevos !== undefined && relevar(nuevos, seVe);
      if (!presencia.ajustar(cuantos, ve && seVe)) return cambiaron;
      contar();
      presentes = verPresentes();
      return true;
    },
    get presentes() {
      return presentes;
    },
    mover(segundos, quietos, mirada = {}) {
      // Quietos, nadie vuelve a calcularlos cuando la cámara gira: hay que ponerlos a todos.
      const camara = quietos ? undefined : mirada.camara;
      cuadro++;
      ahora = segundos;
      const cambio = quietos !== quietosAntes;
      quietosAntes = quietos;
      if (camara) enfocar(camara);
      if (mirada.camara) escogidoDesde.copy(mirada.camara.position);
      const { companero, vehiculo } = mirada;
      if (companero) {
        const piso = relieve.alturaEn(companero, companero.arriba);
        delPerro.set(companero.x, piso + CABEZA_DEL_PERRO, companero.z);
      }
      if (!quietos) compras.avanzar(segundos, abiertos, lluvia, presencia.esta);
      const enVista = gente.flatMap((alguien, i) => {
        if (falta(alguien)) {
          alguien.puesto = undefined;
          return [];
        }
        const { persona, esfera } = alguien;
        const { lugar, suyos } = enDondeVa(persona, segundos, mirada.reloj ?? 0);
        esfera.center.copy(centroDe(persona, lugar));
        const pendiente = vehiculo !== undefined && estaCerca(esfera.center, vehiculo);
        if (camara && !pendiente && !estaEnVista(alguien, camara)) {
          alguien.puesto = undefined;
          return [];
        }
        const metros = mirada.camara
          ? esfera.center.distanceTo(mirada.camara.position)
          : Number.POSITIVE_INFINITY;
        return [{ alguien, suyos, lugar, metros, suTurno: pendiente ? 0 : cuadro + i }];
      });
      const otroNivel = repartirDetalle(enVista);
      const vistos = enVista.flatMap(({ alguien, suyos, lugar, metros, suTurno }) => {
        const lejos = camara ? metros : 0;
        const cada = TURNOS.find(({ desde }) => lejos > desde)?.cada ?? 1;
        const leToca =
          alguien.puesto === undefined || cambio || otroNivel.has(alguien) || suTurno % cada === 0;
        if (leToca) poner(alguien, segundos, suyos, lugar, quietos, lejos, mirada);
        return alguien.seDibuja ? [alguien] : [];
      });
      const abiertas = vistos.filter(
        ({ sombrilla }) => sombrilla && cuantoAbre(sombrilla, lluvia) > 0,
      );
      const { propio } = mirada;
      const delPropio = propio && ponerPropio(propio);
      const mismos =
        !otraRopa &&
        seVeia === (propio !== undefined) &&
        otroNivel.size === 0 &&
        abiertas.length === abiertasAntes &&
        vistos.length === dibujados.length &&
        vistos.every((uno, i) => uno === dibujados[i]);
      dibujados = vistos;
      seVeia = propio !== undefined;
      otraRopa = false;
      abiertasAntes = abiertas.length;
      for (const malla of mallas) malla.empezar();
      for (const { copias, copia } of delPropio ?? []) copias.agregar(copia, !mismos);
      for (const alguien of vistos) {
        const { carrito, carritoPuesto } = alguien;
        for (const { copias, copia } of piezasDe(alguien)) copias.agregar(copia, !mismos);
        carrito?.agregar(carritoPuesto, !mismos);
      }
      for (const { sombrilla } of abiertas) {
        if (sombrilla) sombrillas?.agregar(sombrilla.puesta, !mismos);
      }
      for (const malla of mallas) malla.terminar(!mismos);
      const conPapel = new Set(vistos.flatMap(({ papel }) => papel ?? []));
      compras.dibujar((papel: Papel) => conPapel.has(papel));
      manchas.count = 0;
      if (delPropio) manchas.setMatrixAt(manchas.count++, sombraPropia);
      for (const { manchas: suyas } of vistos) {
        for (const mancha of suyas) manchas.setMatrixAt(manchas.count++, mancha);
      }
      manchas.instanceMatrix.needsUpdate = true;
    },
    get susto() {
      return ultimoSusto;
    },
    losQueAndan: (cerca, metros, arriba) =>
      gente.flatMap((alguien) => {
        const { persona, esfera } = alguien;
        if (!('velocidad' in persona) || falta(alguien)) return [];
        if ('enPuente' in persona.recorrido !== arriba) return [];
        const { x, z } = (alguien.puesto !== undefined && alguien.en) || esfera.center;
        if (Math.hypot(x - cerca.x, z - cerca.z) > metros) return [];
        // A quien ya quedó contra un carro no se le espera: se quedarían los dos ahí.
        if (alguien.puesto !== undefined && !alguien.seDibuja) return [];
        return [{ x, z }];
      }),
    seVe(camara) {
      enfocar(camara);
      return gente.some((alguien) => !falta(alguien) && estaEnVista(alguien, camara));
    },
  };
}

const BLANCO = 0xffffff;

const estaCerca = (uno: Punto, otro: Punto) =>
  Math.hypot(uno.x - otro.x, uno.z - otro.z) < PENDIENTE;
/** Tan lejos que nadie se aparta de él. */
const NADIE: Punto = { x: 1e6, z: 1e6 };

type ConCarrito = Caminante & { readonly empuja: string };
const llevaCarrito = (persona: Caminante | Ocupante): persona is ConCarrito =>
  'empuja' in persona && persona.empuja !== undefined;

/** Una malla por cada modelo de carrito que alguien empuja. */
function crearCarritos({ modelos = {} }: Ciudad, personas: readonly (Caminante | Ocupante)[]) {
  const usados = personas.filter(llevaCarrito).map(({ empuja }) => empuja);
  const material = crearMaterial();
  return new Map(
    [...new Set(usados)].flatMap((clave) => {
      const modelo = modelos[clave];
      if (!modelo) return [];
      const cuantos = usados.filter((otro) => otro === clave).length;
      const geometria = aGeometria(armar(modelo.piezas));
      return [
        [clave, crearCopias(geometria, material, { cupo: cuantos, conRasgos: false })] as const,
      ];
    }),
  );
}

/** Metros. Más o menos: solo ubica la esfera de quien todavía no se ha calculado. */
const ALTO_DE_LA_CADERA = 0.8;
const enSitio = ({ recorrido: { x, z, nivel, rumbo } }: Ocupante): Lugar => ({
  x,
  y: nivel,
  z,
  rumbo,
  ritmo: 0,
});
/** De la cadera a los ojos, en partes de la altura. */
const OJOS = 0.42;
/** Metros del piso a la cabeza de un perro. */
const CABEZA_DEL_PERRO = 0.45;

/** A dónde se corre alguien para dejar pasar. Si aun así queda en la cara, falta. */
function correrse(
  alguien: {
    readonly persona: Caminante | Ocupante;
    readonly papel: Papel | undefined;
    apartado: number;
    readonly esfera: Sphere;
    readonly susto: Susto;
  },
  lugar: Lugar,
  /** Su propio segundo. */
  segundos: number,
  jugador: Punto,
  pasaron: number,
  [fx, , fz]: Vector,
  { rapidez, carros = [], vehiculo, cabe, propio, camara }: Mirada,
  /** Lo que hace ante el vehículo del jugador, desde por donde iría. */
  atenderAlVehiculo: (va: Punto) => void,
): Punto | undefined {
  const { persona } = alguien;
  const enPuente = 'enPuente' in persona.recorrido;
  const { x, z } = alguien.esfera.center;
  let corrido = SIN_CORRERSE;
  if ('velocidad' in persona) {
    // Quien está comprando ya no va por su ruta.
    const ruta = alguien.papel ? haciaAdelante(lugar) : porDondeVa(persona, lugar, segundos);
    const { desde, hasta, largo } = ruta;
    const aUnLado = (metros: number): Punto => ({
      x: ((desde.z - hasta.z) / largo) * metros,
      z: ((hasta.x - desde.x) / largo) * metros,
    });
    const metros = esquivar(
      ruta,
      { x, z },
      carroCercano({ x, z }, carros) ?? (vehiculo ? NADIE : jugador),
      alguien.apartado,
      pasaron,
      rapidez,
      cabe &&
        ((lejos) => {
          const lado = aUnLado(lejos);
          return cabe({ x: x + lado.x, z: z + lado.z }, enPuente);
        }),
    );
    alguien.apartado = metros;
    if (metros !== 0) corrido = aUnLado(metros);
  }
  if (vehiculo || estaCorrido(alguien.susto)) {
    atenderAlVehiculo({ x: x + corrido.x, z: z + corrido.z });
    const { susto } = alguien;
    if (estaCorrido(susto)) corrido = { x: corrido.x + susto.x, z: corrido.z + susto.z };
  }
  const queda = { x: x + corrido.x, z: z + corrido.z };
  const contra = (carro: Bulto) => lejosDelBulto(queda, carro) < CONTRA_EL_CARRO;
  if (carros.some(contra)) return undefined;
  if (vehiculo?.arriba === enPuente && contra(vehiculo)) return undefined;
  const lejos = Math.hypot(x + corrido.x - jugador.x, z + corrido.z - jugador.z);
  const { adelante } = SOMBRA_DE_CARRITO;
  const alCarrito = llevaCarrito(alguien.persona)
    ? Math.hypot(
        x + corrido.x + fx * adelante - jugador.x,
        z + corrido.z + fz * adelante - jugador.z,
      )
    : lejos;
  if (propio && camara) {
    const { position: ojo } = camara;
    if (Math.hypot(queda.x - ojo.x, queda.z - ojo.z) < ANTE_LA_CAMARA) return undefined;
  }
  return Math.min(lejos, alCarrito) < EN_LA_CARA ? undefined : corrido;
}

/** Una ruta recta sirve entera: así el lado al que se corre no cambia cuando voltea. */
const porDondeVa = (persona: Caminante, lugar: Lugar, segundos: number) =>
  persona.recorrido.linea ? alFrenteDe(persona, lugar, segundos) : persona.recorrido;

/** El carro que alguien tiene más cerca, de punta a punta. */
function carroCercano(persona: Punto, carros: readonly Bulto[]): Encuentro | undefined {
  let cercano: { readonly carro: Bulto; readonly lejos: number } | undefined;
  for (const carro of carros) {
    const lejos = lejosDelBulto(persona, carro);
    if (lejos < (cercano?.lejos ?? VE_EL_CARRO)) cercano = { carro, lejos };
  }
  if (!cercano) return undefined;
  const { x, z, rumbo, largo, ancho } = cercano.carro;
  const recto = (largo - ancho) / 2;
  const [dx, dz] = [Math.sin(rumbo) * recto, -Math.cos(rumbo) * recto];
  return { x: x + dx, z: z + dz, otraPunta: { x: x - dx, z: z - dz }, radio: ancho / 2 };
}

const SIN_CORRERSE: Punto = { x: 0, z: 0 };

function posar(
  persona: Caminante | Ocupante,
  aspecto: Aspecto,
  segundos: number,
  quietos: boolean,
  bailan: boolean,
  atencion?: Atencion,
): Postura {
  if (!('velocidad' in persona)) {
    if (persona.baile && bailan && !quietos)
      return bailar(persona.recorrido, persona.baile, aspecto, segundos);
    return quedarse(persona, aspecto, quietos ? EN_REPOSO : gestoDe(persona, segundos), atencion);
  }
  return quietos
    ? pararse(persona, aspecto, segundos)
    : caminar(persona, aspecto, segundos, atencion);
}

/** Encoge hacia los pies algo ya puesto. */
function encoger(matriz: Matrix4, tamano: number, { x, y, z }: Vector3Like): Matrix4 {
  if (tamano === 1) return matriz;
  const [px = 0, py = 0, pz = 0] = matriz.elements.slice(12, 15);
  const hacia = (pie: number, valor: number) => pie + (valor - pie) * tamano;
  return matriz
    .scale(estirar.setScalar(tamano))
    .setPosition(hacia(x, px), hacia(y, py), hacia(z, pz));
}

/** La postura de quien juega ya trae su altura y su sitio. */
const EN_SU_SITIO = { x: 0, y: 0, z: 0 };
const SIN_ESTIRAR: Escala = [1, 1, 1];
const estirar = new Vector3();
