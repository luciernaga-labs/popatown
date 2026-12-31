import {
  type BufferGeometry,
  Color,
  DoubleSide,
  DynamicDrawUsage,
  Frustum,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshLambertMaterial,
  type PerspectiveCamera,
  Sphere,
  Vector3,
  type Vector3Like,
} from 'three';
import type { Ciudad } from '../ciudad/contrato.ts';
import { GIRO_DE_CARRITO, sacarAmbulantes } from '../gente/ambulantes.ts';
import { caminar, type Hueso, type Postura, pararse } from '../gente/andar.ts';
import { crearAndenes } from '../gente/andenes.ts';
import { type Aspecto, type Carga, vestir } from '../gente/aspecto.ts';
import { bailar } from '../gente/bailar.ts';
import { crearCercanos } from '../gente/cercanos.ts';
import { esPeaton, sacarPeatones, segundosCaminando } from '../gente/cruzar.ts';
import { type Encuentro, esquivar } from '../gente/esquivar.ts';
import { EN_REPOSO, gestoDe } from '../gente/gesto.ts';
import { type Caminante, dondeEsta, limitar, poblar } from '../gente/persona.ts';
import { quedarse } from '../gente/quedarse.ts';
import { trazarRutas } from '../gente/rutas.ts';
import { A_LOS_PIES, type Ocupante, ocupar } from '../gente/sitio.ts';
import type { Vector } from '../malla/malla.ts';
import type { Proyeccion, Punto } from '../mapa/proyeccion.ts';
import { armar } from '../objetos/modelo.ts';
import type { Relieve } from '../suelo/relieve.ts';
import { type Bulto, lejosDelBulto } from '../transito/esquivar.ts';
import { abrirFalda, crearPartes, type Parte } from './cuerpo.ts';
import { aGeometria, crearMaterial } from './geometria.ts';
import { ALTO_MANCHA, crearManchas } from './manchas.ts';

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
const ZAPATO = 0x2a2725;
/** Metros de quien empuja un carrito al centro de su sombra, y cuánto crece frente a la de una persona. */
const SOMBRA_DE_CARRITO = { adelante: 0.92, veces: 2 };
/** Metros. Más cerca, la cámara vería a la persona por dentro. */
const EN_LA_CARA = 0.5;
/** Metros de alguien a un carro: más cerca, saldría por entre las latas. */
const CONTRA_EL_CARRO = 0.1;
/** Metros a los que alguien empieza a fijarse en un carro. */
const VE_EL_CARRO = 16;
/** Metros. La calzada queda más abajo que el resto del piso: así se sabe quién está cruzando. */
const BAJO_EL_ANDEN = 0.05;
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
  /** El de los carros, en segundos: con él pasan quienes cruzan una calle. */
  readonly reloj?: number;
  /** El carro del jugador y los que ha dejado cerca: se apartan de ellos antes que de él. */
  readonly carros?: readonly Bulto[];
}

export interface GenteEnEscena {
  readonly grupo: Group;
  /** Desde el próximo `mover`, de quienes son de un negocio solo salen los de estos. */
  abrir(abiertos: readonly string[]): void;
  /** Deja listos a los de los andenes que queden cerca. Dice si son otros. */
  acercar(camara: PerspectiveCamera): boolean;
  /** Pone a cada quien donde va en ese segundo. Quietos, no se mueven de ahí. */
  mover(segundos: number, quietos: boolean, mirada?: Mirada): void;
  /** Dónde van los que cruzan la calzada a menos de esos metros. */
  enLaCalzada(cerca: Punto, metros: number): Punto[];
  /** Si la cámara alcanza a ver a alguien. No sabe si un edificio lo tapa. */
  seVe(camara: PerspectiveCamera): boolean;
}

type Escala = readonly [ancho: number, alto: number, fondo: number];

/** Qué hueso sigue cada parte, de qué color es y quién la lleva. */
interface Pieza {
  readonly parte: Parte;
  readonly huesos: (postura: Postura) => readonly Hueso[];
  readonly color: (aspecto: Aspecto) => number;
  readonly lleva?: (aspecto: Aspecto) => boolean;
  /** Cuánto se estira frente a la altura: 1 es lo normal. */
  readonly escala: (aspecto: Aspecto, postura: Postura) => Escala;
  /** Cuánto toma de cada forma de su malla, de 0 a 1. */
  readonly formas?: (aspecto: Aspecto) => readonly number[];
}

/** El fondo cambia menos que el ancho: así nadie parece un barril. */
const delTronco = ({ ancho }: Aspecto): Escala => [ancho, 1, 0.5 + ancho / 2];
const deExtremidad = ({ grosor }: Aspecto): Escala => [grosor, 1, grosor];
/** La pantaloneta va suelta: si queda al ras de la rodilla, el ruedo sale dentado. */
const delMuslo = ({ grosor, falda, pantaloneta }: Aspecto): Escala => {
  const ancho = grosor * (pantaloneta && !falda ? 1.16 : 1);
  return [ancho, 1, ancho];
};
const igual = (): Escala => [1, 1, 1];
const deLaCabeza = ({ cabeza }: Aspecto): Escala => [cabeza, cabeza, cabeza];
const deLaPierna = ({ falda, pantaloneta, piel, abajo }: Aspecto) =>
  falda || pantaloneta ? piel : abajo;

const CARGAS: readonly Carga[] = ['morral', 'bolso', 'delantal'];

const PIEZAS: readonly Pieza[] = [
  {
    parte: 'tronco',
    huesos: ({ tronco }) => [tronco],
    color: ({ arriba }) => arriba,
    escala: delTronco,
    formas: ({ barriga }) => [barriga],
  },
  {
    parte: 'cabeza',
    huesos: ({ cabeza }) => [cabeza],
    color: ({ piel }) => piel,
    escala: deLaCabeza,
  },
  {
    parte: 'peloCorto',
    huesos: ({ cabeza }) => [cabeza],
    color: ({ pelo }) => pelo,
    lleva: ({ peloLargo }) => !peloLargo,
    escala: deLaCabeza,
  },
  {
    parte: 'peloLargo',
    huesos: ({ cabeza }) => [cabeza],
    color: ({ pelo }) => pelo,
    lleva: ({ peloLargo }) => peloLargo,
    escala: deLaCabeza,
  },
  {
    parte: 'tocado',
    huesos: ({ cabeza }) => [cabeza],
    color: ({ tocado }) => tocado?.color ?? 0,
    lleva: ({ tocado }) => tocado !== undefined,
    escala: deLaCabeza,
    formas: ({ tocado }) => (tocado?.tipo === 'gorra' ? [0, 1] : [1, 0]),
  },
  {
    parte: 'carga',
    huesos: ({ tronco }) => [tronco],
    color: ({ carga }) => carga?.color ?? 0,
    lleva: ({ carga }) => carga !== undefined,
    escala: delTronco,
    formas: ({ carga, barriga }) => [
      ...CARGAS.map((tipo) => (tipo === carga?.tipo ? 0 : 1)),
      barriga,
    ],
  },
  {
    parte: 'falda',
    huesos: faldaDe,
    color: ({ abajo }) => abajo,
    lleva: ({ falda }) => falda,
    escala: ({ ancho }, postura) => [ancho, 1, ancho * abrirFalda(postura)],
  },
  {
    parte: 'muslo',
    huesos: ({ muslos }) => muslos,
    color: ({ falda, piel, abajo }) => (falda ? piel : abajo),
    escala: delMuslo,
  },
  {
    parte: 'pierna',
    huesos: ({ piernas }) => piernas,
    color: deLaPierna,
    escala: deExtremidad,
  },
  { parte: 'pie', huesos: ({ pies }) => pies, color: () => ZAPATO, escala: igual },
  {
    parte: 'brazo',
    huesos: ({ brazos }) => brazos,
    color: ({ arriba }) => arriba,
    escala: deExtremidad,
  },
  {
    parte: 'antebrazo',
    huesos: ({ antebrazos }) => antebrazos,
    color: ({ piel }) => piel,
    escala: deExtremidad,
  },
];

/** Dibuja a la gente con una malla por parte del cuerpo, repetida para todos. */
export function crearGente(
  ciudad: Ciudad,
  relieve: Relieve,
  proyeccion: Proyeccion,
  tactil: boolean,
): GenteEnEscena {
  const grupo = new Group();
  const vacio = {
    grupo,
    abrir() {},
    acercar: () => false,
    mover() {},
    enLaCalzada: () => [],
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
  const caminantes = poblar(ciudad, trazarRutas(ciudad, suelo, proyeccion), semilla);
  const peatones = sacarPeatones(ciudad, proyeccion);
  const fijos = [
    ...peatones,
    ...(tactil ? limitar(caminantes, CAMINANTES_EN_CELULAR, semilla) : caminantes),
    ...sacarAmbulantes(ciudad, suelo, proyeccion),
    ...ocupar(ciudad, suelo, proyeccion, semilla),
  ];
  const cupo = ciudad.gente.andenes ? CUPO_EN_ANDENES : 0;
  if (fijos.length + cupo === 0) return vacio;
  const { gente: datos } = ciudad;
  const aspectos = vestir(datos, fijos);

  const partes = crearPartes();
  const liso = new MeshLambertMaterial({ side: DoubleSide });
  // Compartir el material con las que cambian de forma obligaría a escoger programa en cada cuadro.
  const conFormas = new MeshLambertMaterial({ side: DoubleSide });
  const piezas = PIEZAS.flatMap((pieza) => {
    const cuantas = aspectos.filter((aspecto) => pieza.lleva?.(aspecto) ?? true).length + cupo;
    if (cuantas === 0) return [];
    const { parte, formas } = pieza;
    const copias = crearCopias(partes[parte], formas ? conFormas : liso, {
      personas: cuantas,
      porPersona: PARES.has(parte) ? 2 : 1,
    });
    return [{ ...pieza, copias }];
  });
  const carritos = crearCarritos(ciudad, fijos);
  const manchas = crearManchas(fijos.length + cupo + fijos.filter(llevaCarrito).length);
  const mallas = [...piezas.map(({ copias }) => copias), ...carritos.values()];
  grupo.add(...mallas.map(({ malla }) => malla), manchas);

  const crearAlguien = (persona: Caminante | Ocupante, aspecto: Aspecto) => {
    return {
      persona,
      aspecto,
      esfera: new Sphere(new Vector3(), llevaCarrito(persona) ? GIRO_DE_CARRITO + 0.5 : ALCANCE),
      piezas: piezas.flatMap(({ copias, lleva = () => true, huesos, color, escala, formas }) => {
        if (!lleva(aspecto)) return [];
        const matrices = new Float32Array(copias.porPersona * 16);
        return [
          {
            huesos,
            escala,
            copias,
            copia: { matrices, color: new Color(color(aspecto)), formas: formas?.(aspecto) },
          },
        ];
      }),
      carrito: llevaCarrito(persona) ? carritos.get(persona.empuja) : undefined,
      carritoPuesto: { matrices: new Float32Array(16), color: BLANCO, formas: undefined },
      /** Metros que va apartado de su ruta. */
      apartado: 0,
      /** Lo mismo, en el mapa. */
      corrido: SIN_CORRERSE,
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
  const llenarAndenes = crearAndenes(ciudad, suelo, proyeccion, semilla, VECINDAD, [
    ...caminantes,
    ...peatones,
  ]);
  const enAndenes = crearCercanos(LEJOS, cupo);
  let cercanos: readonly Caminante[] = [];
  let gente: readonly Alguien[] = siempre;
  /** Cambia de lista solo si cambió alguien. */
  const acercarA = (punto: Punto): boolean => {
    const llegan = llenarAndenes(punto);
    if (llegan.length > 0) {
      const ropa = vestir(datos, llegan, [...siempre, ...deAndenes.values()]);
      for (const [i, aspecto] of ropa.entries()) {
        const persona = llegan[i];
        if (persona) deAndenes.set(persona, crearAlguien(persona, aspecto));
      }
      enAndenes.agregar(llegan);
    }
    const nuevos = enAndenes.buscar(punto);
    if (nuevos === cercanos) return false;
    // Quien vuelva a entrar se calcula de una, aunque ese cuadro no sea su turno.
    const siguen = new Set(cercanos);
    const suyos = nuevos.flatMap((persona) => {
      const alguien = deAndenes.get(persona);
      if (alguien && !siguen.has(persona)) alguien.puesto = undefined;
      return alguien ?? [];
    });
    cercanos = nuevos;
    gente = [...siempre, ...suyos];
    return true;
  };
  acercarA(ciudad.paseo ? proyeccion.aMetros(ciudad.paseo.desde) : { x: 0, z: 0 });

  const cono = new Frustum();
  const vista = new Matrix4();
  const matriz = new Matrix4();
  const enfocar = (camara: PerspectiveCamera) => {
    camara.updateMatrixWorld();
    cono.setFromProjectionMatrix(
      vista.multiplyMatrices(camara.projectionMatrix, camara.matrixWorldInverse),
    );
  };
  const estaEnVista = ({ esfera }: Alguien, camara: PerspectiveCamera) =>
    esfera.center.distanceTo(camara.position) < LEJOS && cono.intersectsSphere(esfera);

  const poner = (
    alguien: Alguien,
    segundos: number,
    /** Lo que lleva moviéndose. Es distinto en quien espera para cruzar. */
    suyos: number,
    quietos: boolean,
    lejos: number,
    { jugador, rapidez, carros }: Mirada,
  ) => {
    const { persona, aspecto, esfera } = alguien;
    const postura = posar(persona, aspecto, suyos, quietos);
    const pasaron = Math.max(segundos - (alguien.puesto ?? segundos), 0);
    alguien.puesto = segundos;
    const [x, y, z] = postura.tronco.origen;
    const { frente } = postura.tronco;
    const apartado = jugador
      ? correrse(alguien, jugador, pasaron, frente, rapidez, carros)
      : SIN_CORRERSE;
    if (!jugador) alguien.apartado = 0;
    alguien.corrido = apartado ?? SIN_CORRERSE;
    alguien.seDibuja = apartado !== undefined;
    if (!apartado) return;
    const piso = pisoDe(persona, { x: x + apartado.x, z: z + apartado.z });
    const corrido = { ...apartado, y: piso };
    const tamano = Math.min(Math.max((LEJOS - lejos) / (LEJOS - SE_ENCOGE), 0), 1);
    const alPie = { x: x + corrido.x, y: piso + persona.recorrido.nivel, z: z + corrido.z };
    esfera.center.set(x + corrido.x, y + piso, z + corrido.z);
    for (const { huesos, escala, copia } of alguien.piezas) {
      const estirada = escala(aspecto, postura);
      for (const [j, hueso] of huesos(postura).entries()) {
        acomodar(matriz, hueso, aspecto.altura, estirada, corrido);
        encoger(matriz, tamano, alPie).toArray(copia.matrices, j * 16);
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
    const pie: Hueso = { origen: [x, nivel, z], arriba: [0, 1, 0], frente };
    acomodar(matriz, pie, 1, igual(), corrido);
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

  let abiertos: readonly string[] = [];
  const falta = ({ persona }: Alguien) =>
    'negocio' in persona && persona.negocio !== undefined && !abiertos.includes(persona.negocio);

  let cuadro = 0;
  let quietosAntes: boolean | undefined;
  let dibujados: readonly Alguien[] = [];
  return {
    grupo,
    abrir(cuales) {
      abiertos = cuales;
    },
    acercar: ({ position: { x, z } }) => acercarA({ x, z }),
    mover(segundos, quietos, mirada = {}) {
      // Quietos, nadie vuelve a calcularlos cuando la cámara gira: hay que ponerlos a todos.
      const camara = quietos ? undefined : mirada.camara;
      cuadro++;
      const cambio = quietos !== quietosAntes;
      quietosAntes = quietos;
      if (camara) enfocar(camara);
      const vistos = gente.filter((alguien, i) => {
        if (falta(alguien)) {
          alguien.puesto = undefined;
          return false;
        }
        const { persona, esfera } = alguien;
        const suyos = esPeaton(persona) ? segundosCaminando(persona, mirada.reloj ?? 0) : segundos;
        const { x, y, z } = 'velocidad' in persona ? dondeEsta(persona, suyos) : enSitio(persona);
        esfera.center.set(x, pisoDe(persona, { x, z }) + y + ALTO_DE_LA_CADERA, z);
        if (camara && !estaEnVista(alguien, camara)) {
          alguien.puesto = undefined;
          return false;
        }
        const lejos = camara ? esfera.center.distanceTo(camara.position) : 0;
        const cada = TURNOS.find(({ desde }) => lejos > desde)?.cada ?? 1;
        const leToca = alguien.puesto === undefined || cambio || (cuadro + i) % cada === 0;
        if (leToca) poner(alguien, segundos, suyos, quietos, lejos, mirada);
        return alguien.seDibuja;
      });
      const mismos =
        vistos.length === dibujados.length && vistos.every((uno, i) => uno === dibujados[i]);
      dibujados = vistos;
      for (const malla of mallas) malla.empezar();
      for (const { piezas: suyas, carrito, carritoPuesto } of vistos) {
        for (const { copias, copia } of suyas) copias.agregar(copia, !mismos);
        carrito?.agregar(carritoPuesto, !mismos);
      }
      for (const malla of mallas) malla.terminar(!mismos);
      manchas.count = 0;
      for (const { manchas: suyas } of vistos) {
        for (const mancha of suyas) manchas.setMatrixAt(manchas.count++, mancha);
      }
      manchas.instanceMatrix.needsUpdate = true;
    },
    enLaCalzada: (cerca, metros) =>
      gente.flatMap((alguien) => {
        const { x, z } = alguien.esfera.center;
        if (Math.hypot(x - cerca.x, z - cerca.z) > metros || falta(alguien)) return [];
        // A quien ya quedó contra un carro no se le espera: se quedarían los dos ahí.
        if (alguien.puesto !== undefined && !alguien.seDibuja) return [];
        const en = { x: x + alguien.corrido.x, z: z + alguien.corrido.z };
        return relieve.alturaEn(en) < terrenoEn(en) - BAJO_EL_ANDEN ? [en] : [];
      }),
    seVe(camara) {
      enfocar(camara);
      return gente.some((alguien) => !falta(alguien) && estaEnVista(alguien, camara));
    },
  };
}

const BLANCO = new Color(1, 1, 1);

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
        [clave, crearCopias(geometria, material, { personas: cuantos, porPersona: 1 })] as const,
      ];
    }),
  );
}

/** Metros. Más o menos: solo ubica la esfera de quien todavía no se ha calculado. */
const ALTO_DE_LA_CADERA = 0.8;
const enSitio = ({ recorrido: { x, z, nivel } }: Ocupante) => ({ x, y: nivel, z });

/** Lo que una persona pone en una malla. */
interface Copia {
  readonly matrices: Float32Array;
  readonly color: Color;
  readonly formas: readonly number[] | undefined;
}

/** Una malla repetida en la que solo ocupan lugar las personas a la vista, una tras otra. */
function crearCopias(
  geometria: BufferGeometry,
  material: MeshLambertMaterial,
  { personas, porPersona }: { readonly personas: number; readonly porPersona: number },
) {
  const malla = new InstancedMesh(geometria, material, personas * porPersona);
  malla.instanceMatrix.setUsage(DynamicDrawUsage);
  // Three.js guarda la caja del primer cuadro, y la gente se sale de ella.
  malla.frustumCulled = false;
  // La sombra de los edificios sí les cae encima. La suya es la mancha: si dieran sombra, habría que
  // rehacer el mapa en cada cuadro.
  malla.receiveShadow = true;
  /** Three.js lee de aquí cuánto toma cada copia de cada forma. */
  const molde = new Mesh(geometria, material);
  // La textura de las formas nace del tamaño de `count`: se crea antes de recortarlo.
  if (molde.morphTargetInfluences) malla.setMorphAt(0, molde);
  let cuantas = 0;
  return {
    malla,
    porPersona,
    empezar() {
      cuantas = 0;
    },
    agregar({ matrices, color, formas }: Copia, esNueva: boolean) {
      malla.instanceMatrix.array.set(matrices, cuantas * 16);
      for (let j = 0; j < porPersona && esNueva; j++) {
        malla.setColorAt(cuantas + j, color);
        if (!formas) continue;
        molde.morphTargetInfluences = [...formas];
        malla.setMorphAt(cuantas + j, molde);
      }
      cuantas += porPersona;
    },
    terminar(cambiaron: boolean) {
      malla.count = cuantas;
      malla.instanceMatrix.clearUpdateRanges();
      malla.instanceMatrix.addUpdateRange(0, cuantas * 16);
      malla.instanceMatrix.needsUpdate = true;
      if (!cambiaron) return;
      if (malla.instanceColor) malla.instanceColor.needsUpdate = true;
      if (malla.morphTexture) malla.morphTexture.needsUpdate = true;
    },
  };
}

/** A dónde se corre alguien para dejar pasar. Si aun así queda en la cara, falta. */
function correrse(
  alguien: { readonly persona: Caminante | Ocupante; apartado: number; readonly esfera: Sphere },
  jugador: Punto,
  pasaron: number,
  [fx, , fz]: Vector,
  rapidez?: number,
  carros: readonly Bulto[] = [],
): Punto | undefined {
  const { recorrido } = alguien.persona;
  const { x, z } = alguien.esfera.center;
  let corrido = SIN_CORRERSE;
  if (recorrido.tipo === 'ruta') {
    const { desde, hasta, largo } = recorrido;
    const metros = esquivar(
      recorrido,
      { x, z },
      carroCercano({ x, z }, carros) ?? jugador,
      alguien.apartado,
      pasaron,
      rapidez,
    );
    alguien.apartado = metros;
    corrido = {
      x: ((desde.z - hasta.z) / largo) * metros,
      z: ((hasta.x - desde.x) / largo) * metros,
    };
  }
  const queda = { x: x + corrido.x, z: z + corrido.z };
  if (carros.some((carro) => lejosDelBulto(queda, carro) < CONTRA_EL_CARRO)) return undefined;
  const lejos = Math.hypot(x + corrido.x - jugador.x, z + corrido.z - jugador.z);
  const { adelante } = SOMBRA_DE_CARRITO;
  const alCarrito = llevaCarrito(alguien.persona)
    ? Math.hypot(
        x + corrido.x + fx * adelante - jugador.x,
        z + corrido.z + fz * adelante - jugador.z,
      )
    : lejos;
  return Math.min(lejos, alCarrito) < EN_LA_CARA ? undefined : corrido;
}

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

/** De pie cuelga del tronco; sentada sigue las piernas. */
function faldaDe({ sentada, tronco, muslos: [izquierdo, derecho] }: Postura): readonly Hueso[] {
  if (!sentada) return [tronco];
  const promedio = (a: Vector, b: Vector): Vector => [
    (a[0] + b[0]) / 2,
    (a[1] + b[1]) / 2,
    (a[2] + b[2]) / 2,
  ];
  return [
    {
      origen: tronco.origen,
      arriba: promedio(izquierdo.arriba, derecho.arriba),
      frente: promedio(izquierdo.frente, derecho.frente),
    },
  ];
}

const SIN_CORRERSE: Punto = { x: 0, z: 0 };

const PARES: ReadonlySet<Parte> = new Set(['muslo', 'pierna', 'pie', 'brazo', 'antebrazo']);

function posar(
  persona: Caminante | Ocupante,
  aspecto: Aspecto,
  segundos: number,
  quietos: boolean,
): Postura {
  if (!('velocidad' in persona)) {
    if (persona.baile && !quietos)
      return bailar(persona.recorrido, persona.baile, aspecto, segundos);
    return quedarse(persona, aspecto, quietos ? EN_REPOSO : gestoDe(persona, segundos));
  }
  return quietos ? pararse(persona, aspecto, segundos) : caminar(persona, aspecto, segundos);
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

const estirar = new Vector3();
const arriba = new Vector3();
const lado = new Vector3();
const frente = new Vector3();

function acomodar(
  matriz: Matrix4,
  hueso: Hueso,
  altura: number,
  [ancho, alto, fondo]: Escala,
  corrido: Punto & { readonly y: number },
): Matrix4 {
  arriba.set(...hueso.arriba);
  lado.crossVectors(arriba, frente.set(...hueso.frente)).normalize();
  frente.crossVectors(lado, arriba);
  matriz.makeBasis(lado, arriba, frente);
  matriz.scale(estirar.set(altura * ancho, altura * alto, altura * fondo));
  const [x, y, z] = hueso.origen;
  return matriz.setPosition(x + corrido.x, y + corrido.y, z + corrido.z);
}
