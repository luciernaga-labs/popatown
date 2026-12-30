import {
  AdditiveBlending,
  BatchedMesh,
  Color,
  Frustum,
  Group,
  Matrix4,
  type PerspectiveCamera,
  Sphere,
  Vector3,
  Vector4,
} from 'three';
import type {
  Ciudad,
  ColorDeSemaforo,
  Medida,
  Pieza,
  PiezasDeVehiculo,
} from '../ciudad/contrato.ts';
import { crearProyeccion, type Punto } from '../mapa/proyeccion.ts';
import { armar } from '../objetos/modelo.ts';
import type { Relieve } from '../suelo/relieve.ts';
import { NIVEL_CALZADA } from '../suelo/repartir.ts';
import type { Circulacion } from '../transito/avanzar.ts';
import type { Calles } from '../transito/calles.ts';
import type { Pose } from '../transito/carro.ts';
import { carrosCercanos, pinturaDe } from '../transito/cercanos.ts';
import { CUPO } from '../transito/reparto.ts';
import { colorDe } from '../transito/semaforos.ts';
import { aGeometria, crearMaterial } from './geometria.ts';
import { ALTO_MANCHA, crearManchas, RADIO_MANCHA, SIN_DIBUJAR } from './manchas.ts';

/** Cuántos llevan todo el detalle, y hasta qué distancia en metros. */
const CON_DETALLE = 4;
const CERCA = 45;
/** La sombra se sale un poco de la huella: en el centro la tapa el carro. */
const SOMBRA = 1.45;
/** Metros. La mancha de luz delante de cada carro: a cuánto de la trompa y cuánto mide a cada lado. */
const CHARCO = { adelante: 2.9, largo: 3.8, ancho: 1.5, alto: 0.03 };
const COLOR_DEL_CHARCO = new Color(0xffe2ae);
/** Qué tan fuerte queda la luz en el piso con la noche cerrada. */
const FUERZA_DEL_CHARCO = 0.85;

const PARTES = [
  'fijas',
  'pintadas',
  'luces',
] as const satisfies readonly (keyof PiezasDeVehiculo)[];

export interface TransitoEnEscena {
  readonly grupo: Group;
  /** Pone los carros más cercanos a `centro`. `parte` va del estado anterior al nuevo, de 0 a 1. */
  mover(antes: Circulacion, ahora: Circulacion, parte: number, centro: Punto): void;
  /** Qué tan prendido está el alumbrado, de 0 a 1. */
  alumbrar(nivel: number): void;
  /** Si la cámara alcanza a ver alguno. No sabe si un edificio lo tapa. */
  seVe(camara: PerspectiveCamera): boolean;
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
      PARTES.map((parte) => aGeometria(armar(version[parte]))),
    );
    return { modelo, versiones: [cerca ?? [], lejos ?? []] };
  });
  const foco = aGeometria(armar([disco()]));
  const todas = [foco, ...geometrias.flatMap(({ versiones }) => versiones.flat())];
  const vertices = todas.reduce((suma, una) => suma + una.getAttribute('position').count, 0);
  const malla = new BatchedMesh(
    (CUPO + semaforos.length) * PARTES.length,
    vertices,
    0,
    crearMaterial(),
  );
  const guardadas = new Map(
    geometrias.map(({ modelo, versiones }) => [
      modelo,
      versiones.map((version) => version.map((una) => malla.addGeometry(una))),
    ]),
  );
  const formaDelFoco = semaforos.length > 0 ? malla.addGeometry(foco) : 0;
  for (const una of todas) una.dispose();
  // Lo que le falte a la transparencia para llegar a 1 es el brillo de noche, como en los objetos.
  const [BLANCO, ENCENDIDO] = [new Vector4(1, 1, 1, 1), new Vector4(1, 1, 1, 0)];
  const puestos = Array.from({ length: CUPO }, () => {
    const copias = PARTES.map(() => malla.addInstance(0));
    for (const [i, copia] of copias.entries()) {
      malla.setColorAt(copia, PARTES[i] === 'luces' ? ENCENDIDO : BLANCO);
      malla.setVisibleAt(copia, false);
    }
    return { copias, quien: '', esfera: new Sphere(new Vector3(), 0) };
  });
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
  const encendidos: (ColorDeSemaforo | undefined)[] = [];
  // Los carros se salen de la caja que Three.js calcula en el primer cuadro.
  malla.frustumCulled = false;
  malla.sortObjects = false;
  malla.receiveShadow = true;
  const sombras = crearManchas(CUPO);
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

  return {
    grupo,
    mover(antes, ahora, parte, centro) {
      for (const [i, semaforo] of semaforos.entries()) {
        const cual = colorDe(semaforo, ahora.reloj);
        if (encendidos[i] === cual) continue;
        encendidos[i] = cual;
        for (const { color, copia } of luces[i] ?? []) {
          const { r, g, b } = tono.setHex(PRENDIDO[color]);
          const fuerza = color === cual ? 1 : APAGADO;
          pintura.set(r * fuerza, g * fuerza, b * fuerza, color === cual ? 0 : 1);
          malla.setColorAt(copia, pintura);
        }
      }
      const carros = carrosCercanos(antes, ahora, parte, calles, centro);
      for (const [i, { copias, esfera }] of puestos.entries()) {
        const puesto = puestos[i];
        const carro = carros[i];
        const vehiculo = vehiculos[carro?.vehiculo ?? ''];
        for (const copia of copias) malla.setVisibleAt(copia, vehiculo !== undefined);
        if (!puesto || !carro || !vehiculo) {
          esfera.radius = 0;
          sombras.setMatrixAt(i, SIN_DIBUJAR);
          charcos.setMatrixAt(i, SIN_DIBUJAR);
          continue;
        }
        const { largo, ancho, modelo } = vehiculo;
        const version = i < CON_DETALLE && carro.lejos < CERCA ? 0 : 1;
        const quien = `${carro.id}-${carro.viaje}-${version}`;
        if (puesto.quien !== quien) {
          puesto.quien = quien;
          for (const [j, copia] of copias.entries()) {
            malla.setGeometryIdAt(copia, guardadas.get(modelo)?.[version]?.[j] ?? 0);
            if (PARTES[j] === 'pintadas') pintar(copia, pinturaDe(ahora, carro, modelo.pinturas));
          }
        }
        // Las llantas quedan más o menos a un tercio del largo.
        apoyar(sitio, carro, largo / 3, ancho / 2, terrenoEn);
        const { escala } = carro;
        matriz.copy(sitio).multiply(estirar.makeScale(escala, escala, escala));
        for (const copia of copias) malla.setMatrixAt(copia, matriz);
        const [aLoAncho, aLoLargo] = [ancho, largo].map(
          (medida) => ((medida / 2) * SOMBRA * escala) / RADIO_MANCHA,
        );
        estirar.makeScale(aLoAncho ?? 0, 1, aLoLargo ?? 0).setPosition(0, ALTO_MANCHA, 0);
        sombras.setMatrixAt(i, matriz.copy(sitio).multiply(estirar));
        esfera.center.setFromMatrixPosition(sitio);
        esfera.radius = largo;
        if (!charcos.visible) continue;
        const adelante = largo / 2 + CHARCO.adelante;
        const enElPiso = {
          x: carro.x + Math.sin(carro.rumbo) * adelante,
          z: carro.z - Math.cos(carro.rumbo) * adelante,
          rumbo: carro.rumbo,
        };
        apoyar(sitio, enElPiso, CHARCO.largo / 2, CHARCO.ancho / 2, terrenoEn);
        estirar
          .makeScale(
            ((CHARCO.ancho + ancho / 4) * escala) / RADIO_MANCHA,
            1,
            (CHARCO.largo * escala) / RADIO_MANCHA,
          )
          .setPosition(0, CHARCO.alto, 0);
        charcos.setMatrixAt(i, matriz.copy(sitio).multiply(estirar));
      }
      sombras.instanceMatrix.needsUpdate = true;
      charcos.instanceMatrix.needsUpdate = charcos.visible;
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
  const charcos = crearManchas(CUPO);
  const colores = charcos.geometry.getAttribute('color');
  const { r, g, b } = COLOR_DEL_CHARCO;
  for (let i = 0; i < colores.count; i++) colores.setXYZ(i, r, g, b);
  charcos.material.blending = AdditiveBlending;
  return charcos;
}

const estirar = new Matrix4();
const frente = new Vector3();
const costado = new Vector3();
const arriba = new Vector3();

/** Pone algo sobre la calle, inclinado como la calle. Mira la altura en las cuatro puntas de una cruz. */
function apoyar(
  matriz: Matrix4,
  { x, z, rumbo }: Pose,
  alFrente: number,
  alLado: number,
  terrenoEn: (punto: Punto) => number,
): void {
  const [sen, cos] = [Math.sin(rumbo), Math.cos(rumbo)];
  const en = (adelante: number, izquierda: number) =>
    terrenoEn({
      x: x + sen * adelante - cos * izquierda,
      z: z - cos * adelante - sen * izquierda,
    });
  const [delante, detras] = [en(alFrente, 0), en(-alFrente, 0)];
  frente.set(sen * 2 * alFrente, delante - detras, -cos * 2 * alFrente).normalize();
  costado.set(-cos * 2 * alLado, en(0, alLado) - en(0, -alLado), -sen * 2 * alLado);
  arriba.crossVectors(frente, costado).normalize();
  costado.crossVectors(arriba, frente);
  matriz
    .makeBasis(costado, arriba, frente)
    .setPosition(x, (delante + detras) / 2 + NIVEL_CALZADA, z);
}
