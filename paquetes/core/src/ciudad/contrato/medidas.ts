/** Longitud y latitud en grados, en el mismo orden que GeoJSON. */
export type Coordenada = readonly [longitud: number, latitud: number];

/** Un número al azar entre dos, con los dos incluidos. */
export type Entre = readonly [desde: number, hasta: number];

/** Metros desde el pie del modelo: x a la derecha de quien mira el frente, y hacia arriba, z hacia el frente. */
export type Medida = readonly [x: number, y: number, z: number];

export type Rango = readonly [desde: number, hasta: number];
