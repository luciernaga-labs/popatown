import {
  BatchedMesh,
  type BufferGeometry,
  Color,
  Frustum,
  Group,
  Matrix4,
  type PerspectiveCamera,
  Sphere,
  Vector3,
} from 'three';
import type { PosturaDeAve } from '../animales/ave.ts';
import { type Aves, type EstadoDeAves, SIN_AVES } from '../animales/aves.ts';
import { asomarse, type EstadoDeCompanero } from '../animales/companero.ts';
import { type Cruzan, posarCruce } from '../animales/cruce.ts';
import type { Animales, EstadoDeAnimales } from '../animales/manada.ts';
import { type PosturaDePaloma, posarPaloma } from '../animales/paloma.ts';
import { CRIOLLO, vestirPerro } from '../animales/pelaje.ts';
import { type PosturaDePerro, pararPerro, posarPerro } from '../animales/perro.ts';
import { articulaciones, emplumar, type Plumaje } from '../animales/plumaje.ts';
import { cuantas, type Posadas, posarAve } from '../animales/posarse.ts';
import type { Ciudad, Companero, Pelaje, Pieza } from '../ciudad/contrato.ts';
import type { Hueso } from '../gente/andar.ts';
import type { Vector } from '../malla/malla.ts';
import { giroCorto } from '../mapa/medir.ts';
import { armar } from '../objetos/modelo.ts';
import type { Relieve } from '../suelo/relieve.ts';
import { NIVEL_CALZADA } from '../suelo/repartir.ts';
import type { Pose } from '../transito/carro.ts';
import { BICHOS, type Bicho, PALOMA } from './bichos.ts';
import { aGeometria } from './geometria.ts';
import { crearMaterialDeLote } from './lotes.ts';
import { ALTO_MANCHA, crearManchas, RADIO_MANCHA, SIN_DIBUJAR } from './manchas.ts';

/** Metros. Más lejos una paloma mide un par de puntos en pantalla. */
const LEJOS = 130;
/** Metros a los que se dejan de contar las aves del cielo y las que se posan. */
const LEJOS_EN_EL_CIELO = 300;
const LEJOS_DE_UNA_POSADA = 90;
/** Metros de la mancha de cada uno. */
const SOMBRA = { paloma: 0.17, perro: 0.42 };
/** Metros de altura a los que la mancha de quien vuela ya no se ve. */
const SIN_SOMBRA = 3;
/** Metros de altura de quien no se dibuja: ninguna cámara lo alcanza a ver. */
const FUERA = -1000;

/** Cuáles de las piezas de un perro van dibujadas, y cuántas veces. */
const DE_PERRO = [
  'tronco',
  'cabeza',
  'ojos',
  'cola',
  ...Array.from({ length: 4 }, () => 'muslo' as const),
  ...Array.from({ length: 4 }, () => 'pata' as const),
] as const;
const OJOS = DE_PERRO.indexOf('ojos');
/** Metros por segundo a los que un perro que corre pide todos los cuadros. */
const CORRE = 0.3;
const DE_PALOMA = [
  'cuerpoDePaloma',
  'cabezaDePaloma',
  'alasRecogidas',
  'alaIzquierda',
  'alaDerecha',
] as const;

const DE_AVE = [
  'cuerpo',
  'cabeza',
  'cola',
  'alaIzquierda',
  'alaDerecha',
  'posada',
] as const satisfies readonly (keyof Plumaje)[];
/** Lados de un cuerpo redondo: las del cielo solo se ven de lejos. */
const LADOS = { cruza: 5, posa: 8 };

export interface AnimalesEnEscena {
  readonly grupo: Group;
  /** Pone a cada uno donde va según el estado. `ahora` son segundos y solo mueve gestos. */
  mover(
    estados: {
      animales: EstadoDeAnimales;
      aves: EstadoDeAves;
      companero?: EstadoDeCompanero | undefined;
      /** El que maneja el jugador. */
      carro?: (Pose & { readonly vehiculo: string }) | undefined;
    },
    ahora: number,
  ): void;
  /** Si la cámara alcanza a ver alguno, y si hay una paloma o un ave de las que se posan en el aire, o el que acompaña va andando. No sabe si un edificio los tapa. */
  seVe(camara: PerspectiveCamera): { readonly alguno: boolean; readonly volando: boolean };
}

/** Dibuja a todos los animales en una llamada y sus sombras en otra. */
export function crearAnimales(
  {
    bandadas,
    perros,
    aves = SIN_AVES,
    companero,
    vehiculos = {},
  }: Animales & {
    readonly aves?: Aves;
    readonly companero?: Companero | undefined;
    readonly vehiculos?: Ciudad['vehiculos'];
  },
  { terrenoEn }: Pick<Relieve, 'terrenoEn'>,
): AnimalesEnEscena {
  const grupo = new Group();
  const palomas = bandadas.flatMap(({ id, palomas: suyas }) =>
    suyas.map((paloma) => ({ paloma, bandada: id })),
  );
  const pelajes = [...perros, ...(companero ? [companero] : [])].map(({ pelaje }) => pelaje);
  const cuantos = palomas.length + pelajes.length;
  const deAve = (ave: Cruzan | Posadas, cantidad: number) => {
    const { rutina, cuerpo } = ave;
    const erguida = rutina.clase === 'posa' ? (rutina.erguida * Math.PI) / 180 : 0;
    const plumaje = emplumar(cuerpo, erguida, LADOS[rutina.clase]);
    return { cantidad, geometrias: DE_AVE.map((parte) => enGeometria(plumaje[parte])) };
  };
  const delCielo = aves.cielo.map((ave) => ({ ave, ...deAve(ave, ave.rutina.cantidad[1]) }));
  const posadas = aves.posadas.map((ave) => ({ ave, ...deAve(ave, cuantas(ave)) }));
  const plumas = [...delCielo, ...posadas].reduce(
    (suma, { cantidad }) => suma + cantidad * DE_AVE.length,
    0,
  );
  if (cuantos + plumas === 0) {
    return { grupo, mover() {}, seVe: () => ({ alguno: false, volando: false }) };
  }

  const geometrias = Object.entries(BICHOS).map(
    ([cual, piezas]) => [cual as Bicho, enGeometria(piezas)] as const,
  );
  const dePerro = pelajes.map((pelaje) => {
    // Un solo color se multiplica por el del criollo.
    const [senas, color] = typeof pelaje === 'number' ? [CRIOLLO, pelaje] : [pelaje, 0xffffff];
    const { talla } = senas;
    const partes = vestirPerro(senas);
    const suyas = new Map(
      [...new Set(DE_PERRO)].map((parte) => [
        parte,
        enGeometria(partes[parte]).scale(talla, talla, talla),
      ]),
    );
    return { color, suyas };
  });
  const vertices = [
    ...geometrias.map(([, una]) => una),
    ...dePerro.flatMap(({ suyas }) => [...suyas.values()]),
    ...[...delCielo, ...posadas].flatMap((una) => una.geometrias),
  ].reduce((suma, una) => suma + una.getAttribute('position').count, 0);
  const partes = palomas.length * DE_PALOMA.length + pelajes.length * DE_PERRO.length + plumas;
  const malla = new BatchedMesh(partes, vertices, 0, crearMaterialDeLote());
  const guardadas = new Map(geometrias.map(([cual, una]) => [cual, malla.addGeometry(una)]));
  for (const [, una] of geometrias) una.dispose();
  const tono = new Color();
  const agregar = (cual: Bicho, color: number) => {
    const copia = malla.addInstance(guardadas.get(cual) ?? 0);
    malla.setColorAt(copia, tono.setHex(color));
    return copia;
  };
  const copiasDePaloma = palomas.map(({ paloma: { color } }) =>
    DE_PALOMA.map((cual) => agregar(cual, color)),
  );
  const copiasDePerro = dePerro.map(({ color, suyas }) => {
    const ids = new Map([...suyas].map(([parte, una]) => [parte, malla.addGeometry(una)]));
    for (const una of suyas.values()) una.dispose();
    return DE_PERRO.map((parte) => {
      const copia = malla.addInstance(ids.get(parte) ?? 0);
      malla.setColorAt(copia, tono.setHex(color));
      return copia;
    });
  });
  const criar = <De extends Cruzan | Posadas>({
    ave,
    cantidad,
    geometrias: suyas,
  }: {
    readonly ave: De;
    readonly cantidad: number;
    readonly geometrias: readonly BufferGeometry[];
  }) => {
    const ids = suyas.map((una) => malla.addGeometry(una));
    for (const una of suyas) una.dispose();
    const partesDe = articulaciones(ave.cuerpo);
    const crias = Array.from({ length: cantidad }, () => ({
      copias: ids.map((id) => {
        const copia = malla.addInstance(id);
        malla.setColorAt(copia, BLANCO);
        malla.setVisibleAt(copia, false);
        return copia;
      }),
      puesta: false,
    }));
    /** Sin postura, o entre las hojas, no se dibuja. */
    const poner = (i: number, postura: PosturaDeAve | undefined) => {
      const cria = crias[i];
      if (!cria) return;
      const puesta = postura !== undefined && postura.tamano > 0;
      if (puesta) {
        for (const [j, parte] of acomodarAve(postura, partesDe).entries()) {
          malla.setMatrixAt(cria.copias[j] ?? 0, parte);
        }
      }
      if (cria.puesta === puesta) return;
      cria.puesta = puesta;
      for (const copia of cria.copias) malla.setVisibleAt(copia, puesta);
    };
    return { ave, cantidad, poner };
  };
  const bandadasDelCielo = delCielo.map(criar);
  const enSusPerchas = posadas.map(criar);
  const enElCielo: Sphere[] = [];
  const posadasEn: { readonly esfera: Sphere; readonly vuela: boolean }[] = [];
  // Three.js guarda la caja del primer cuadro, y las palomas se salen de ella.
  malla.frustumCulled = false;
  malla.sortObjects = false;
  malla.receiveShadow = true;
  const manchas = crearManchas(cuantos);
  grupo.add(malla, manchas);

  const esferas = Array.from({ length: cuantos }, () => new Sphere(new Vector3(), 0.7));
  const enElAire = palomas.map(() => false);
  const cono = new Frustum();
  const vista = new Matrix4();
  const matriz = new Matrix4();

  const ponerMancha = (i: number, [x, piso, z]: Vector, radio: number, alto: number) => {
    const queda = Math.max(1 - alto / SIN_SOMBRA, 0);
    const escala = (radio / RADIO_MANCHA) * queda;
    if (escala === 0) matriz.copy(SIN_DIBUJAR);
    else matriz.makeScale(escala, 1, escala).setPosition(x, piso + ALTO_MANCHA, z);
    manchas.setMatrixAt(i, matriz);
  };

  const ponerPerro = (
    k: number,
    { tronco, cabeza: testa, cola: rabo, muslos, patas, dormido }: PosturaDePerro,
    piso: number,
    nivel: number,
    talla: number,
  ) => {
    const copias = copiasDePerro[k];
    if (!copias) return;
    for (const [j, hueso] of [tronco, testa, testa, rabo, ...muslos, ...patas].entries()) {
      malla.setMatrixAt(copias[j] ?? 0, acomodarHueso(matriz, hueso, piso));
    }
    malla.setVisibleAt(copias[OJOS] ?? 0, dormido < 0.5);
    const [x, y, z] = tronco.origen;
    const i = palomas.length + k;
    esferas[i]?.center.set(x, piso + y, z);
    ponerMancha(i, [x, piso + nivel, z], SOMBRA.perro * talla, 0);
  };
  let corre = false;
  const esconder = () => {
    const k = perros.length;
    for (const copia of copiasDePerro[k] ?? []) malla.setVisibleAt(copia, false);
    esferas[palomas.length + k]?.center.set(0, FUERA, 0);
    ponerMancha(palomas.length + k, [0, 0, 0], 0, 0);
  };
  /** Sentado de copiloto, si el carro tiene por dónde asomarse; si no, no se ve. */
  const llevar = (
    carro: (Pose & { readonly vehiculo: string }) | undefined,
    { talla }: Pelaje,
    ahora: number,
  ) => {
    const k = perros.length;
    const ventana = vehiculos[carro?.vehiculo ?? '']?.ventana;
    if (!carro || !ventana) {
      esconder();
      return;
    }
    for (const copia of copiasDePerro[k] ?? []) malla.setVisibleAt(copia, true);
    const { gesto, alto } = asomarse(carro, ventana, talla);
    const piso = terrenoEn(carro) + NIVEL_CALZADA + alto;
    ponerPerro(k, pararPerro(gesto, 0, ahora, talla), piso, 0, talla);
    ponerMancha(palomas.length + k, [0, 0, 0], 0, 0);
  };
  let iba = false;
  /** Cuáles perros están en su casa. */
  const adentro = perros.map(() => false);

  return {
    grupo,
    mover({ animales: estados, aves: deAves, companero: acompana, carro }, ahora) {
      enElCielo.length = 0;
      for (const { ave, cantidad, poner } of bandadasDelCielo) {
        const estado = deAves[ave.id];
        const posturas = estado ? posarCruce(ave, estado) : [];
        for (let i = 0; i < cantidad; i++) {
          const postura = posturas[i];
          poner(i, postura);
          if (postura && postura.tamano > 0) enElCielo.push(esferaDe(postura));
        }
      }
      posadasEn.length = 0;
      for (const { ave, cantidad, poner } of enSusPerchas) {
        const estado = deAves[ave.id];
        if (!estado) continue;
        for (let i = 0; i < cantidad; i++) {
          const postura = posarAve(ave, estado, i, ahora);
          poner(i, postura);
          if (postura.tamano > 0) {
            posadasEn.push({ esfera: esferaDe(postura), vuela: postura.alas > 0 });
          }
        }
      }
      for (const [i, { paloma, bandada }] of palomas.entries()) {
        const estado = estados[bandada];
        const copias = copiasDePaloma[i];
        if (!estado || !copias) continue;
        const plana = posarPaloma(paloma, estado);
        const piso = terrenoEn(plana);
        const postura = { ...plana, y: plana.y + piso };
        for (const [j, parte] of acomodarPaloma(postura).entries()) {
          malla.setMatrixAt(copias[j] ?? 0, parte);
        }
        enElAire[i] = postura.alas > 0;
        esferas[i]?.center.set(postura.x, postura.y, postura.z);
        const alto = paloma.comida ? plana.y - paloma.nivel : SIN_SOMBRA;
        ponerMancha(i, [postura.x, piso + paloma.nivel, postura.z], SOMBRA.paloma, alto);
      }
      for (const [k, { id, andanza, nivel, talla }] of perros.entries()) {
        const estado = estados[id];
        if (!estado) continue;
        if (adentro[k] !== (estado.adentro === true)) {
          adentro[k] = estado.adentro === true;
          for (const copia of copiasDePerro[k] ?? []) malla.setVisibleAt(copia, !adentro[k]);
          esferas[palomas.length + k]?.center.set(0, FUERA, 0);
          ponerMancha(palomas.length + k, [0, 0, 0], 0, 0);
        }
        if (estado.adentro) continue;
        const postura = posarPerro(andanza, nivel, estado.reloj, estado.marcha, ahora, talla);
        const [x, , z] = postura.tronco.origen;
        const piso = terrenoEn({ x, z });
        ponerPerro(k, postura, piso, nivel, talla);
      }
      if (companero && acompana?.subido) {
        corre = false;
        iba = true;
        llevar(carro, companero.pelaje, ahora);
      } else if (companero && acompana) {
        if (iba) for (const copia of copiasDePerro.at(-1) ?? []) malla.setVisibleAt(copia, true);
        iba = false;
        corre = acompana.rapidez > CORRE;
        const { talla } = companero.pelaje;
        const postura = pararPerro(gestoDe(acompana), 0, ahora, talla);
        ponerPerro(perros.length, postura, acompana.altura, 0, talla);
      } else if (companero) {
        corre = false;
        iba = true;
        esconder();
      }
      manchas.instanceMatrix.needsUpdate = true;
    },
    seVe(camara) {
      camara.updateMatrixWorld();
      cono.setFromProjectionMatrix(
        vista.multiplyMatrices(camara.projectionMatrix, camara.matrixWorldInverse),
      );
      const vistos = esferas.map(
        (esfera) =>
          esfera.center.distanceTo(camara.position) < LEJOS && cono.intersectsSphere(esfera),
      );
      const ve = (esfera: Sphere, lejos: number) =>
        esfera.center.distanceTo(camara.position) < lejos && cono.intersectsSphere(esfera);
      const cerca = posadasEn.filter(({ esfera }) => ve(esfera, LEJOS_DE_UNA_POSADA));
      return {
        alguno:
          vistos.includes(true) ||
          cerca.length > 0 ||
          enElCielo.some((esfera) => ve(esfera, LEJOS_EN_EL_CIELO)),
        // Las del cielo van lejos y parejo: no piden más cuadros por segundo.
        volando:
          enElAire.some((vuela, i) => vuela && vistos[i]) ||
          cerca.some(({ vuela }) => vuela) ||
          (corre && vistos.at(-1) === true),
      };
    },
  };
}

/** Mientras acompaña mira a quien va con él; andando, de reojo. */
function gestoDe({ x, z, rumbo, rapidez, zancadas, sentado, dueno }: EstadoDeCompanero) {
  const haciaEl = giroCorto(Math.atan2(dueno.x - x, z - dueno.z) - rumbo);
  const voltea = Math.min(Math.max(haciaEl, -1), 1);
  return {
    x,
    z,
    rumbo,
    rapidez,
    zancadas,
    sentado,
    paso: Math.min(rapidez * 1.5, 1),
    mira: { lado: voltea * (0.15 + 0.85 * sentado), alto: 0.05 + 0.3 * sentado },
  };
}

const BLANCO = new Color(0xffffff);
const enGeometria = (piezas: readonly Pieza[]) => aGeometria(armar(piezas));
const esferaDe = ({ x, y, z }: PosturaDeAve) => new Sphere(new Vector3(x, y, z), 0.8);

const lado = new Vector3();
const arriba = new Vector3();
const frente = new Vector3();

function acomodarHueso(matriz: Matrix4, hueso: Hueso, piso: number): Matrix4 {
  arriba.set(...hueso.arriba);
  lado.crossVectors(arriba, frente.set(...hueso.frente)).normalize();
  frente.crossVectors(lado, arriba);
  const [x, y, z] = hueso.origen;
  return matriz.makeBasis(lado, arriba, frente).setPosition(x, piso + y, z);
}

const cuerpo = new Matrix4();
const giro = new Matrix4();
const cabeza = new Matrix4();
const recogidas = new Matrix4();
const izquierda = new Matrix4();
const derecha = new Matrix4();
const PARTES = [cuerpo, cabeza, recogidas, izquierda, derecha];

/** En el orden de `DE_PALOMA`. Las matrices se vuelven a usar en la siguiente. */
function acomodarPaloma(postura: PosturaDePaloma): readonly Matrix4[] {
  const { x, y, z, rumbo, cabeceo, cuello, alas, golpe } = postura;
  cuerpo.makeRotationY(Math.PI - rumbo).setPosition(x, y, z);
  cuerpo.multiply(giro.makeRotationX(cabeceo));
  cabeza.copy(cuerpo).multiply(giro.makeRotationX(cuello).setPosition(...PALOMA.cuello));
  recogidas.copy(cuerpo);
  if (alas > 0.5) recogidas.multiply(SIN_DIBUJAR);
  const [ancho, alto, largo] = PALOMA.hombro;
  for (const [ala, cual] of [
    [izquierda, 1],
    [derecha, -1],
  ] as const) {
    ala.copy(cuerpo);
    if (alas === 0) ala.multiply(SIN_DIBUJAR);
    else {
      giro.makeRotationZ(golpe * cual).setPosition(ancho * cual, alto, largo);
      ala.multiply(giro).multiply(giro.makeScale(alas, 1, 1));
    }
  }
  return PARTES;
}

const cola = new Matrix4();
const PARTES_DE_AVE = [cuerpo, cabeza, cola, izquierda, derecha, recogidas];

/** En el orden de `DE_AVE`. Las matrices se vuelven a usar en la siguiente. */
function acomodarAve(
  { x, y, z, rumbo, cabeceo, ladeo, alas, golpe, cuello, cola: mueve, tamano }: PosturaDeAve,
  { cuello: enElCuello, rabadilla, hombro }: ReturnType<typeof articulaciones>,
): readonly Matrix4[] {
  cuerpo.makeRotationY(Math.PI - rumbo).setPosition(x, y, z);
  cuerpo.multiply(giro.makeRotationX(cabeceo)).multiply(giro.makeRotationZ(ladeo));
  cuerpo.multiply(giro.makeScale(tamano, tamano, tamano));
  cabeza.copy(cuerpo).multiply(giro.makeRotationX(-cuello).setPosition(...enElCuello));
  cola
    .copy(cuerpo)
    .multiply(giro.makeRotationY(mueve.lado).setPosition(...rabadilla))
    .multiply(giro.makeRotationX(mueve.arriba));
  recogidas.copy(cuerpo);
  if (alas > 0.5) recogidas.multiply(SIN_DIBUJAR);
  const [ancho, alto, largo] = hombro;
  for (const [ala, cual] of [
    [izquierda, 1],
    [derecha, -1],
  ] as const) {
    giro.makeRotationZ(golpe * cual).setPosition(ancho * cual, alto, largo);
    ala
      .copy(cuerpo)
      .multiply(giro)
      .multiply(giro.makeScale(alas, alas === 0 ? 0 : 1, 1));
  }
  return PARTES_DE_AVE;
}
