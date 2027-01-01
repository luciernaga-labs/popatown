import type { Ciudad, Coordenada, Luz } from '../ciudad/contrato.ts';
import { crearProyeccion } from '../mapa/proyeccion.ts';

/** Lo mínimo para armar una ciudad. Cada prueba pone encima los valores que comprueba. */
export const SIN_COLOR = {
  cielo: 0,
  suelo: 0,
  via: 0,
  muro: 0,
  techo: 0,
  carpinteria: 0,
  hierro: 0,
  piedra: 0,
};

export const crearCiudad = (cambios: Partial<Ciudad> = {}): Ciudad => ({
  id: 'prueba',
  nombre: 'Prueba',
  origen: [0, 0],
  estilo: { pisosPorDefecto: 2, alturaPiso: 3, colores: SIN_COLOR },
  edificios: [],
  vias: [],
  creditos: [{ texto: 'Prueba', enlace: 'https://example.com' }],
  ...cambios,
});

export const proyeccion = crearProyeccion([0, 0]);

/** La coordenada de un punto en metros desde el origen: x hacia el oriente y z hacia el sur. */
export const en = (x: number, z: number): Coordenada => proyeccion.aCoordenada({ x, z });

export const cuadrado = (x0: number, z0: number, x1: number, z1: number) => [
  en(x0, z0),
  en(x1, z0),
  en(x1, z1),
  en(x0, z1),
];

/** Un día entero a oscuras. */
export const SIN_LUZ: Luz = {
  utc: 0,
  diaDelAno: 1,
  entrada: 9,
  ritmo: [{ desde: 0, segundosPorHora: 60 }],
  nubes: { vueltas: [0, 0], inicio: [0, 0] },
  ambientes: [
    {
      hora: 0,
      sol: { color: 0, intensidad: 0 },
      relleno: { cielo: 0, piso: 0, intensidad: 0 },
      cielo: { alto: 0, medio: 0, horizonte: 0 },
      nubes: { borde: 0, centro: 0, cantidad: 0 },
      niebla: { color: 0, densidad: 0 },
      exposicion: 1,
    },
  ],
};

const caja = { forma: 'caja', centro: [0, 0.4, 0], medidas: [1, 0.8, 1], color: 0 } as const;
/** El jugador empieza en el origen. El puesto está a 6 m, al norte: un carro, una silla y quien vende. */
export const CON_CENA = crearCiudad({
  edificios: [{ id: 'casa', contorno: [en(50, 50), en(60, 50), en(60, 60)] }],
  modelos: {
    carro: { piezas: [caja], solidos: [{ en: [0, 0], radio: 0.5 }] },
    silla: { piezas: [caja], solidos: [{ en: [0, 0], radio: 0.3 }], asientos: [[0, 0.45, 0]] },
  },
  negocios: { cena: { abre: 17, cierra: 21 } },
  objetos: [
    { id: 'carro', modelo: 'carro', en: en(0, -6), negocio: 'cena' },
    { id: 'silla', modelo: 'silla', en: en(2, -6), negocio: 'cena' },
    { id: 'fijo', modelo: 'carro', en: en(20, 0) },
  ],
  gente: {
    personajes: {
      ana: { altura: 1.6, colores: { piel: [1], pelo: [2], arriba: [3], abajo: [4] }, peso: 1 },
    },
    densidad: 1,
    ocupacion: 1,
    alcance: 100,
    semilla: 3,
    puestos: [
      { id: 'vende', en: en(-2, -6), giro: 180, personaje: 'ana', negocio: 'cena' },
      { id: 'espera', en: en(20, 3), giro: 180, personaje: 'ana' },
    ],
  },
});
