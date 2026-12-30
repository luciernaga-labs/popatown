import { expect, test } from 'vitest';
import type { Ciudad, Edificio, Frente, ReglasDeFachada } from '../ciudad/contrato.ts';
import { ponerEdificio } from '../edificio/edificio.ts';
import { Malla } from '../malla/malla.ts';
import { crearProyeccion } from '../mapa/proyeccion.ts';
import { estimarFachadas } from './estimar.ts';

const proyeccion = crearProyeccion([0, 0]);
const caja = (x0: number, z0: number, x1: number, z1: number) =>
  [
    { x: x0, z: z0 },
    { x: x1, z: z0 },
    { x: x1, z: z1 },
    { x: x0, z: z1 },
  ].map(proyeccion.aCoordenada);

const reglas: ReglasDeFachada = {
  semilla: 1,
  retiro: 5,
  porCasa: 20,
  paso: [3, 4],
  porPuerta: 10,
  puerta: { ancho: [1.1, 1.4], alto: [2.6, 2.8] },
  porton: { parte: 0.1, ancho: 1.8, alto: 3 },
  ventana: { ancho: [1, 1.2], base: [0.9, 1.1], alto: [1.9, 2.2], conReja: 0.5 },
  arriba: { ancho: [1, 1.05], base: 0.75, alto: 2.4, ventana: 1.5, conBalcon: 0.8, balcones: 0.8 },
  marco: { parte: 0.5, ancho: 0.12, colores: [0xffffff] },
  zocalo: { parte: 0.5, alto: [0.8, 1], colores: [0x555555] },
  franja: { parte: 0.5, color: 0xffffff },
  canal: { parte: 0.5, color: 0 },
  muros: [0xf0f0f0, 0xffffff],
  carpinteria: [0x2a211d, 0x4a2b20],
  triangulos: 1500,
};

/** Tres casas pegadas al sur de una calle, y otra detrás de la del medio. */
const [primera, medio, tercera, trasera] = [
  { id: 'primera', contorno: caja(0, 0, 15, 12) },
  { id: 'medio', contorno: caja(15, 0, 30, 12) },
  { id: 'tercera', contorno: caja(30, 0, 45, 12) },
  { id: 'trasera', contorno: caja(15, 12, 30, 24) },
] as const satisfies readonly Edificio[];

const ciudad: Ciudad = {
  id: 'prueba',
  nombre: 'Prueba',
  origen: [0, 0],
  estilo: {
    pisosPorDefecto: 2,
    alturaPiso: 3.6,
    colores: {
      cielo: 0,
      suelo: 0,
      via: 0,
      muro: 0xffffff,
      techo: 1,
      carpinteria: 0,
      hierro: 0,
      piedra: 0,
    },
  },
  edificios: [primera, medio, tercera, trasera],
  fachadasEstimadas: reglas,
  vias: [
    {
      id: 'calle',
      trazado: [
        { x: -20, z: -5 },
        { x: 65, z: -5 },
      ].map(proyeccion.aCoordenada),
      ancho: 6,
    },
  ],
  creditos: [],
};

const PLANO = () => 0;
const estimar = (cambio: Partial<Ciudad> = {}, terrenoEn: (p: { x: number }) => number = PLANO) =>
  estimarFachadas({ ...ciudad, ...cambio }, proyeccion, terrenoEn);
const frentesDe = ({ edificios }: Ciudad, id: string): readonly Frente[] =>
  edificios.find((uno) => uno.id === id)?.fachada?.frentes ?? [];
/** Dónde quedan las puertas de una casa, en metros hacia el oriente. */
const puertasDe = (hecha: Ciudad, id: string, centro: number) =>
  frentesDe(hecha, id)
    .flatMap(({ detalles = [] }) => detalles)
    .flatMap((detalle) => (detalle.tipo === 'vano' && detalle.base === 0 ? detalle.en : []))
    // Un muro que mira al norte se mide al revés: la derecha de quien lo mira es el occidente.
    .map((en) => centro - en);

test('la misma ciudad da siempre las mismas fachadas', () => {
  expect(estimar()).toEqual(estimar());
  const otra = estimar({ fachadasEstimadas: { ...reglas, semilla: 2 } });
  expect(otra.edificios).not.toEqual(estimar().edificios);
});

test('una casa no cambia porque cambie la lista', () => {
  const alReves = estimar({ edificios: ciudad.edificios.toReversed() });
  expect(frentesDe(alReves, 'medio')).toEqual(frentesDe(estimar(), 'medio'));
});

test('solo se abren los muros que dan a la calle', () => {
  const hecha = estimar();
  expect(frentesDe(hecha, 'primera').map(({ mira }) => mira)).toEqual(['norte']);
  // Tiene una casa a cada lado y otra detrás.
  expect(frentesDe(hecha, 'medio').map(({ mira }) => mira)).toEqual(['norte']);
  // Hay una casa entre ella y la calle.
  expect(frentesDe(hecha, 'trasera')).toEqual([]);
});

test('lo estimado va marcado y no lleva letreros', () => {
  const frentes = estimar().edificios.flatMap(({ fachada }) => fachada?.frentes ?? []);
  expect(frentes.length).toBe(3);
  expect(frentes.every(({ estimado }) => estimado)).toBe(true);
  const tipos = frentes.flatMap(({ detalles = [] }) => detalles.map(({ tipo }) => tipo));
  expect(tipos).not.toContain('letrero');
});

test('dos casas seguidas no salen iguales', () => {
  const [una, dos, tres] = ['primera', 'medio', 'tercera'].map((id) => frentesDe(estimar(), id));
  expect(una).not.toEqual(dos);
  expect(dos).not.toEqual(tres);
});

test('sin reglas no se inventa nada', () => {
  const { fachadasEstimadas: _, ...sinReglas } = ciudad;
  expect(estimarFachadas(sinReglas, proyeccion, PLANO)).toBe(sinReglas);
});

test('lo diseñado no se toca, y un lado ciego queda liso', () => {
  const norte: Frente = { mira: 'norte', pisos: [{ vano: 'puerta', cantidad: 2 }] };
  const conReceta: Edificio = { ...medio, fachada: { techo: 'teja', frentes: [norte] } };
  const ciego: Edificio = {
    ...primera,
    fachada: { techo: 'teja', frentes: [], ciegos: ['norte'] },
  };
  const { edificios } = estimar({ edificios: [ciego, conReceta, tercera] });
  expect(edificios[0]).toBe(ciego);
  expect(edificios[1]).toBe(conReceta);
});

test('a una casa con receta se le estima el lado vacío que da a otra calle', () => {
  const norte: Frente = { mira: 'norte', pisos: [{ vano: 'puerta', cantidad: 2 }] };
  const esquina: Edificio = { ...tercera, fachada: { techo: 'teja', frentes: [norte] } };
  const carrera = {
    id: 'carrera',
    trazado: [
      { x: 50, z: -20 },
      { x: 50, z: 40 },
    ].map(proyeccion.aCoordenada),
    ancho: 6,
  };
  const hecha = estimar({ edificios: [esquina], vias: [...ciudad.vias, carrera] });
  const [suya, nueva, ...mas] = frentesDe(hecha, 'tercera');
  expect(suya).toBe(norte);
  expect(nueva).toMatchObject({ mira: 'oriente', estimado: true });
  expect(mas).toEqual([]);
});

test('ninguna puerta queda detrás de un tronco', () => {
  const [puerta] = puertasDe(estimar(), 'primera', 7.5);
  if (puerta === undefined) throw new Error('No hay puerta');
  const arbol = {
    en: proyeccion.aCoordenada({ x: puerta, z: -1 }),
    radioTronco: 0.2,
  };
  const arboles = [
    { id: 'arbol', especie: 'x', altura: 5, radioCopa: 2, alturaLibre: 2, ...arbol },
  ];
  const puertas = puertasDe(estimar({ arboles }), 'primera', 7.5);
  expect(puertas.length).toBeGreaterThan(0);
  for (const otra of puertas) expect(Math.abs(otra - puerta)).toBeGreaterThan(0.75);
});

test('donde la calle baja, las puertas quedan en la parte alta', () => {
  // Baja un metro cada diez hacia el oriente.
  const puertas = puertasDe(
    estimar({}, ({ x }) => -x / 10),
    'primera',
    7.5,
  );
  expect(puertas.length).toBeGreaterThan(0);
  for (const x of puertas) expect(x).toBeLessThan(4);
});

test('un edificio largo no pasa del tope de triángulos', () => {
  const largo: Edificio = { id: 'largo', contorno: caja(0, 0, 200, 12) };
  const vias = [
    {
      id: 'calle',
      trazado: [
        { x: -20, z: -5 },
        { x: 220, z: -5 },
      ].map(proyeccion.aCoordenada),
      ancho: 6,
    },
  ];
  const triangulos = (edificio: Edificio | undefined) => {
    const malla = new Malla();
    if (edificio) ponerEdificio(malla, edificio, ciudad.estilo, proyeccion);
    return malla.posiciones.length / 9;
  };
  for (const tope of [600, 1500]) {
    const fachadasEstimadas = { ...reglas, triangulos: tope };
    const [hecho] = estimar({ edificios: [largo], vias, fachadasEstimadas }).edificios;
    const suma = triangulos(hecho) - triangulos(largo);
    expect(suma).toBeGreaterThan(tope / 3);
    expect(suma).toBeLessThanOrEqual(tope);
  }
});
