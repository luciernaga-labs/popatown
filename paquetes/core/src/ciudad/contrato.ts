import type { Ave, Companero, GrupoDeAnimales } from './contrato/animales.ts';
import type { Afluencia, Fecha, Festivo } from './contrato/calendario.ts';
import type { Cebra, Semaforo, Trafico, Vehiculo, Via } from './contrato/calles.ts';
import type { Edificio, Estilo, ReglasDeFachada } from './contrato/edificio.ts';
import type { Gente } from './contrato/gente.ts';
import type { Luz } from './contrato/luz.ts';
import type { Coordenada } from './contrato/medidas.ts';
import type { Arbol, Especie, Modelo, Negocio, Objeto } from './contrato/objetos.ts';
import type { Sonidos } from './contrato/sonido.ts';
import type {
  Dibujo,
  PisoRecortado,
  Puente,
  Revestimiento,
  Suelo,
  Terreno,
} from './contrato/suelo.ts';
import type { FuenteDeHumo, Livianas, Viento } from './contrato/viento.ts';

export type * from './contrato/animales.ts';
export type * from './contrato/calendario.ts';
export type * from './contrato/calles.ts';
export type * from './contrato/edificio.ts';
export type * from './contrato/gente.ts';
export type * from './contrato/luz.ts';
export type * from './contrato/medidas.ts';
export type * from './contrato/objetos.ts';
export type * from './contrato/sonido.ts';
export type * from './contrato/suelo.ts';
export type * from './contrato/viento.ts';

export interface Credito {
  readonly texto: string;
  readonly enlace: string;
  /** El texto completo que pide la licencia. Si falta, basta `texto`. */
  readonly aviso?: string;
  /** La licencia pide que se vea sin tocar nada, también en una pantalla pequeña. */
  readonly siempreALaVista?: boolean;
}

/** Un sitio que la gente conoce por su nombre. */
export interface LugarConocido {
  readonly nombre: string;
  /** Ids de los edificios, suelos o puentes que lo forman. */
  readonly partes: readonly [string, ...string[]];
  /** Metros desde su borde en los que ya se está ahí. Si falta, hasta el andén del frente. */
  readonly alcance?: number;
}

/** Por dónde se puede caminar. */
export interface Paseo {
  /** Un sitio despejado donde se empieza. */
  readonly desde: Coordenada;
  /** Hacia dónde se mira al empezar, en grados: 0 es el norte y 90 el oriente. */
  readonly giro: number;
  /** Cuánto se mira hacia arriba al empezar, en grados. Negativo es hacia el piso. Si falta, al frente. */
  readonly inclinacion?: number;
  /** Se empieza encima de un puente y no debajo. */
  readonly arriba?: true;
  /** Borde del que no se puede salir. Si falta, no hay. */
  readonly limite?: readonly Coordenada[];
}

/** Todo lo que el core necesita saber de una ciudad. */
export interface Ciudad {
  readonly id: string;
  readonly nombre: string;
  /** Punto cero del mundo. Cambiarlo mueve toda la ciudad. */
  readonly origen: Coordenada;
  readonly estilo: Estilo;
  /** Si falta, hay una luz pareja y sin sombras. */
  readonly luz?: Luz;
  /** Mueve las hojas y las banderas. Si falta, están quietas. */
  readonly viento?: Viento;
  readonly humo?: readonly FuenteDeHumo[];
  readonly livianas?: Livianas;
  /** Si falta, todo es plano. */
  readonly terreno?: Terreno;
  readonly edificios: readonly Edificio[];
  /** Si dos quedan cerca, gana el más cercano. Donde no hay ninguno se dice la calle, con el nombre de `vias`. */
  readonly lugares?: readonly LugarConocido[];
  /** Si falta, los muros sin receta quedan lisos. */
  readonly fachadasEstimadas?: ReglasDeFachada;
  readonly vias: readonly Via[];
  /**
   * Si dos se cruzan, gana la que tiene nivel propio y luego la última. Las vías a ras quedan debajo
   * de un piso duro y encima del pasto y la tierra.
   */
  readonly suelos?: readonly Suelo[];
  /** Lo que cubre los lotes grandes sin construir y el campo de alrededor. Si falta, quedan pelados. */
  readonly baldios?: Pick<Suelo, 'superficie' | 'color' | 'dibujo'>;
  /**
   * Sale de `origen`, `edificios`, `vias`, `suelos` y `baldios`: si alguno cambia, hay que volver a recortarlo. Si falta,
   * el piso se reparte al abrir, que en una ciudad grande es lento.
   */
  readonly piso?: PisoRecortado;
  readonly puentes?: readonly Puente[];
  readonly revestimientos?: readonly Revestimiento[];
  /** Los dibujos de piso. */
  readonly dibujos?: Readonly<Record<string, Dibujo>>;
  readonly especies?: Readonly<Record<string, Especie>>;
  readonly arboles?: readonly Arbol[];
  readonly modelos?: Readonly<Record<string, Modelo>>;
  readonly objetos?: readonly Objeto[];
  /** Los que abren y cierran. Quien camina siempre rodea su sitio, también cerrado. */
  readonly negocios?: Readonly<Record<string, Negocio>>;
  readonly vehiculos?: Readonly<Record<string, Vehiculo>>;
  /** Si falta, las calles están vacías. */
  readonly trafico?: Trafico;
  /** Si falta, en todos los cruces se pasa por turnos. */
  readonly semaforos?: readonly Semaforo[];
  readonly cebras?: readonly Cebra[];
  /** Quién camina por las calles peatonales y los senderos. */
  readonly gente?: Gente;
  /** El día en que se entra. A medianoche sigue el otro. Si falta, todos los días son iguales y no sale la luna. */
  readonly fecha?: Fecha;
  readonly festivos?: readonly Festivo[];
  /** Con `fecha`, dice cuánta gente y cuántos vehículos hay. Si falta, a toda hora hay lo mismo. */
  readonly afluencia?: Afluencia;
  readonly animales?: readonly GrupoDeAnimales[];
  readonly aves?: readonly Ave[];
  readonly companero?: Companero;
  /** Si falta, se empieza a caminar en el origen, mirando al norte. */
  readonly paseo?: Paseo;
  /** Si falta, solo se oyen los pasos y el viento. */
  readonly sonidos?: Sonidos;
  readonly creditos: readonly Credito[];
}
