import type { Dibujo, DibujoPuesto } from '@popatown/core';

/** Metros. De bordillo a bordillo, medida en el plano de 2022. */
export const ANCHO_SENDA = 3.94;
/** Metros a lo largo de la senda: lo que mide de ancho el paseo del borde. */
export const LARGO_TABLERO = 3.4;

/** El ladrillito que bordea y atraviesa las sendas. */
const CREMA = 0xc0b5a9;
/** El blanco de la calle, con el polvo encima. */
const PINTURA = 0xd6d5cd;
/** El amarillo de los recuadros y los bordillos, ya apagado. */
const AMARILLO = 0xb8964a;
/** La de las calvas y los pies de los árboles. */
export const TIERRA = 0x776854;
/** Lado de una loseta. */
const LOSETA = 0.48;

/** Tres carriles de dos losetas. `cinta` es el ancho de las que los separan. */
const senda = (ancho: number, cinta: number): Dibujo => {
  const orilla = (ancho - LOSETA * 6 - cinta * 2) / 2;
  return {
    tipo: 'losetas',
    motivo: 'abanico',
    lado: LOSETA,
    franjas: [orilla, LOSETA * 2, cinta, LOSETA * 2, cinta, LOSETA * 2, orilla],
    cruzada: { cada: LOSETA * 5 + 0.12, ancho: 0.12 },
    cinta: CREMA,
  };
};

/** Vistos en fotos de diciembre de 2026. Las medidas son estimadas, por comparación. */
export const dibujos = {
  losa: { tipo: 'losas', hiladas: [0.4, 0.25], largo: 0.6, junta: 0.009, variacion: 0.07 },
  // Los bloques de San Francisco: los de su muro y las losas grandes de su plaza, vistos en un video del 31-12-2026.
  sillar: {
    tipo: 'losas',
    hiladas: [0.42, 0.36, 0.44],
    largo: 0.8,
    junta: 0.022,
    variacion: 0.12,
    tonoDeJunta: 1.18,
  },
  'losa-grande': {
    tipo: 'losas',
    hiladas: [0.42, 0.36],
    largo: 0.8,
    junta: 0.012,
    variacion: 0.14,
  },
  senda: senda(ANCHO_SENDA, 0.2),
  'senda-del-borde': senda(LARGO_TABLERO, 0.1),
  tablero: {
    tipo: 'losetas',
    motivo: 'circulos',
    lado: LOSETA,
    franjas: [(ANCHO_SENDA - LOSETA * 5) / 2, LOSETA * 5, (ANCHO_SENDA - LOSETA * 5) / 2],
    cruzada: { cada: LARGO_TABLERO, ancho: LARGO_TABLERO - LOSETA * 4 },
    cinta: CREMA,
  },
  // El andén de la carrera 11, visto en dos fotos propias de diciembre de 2026. El lado se comparó con un poste.
  'baldosa-de-ondas': { tipo: 'baldosas', motivo: 'ondas', lado: 0.4, junta: 0.012 },
  'baldosa-de-surcos': { tipo: 'baldosas', motivo: 'surcos', lado: 0.4, junta: 0.012 },
  'baldosa-de-botones': { tipo: 'baldosas', motivo: 'botones', lado: 0.4, junta: 0.012 },
  // El de la calle 4, en un video propio del 31-dic-2026.
  'baldosa-lisa': { tipo: 'baldosas', motivo: 'lisas', lado: 0.4, junta: 0.01, partidas: 0.35 },
  // El andén de la carrera 6, en otro video del mismo día: paños de 2 a 3 m, con la junta a lo ancho.
  'concreto-con-juntas': {
    tipo: 'losas',
    hiladas: [3.2],
    largo: 2.5,
    junta: 0.03,
    variacion: 0.05,
  },
  // Los andenes viejos de las calles 6 y 7, en fotos de Mapillary de 2020 y 2021. El tamaño del paño es estimado.
  'concreto-roto': {
    tipo: 'losas',
    hiladas: [2.2],
    largo: 1.6,
    junta: 0.03,
    variacion: 0.1,
    rotas: 0.85,
  },
  ladrillito: { tipo: 'ladrillos', ancho: 0.1, largo: 0.2, junta: 0.008 },
  // El canto de río de la subida de la Ermita. Tamaños estimados en una foto de cerca, por comparación
  // con la rueda de un carro.
  empedrado: {
    tipo: 'empedrado',
    largo: 0.17,
    ancho: 0.19,
    junta: 0.028,
    mortero: 0xa8a191,
    variacion: 0.24,
  },
  // Los tres del Puente del Humilladero y su plaza, por fotos propias del proyecto de diciembre de 2026.
  'ladrillo-viejo': {
    tipo: 'ladrillos',
    ancho: 0.075,
    largo: 0.27,
    junta: 0.014,
    viejos: { variacion: 0.2, otro: 0xa08573 },
  },
  /** Cantos de colores, más sueltos entre el mortero. */
  'canto-de-rio': {
    tipo: 'empedrado',
    largo: 0.14,
    ancho: 0.19,
    junta: 0.032,
    mortero: 0x8f8374,
    variacion: 0.28,
  },
  /** Piedra partida de los muros. */
  mamposteria: {
    tipo: 'empedrado',
    largo: 0.21,
    ancho: 0.34,
    junta: 0.012,
    mortero: 0x5b5852,
    variacion: 0.24,
    partida: true,
  },
  cesped: { tipo: 'cesped', tierra: TIERRA, calvas: 0.12 },
  /** El del Parque Caldas, con más tierra a la vista: así sale en un video del 31-12-2026. */
  'cesped-pelado': { tipo: 'cesped', tierra: TIERRA, calvas: 0.22 },
  /** El prado del oriente del puente, casi sin calvas. */
  'cesped-tupido': { tipo: 'cesped', tierra: TIERRA, calvas: 0.02 },
  /** El ladrillo naranja de una culata sin revocar. */
  'ladrillo-a-la-vista': {
    tipo: 'ladrillos',
    ancho: 0.095,
    largo: 0.25,
    junta: 0.015,
    viejos: { variacion: 0.16, otro: 0x997361 },
  },
  /** Pintura blanca gastada, como en las fotos de 2016. Las medidas son estimadas. */
  'raya-de-carril': {
    tipo: 'rayas',
    ancho: 0.5,
    cada: 7,
    rayas: [{ entre: [0.19, 0.31], pinta: 3 }],
    pintura: PINTURA,
    gasto: 0.35,
  },
  cebra: {
    tipo: 'rayas',
    ancho: 3,
    cada: 1,
    rayas: [{ entre: [0.05, 2.95], pinta: 0.5 }],
    pintura: PINTURA,
    gasto: 0.4,
  },
  'cebra-borrada': {
    tipo: 'rayas',
    ancho: 3,
    cada: 1,
    rayas: [{ entre: [0.05, 2.95], pinta: 0.5 }],
    pintura: 0x92918a,
    gasto: 0.72,
  },
  // La forma la da la zona, como en una flecha: el dibujo solo pone el desgaste.
  'pintura-blanca': {
    tipo: 'rayas',
    ancho: 4,
    cada: 5,
    rayas: [{ entre: [0, 4], pinta: 5 }],
    pintura: PINTURA,
    gasto: 0.42,
  },
  // Lo que separa un carro del otro en un parqueadero.
  'puestos-de-parqueo': {
    tipo: 'rayas',
    ancho: 5,
    cada: 2.5,
    rayas: [{ entre: [0, 5], pinta: 0.12 }],
    pintura: PINTURA,
    gasto: 0.35,
  },
  'pintura-amarilla': {
    tipo: 'rayas',
    ancho: 12,
    cada: 9,
    rayas: [{ entre: [0, 12], pinta: 9 }],
    pintura: AMARILLO,
    gasto: 0.42,
  },
  moldura: { tipo: 'moldura', alto: 0.35, tapa: 0.09, color: 0x946865 },
} as const satisfies Record<string, Dibujo>;

/**
 * La misma losa en la calle, el andén y la explanada. Las hiladas cruzan la carrera 7, como en las
 * fotos; en los otros tres costados es estimado.
 */
export const LOSA: DibujoPuesto = {
  cual: 'losa',
  eje: [
    [-76.6066917, 2.4417489],
    [-76.6061738, 2.4415761],
  ],
};
