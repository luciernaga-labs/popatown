import type { Coordenada, Medida } from './medidas.ts';
import type { Pieza } from './objetos.ts';
import type { Superficie } from './suelo.ts';

export interface Via {
  readonly id: string;
  readonly nombre?: string;
  readonly trazado: readonly Coordenada[];
  /** En metros. */
  readonly ancho: number;
  /** Si falta, es calzada: va hundida y con bordillo. Con otra superficie queda a ras del andén. */
  readonly superficie?: Superficie;
  /** De qué está hecha la calzada. Si falta, de asfalto. */
  readonly pavimento?: 'asfalto' | 'concreto';
  /** Cómo está el asfalto: con más parches y grietas que las demás, o agrietado de lado a lado. Si falta, lo normal. */
  readonly gasto?: 'gastado' | 'roto';
  /** Si falta, no pasan carros. */
  readonly transito?: Transito;
}

export interface Transito {
  /** `ida` sigue el orden del trazado. */
  readonly sentido: 'ida' | 'vuelta' | 'ambos';
  /** En metros por segundo. */
  readonly velocidad: number;
  /** Filas de carros a la par en una calle de un solo sentido. Si falta, va una y las motos la adelantan. */
  readonly filas?: 2;
  /** En una glorieta sin semáforos: quien ya va por ella pasa primero. Si falta, los cruces van por turnos. */
  readonly prioridad?: true;
}

/**
 * Por donde la gente cruza una calle. Los carros que vienen la dejan pasar y no se quedan parados encima. Aquí no
 * va la pintura: esa es un suelo con dibujo.
 */
export interface Cebra {
  readonly id: string;
  /** Donde espera la gente, en un andén y en el otro. */
  readonly desde: Coordenada;
  readonly hasta: Coordenada;
  /** En metros. */
  readonly ancho: number;
  /** En segundos: cada cuánto se cruza y cuándo. Si hay semáforo, su mismo ciclo, con la calle en rojo. */
  readonly turno: { readonly ciclo: number; readonly desde: number };
  /** Cuántas personas la usan. */
  readonly gente: number;
}

/** Un tipo de carro o de moto. */
export interface Vehiculo {
  /** Medidas en metros. */
  readonly largo: number;
  readonly ancho: number;
  /** Metros por segundo, y metros por segundo al cuadrado. */
  readonly velocidad: number;
  readonly aceleracion: number;
  readonly frenado: number;
  /** Pasa por la izquierda de la fila donde la calle da el ancho, sin respetar su velocidad. */
  readonly adelanta?: boolean;
  /** Qué tan seguido aparece frente a los demás. Con 0 no anda por las calles: solo está parqueado. */
  readonly peso: number;
  /** Cómo se va en él al subirse. Si falta, como en un carro. Los que solo andan en el tráfico no la necesitan. */
  readonly clase?: 'moto' | 'monopatin';
  /** Por dónde se asoma un perro que va de copiloto: el borde de abajo de la ventana. Si falta, no se ve. */
  readonly ventana?: { readonly derecha: number; readonly alto: number; readonly adelante: number };
  readonly modelo: ModeloDeVehiculo;
}

/** Cómo se ve un vehículo, con el pie en el piso, el centro en el origen y el frente hacia +z. */
export interface ModeloDeVehiculo {
  readonly cerca: PiezasDeCerca;
  readonly lejos: PiezasDeVehiculo;
  /** Colores sRGB. Cada carro toma uno al azar. */
  readonly pinturas: readonly number[];
  /** Quien se ve encima cuando lo maneja quien juega. Si falta, no se ve a nadie. */
  readonly conductor?: Conductor;
}

/** Sentado en su sitio, con las mismas medidas del modelo. */
export interface Conductor extends Jinete {
  /** Metros del piso a las manos. */
  readonly manos: number;
  /** La pierna que baja al piso al parar: donde están dibujadas las piezas, y a dónde van. */
  readonly apoyo: { readonly andando: Pierna; readonly parado: Pierna };
}

/** Lo que se mueve de quien va encima. */
export interface Jinete {
  readonly partes: readonly ParteDeConductor[];
  /** Si faltan, los brazos no siguen al manubrio. */
  readonly brazos?: readonly Brazo[];
}

/** Donde están dibujadas las piezas del brazo cuando el manubrio va derecho. */
export interface Brazo {
  readonly hombro: Medida;
  readonly codo: Medida;
  readonly mano: Medida;
}

export interface ParteDeConductor {
  /**
   * Con qué se mueve. El cuerpo, de la cadera hacia arriba, se echa hacia la curva sin soltar las manos; el muslo,
   * la canilla y el pie son de la pierna que baja al parar. Las manos voltean con el manubrio, y el brazo y el antebrazo las siguen.
   */
  readonly va: 'cuerpo' | 'quieta' | 'muslo' | 'canilla' | 'pie' | 'manos' | 'brazo' | 'antebrazo';
  /** Cuál de `brazos` es. Si falta, el primero. */
  readonly cual?: number;
  /** Qué color de quien juega toma. Sus piezas van en blanco. Si falta, tienen el suyo. */
  readonly tinte?: Tinte;
  readonly piezas: readonly Pieza[];
}

/** Las mangas y las canillas van aparte porque pueden ir descubiertas. */
export type Tinte = 'arriba' | 'mangas' | 'abajo' | 'canillas' | 'zapatos' | 'piel' | 'casco';

export interface Pierna {
  readonly cadera: Medida;
  readonly rodilla: Medida;
  readonly tobillo: Medida;
}

export interface PiezasDeVehiculo {
  readonly fijas: readonly Pieza[];
  /** Reflejan el cielo. Si faltan, no hay. */
  readonly vidrios?: readonly Pieza[];
  /** Su color se multiplica por el de la pintura: en blanco, sale tal cual. */
  readonly pintadas: readonly Pieza[];
  /** Brillan de noche con su propio color. */
  readonly luces: readonly Pieza[];
}

/** Lo que se mueve o se prende, que de lejos no se nota. */
export interface PiezasDeCerca extends PiezasDeVehiculo {
  /** Las luces que se avivan al frenar. */
  readonly stops?: readonly Pieza[];
  /** La de la izquierda y la de la derecha. Titilan al doblar. */
  readonly direccionales?: readonly [readonly Pieza[], readonly Pieza[]];
  /** Lo que voltea con la llanta de adelante en una moto o un monopatín. */
  readonly manubrio?: Manubrio;
  /** Lo que sigue al manubrio de quien ya viene en el modelo. */
  readonly jinete?: Jinete;
  /** Si faltan, las llantas van entre las fijas y no giran. */
  readonly rodaje?: Rodaje;
  /** La que lo sostiene mientras está parqueado: al manejarlo se recoge. */
  readonly pata?: readonly Pieza[];
}

/** Las piezas van donde quedan con el timón derecho. Las llantas que doblan giran con él. */
export interface Manubrio {
  /** Un punto del tubo sobre el que gira, y cuántos radianes se echa ese tubo hacia atrás. */
  readonly pasa: Medida;
  readonly inclinacion: number;
  readonly fijas: readonly Pieza[];
  readonly pintadas?: readonly Pieza[];
  readonly luces?: readonly Pieza[];
}

export interface Rodaje {
  /** Metros, a la banda de caucho. */
  readonly radio: number;
  /** Cuántas veces se repite el dibujo del rin en una vuelta. */
  readonly brazos: number;
  /** Hasta cuatro. Las que comparten `piezas` se guardan una sola vez. */
  readonly ruedas: readonly Rueda[];
}

export interface Rueda {
  readonly centro: Medida;
  /** Voltea con el timón. */
  readonly dobla?: boolean;
  /** Con el eje en el origen, a lo ancho, y la cara de afuera hacia +x. En el otro lado se da la vuelta. */
  readonly piezas: readonly Pieza[];
}

/** Cuántos vehículos andan por las calles, alrededor de quien juega. */
export interface Trafico {
  /** Por kilómetro de calle. Hay un tope: ver `transito/reparto.ts`. */
  readonly densidad: number;
  readonly semilla: number;
  /**
   * Los que están quietos junto al andén, donde la calle da el ancho. Si falta, no hay. Cada grupo se reparte
   * en lo que dejó libre el anterior.
   */
  readonly parqueados?: readonly Parqueadero[];
  /** Los que esperan en un sitio escogido, aunque no sea una calle. */
  readonly aLaMano?: readonly ALaMano[];
}

export interface ALaMano {
  /** Clave en `Ciudad.vehiculos`. */
  readonly vehiculo: string;
  readonly en: Coordenada;
  /** Grados desde el norte, hacia el oriente. */
  readonly giro: number;
  /** Llega y se va con la hora, como los de las calles: ver `Afluencia`. Si falta, nunca se va. */
  readonly aLaHora?: true;
}

export interface Parqueadero {
  /** De 0 a 1: qué parte de los sitios donde cabe uno está ocupada. */
  readonly ocupacion: number;
  /** Claves en `Ciudad.vehiculos`. A todos se puede subir quien juega. */
  readonly vehiculos: readonly string[];
}

/** El semáforo de una calle. Los que comparten un cruce se turnan porque sus verdes no se juntan. */
export interface Semaforo {
  readonly id: string;
  /** Un punto de la calle a la que manda, antes del cruce. */
  readonly en: Coordenada;
  /** Todo en segundos: cuánto tarda en repetirse, cuándo se pone en verde y cuánto dura cada luz. */
  readonly ciclo: number;
  readonly verde: { readonly desde: number; readonly dura: number };
  /** Lo que no es verde ni ámbar es rojo. */
  readonly ambar: number;
  /** Los últimos segundos del rojo, con el ámbar también prendido. Es solo luz: se sigue esperando el verde. */
  readonly rojoConAmbar?: number;
  readonly poste: {
    readonly en: Coordenada;
    /** Hacia dónde miran las luces, en grados: 0 es el norte y 90 el oriente. */
    readonly giro: number;
    /** Dónde va cada luz, desde el pie del poste y con el frente hacia +z. El poste es un objeto. */
    readonly luces: { readonly [color in ColorDeSemaforo]: Medida };
  };
}

export type ColorDeSemaforo = 'rojo' | 'ambar' | 'verde';
