import { Matrix4, Quaternion, Vector3 } from 'three';
import type {
  Jinete,
  Manubrio,
  Medida,
  ModeloDeVehiculo,
  ParteDeConductor,
  Pierna,
  Pieza,
  Rueda,
} from '../ciudad/contrato.ts';
import { entre, type Gesto } from '../transito/gesto.ts';

/** Cómo va un vehículo en este cuadro. */
export interface Andar {
  /** La lata, que se mece y baja la trompa. */
  readonly carroceria: Matrix4;
  /** Lo que va pegado al piso. En una moto es la misma. */
  readonly rodante: Matrix4;
  /** Cuánto voltea el manubrio, respecto a la moto. */
  readonly voltea: Matrix4;
  gesto: Gesto;
}

/** Un pedazo que se mueve o se prende aparte de la carrocería. */
export interface Movil {
  readonly piezas: readonly Pieza[];
  /** Cómo cambia de color o cuándo se ve. Si falta, siempre igual. */
  readonly es?: 'pintura' | 'luz' | 'stop' | 'izquierda' | 'derecha' | 'pata';
  readonly poner: (matriz: Matrix4, andar: Andar) => Matrix4;
}

const conLaCarroceria: Movil['poner'] = (matriz, { carroceria }) => matriz.copy(carroceria);
const conElManubrio: Movil['poner'] = (matriz, { carroceria, voltea }) =>
  matriz.multiplyMatrices(carroceria, voltea);

/** Todo lo que se mueve en un modelo de cerca. */
export function movilesDe({ cerca }: ModeloDeVehiculo): readonly Movil[] {
  const { stops = [], pata = [], direccionales = [], manubrio, jinete, rodaje } = cerca;
  const { fijas = [], pintadas = [], luces = [] } = manubrio ?? {};
  const todos: readonly Movil[] = [
    { piezas: stops, es: 'stop', poner: conLaCarroceria },
    { piezas: pata, es: 'pata', poner: conLaCarroceria },
    { piezas: direccionales[0] ?? [], es: 'izquierda', poner: conLaCarroceria },
    { piezas: direccionales[1] ?? [], es: 'derecha', poner: conLaCarroceria },
    { piezas: fijas, poner: conElManubrio },
    { piezas: pintadas, es: 'pintura', poner: conElManubrio },
    { piezas: luces, es: 'luz', poner: conElManubrio },
    ...(rodaje?.ruedas ?? []).map(
      (rueda): Movil => ({
        piezas: rueda.piezas,
        poner: (matriz, andar) => ponerRueda(matriz, andar, rueda, manubrio !== undefined),
      }),
    ),
    ...(jinete?.partes ?? []).map(
      (parte): Movil => ({
        piezas: parte.piezas,
        poner: (matriz, { carroceria, voltea, gesto }) =>
          acomodarParte(matriz, jinete ?? { partes: [] }, parte, gesto, voltea).premultiply(
            carroceria,
          ),
      }),
    ),
  ];
  return todos.filter(({ piezas }) => piezas.length > 0);
}

function ponerRueda(
  matriz: Matrix4,
  { rodante, voltea, gesto: { giro, timon } }: Andar,
  { centro: [x, y, z], dobla }: Rueda,
  conManubrio: boolean,
): Matrix4 {
  matriz.copy(rodante);
  if (dobla && conManubrio) matriz.multiply(voltea);
  matriz.multiply(otra.makeTranslation(x, y, z));
  if (dobla && !conManubrio) matriz.multiply(otra.makeRotationY(-timon));
  matriz.multiply(otra.makeRotationX(giro));
  // La cara de afuera mira hacia +x. Con una escala negativa quedaría al revés por dentro.
  return x < 0 ? matriz.multiply(otra.makeRotationY(Math.PI)) : matriz;
}

/** El tubo va echado hacia atrás: por eso al voltear la llanta también se acuesta un poco. */
export function voltear(matriz: Matrix4, manubrio: Manubrio | undefined, timon: number): void {
  matriz.identity();
  if (!manubrio) return;
  const { pasa, inclinacion } = manubrio;
  const [x, y, z] = pasa;
  tubo.set(0, Math.cos(inclinacion), -Math.sin(inclinacion));
  matriz
    .makeRotationAxis(tubo, -timon)
    .setPosition(x, y, z)
    .multiply(otra.makeTranslation(-x, -y, -z));
}

/** Inclina la carrocería sobre sus ejes: la trompa baja y el techo se va a un lado. */
export function mecer(matriz: Matrix4, { cabeceo, recuesto }: Gesto, alto: number): void {
  matriz
    .multiply(otra.makeTranslation(0, alto, 0))
    .multiply(otra.makeRotationX(cabeceo))
    .multiply(otra.makeRotationZ(recuesto))
    .multiply(otra.makeTranslation(0, -alto, 0));
}

/** Radianes que se echa el cuerpo por cada uno que se acuesta la moto. */
const ACOMPANA = 0.5;

/** Quien maneja con la pierna que baja, o quien ya viene en el modelo, sin ella. */
interface Encima extends Jinete {
  readonly manos?: number;
  readonly apoyo?: { readonly andando: Pierna; readonly parado: Pierna };
}

/**
 * Cómo va una parte respecto a la moto: el cuerpo se echa hacia la curva, la pierna baja el pie y los brazos siguen al
 * manubrio.
 */
export function acomodarParte(
  matriz: Matrix4,
  { manos, apoyo, brazos }: Encima,
  { va, cual = 0 }: ParteDeConductor,
  { recuesto, pie }: Gesto,
  voltea: Matrix4,
): Matrix4 {
  matriz.identity();
  if (va === 'manos') return matriz.copy(voltea);
  // Se corre más lo que está más arriba, y nada a la altura de las manos: así no sueltan el manubrio.
  const corre = manos === undefined ? 0 : -Math.tan(recuesto * ACOMPANA);
  if (va === 'cuerpo') {
    return matriz.set(1, corre, 0, -corre * (manos ?? 0), 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1);
  }
  if (va === 'brazo' || va === 'antebrazo') {
    const brazo = brazos?.[cual];
    if (!brazo) return matriz;
    const { hombro, codo, mano } = brazo;
    const echar = (punto: Vector3) => {
      punto.x += corre * (punto.y - (manos ?? 0));
    };
    echar(desde.fromArray(hombro));
    echar(medio.fromArray(codo));
    hasta.fromArray(mano).applyMatrix4(voltea);
    doblarCodo(desde, medio, hasta, largoDe(hombro, codo), largoDe(codo, mano));
    return va === 'brazo'
      ? llevarHueso(matriz, hombro, codo, desde, medio)
      : llevarHueso(matriz, codo, mano, medio, hasta);
  }
  if (va === 'quieta' || !apoyo) return matriz;
  const { andando, parado } = apoyo;
  const [empieza, acaba] = HUESO[va];
  desde.fromArray(andando[empieza]).lerp(otro.fromArray(parado[empieza]), pie);
  hasta.fromArray(andando[acaba]).lerp(otro.fromArray(parado[acaba]), pie);
  return llevarHueso(matriz, andando[empieza], andando[acaba], desde, hasta);
}

/** De dónde a dónde va cada parte de la pierna. El pie no gira: cuelga del tobillo. */
const HUESO = {
  muslo: ['cadera', 'rodilla'],
  canilla: ['rodilla', 'tobillo'],
  pie: ['tobillo', 'tobillo'],
} as const;

const largoDe = (a: Medida, b: Medida) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

/** Pone el codo donde el brazo y el antebrazo miden lo mismo, doblado hacia donde ya iba. */
function doblarCodo(
  hombro: Vector3,
  codo: Vector3,
  mano: Vector3,
  brazo: number,
  antebrazo: number,
): void {
  otro.copy(mano).sub(hombro);
  const lejos = otro.length() || 1;
  otro.divideScalar(lejos);
  const alcanza = Math.min(lejos, brazo + antebrazo);
  // Con el manubrio muy volteado el hombro de afuera se adelanta: la mano nunca suelta el puño.
  hombro.addScaledVector(otro, lejos - alcanza);
  const anda = entre((brazo ** 2 - antebrazo ** 2 + alcanza ** 2) / (2 * alcanza), brazo);
  codo.sub(hombro).addScaledVector(otro, -codo.dot(otro)).normalize();
  codo.multiplyScalar(Math.sqrt(brazo ** 2 - anda ** 2));
  codo.add(hombro).addScaledVector(otro, anda);
}

/** Lleva un hueso de donde está dibujado a otras dos puntas. */
function llevarHueso(
  matriz: Matrix4,
  antesDesde: Medida,
  antesHasta: Medida,
  ahoraDesde: Vector3,
  ahoraHasta: Vector3,
): Matrix4 {
  const [x, y, z] = antesDesde;
  antes
    .fromArray(antesHasta)
    .sub(otro.set(x, y, z))
    .normalize();
  ahora.copy(ahoraHasta).sub(ahoraDesde).normalize();
  if (antes.lengthSq() > 0) {
    matriz.makeRotationFromQuaternion(vuelta.setFromUnitVectors(antes, ahora));
  }
  return matriz.setPosition(ahoraDesde).multiply(otra.makeTranslation(-x, -y, -z));
}

// Se usan en cada cuadro: no se crea ninguno al andar.
const otra = new Matrix4();
const vuelta = new Quaternion();
const tubo = new Vector3();
const desde = new Vector3();
const medio = new Vector3();
const hasta = new Vector3();
const otro = new Vector3();
const antes = new Vector3();
const ahora = new Vector3();
