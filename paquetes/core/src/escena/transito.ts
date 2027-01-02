import {
  AdditiveBlending,
  BatchedMesh,
  BufferAttribute,
  type BufferGeometry,
  Color,
  Frustum,
  Group,
  Matrix4,
  type PerspectiveCamera,
  Quaternion,
  Sphere,
  Vector3,
  Vector4,
} from 'three';
import {
  mergeGeometries,
  mergeVertices,
  toCreasedNormals,
} from 'three/addons/utils/BufferGeometryUtils.js';
import type { Apoyos } from '../camara/suspension.ts';
import type {
  Ciudad,
  ColorDeSemaforo,
  Conductor,
  Medida,
  ParteDeConductor,
  Pieza,
  PiezasDeVehiculo,
  Rueda,
  Tinte,
  Vehiculo,
} from '../ciudad/contrato.ts';
import { crearProyeccion, type Punto } from '../mapa/proyeccion.ts';
import { ENTRE_EJES } from '../mundo/manejo.ts';
import { armar } from '../objetos/modelo.ts';
import type { Relieve } from '../suelo/relieve.ts';
import { NIVEL_CALZADA } from '../suelo/repartir.ts';
import type { Circulacion } from '../transito/avanzar.ts';
import type { Calles } from '../transito/calles.ts';
import type { Pose } from '../transito/carro.ts';
import {
  BORDE,
  type Candidato,
  carrosCercanos,
  DETALLE,
  pinturaDe,
  repartirDetalle,
  timonDe,
} from '../transito/cercanos.ts';
import { type Andado, type Chasis, enReposo, type Gesto, gesticular } from '../transito/gesto.ts';
import type { Parqueado } from '../transito/parqueados.ts';
import { ALCANCE, CUPO } from '../transito/reparto.ts';
import { colorDe, estaPorCambiar } from '../transito/semaforos.ts';
import { ponerBrillo } from './brillo.ts';
import { aGeometria } from './geometria.ts';
import { crearMaterialDeLote } from './lotes.ts';
import {
  ALTO_MANCHA,
  crearManchas,
  crearSombrasDeCarro,
  RADIO_MANCHA,
  SIN_DIBUJAR,
} from './manchas.ts';

/** Metros. La mancha de luz delante de cada carro: a cuánto de la trompa y cuánto mide a cada lado. */
const CHARCO = { adelante: 2.9, largo: 3.8, ancho: 1.5, alto: 0.03 };
const COLOR_DEL_CHARCO = new Color(0xffe2ae);
/** Qué tan fuerte queda la luz en el piso con la noche cerrada. */
const FUERZA_DEL_CHARCO = 0.85;

/** Parqueados que se dibujan a la vez: los más cercanos. */
const CUPO_PARQUEADOS = 72;
/** Metros que hay que andar para volver a escogerlos. */
const PASO_DE_PARQUEADOS = 1;

const PARTES = [
  'fijas',
  'pintadas',
  'luces',
] as const satisfies readonly (keyof PiezasDeVehiculo)[];
/** Cuánto refleja cada parte. Los vidrios van en la misma copia que las fijas: no suman ninguna. */
const BRILLO = { fijas: 0, vidrios: 0.3, pintadas: 0.8, luces: 0.35 } as const;

/** Cuántos llevan llantas que giran y stops aparte: los que van con todo el detalle y el del jugador. */
const APAREJOS = DETALLE.cupo + 1;
/** Las llantas de un vehículo. Un par de atrás doble va en una sola pieza. */
const RUEDAS = 4;
/** Cuánto se aviva un stop al frenar. Lo que pase de 1 brilla hasta de día. */
const AL_FRENAR = 3.2;
/** Radianes que se echa el cuerpo por cada uno que se acuesta la moto. */
const ACOMPANA = 0.5;
/** Radianes que la moto descansa hacia el pie que está en el piso. */
const EN_EL_PIE = 0.05;
/** Metros. Si se mueve más en un cuadro, lo pusieron en otra parte. */
const SALTO = 3;

export interface TransitoEnEscena {
  readonly grupo: Group;
  /** Pone los carros más cercanos a `centro`. `parte` va del estado anterior al nuevo, de 0 a 1. */
  mover(antes: Circulacion, ahora: Circulacion, parte: number, centro: Punto): void;
  /** Pone los carros quietos alrededor de `centro` y, si lo hay, el del jugador, tras esos segundos. */
  parquear(
    parqueados: readonly Parqueado[],
    centro: Punto,
    propio?: Propio,
    segundos?: number,
  ): void;
  /** Con qué colores se ve quien juega, desde el próximo `parquear`. */
  vestir(tintes: Readonly<Record<Tinte, number>>): void;
  /** Qué tan prendido está el alumbrado, de 0 a 1. */
  alumbrar(nivel: number): void;
  /** Si la cámara alcanza a ver alguno. No sabe si un edificio lo tapa. */
  seVe(camara: PerspectiveCamera): boolean;
}

/** El carro que maneja el jugador, donde va. */
export interface Propio extends Omit<Parqueado, 'movido'>, Pick<Andado, 'velocidad' | 'timon'> {
  readonly apoyos: Apoyos;
  /** Si lo ve desde los ojos de quien va encima, aquí solo va su luz en el piso. */
  readonly soloLuz?: boolean;
}

/** Las luces de los semáforos: el lado y el fondo de cada una, en metros, y su color prendida. */
const FOCO = { radio: 0.11, fondo: 0.05, lados: 8 };
const PRENDIDO: Readonly<Record<ColorDeSemaforo, number>> = {
  rojo: 0xff3b2f,
  ambar: 0xffb52e,
  verde: 0x39e27d,
};
const COLORES = ['rojo', 'ambar', 'verde'] as const satisfies readonly ColorDeSemaforo[];
/** Cuánto le queda de color a una luz apagada. */
const APAGADO = 0.16;

/** Dibuja todos los carros en una llamada, sus sombras en otra y sus luces sobre el piso en otra. */
export function crearTransito(
  { vehiculos = {}, semaforos = [], origen }: Ciudad,
  calles: Calles,
  { terrenoEn, alturaEn }: Pick<Relieve, 'terrenoEn' | 'alturaEn'>,
): TransitoEnEscena {
  // Varios vehículos pueden compartir modelo: se guarda una sola vez.
  const modelos = new Set(Object.values(vehiculos).map(({ modelo }) => modelo));
  const geometrias = [...modelos].map((modelo) => {
    const [cerca, lejos] = [modelo.cerca, modelo.lejos].map((version) =>
      PARTES.map((parte) =>
        unir(
          (parte === 'fijas' ? (['fijas', 'vidrios'] as const) : [parte]).flatMap((cual) => {
            const piezas = version[cual] ?? [];
            return piezas.length > 0 ? [enCurva(piezas, BRILLO[cual])] : [];
          }),
        ),
      ),
    );
    const { stops = [], rodaje, pata } = modelo.cerca;
    // Las cuatro llantas suelen ser la misma: se guarda una vez.
    const llantas = [...new Set(rodaje?.ruedas.map(({ piezas }) => piezas))];
    return {
      modelo,
      versiones: [cerca ?? [], lejos ?? []],
      stops: stops.length > 0 ? enCurva(stops, BRILLO.luces) : undefined,
      pata: pata && enCurva(pata, BRILLO.fijas),
      conductor: modelo.conductor?.partes.map(({ piezas }) => enCurva(piezas, BRILLO.fijas)),
      llantas: new Map(llantas.map((piezas) => [piezas, enCurva(piezas, BRILLO.fijas)])),
    };
  });
  const foco = enCurva([disco()], 0);
  const todas = [
    foco,
    ...geometrias.flatMap(({ versiones, stops, pata, conductor = [], llantas }) => [
      ...versiones.flat(),
      ...(stops ? [stops] : []),
      ...(pata ? [pata] : []),
      ...conductor,
      ...llantas.values(),
    ]),
  ];
  const vertices = todas.reduce((suma, una) => suma + una.getAttribute('position').count, 0);
  const indices = todas.reduce((suma, una) => suma + (una.getIndex()?.count ?? 0), 0);
  const material = crearMaterialDeLote({ seAviva: true });
  const delConductor = Math.max(0, ...[...modelos].map((uno) => uno.conductor?.partes.length ?? 0));
  const malla = new BatchedMesh(
    (CUPO + 1 + CUPO_PARQUEADOS + semaforos.length) * PARTES.length +
      APAREJOS * (RUEDAS + 2) +
      delConductor,
    vertices,
    indices,
    material,
  );
  const guardadas = new Map(
    geometrias.map(({ modelo, versiones, stops, pata, conductor, llantas }) => [
      modelo,
      {
        versiones: versiones.map((version) => version.map((una) => malla.addGeometry(una))),
        stops: stops && malla.addGeometry(stops),
        pata: pata && malla.addGeometry(pata),
        conductor: conductor?.map((una) => malla.addGeometry(una)),
        llantas: new Map([...llantas].map(([piezas, una]) => [piezas, malla.addGeometry(una)])),
      },
    ]),
  );
  const formaDelFoco = semaforos.length > 0 ? malla.addGeometry(foco) : 0;
  for (const una of todas) una.dispose();
  // Lo que le falte a la transparencia para llegar a 1 es el brillo de noche, como en los objetos.
  const [BLANCO, ENCENDIDO] = [new Vector4(1, 1, 1, 1), new Vector4(1, 1, 1, 0)];
  const crearPuesto = (indice: number, conLuces: boolean) => {
    const copias = PARTES.map(() => malla.addInstance(0));
    for (const [i, copia] of copias.entries()) {
      malla.setColorAt(copia, conLuces && PARTES[i] === 'luces' ? ENCENDIDO : BLANCO);
      malla.setVisibleAt(copia, false);
    }
    return { indice, copias, quien: '', esfera: new Sphere(new Vector3(), 0) };
  };
  type Puesto = ReturnType<typeof crearPuesto>;
  const puestos = Array.from({ length: CUPO }, (_, i) => crearPuesto(i, true));
  const elPropio = crearPuesto(CUPO, true);
  const quietos = Array.from({ length: CUPO_PARQUEADOS }, (_, i) =>
    crearPuesto(CUPO + 1 + i, false),
  );
  const nuevaCopia = () => {
    const copia = malla.addInstance(0);
    malla.setColorAt(copia, BLANCO);
    malla.setVisibleAt(copia, false);
    return copia;
  };
  /** El único que se ve encima de lo suyo es quien juega: los demás vienen en su modelo. */
  const elConductor = { copias: Array.from({ length: delConductor }, nuevaCopia), modelo: '' };
  let tintes: Partial<Record<Tinte, number>> = {};
  const crearAparejo = () => {
    const [stop = 0, pata = 0, ...ruedas] = Array.from({ length: RUEDAS + 2 }, nuevaCopia);
    return { stop, pata, ruedas, quien: '', modelo: '', gesto: enReposo(), avance: 0, luz: 'dia' };
  };
  type Aparejo = ReturnType<typeof crearAparejo>;
  const aparejos = Array.from({ length: APAREJOS }, crearAparejo);
  const { aMetros } = crearProyeccion(origen);
  const luces = semaforos.map(({ poste }) => {
    const pie = aMetros(poste.en);
    const sitio = new Matrix4()
      .makeRotationY(Math.PI - (poste.giro * Math.PI) / 180)
      .setPosition(pie.x, alturaEn(pie), pie.z);
    return COLORES.map((color) => {
      const copia = malla.addInstance(formaDelFoco);
      const [x, y, z] = poste.luces[color];
      malla.setMatrixAt(copia, new Matrix4().makeTranslation(x, y, z).premultiply(sitio));
      return { color, copia };
    });
  });
  /** De qué color quedó cada uno: solo se pinta al cambiar. */
  const encendidos: (ColorDeSemaforo | 'por-cambiar' | undefined)[] = [];
  // Los carros se salen de la caja que Three.js calcula en el primer cuadro.
  malla.frustumCulled = false;
  malla.sortObjects = false;
  malla.receiveShadow = true;
  const sombras = crearSombrasDeCarro(CUPO + 1 + CUPO_PARQUEADOS);
  const charcos = crearCharcos();
  const grupo = new Group();
  grupo.add(malla, sombras, charcos);

  const tono = new Color();
  const pintura = new Vector4();
  const pintar = (copia: number, color: number) => {
    const { r, g, b } = tono.setHex(color);
    malla.setColorAt(copia, pintura.set(r, g, b, 1));
  };
  const sitio = new Matrix4();
  const matriz = new Matrix4();
  const cono = new Frustum();
  const vista = new Matrix4();

  for (let i = 0; i <= CUPO + CUPO_PARQUEADOS; i++) sombras.setMatrixAt(i, SIN_DIBUJAR);
  charcos.setMatrixAt(CUPO, SIN_DIBUJAR);

  const quitar = ({ indice, copias, esfera }: Puesto) => {
    for (const copia of copias) malla.setVisibleAt(copia, false);
    esfera.radius = 0;
    sombras.setMatrixAt(indice, SIN_DIBUJAR);
    if (indice <= CUPO) charcos.setMatrixAt(indice, SIN_DIBUJAR);
  };
  const soltar = (aparejo: Aparejo) => {
    aparejo.quien = '';
    for (const copia of [aparejo.stop, aparejo.pata, ...aparejo.ruedas]) {
      malla.setVisibleAt(copia, false);
    }
  };
  /** Lo que mueve cada uno. Va por carro y no por puesto: el puesto cambia con la distancia. */
  const aparejoDe = (quien: string): Aparejo | undefined => {
    const suyo = aparejos.find((uno) => uno.quien === quien);
    const libre = suyo ?? aparejos.find((uno) => uno.quien === '');
    if (libre && !suyo) Object.assign(libre, { quien, modelo: '', gesto: enReposo() });
    return libre;
  };
  /** Pone lo que se mueve aparte de la carrocería: llantas y stops. */
  const equipar = (
    aparejo: Aparejo,
    vehiculo: string,
    { modelo }: Vehiculo,
    escala: number,
    luz: 'parqueado' | 'andando' | 'frenando',
  ) => {
    const { stop, pata, ruedas, gesto } = aparejo;
    const { rodaje, stops } = modelo.cerca;
    const formas = guardadas.get(modelo);
    if (aparejo.modelo !== vehiculo) {
      aparejo.modelo = vehiculo;
      malla.setVisibleAt(stop, stops !== undefined);
      if (formas?.stops !== undefined) malla.setGeometryIdAt(stop, formas.stops);
      if (formas?.pata !== undefined) malla.setGeometryIdAt(pata, formas.pata);
      for (const [i, copia] of ruedas.entries()) {
        const cual = formas?.llantas.get(rodaje?.ruedas[i]?.piezas ?? []);
        malla.setVisibleAt(copia, cual !== undefined);
        if (cual !== undefined) malla.setGeometryIdAt(copia, cual);
      }
    }
    if (aparejo.luz !== luz) {
      aparejo.luz = luz;
      const fuerza = luz === 'frenando' ? AL_FRENAR : 1;
      malla.setColorAt(stop, pintura.set(fuerza, fuerza, fuerza, luz === 'parqueado' ? 1 : 0));
    }
    malla.setMatrixAt(stop, carroceria);
    malla.setVisibleAt(pata, luz === 'parqueado' && formas?.pata !== undefined);
    malla.setMatrixAt(pata, carroceria);
    for (const [i, copia] of ruedas.entries()) {
      const rueda = rodaje?.ruedas[i];
      if (rueda) malla.setMatrixAt(copia, ponerRueda(matriz, sitio, rueda, gesto, escala));
    }
  };
  const chasisDe = ({ largo, modelo }: Vehiculo): Chasis => {
    const { radio = 1, brazos = 1, ruedas = [] } = modelo.cerca.rodaje ?? {};
    const ejes = ruedas.map(({ centro }) => centro[2]);
    return {
      ...{ radio, brazos },
      entreEjes: ejes.length > 1 ? Math.max(...ejes) - Math.min(...ejes) : largo * ENTRE_EJES,
      dosRuedas: ruedas.length > 0 && ruedas.every(({ centro }) => centro[0] === 0),
    };
  };
  const chasis = new Map(Object.entries(vehiculos).map(([clave, uno]) => [clave, chasisDe(uno)]));
  /** Pone un carro en su sitio. Solo le cambia la forma y el color si en ese puesto había otro. */
  const poner = (
    puesto: Puesto,
    tipo: Vehiculo,
    carro: Pose & {
      readonly arriba?: true;
      readonly movido?: true;
      readonly apoyos?: Apoyos;
      readonly escala: number;
      readonly quien: string;
      readonly version: 0 | 1;
      readonly vehiculo: string;
      /** Si es el del jugador y se ve quién lo maneja. */
      readonly seVe?: boolean;
    },
    pinturaSuya: () => number,
    aparejo?: Aparejo,
  ) => {
    const { largo, ancho, modelo, clase } = tipo;
    const { indice, copias, esfera } = puesto;
    const { escala, version } = carro;
    const quien = `${carro.quien}-${version}`;
    for (const copia of copias) malla.setVisibleAt(copia, true);
    if (puesto.quien !== quien) {
      puesto.quien = quien;
      for (const [j, copia] of copias.entries()) {
        malla.setGeometryIdAt(copia, guardadas.get(modelo)?.versiones[version]?.[j] ?? 0);
        if (PARTES[j] === 'pintadas') pintar(copia, pinturaSuya());
      }
    }
    // Las llantas quedan más o menos a un tercio del largo.
    // Los que alguien mueve también quedan en un andén, en un parque o en un puente.
    const { apoyos } = carro;
    const libre = clase === 'monopatin' || carro.movido || apoyos !== undefined;
    const enCualquierPiso = (en: Punto) => alturaEn(en, carro.arriba) - NIVEL_CALZADA;
    const debajo = libre ? enCualquierPiso : terrenoEn;
    const conApoyos = (en: Punto, cual: keyof Apoyos) =>
      terrenoEn(en) + (apoyos?.[cual] ?? 0) - NIVEL_CALZADA;
    apoyar(sitio, carro, largo / 3, ancho / 2, apoyos ? conApoyos : debajo);
    const { radio, dosRuedas } = chasis.get(carro.vehiculo) ?? SIN_CHASIS;
    // El ancho de una moto es el del manubrio, y abajo apenas están las llantas.
    const medio = (ancho / 2) * (dosRuedas ? 0.55 : 1);
    estirar.makeScale(medio * escala, 1, (largo / 2) * escala).setPosition(0, ALTO_MANCHA, 0);
    sombras.setMatrixAt(indice, matriz.copy(sitio).multiply(estirar));
    const gesto = aparejo?.gesto ?? QUIETO;
    // Una moto se acuesta con todo y llantas, desde el piso. En lo demás solo se mece la carrocería.
    const descansa = carro.seVe ? gesto.pie * EN_EL_PIE : 0;
    if (dosRuedas) sitio.multiply(ladear.makeRotationZ(gesto.recuesto - descansa));
    carroceria.copy(sitio);
    if (!dosRuedas) mecer(carroceria, gesto, radio * escala);
    carroceria.multiply(estirar.makeScale(escala, escala, escala));
    for (const copia of copias) malla.setMatrixAt(copia, carroceria);
    if (aparejo) {
      const anda = indice <= CUPO;
      const luz = anda ? (gesto.frena ? 'frenando' : 'andando') : 'parqueado';
      equipar(aparejo, carro.vehiculo, tipo, escala, luz);
    }
    esfera.center.setFromMatrixPosition(sitio);
    esfera.radius = largo;
    if (!charcos.visible || indice > CUPO) return;
    const adelante = largo / 2 + CHARCO.adelante;
    const enElPiso = {
      x: carro.x + Math.sin(carro.rumbo) * adelante,
      z: carro.z - Math.cos(carro.rumbo) * adelante,
      rumbo: carro.rumbo,
    };
    apoyar(sitio, enElPiso, CHARCO.largo / 2, CHARCO.ancho / 2, debajo);
    estirar
      .makeScale(
        ((CHARCO.ancho + ancho / 4) * escala) / RADIO_MANCHA,
        1,
        (CHARCO.largo * escala) / RADIO_MANCHA,
      )
      .setPosition(0, CHARCO.alto, 0);
    charcos.setMatrixAt(indice, matriz.copy(sitio).multiply(estirar));
  };
  /** Pone a quien juega sobre lo que maneja. Falta si no se ve. */
  const sentar = (vehiculo?: string, gesto = QUIETO) => {
    const { copias } = elConductor;
    const modelo = vehiculos[vehiculo ?? '']?.modelo;
    const formas = modelo && guardadas.get(modelo)?.conductor;
    const cual = formas ? (vehiculo ?? '') : '';
    if (elConductor.modelo !== cual) {
      elConductor.modelo = cual;
      for (const [i, copia] of copias.entries()) {
        const forma = formas?.[i];
        malla.setVisibleAt(copia, forma !== undefined);
        if (forma !== undefined) malla.setGeometryIdAt(copia, forma);
        const { tinte } = modelo?.conductor?.partes[i] ?? {};
        pintar(copia, (tinte && tintes[tinte]) ?? SIN_TENIR);
      }
    }
    if (!modelo?.conductor || !formas) return;
    for (const [i, { va }] of modelo.conductor.partes.entries()) {
      acomodarParte(matriz, modelo.conductor, va, gesto);
      malla.setMatrixAt(copias[i] ?? 0, matriz.premultiply(carroceria));
    }
  };
  const pinturaPorTono = ({ vehiculo, tono: cual }: Pick<Propio, 'vehiculo' | 'tono'>) => {
    const pinturas = vehiculos[vehiculo]?.modelo.pinturas ?? [];
    return pinturas[Math.floor(cual * pinturas.length)] ?? 0;
  };
  /** Lo que le toca al del jugador siempre está apartado. */
  const elDelPropio = aparejos.pop() ?? crearAparejo();
  let dondeIba: Punto | undefined;
  /** El reloj del último cuadro, para saber cuánto pasó. */
  let relojDeAntes = 0;
  let detallados: ReadonlySet<string> = new Set();
  /** Los parqueados más cercanos. Se escogen al andar un poco: hasta entonces su distancia casi no cambia. */
  let cercanos: readonly {
    readonly carro: Parqueado;
    readonly quien: string;
    readonly lejos: number;
  }[] = [];
  let escogidos: { readonly de: readonly Parqueado[]; readonly centro: Punto } | undefined;
  /** Son muchos y no se mueven: solo se vuelven a poner al andar un poco o al cambiar alguno. */
  const escogerQuietos = (parqueados: readonly Parqueado[], centro: Punto): boolean => {
    const andado = escogidos
      ? Math.hypot(centro.x - escogidos.centro.x, centro.z - escogidos.centro.z)
      : Number.POSITIVE_INFINITY;
    if (escogidos?.de === parqueados && andado < PASO_DE_PARQUEADOS) return false;
    escogidos = { de: parqueados, centro: { x: centro.x, z: centro.z } };
    cercanos = parqueados
      .map((carro) => ({
        carro,
        quien: `parqueado ${carro.id}`,
        lejos: Math.hypot(carro.x - centro.x, carro.z - centro.z),
      }))
      .filter(({ lejos }) => lejos < ALCANCE)
      .toSorted((a, b) => a.lejos - b.lejos)
      .slice(0, CUPO_PARQUEADOS);
    return true;
  };
  const ponerQuietos = () => {
    for (const [i, puesto] of quietos.entries()) {
      const cual = cercanos[i];
      const vehiculo = vehiculos[cual?.carro.vehiculo ?? ''];
      if (!cual || !vehiculo) {
        quitar(puesto);
        continue;
      }
      const { carro, quien, lejos } = cual;
      const version = detallados.has(quien) ? 0 : 1;
      const escala = Math.min(1, (ALCANCE - lejos) / BORDE);
      const aparejo = version === 0 ? aparejoDe(quien) : undefined;
      const suyo = { ...carro, escala, version, quien } as const;
      poner(puesto, vehiculo, suyo, () => pinturaPorTono(carro), aparejo);
    }
  };
  let andando: readonly Candidato[] = [];
  /** Dice si le cambió a algún parqueado: los que andan se ponen en cada cuadro. */
  const repartir = (): boolean => {
    const antes = detallados;
    // Vienen de cerca a lejos: más allá del cupo ninguno alcanza turno.
    const candidatos = [andando, cercanos].flatMap((lista) => lista.slice(0, DETALLE.cupo * 2));
    detallados = repartirDetalle(candidatos, antes);
    for (const uno of aparejos) {
      if (uno !== elDelPropio && uno.quien && !detallados.has(uno.quien)) soltar(uno);
    }
    return cercanos.some(({ quien }) => antes.has(quien) !== detallados.has(quien));
  };

  return {
    grupo,
    mover(antes, ahora, parte, centro) {
      for (const [i, semaforo] of semaforos.entries()) {
        const cual = estaPorCambiar(semaforo, ahora.reloj)
          ? 'por-cambiar'
          : colorDe(semaforo, ahora.reloj);
        if (encendidos[i] === cual) continue;
        encendidos[i] = cual;
        for (const { color, copia } of luces[i] ?? []) {
          const { r, g, b } = tono.setHex(PRENDIDO[color]);
          const prendida = cual === 'por-cambiar' ? color !== 'verde' : color === cual;
          const fuerza = prendida ? 1 : APAGADO;
          pintura.set(r * fuerza, g * fuerza, b * fuerza, prendida ? 0 : 1);
          malla.setColorAt(copia, pintura);
        }
      }
      const carros = carrosCercanos(antes, ahora, parte, calles, centro).map((carro) => ({
        ...carro,
        quien: `${carro.id}-${carro.viaje}`,
      }));
      andando = carros;
      if (repartir()) ponerQuietos();
      const reloj = antes.reloj + (ahora.reloj - antes.reloj) * parte;
      const segundos = Math.max(0, reloj - relojDeAntes);
      relojDeAntes = reloj;
      for (const [i, puesto] of puestos.entries()) {
        const carro = carros[i];
        const vehiculo = vehiculos[carro?.vehiculo ?? ''];
        if (!carro || !vehiculo) {
          quitar(puesto);
          continue;
        }
        const version = detallados.has(carro.quien) ? 0 : 1;
        const aparejo = version === 0 ? aparejoDe(carro.quien) : undefined;
        if (aparejo) {
          const suyo = chasis.get(carro.vehiculo) ?? SIN_CHASIS;
          const recien = aparejo.modelo === '';
          if (recien) aparejo.gesto = enReposo(carro.marcha);
          else {
            aparejo.gesto = gesticular(
              aparejo.gesto,
              {
                metros: carro.avance - aparejo.avance,
                velocidad: carro.marcha,
                timon: timonDe(calles, carro, suyo.entreEjes),
                segundos,
              },
              suyo,
            );
          }
          aparejo.avance = carro.avance;
        }
        const pinta = () => pinturaDe(ahora, carro, vehiculo.modelo.pinturas);
        poner(puesto, vehiculo, { ...carro, version }, pinta, aparejo);
      }
      sombras.instanceMatrix.needsUpdate = true;
      charcos.instanceMatrix.needsUpdate = charcos.visible;
    },
    parquear(parqueados, centro, propio, segundos = 0) {
      const otros = escogerQuietos(parqueados, centro);
      const cambio = otros && repartir();
      if (otros || cambio) ponerQuietos();
      const vehiculo = vehiculos[propio?.vehiculo ?? ''];
      if (propio && vehiculo) {
        const seVe = !propio.soloLuz && vehiculo.modelo.conductor !== undefined;
        const suyo = { ...propio, escala: 1, version: 0, quien: `${propio.id}`, seVe } as const;
        if (elDelPropio.quien !== suyo.quien) {
          Object.assign(elDelPropio, { quien: suyo.quien, modelo: '', gesto: enReposo() });
          dondeIba = undefined;
        }
        const { x, z } = dondeIba ?? propio;
        const [corre, sube] = [propio.x - x, propio.z - z];
        const metros = corre * Math.sin(propio.rumbo) - sube * Math.cos(propio.rumbo);
        elDelPropio.gesto = gesticular(
          elDelPropio.gesto,
          { ...propio, metros: Math.abs(metros) < SALTO ? metros : 0, segundos },
          chasis.get(propio.vehiculo) ?? SIN_CHASIS,
        );
        dondeIba = { x: propio.x, z: propio.z };
        poner(elPropio, vehiculo, suyo, () => pinturaPorTono(propio), elDelPropio);
        sentar(seVe ? propio.vehiculo : undefined, elDelPropio.gesto);
        if (propio.soloLuz) {
          for (const copia of elPropio.copias) malla.setVisibleAt(copia, false);
          soltar(elDelPropio);
          sombras.setMatrixAt(elPropio.indice, SIN_DIBUJAR);
        }
      } else {
        quitar(elPropio);
        sentar();
        if (elDelPropio.quien) soltar(elDelPropio);
      }
      sombras.instanceMatrix.needsUpdate = true;
      charcos.instanceMatrix.needsUpdate = charcos.visible;
    },
    vestir(nuevos) {
      tintes = nuevos;
      elConductor.modelo = '';
    },
    alumbrar(nivel) {
      charcos.visible = nivel > 0;
      charcos.material.opacity = nivel * FUERZA_DEL_CHARCO;
    },
    seVe(camara) {
      camara.updateMatrixWorld();
      cono.setFromProjectionMatrix(
        vista.multiplyMatrices(camara.projectionMatrix, camara.matrixWorldInverse),
      );
      return puestos.some(({ esfera }) => esfera.radius > 0 && cono.intersectsSphere(esfera));
    },
  };
}

/** Dos caras que se juntan con menos de estos grados se funden en una curva. */
const ARISTA = (42 * Math.PI) / 180;

/**
 * Las láminas y los cascos vienen con caras planas, y una carrocería así parece de papel doblado. Lo
 * demás ya trae su curva. Al final los vértices iguales quedan una sola vez: con las caras fundidas son
 * menos de la mitad, y es lo que más pesa con tantos carros.
 */
function enCurva(piezas: readonly Pieza[], brillo: number): BufferGeometry {
  const esPlana = ({ forma }: Pieza) => forma === 'casco' || forma === 'lamina';
  const grupos = [piezas.filter(esPlana), piezas.filter((pieza) => !esPlana(pieza))];
  const geometrias = grupos.flatMap((suyas, i) => {
    if (suyas.length === 0) return [];
    const geometria = aGeometria(armar(suyas));
    if (i > 0) return [geometria];
    const curva = toCreasedNormals(geometria, ARISTA);
    const normales = curva.getAttribute('normal');
    // En el mismo formato de las demás, o no caben en una sola malla.
    const cortas = new BufferAttribute(new Int16Array(normales.count * 4), 4, true);
    for (let k = 0; k < normales.count; k++) {
      cortas.setXYZ(k, normales.getX(k), normales.getY(k), normales.getZ(k));
    }
    return [curva.setAttribute('normal', cortas)];
  });
  const junta = unir(geometrias);
  ponerBrillo(junta, brillo);
  const lista = mergeVertices(junta);
  junta.dispose();
  return lista;
}

/** Varias geometrías en una sola. Las de antes se sueltan. */
function unir(geometrias: readonly BufferGeometry[]): BufferGeometry {
  const [sola, ...otras] = geometrias;
  if (sola && otras.length === 0) return sola;
  const junta = mergeGeometries([...geometrias]);
  for (const una of geometrias) una.dispose();
  return junta;
}

/** Un foco redondo que mira hacia +z. */
const disco = (): Pieza => ({
  forma: 'casco',
  color: 0xffffff,
  cortes: [0, FOCO.fondo].map((z) =>
    Array.from({ length: FOCO.lados }, (_, i): Medida => {
      const angulo = ((i + 0.5) / FOCO.lados) * Math.PI * 2;
      return [Math.cos(angulo) * FOCO.radio, Math.sin(angulo) * FOCO.radio, z];
    }),
  ),
});

/** Las manchas de las sombras, pero de luz: usan el mismo programa de la tarjeta. */
function crearCharcos() {
  const charcos = crearManchas(CUPO + 1);
  const colores = charcos.geometry.getAttribute('color');
  const { r, g, b } = COLOR_DEL_CHARCO;
  for (let i = 0; i < colores.count; i++) colores.setXYZ(i, r, g, b);
  charcos.material.blending = AdditiveBlending;
  return charcos;
}

/** El que trae las llantas entre las fijas. */
const SIN_CHASIS: Chasis = { radio: 0, brazos: 1, entreEjes: 1, dosRuedas: false };
const QUIETO = enReposo();
const SIN_TENIR = 0xffffff;
const carroceria = new Matrix4();
const ladear = new Matrix4();
const otra = new Matrix4();
const estirar = new Matrix4();

/** Inclina la carrocería sobre sus ejes: la trompa baja y el techo se va a un lado. */
function mecer(matriz: Matrix4, { cabeceo, recuesto }: Gesto, alto: number): void {
  matriz
    .multiply(otra.makeTranslation(0, alto, 0))
    .multiply(otra.makeRotationX(cabeceo))
    .multiply(otra.makeRotationZ(recuesto))
    .multiply(otra.makeTranslation(0, -alto, 0));
}

/** Cómo va una parte respecto a la moto: el cuerpo se echa hacia la curva y la pierna baja el pie. */
function acomodarParte(
  matriz: Matrix4,
  { manos, apoyo: { andando, parado } }: Conductor,
  parte: ParteDeConductor['va'],
  { recuesto, pie }: Gesto,
): void {
  matriz.identity();
  if (parte === 'quieta') return;
  if (parte === 'cuerpo') {
    // Se corre más lo que está más arriba, y nada a la altura de las manos: así no sueltan el manubrio.
    const corre = -Math.tan(recuesto * ACOMPANA);
    matriz.set(1, corre, 0, -corre * manos, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1);
    return;
  }
  const [desde, hasta] = HUESO[parte];
  const [antes, despues] = [
    mover(andando[desde], parado[desde], pie),
    mover(andando[hasta], parado[hasta], pie),
  ];
  if (parte !== 'pie') {
    frente.fromArray(andando[hasta]).sub(costado.fromArray(andando[desde])).normalize();
    arriba.copy(despues).sub(antes).normalize();
    matriz.makeRotationFromQuaternion(vuelta.setFromUnitVectors(frente, arriba));
  }
  const [x, y, z] = andando[desde];
  matriz.setPosition(antes).multiply(otra.makeTranslation(-x, -y, -z));
}

/** De dónde a dónde va cada parte de la pierna. El pie no gira: cuelga del tobillo. */
const HUESO = {
  muslo: ['cadera', 'rodilla'],
  canilla: ['rodilla', 'tobillo'],
  pie: ['tobillo', 'tobillo'],
} as const;

const mover = (desde: Medida, hasta: Medida, parte: number) =>
  new Vector3().fromArray(desde).lerp(new Vector3().fromArray(hasta), parte);

function ponerRueda(
  matriz: Matrix4,
  sitio: Matrix4,
  { centro: [x, y, z], dobla }: Rueda,
  { giro, timon }: Gesto,
  escala: number,
): Matrix4 {
  matriz.copy(sitio).multiply(otra.makeTranslation(x * escala, y * escala, z * escala));
  if (dobla) matriz.multiply(otra.makeRotationY(-timon));
  matriz.multiply(otra.makeRotationX(giro));
  // La cara de afuera mira hacia +x. Con una escala negativa quedaría al revés por dentro.
  if (x < 0) matriz.multiply(otra.makeRotationY(Math.PI));
  return matriz.multiply(otra.makeScale(escala, escala, escala));
}

const frente = new Vector3();
const costado = new Vector3();
const arriba = new Vector3();
const vuelta = new Quaternion();

/** Pone algo sobre la calle, inclinado como la calle. Mira la altura en las cuatro puntas de una cruz. */
function apoyar(
  matriz: Matrix4,
  { x, z, rumbo }: Pose,
  alFrente: number,
  alLado: number,
  alturaDe: (punto: Punto, cual: keyof Apoyos) => number,
): void {
  const [sen, cos] = [Math.sin(rumbo), Math.cos(rumbo)];
  const en = (adelante: number, izquierda: number, cual: keyof Apoyos) =>
    alturaDe(
      {
        x: x + sen * adelante - cos * izquierda,
        z: z - cos * adelante - sen * izquierda,
      },
      cual,
    );
  const [delante, detras] = [en(alFrente, 0, 'delante'), en(-alFrente, 0, 'detras')];
  frente.set(sen * 2 * alFrente, delante - detras, -cos * 2 * alFrente).normalize();
  costado.set(
    -cos * 2 * alLado,
    en(0, alLado, 'izquierda') - en(0, -alLado, 'derecha'),
    -sen * 2 * alLado,
  );
  arriba.crossVectors(frente, costado).normalize();
  costado.crossVectors(arriba, frente);
  matriz
    .makeBasis(costado, arriba, frente)
    .setPosition(x, (delante + detras) / 2 + NIVEL_CALZADA, z);
}
