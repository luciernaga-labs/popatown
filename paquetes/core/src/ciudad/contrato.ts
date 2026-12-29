/** Longitud y latitud en grados, en el mismo orden que GeoJSON. */
export type Coordenada = readonly [longitud: number, latitud: number];

export interface Edificio {
  readonly id: string;
  /** Puntos del contorno, sin repetir el primero al final. */
  readonly contorno: readonly Coordenada[];
  /** En metros. Si falta, se calcula con los pisos o con el estilo de la ciudad. */
  readonly altura?: number;
  readonly pisos?: number;
}

export interface Via {
  readonly id: string;
  readonly nombre?: string;
  readonly trazado: readonly Coordenada[];
  /** En metros. */
  readonly ancho: number;
}

/** Lo que se usa cuando un edificio no trae su propio dato. */
export interface Estilo {
  readonly pisosPorDefecto: number;
  readonly alturaPiso: number;
  readonly colores: {
    readonly cielo: number;
    readonly suelo: number;
    readonly via: number;
    readonly muro: number;
    readonly techo: number;
  };
}

export interface Credito {
  readonly texto: string;
  readonly enlace: string;
}

/** Todo lo que el core necesita saber de una ciudad. */
export interface Ciudad {
  readonly id: string;
  readonly nombre: string;
  /** Punto cero del mundo. Cambiarlo mueve toda la ciudad. */
  readonly origen: Coordenada;
  readonly estilo: Estilo;
  readonly edificios: readonly Edificio[];
  readonly vias: readonly Via[];
  readonly creditos: readonly Credito[];
}
